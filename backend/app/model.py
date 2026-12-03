"""Model loading and configuration registry for BloodVision."""

from __future__ import annotations

import json
import logging
import os
from pathlib import Path
from typing import Any

logger = logging.getLogger("bloodvision.model")

PROJECT_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_MODEL_DIR = PROJECT_ROOT / "ai-model"

RESEARCH_DISCLAIMER = (
    "Khusus prototipe penelitian dan edukasi. Hasil klasifikasi yang dihasilkan model ini "
    "bukan merupakan diagnosis medis dan tidak boleh digunakan untuk pengambilan keputusan klinis."
)


class ModelRegistry:
    """Manages loading and holding the trained MobileNetV2 model and metadata."""

    def __init__(self, model_dir: Path | None = None) -> None:
        env_dir = os.getenv("BLOODVISION_MODEL_DIR")
        if model_dir is not None:
            self.model_dir = model_dir
        elif env_dir:
            candidate = Path(env_dir)
            self.model_dir = candidate if candidate.is_absolute() else (PROJECT_ROOT / candidate)
        else:
            self.model_dir = DEFAULT_MODEL_DIR

        self.model: Any = None
        self.class_names: list[str] = []
        self.config: dict[str, Any] = {}
        self.loaded: bool = False
        self.error: str | None = None

    @property
    def model_path(self) -> Path:
        env_file = os.getenv("BLOODVISION_MODEL_FILE")
        if env_file:
            candidate = Path(env_file)
            return candidate if candidate.is_absolute() else (self.model_dir / candidate)

        configured_file = self.config.get("model_file")
        if isinstance(configured_file, str) and configured_file.strip():
            return self.model_dir / configured_file.strip()

        preferred_names = (
            "bloodvision_mobilenetv2_v2_1_balanced.keras",
            "bloodvision_mobilenetv2_v2_multidomain.keras",
            "bloodvision_mobilenetv2.keras",
        )
        for name in preferred_names:
            candidate = self.model_dir / name
            if candidate.is_file():
                return candidate

        keras_files = sorted(self.model_dir.glob("*.keras"))
        if len(keras_files) == 1:
            return keras_files[0]

        return self.model_dir / "bloodvision_mobilenetv2_v2_1_balanced.keras"

    @property
    def class_names_path(self) -> Path:
        return self.model_dir / "class_names.json"

    @property
    def config_path(self) -> Path:
        return self.model_dir / "config.json"

    @property
    def image_size(self) -> int:
        return int(self.config.get("image_size", 224))

    @property
    def num_classes(self) -> int:
        return int(self.config.get("num_classes", len(self.class_names) or 13))

    @property
    def model_name(self) -> str:
        return str(self.config.get("model", "MobileNetV2"))

    def load(self) -> None:
        """Load config, class names, and the Keras model once at startup."""
        self.loaded = False
        self.error = None
        self.model = None

        try:
            if not self.config_path.is_file():
                raise FileNotFoundError(f"Model config file not found: {self.config_path}")
            if not self.class_names_path.is_file():
                raise FileNotFoundError(f"Class names file not found: {self.class_names_path}")

            with self.config_path.open("r", encoding="utf-8") as f:
                loaded_config = json.load(f)
            if not isinstance(loaded_config, dict):
                raise ValueError("config.json must contain a JSON object.")
            self.config = loaded_config

            if not self.model_path.is_file():
                raise FileNotFoundError(f"Keras model file not found: {self.model_path}")

            with self.class_names_path.open("r", encoding="utf-8") as f:
                loaded_classes = json.load(f)
            if not isinstance(loaded_classes, list) or not all(
                isinstance(item, str) for item in loaded_classes
            ):
                raise ValueError("class_names.json must contain a JSON array of strings.")
            if not loaded_classes:
                raise ValueError("class_names.json cannot be empty.")
            self.class_names = loaded_classes

            configured_classes = self.config.get("num_classes")
            if configured_classes is not None and int(configured_classes) != len(self.class_names):
                raise ValueError(
                    f"num_classes ({configured_classes}) does not match "
                    f"class_names.json length ({len(self.class_names)})."
                )

            import tensorflow as tf

            self.model = tf.keras.models.load_model(str(self.model_path), compile=False)
            self.loaded = True
            logger.info(
                "Loaded %s from %s (%d classes, input %dx%d)",
                self.model_name,
                self.model_path,
                len(self.class_names),
                self.image_size,
                self.image_size,
            )
        except Exception as exc:
            self.loaded = False
            self.model = None
            self.error = str(exc)
            logger.exception("Failed to load BloodVision model artifacts: %s", exc)


model_registry = ModelRegistry()
