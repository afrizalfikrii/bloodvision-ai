"""Image validation, preprocessing, MobileNetV2 inference, and Grad-CAM explainability service."""

from __future__ import annotations

import base64
from io import BytesIO
import logging
from pathlib import Path
import time
from typing import Literal

import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError

from app.model import RESEARCH_DISCLAIMER, ModelRegistry
from app.schemas import PredictionItem, PredictionResponse

logger = logging.getLogger("bloodvision.prediction")

MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
ALLOWED_CONTENT_TYPES = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/bmp",
    "image/x-ms-bmp",
}
ALLOWED_PIL_FORMATS = {"JPEG", "PNG", "WEBP", "BMP"}


class PredictionError(Exception):
    """Structured domain error for image validation and inference failures."""

    def __init__(self, status_code: int, message: str) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.message = message


def validate_and_load_image(
    contents: bytes,
    filename: str | None,
    content_type: str | None,
) -> Image.Image:
    """Validate uploaded bytes and return an RGB Pillow Image without saving to disk."""
    if not contents:
        raise PredictionError(400, "File yang diunggah kosong. Silakan pilih gambar sel darah yang valid.")

    if len(contents) > MAX_UPLOAD_BYTES:
        max_mb = MAX_UPLOAD_BYTES // (1024 * 1024)
        raise PredictionError(
            413,
            f"Ukuran file yang diunggah melebihi batas maksimal {max_mb} MB.",
        )

    if filename:
        ext = Path(filename).suffix.lower()
        if ext and ext not in ALLOWED_EXTENSIONS:
            raise PredictionError(
                415,
                f"Ekstensi file '{ext}' tidak didukung. Format yang diizinkan: JPG, JPEG, PNG, WEBP, BMP.",
            )

    if content_type:
        normalized_ct = content_type.split(";")[0].strip().lower()
        if normalized_ct and normalized_ct != "application/octet-stream" and normalized_ct not in ALLOWED_CONTENT_TYPES:
            raise PredictionError(
                415,
                f"Tipe media '{normalized_ct}' tidak didukung. Format yang diizinkan: JPG, JPEG, PNG, WEBP, BMP.",
            )

    try:
        with Image.open(BytesIO(contents)) as probe:
            probe.verify()

        with Image.open(BytesIO(contents)) as image:
            if image.format not in ALLOWED_PIL_FORMATS:
                raise PredictionError(
                    415,
                    f"Format gambar '{image.format}' tidak didukung. Format yang diizinkan: JPG, JPEG, PNG, WEBP, BMP.",
                )
            transposed = ImageOps.exif_transpose(image)
            return transposed.convert("RGB")
    except PredictionError:
        raise
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise PredictionError(
            400,
            "File gambar tidak valid atau rusak. Silakan unggah file JPG, JPEG, atau PNG yang valid.",
        ) from exc


def preprocess_image(image: Image.Image, image_size: int) -> np.ndarray:
    """Resize to (image_size, image_size), convert to float32 in [0, 1], and add batch dim.

    Note: The Keras model already contains Rescaling(scale=2.0, offset=-1),
    which maps [0, 1] inputs into [-1, 1]. Do not rescale to [-1, 1] here.
    """
    resized = image.resize((image_size, image_size), resample=Image.Resampling.BILINEAR)
    array = np.asarray(resized, dtype=np.float32) / 255.0
    return np.expand_dims(array, axis=0)


def _apply_jet_colormap(heatmap: np.ndarray) -> np.ndarray:
    """Map normalized [0, 1] 2D heatmap to uint8 RGB array using standard JET colormap."""
    h = np.clip(heatmap, 0.0, 1.0)
    r = np.clip(1.5 - np.abs(4.0 * h - 3.0), 0.0, 1.0)
    g = np.clip(1.5 - np.abs(4.0 * h - 2.0), 0.0, 1.0)
    b = np.clip(1.5 - np.abs(4.0 * h - 1.0), 0.0, 1.0)
    rgb = np.stack([r, g, b], axis=-1)
    return (rgb * 255.0).astype(np.uint8)


def _call_keras_layer(layer, tensor):
    if getattr(layer, "_call_has_training_arg", False):
        return layer(tensor, training=False)
    return layer(tensor)


def generate_gradcam_base64(
    batch: np.ndarray,
    rgb_image: Image.Image,
    registry: ModelRegistry,
    class_index: int,
) -> str | None:
    """Compute Grad-CAM heatmap over MobileNetV2's last conv layer and encode PNG Base64."""
    try:
        import tensorflow as tf

        model = registry.model
        if model is None:
            return None

        backbone_idx = next(
            (i for i, layer in enumerate(model.layers) if isinstance(layer, tf.keras.Model)),
            None,
        )
        if backbone_idx is None:
            return None

        pre_layers = model.layers[:backbone_idx]
        backbone = model.layers[backbone_idx]
        head_layers = model.layers[backbone_idx + 1 :]

        # Prefer out_relu / Conv_1 inside the MobileNetV2 submodel
        conv_extractor = backbone
        for candidate_name in ("out_relu", "Conv_1"):
            if any(layer.name == candidate_name for layer in backbone.layers):
                conv_layer = backbone.get_layer(candidate_name)
                if candidate_name == "out_relu" and conv_layer.output is backbone.output:
                    conv_extractor = backbone
                else:
                    conv_extractor = tf.keras.Model(
                        inputs=backbone.inputs,
                        outputs=conv_layer.output,
                    )
                break

        x = tf.convert_to_tensor(batch, dtype=tf.float32)
        for layer in pre_layers:
            if isinstance(layer, tf.keras.layers.InputLayer):
                continue
            x = _call_keras_layer(layer, x)

        with tf.GradientTape() as tape:
            conv_outputs = conv_extractor(x, training=False)
            tape.watch(conv_outputs)

            h = conv_outputs
            # Use pre-softmax linear score on the final Dense layer to prevent gradient saturation
            for idx, layer in enumerate(head_layers):
                is_last_dense_softmax = (
                    idx == len(head_layers) - 1
                    and isinstance(layer, tf.keras.layers.Dense)
                    and getattr(layer.activation, "__name__", "") == "softmax"
                )
                if is_last_dense_softmax:
                    logits = tf.linalg.matmul(h, layer.kernel)
                    if layer.bias is not None:
                        logits = tf.nn.bias_add(logits, layer.bias)
                    h = logits
                else:
                    h = _call_keras_layer(layer, h)

            target_score = h[:, class_index]

        grads = tape.gradient(target_score, conv_outputs)
        if grads is None:
            return None

        pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))
        conv_map = conv_outputs[0]
        heatmap = tf.reduce_sum(conv_map * pooled_grads, axis=-1)
        heatmap = tf.maximum(heatmap, 0.0)
        max_val = tf.reduce_max(heatmap)
        if float(max_val) <= 1e-12:
            return None

        heatmap_np = (heatmap / max_val).numpy()
        heatmap_img = Image.fromarray((heatmap_np * 255.0).astype(np.uint8), mode="L").resize(
            (registry.image_size, registry.image_size),
            resample=Image.Resampling.BILINEAR,
        )
        heatmap_norm = np.asarray(heatmap_img, dtype=np.float32) / 255.0
        jet_rgb = _apply_jet_colormap(heatmap_norm)

        base_rgb = np.asarray(
            rgb_image.resize(
                (registry.image_size, registry.image_size),
                resample=Image.Resampling.BILINEAR,
            ),
            dtype=np.float32,
        )
        overlay = (1.0 - 0.45) * base_rgb + 0.45 * jet_rgb.astype(np.float32)
        overlay_img = Image.fromarray(np.clip(overlay, 0, 255).astype(np.uint8), mode="RGB")

        buffer = BytesIO()
        overlay_img.save(buffer, format="PNG")
        return base64.b64encode(buffer.getvalue()).decode("ascii")
    except Exception as exc:
        logger.warning("Grad-CAM generation failed, continuing with prediction only: %s", exc)
        return None


def classify_confidence_level(confidence_pct: float) -> Literal["high", "medium", "low"]:
    if confidence_pct >= 75.0:
        return "high"
    if confidence_pct >= 55.0:
        return "medium"
    return "low"


def predict_blood_cell(
    contents: bytes,
    filename: str | None,
    content_type: str | None,
    registry: ModelRegistry,
) -> PredictionResponse:
    """Run validation, preprocessing, model inference, and Grad-CAM for one uploaded image."""
    if not registry.loaded or registry.model is None:
        detail = registry.error or "Model belum dimuat."
        raise PredictionError(503, f"Model AI sedang tidak tersedia: {detail}")

    start_time = time.perf_counter()

    rgb_image = validate_and_load_image(contents, filename, content_type)
    batch = preprocess_image(rgb_image, registry.image_size)

    raw_predictions = registry.model.predict(batch, verbose=0)
    probabilities = np.asarray(raw_predictions[0], dtype=np.float64)

    if probabilities.shape[0] != len(registry.class_names):
        raise PredictionError(
            500,
            f"Model output size ({probabilities.shape[0]}) does not match class count ({len(registry.class_names)}).",
        )

    probabilities = np.clip(probabilities, 0.0, 1.0)
    top_indices = np.argsort(probabilities)[::-1][:3]

    top_3 = [
        PredictionItem(
            class_name=registry.class_names[int(idx)],
            probability=round(float(probabilities[int(idx)]), 6),
            percentage=round(float(probabilities[int(idx)] * 100.0), 2),
        )
        for idx in top_indices
    ]

    best = top_3[0]
    top_class_index = int(top_indices[0])
    confidence_level = classify_confidence_level(best.percentage)
    is_ambiguous = len(top_3) >= 2 and (top_3[0].percentage - top_3[1].percentage) < 15.0
    gradcam_base64 = generate_gradcam_base64(batch, rgb_image, registry, top_class_index)

    elapsed = round(time.perf_counter() - start_time, 4)

    return PredictionResponse(
        predicted_class=best.class_name,
        confidence=best.probability,
        confidence_percentage=best.percentage,
        confidence_level=confidence_level,
        is_ambiguous=is_ambiguous,
        gradcam_base64=gradcam_base64,
        top_3_predictions=top_3,
        processing_time=elapsed,
        model_name=registry.model_name,
        input_size=registry.image_size,
        disclaimer=RESEARCH_DISCLAIMER,
    )
