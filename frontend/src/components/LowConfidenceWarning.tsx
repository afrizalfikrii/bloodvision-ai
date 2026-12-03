import { Icon } from "@/components/Icon";
import type { ConfidenceLevel } from "@/types/bloodvision";

interface LowConfidenceWarningProps {
  confidencePercentage: number;
  confidenceLevel?: ConfidenceLevel;
  isAmbiguous?: boolean;
}

export const LOW_CONFIDENCE_THRESHOLD = 75;

export function LowConfidenceWarning({
  confidencePercentage,
  confidenceLevel,
  isAmbiguous = false,
}: LowConfidenceWarningProps) {
  const isLowOrAmbiguous = confidenceLevel === "low" || isAmbiguous;
  const isBelowThreshold = confidencePercentage < LOW_CONFIDENCE_THRESHOLD;

  if (!isLowOrAmbiguous && !isBelowThreshold) {
    return null;
  }

  return (
    <div className="low-confidence-alert" role="status">
      <Icon name="alert" size={17} />
      <div>
        <strong>
          {isAmbiguous && confidenceLevel === "low"
            ? "Peringatan keyakinan rendah & ambiguitas kelas"
            : isAmbiguous
              ? "Peringatan ambiguitas morfologi (selisih Top-1 & Top-2 < 15%)"
              : confidenceLevel === "low"
                ? "Peringatan keyakinan model rendah (< 55%)"
                : "Peringatan tingkat keyakinan sedang (< 75%)"}
        </strong>
        <span>
          Keyakinan model rendah atau morfologi sel mirip dengan kelas lain (skor{" "}
          <b className="tabular">{confidencePercentage.toFixed(1)}%</b>). Pastikan area crop
          berfokus pada satu sel tunggal dengan margin sel darah merah di sekitarnya.
        </span>
      </div>
    </div>
  );
}
