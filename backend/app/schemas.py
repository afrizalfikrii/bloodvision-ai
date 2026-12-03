"""Pydantic schemas for BloodVision API requests and responses."""

from typing import Literal

from pydantic import BaseModel, Field


class RootResponse(BaseModel):
    name: str
    description: str
    version: str
    status: str
    endpoints: list[str]
    disclaimer: str


class HealthResponse(BaseModel):
    status: str = Field(..., description="'healthy' when model is ready, 'degraded' otherwise")
    model_loaded: bool
    model_name: str
    model_file: str
    num_classes: int
    input_size: int
    detail: str | None = None


class ModelEvaluationMetrics(BaseModel):
    model_version: str
    internal_accuracy: float
    internal_weighted_f1: float
    internal_sample_count: int
    internal_dataset: str
    external_accuracy: float
    external_macro_f1: float
    external_sample_count: int
    external_dataset: str
    test_accuracy: float
    test_loss: float | None = None
    macro_f1_score: float
    weighted_f1_score: float
    note: str


class ModelInfoResponse(BaseModel):
    model_name: str
    model_file: str
    model_version: str
    architecture: str
    training_method: str
    pretrained_weights: str
    fine_tuning: str
    input_size: int
    num_classes: int
    preprocessing: str
    normalization_inside_model: str
    classes: list[str]
    evaluation_metrics: ModelEvaluationMetrics
    model_loaded: bool
    disclaimer: str


class PredictionItem(BaseModel):
    class_name: str
    probability: float = Field(..., ge=0.0, le=1.0)
    percentage: float = Field(..., ge=0.0, le=100.0)


class PredictionResponse(BaseModel):
    predicted_class: str
    confidence: float = Field(..., ge=0.0, le=1.0)
    confidence_percentage: float = Field(..., ge=0.0, le=100.0)
    confidence_level: Literal["high", "medium", "low"]
    is_ambiguous: bool
    gradcam_base64: str | None = None
    top_3_predictions: list[PredictionItem]
    processing_time: float = Field(..., description="Inference processing time in seconds")
    model_name: str
    input_size: int
    disclaimer: str
