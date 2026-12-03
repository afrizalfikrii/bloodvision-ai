export type PageId = "overview" | "new" | "result" | "history" | "model" | "settings";

export type IconName =
  | "grid"
  | "scan"
  | "history"
  | "model"
  | "settings"
  | "plus"
  | "upload"
  | "arrow"
  | "search"
  | "chevron"
  | "download"
  | "check"
  | "alert"
  | "menu"
  | "close";

export type ConfidenceLevel = "high" | "medium" | "low";

export interface HealthResponse {
  status: "healthy" | "degraded" | string;
  model_loaded: boolean;
  model_name: string;
  model_file?: string;
  num_classes: number;
  input_size: number;
  detail: string | null;
}

export interface ModelEvaluationMetrics {
  model_version?: string;
  internal_accuracy?: number;
  internal_weighted_f1?: number;
  internal_sample_count?: number;
  internal_dataset?: string;
  external_accuracy?: number;
  external_macro_f1?: number;
  external_sample_count?: number;
  external_dataset?: string;
  test_accuracy: number;
  test_loss: number | null;
  macro_f1_score: number;
  weighted_f1_score: number;
  note: string;
}

export interface ModelInfoResponse {
  model_name: string;
  model_file?: string;
  model_version?: string;
  architecture: string;
  training_method: string;
  pretrained_weights: string;
  fine_tuning: string;
  input_size: number;
  num_classes: number;
  preprocessing: string;
  normalization_inside_model: string;
  classes: string[];
  evaluation_metrics: ModelEvaluationMetrics;
  model_loaded: boolean;
  disclaimer: string;
}

export interface PredictionItem {
  class_name: string;
  probability: number;
  percentage: number;
}

export interface PredictionResponse {
  predicted_class: string;
  confidence: number;
  confidence_percentage: number;
  confidence_level?: ConfidenceLevel;
  is_ambiguous?: boolean;
  gradcam_base64?: string | null;
  top_3_predictions: PredictionItem[];
  processing_time: number;
  model_name: string;
  input_size: number;
  disclaimer: string;
}

export interface ClassificationRecord {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  imageWidth: number | null;
  imageHeight: number | null;
  previewUrl: string;
  createdAt: string;
  savedToHistory: boolean;
  prediction: PredictionResponse;
}

export interface WorkspaceSettings {
  autoSaveHistory: boolean;
  showProbabilityValues: boolean;
  dateFormat: "month-day-year" | "day-month-year";
}
