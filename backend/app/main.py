"""FastAPI entry point for the BloodVision inference backend."""

from __future__ import annotations

from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.model import RESEARCH_DISCLAIMER, model_registry
from app.schemas import (
    HealthResponse,
    ModelEvaluationMetrics,
    ModelInfoResponse,
    PredictionResponse,
    RootResponse,
)
from app.services.prediction_service import PredictionError, predict_blood_cell

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Load the Keras model and metadata once when the application starts."""
    model_registry.load()
    yield


app = FastAPI(
    title="BloodVision API",
    description=(
        "Peripheral blood cell image classification API powered by BloodVision MobileNetV2 Multi-Domain (v2.1). "
        "Intended strictly for research and educational use."
    ),
    version="2.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8443",
        "http://127.0.0.1:8443",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_origin_regex=r"^http://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


@app.exception_handler(PredictionError)
async def prediction_error_handler(_request, exc: PredictionError) -> JSONResponse:
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.message})


@app.get("/", response_model=RootResponse, tags=["General"])
def read_root() -> RootResponse:
    """Return brief API summary and available endpoints."""
    return RootResponse(
        name="BloodVision API",
        description="Peripheral blood cell classification backend using MobileNetV2 Multi-Domain (v2.1).",
        version="2.1.0",
        status="ready" if model_registry.loaded else "degraded",
        endpoints=["/", "/health", "/model-info", "/predict"],
        disclaimer=RESEARCH_DISCLAIMER,
    )


@app.get("/health", response_model=HealthResponse, tags=["Health"])
def health_check() -> HealthResponse:
    """Report backend and AI model readiness."""
    return HealthResponse(
        status="healthy" if model_registry.loaded else "degraded",
        model_loaded=model_registry.loaded,
        model_name=model_registry.model_name,
        model_file=model_registry.model_path.name,
        num_classes=model_registry.num_classes,
        input_size=model_registry.image_size,
        detail=model_registry.error,
    )


@app.get("/model-info", response_model=ModelInfoResponse, tags=["Model"])
def get_model_info() -> ModelInfoResponse:
    """Return model architecture, configuration, evaluation summary, and supported classes."""
    return ModelInfoResponse(
        model_name="BloodVision MobileNetV2 Multi-Domain",
        model_file=model_registry.model_path.name,
        model_version="v2.1",
        architecture="MobileNetV2",
        training_method="Multi-Domain Transfer Learning (KU-Optofil, Raabin-WBC, Barcelona-PBC)",
        pretrained_weights="ImageNet",
        fine_tuning="Patient-Level Split, Domain Randomization & Controlled Class Weighting",
        input_size=model_registry.image_size,
        num_classes=model_registry.num_classes,
        preprocessing=str(model_registry.config.get("preprocessing", "resize_224_then_divide_255")),
        normalization_inside_model=str(
            model_registry.config.get("normalization_inside_model", "scale_2_offset_minus_1")
        ),
        classes=model_registry.class_names,
        evaluation_metrics=ModelEvaluationMetrics(
            model_version="v2.1",
            internal_accuracy=94.59,
            internal_weighted_f1=0.9521,
            internal_sample_count=5765,
            internal_dataset="KU-Optofil",
            external_accuracy=95.23,
            external_macro_f1=0.9224,
            external_sample_count=4339,
            external_dataset="Raabin-WBC TestA (Blind Test)",
            test_accuracy=94.59,
            test_loss=None,
            macro_f1_score=0.9224,
            weighted_f1_score=0.9521,
            note=(
                "Evaluasi Model v2.1 menunjukkan generalisasi lintas-mikroskop yang kuat: "
                "akurasi internal 94,59% (Weighted F1: 0,9521 pada 5.765 citra uji KU-Optofil) "
                "dan akurasi eksternal 95,23% (Macro F1: 0,9224 pada 4.339 citra blind test "
                "Raabin-WBC TestA). Performa tetap dapat bervariasi tergantung kualitas crop dan "
                "kondisi pencahayaan preparat."
            ),
        ),
        model_loaded=model_registry.loaded,
        disclaimer=RESEARCH_DISCLAIMER,
    )


@app.post("/predict", response_model=PredictionResponse, tags=["Inference"])
async def predict_image(file: UploadFile = File(...)) -> PredictionResponse:
    """Classify a single uploaded blood cell image with Grad-CAM explainability."""
    contents = await file.read()
    return predict_blood_cell(
        contents=contents,
        filename=file.filename,
        content_type=file.content_type,
        registry=model_registry,
    )
