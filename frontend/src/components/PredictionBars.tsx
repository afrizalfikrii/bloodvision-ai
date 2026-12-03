import type { PredictionItem } from "@/types/bloodvision";
import { formatClassLabel } from "@/utils/format";

interface PredictionBarsProps {
  predictions: PredictionItem[];
  detailed?: boolean;
  showValues?: boolean;
}

export function PredictionBars({
  predictions,
  detailed = false,
  showValues = true,
}: PredictionBarsProps) {
  return (
    <div className={`prediction-bars ${detailed ? "detailed" : ""}`}>
      {predictions.map((prediction, index) => (
        <div className="prediction-row" key={prediction.class_name}>
          <div className="prediction-label">
            <span>
              {detailed && <em className="tabular">{index + 1}</em>}
              {formatClassLabel(prediction.class_name)}
            </span>
            {showValues && <strong className="tabular">{prediction.percentage.toFixed(1)}%</strong>}
          </div>
          <div className="bar-track" aria-label={`${prediction.class_name} ${prediction.percentage.toFixed(1)}%`}>
            <span style={{ width: `${Math.min(100, Math.max(0, prediction.percentage))}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}
