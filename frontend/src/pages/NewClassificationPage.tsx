import { type ChangeEvent, type DragEvent, useRef, useState } from "react";
import { Button } from "@/components/Button";
import { Disclaimer } from "@/components/Disclaimer";
import { Header } from "@/components/Header";
import { Icon } from "@/components/Icon";
import {
  type CropRect,
  exportCroppedFile,
  getDefaultSquareCrop,
  ImageCropper,
} from "@/components/ImageCropper";
import { LowConfidenceWarning } from "@/components/LowConfidenceWarning";
import { PredictionBars } from "@/components/PredictionBars";
import { ApiError, classifyBloodCellImage } from "@/config/api";
import type {
  ClassificationRecord,
  PageId,
  WorkspaceSettings,
} from "@/types/bloodvision";
import {
  formatClassLabel,
  formatDateTime,
  formatFileSize,
  formatImageFormat,
  readFileAsDataUrl,
  readImageDimensions,
  validateImageFile,
} from "@/utils/format";

interface SamplePreset {
  id: string;
  label: string;
  subtitle: string;
  path: string;
  fileName: string;
}

const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: "eosinophil",
    label: "Eosinophil",
    subtitle: "Nukleus bilobus dengan granula oranye-merah",
    path: "/assets/sample-eosinophil.jpg",
    fileName: "contoh_eosinophil.jpg",
  },
  {
    id: "monocyte",
    label: "Monocyte",
    subtitle: "Nukleus berbentuk ginjal dengan sitoplasma luas",
    path: "/assets/sample-monocyte.jpg",
    fileName: "contoh_monocyte.jpg",
  },
  {
    id: "wide_smear",
    label: "Apusan Darah (Uji Crop)",
    subtitle: "Gunakan kotak crop untuk memfokuskan sel di tengah",
    path: "/assets/blood-smear.png",
    fileName: "contoh_apusan_darah.png",
  },
];

interface NewClassificationPageProps {
  setPage: (page: PageId) => void;
  openMenu: () => void;
  onClassificationComplete: (record: ClassificationRecord) => void;
  settings: WorkspaceSettings;
}

export function NewClassificationPage({
  setPage,
  openMenu,
  onClassificationComplete,
  settings,
}: NewClassificationPageProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  const [crop, setCrop] = useState<CropRect | null>(null);
  const [lockSquare, setLockSquare] = useState(true);
  const [status, setStatus] = useState<"idle" | "analyzing" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [latestRecord, setLatestRecord] = useState<ClassificationRecord | null>(null);
  const [loadingPresetId, setLoadingPresetId] = useState<string | null>(null);

  const resetSelection = () => {
    setSelectedFile(null);
    setPreviewUrl("");
    setDimensions(null);
    setCrop(null);
    setLockSquare(true);
    setStatus("idle");
    setErrorMessage(null);
    setLatestRecord(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const acceptFile = async (file?: File) => {
    if (!file) return;
    const validationError = validateImageFile(file);
    if (validationError) {
      setSelectedFile(null);
      setPreviewUrl("");
      setDimensions(null);
      setCrop(null);
      setStatus("error");
      setErrorMessage(validationError);
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      const dims = await readImageDimensions(dataUrl);
      if (!dims) {
        setStatus("error");
        setErrorMessage("Gambar tidak dapat didekode. Silakan pilih file JPG atau PNG yang valid.");
        return;
      }
      setSelectedFile(file);
      setPreviewUrl(dataUrl);
      setDimensions(dims);
      setCrop(getDefaultSquareCrop(dims.width, dims.height));
      setLockSquare(true);
      setStatus("idle");
      setErrorMessage(null);
      setLatestRecord(null);
    } catch {
      setStatus("error");
      setErrorMessage("Gagal memuat pratinjau gambar dari perangkat Anda.");
    }
  };

  const onFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    void acceptFile(event.target.files?.[0]);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    void acceptFile(event.dataTransfer.files?.[0]);
  };

  const loadPreset = async (preset: SamplePreset) => {
    setLoadingPresetId(preset.id);
    setErrorMessage(null);
    try {
      const response = await fetch(preset.path);
      if (!response.ok) {
        throw new Error("Contoh gambar tidak dapat dimuat.");
      }
      const blob = await response.blob();
      const sampleFile = new File([blob], preset.fileName, {
        type: blob.type || "image/png",
      });
      await acceptFile(sampleFile);
    } catch {
      setStatus("error");
      setErrorMessage(`Gagal memuat contoh gambar ${preset.label}.`);
    } finally {
      setLoadingPresetId(null);
    }
  };

  const analyzeImage = async () => {
    if (!selectedFile || !previewUrl || !dimensions || status === "analyzing") return;
    setStatus("analyzing");
    setErrorMessage(null);

    try {
      const activeCrop = crop ?? getDefaultSquareCrop(dimensions.width, dimensions.height);
      const needsCrop =
        activeCrop.x !== 0 ||
        activeCrop.y !== 0 ||
        activeCrop.width !== dimensions.width ||
        activeCrop.height !== dimensions.height;

      let fileToUpload = selectedFile;
      let analyzedPreviewUrl = previewUrl;
      let analyzedWidth = dimensions.width;
      let analyzedHeight = dimensions.height;

      if (needsCrop) {
        const exported = await exportCroppedFile(
          previewUrl,
          activeCrop,
          selectedFile.name,
          selectedFile.type,
        );
        fileToUpload = exported.file;
        analyzedPreviewUrl = exported.dataUrl;
        analyzedWidth = activeCrop.width;
        analyzedHeight = activeCrop.height;
      }

      const prediction = await classifyBloodCellImage(fileToUpload);
      const record: ClassificationRecord = {
        id: `BV-${Date.now().toString(36).toUpperCase()}`,
        fileName: selectedFile.name,
        fileSizeBytes: fileToUpload.size,
        mimeType: fileToUpload.type || "image/png",
        imageWidth: analyzedWidth,
        imageHeight: analyzedHeight,
        previewUrl: analyzedPreviewUrl,
        createdAt: new Date().toISOString(),
        savedToHistory: settings.autoSaveHistory,
        prediction,
      };
      setLatestRecord(record);
      setStatus("success");
      onClassificationComplete(record);
    } catch (err) {
      setStatus("error");
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("Terjadi kesalahan tak terduga saat menghubungi API BloodVision.");
      }
    }
  };

  const activeStep = status === "success" ? 3 : selectedFile ? 2 : 1;

  return (
    <>
      <Header
        title="Klasifikasi Baru"
        subtitle="Unggah citra mikroskopik sel darah tepi, sesuaikan crop area sel, lalu jalankan inferensi MobileNetV2."
        openMenu={openMenu}
      />

      <div className="workflow-label">
        <span className={activeStep >= 1 ? "active" : ""}>
          1 <b>Gambar</b>
        </span>
        <i />
        <span className={activeStep >= 2 ? "active" : ""}>
          2 <b>Crop &amp; Analisis</b>
        </span>
        <i />
        <span className={activeStep >= 3 ? "active" : ""}>
          3 <b>Hasil</b>
        </span>
      </div>

      {!selectedFile ? (
        <section className="upload-workspace">
          <div
            className={`upload-zone ${dragging ? "dragging" : ""} ${status === "error" ? "invalid" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
          >
            <div className="upload-icon">
              <Icon name="upload" size={25} />
            </div>
            <h2>Unggah citra sel darah</h2>
            <p>Seret dan lepaskan gambar mikroskopik ke area ini, atau pilih dari perangkat Anda.</p>
            <div className="empty-actions">
              <Button variant="secondary" onClick={() => inputRef.current?.click()}>
                Pilih File
              </Button>
              <Button
                variant="primary"
                onClick={() => void loadPreset(SAMPLE_PRESETS[0])}
                disabled={loadingPresetId !== null}
              >
                {loadingPresetId === SAMPLE_PRESETS[0].id
                  ? "Memuat Contoh…"
                  : "Coba Contoh Gambar"}
              </Button>
            </div>
            <input
              ref={inputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.bmp,image/jpeg,image/png,image/webp,image/bmp"
              onChange={onFileInputChange}
              hidden
            />
            <small>JPG, JPEG, PNG, WEBP atau BMP · Maksimal 10 MB</small>
          </div>

          {status === "error" && errorMessage && (
            <div className="file-error" role="alert">
              <Icon name="alert" size={17} />
              <span>
                <strong>Kesalahan unggah:</strong> {errorMessage}
              </span>
            </div>
          )}

          <div className="sample-presets">
            <div className="sample-presets-head">
              <strong>Coba Contoh Gambar (Preset Terverifikasi)</strong>
              <span>Pilih contoh citra mikroskopik untuk melihat performa optimal model secara langsung.</span>
            </div>
            <div className="preset-grid">
              {SAMPLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="preset-card"
                  onClick={() => void loadPreset(preset)}
                  disabled={loadingPresetId !== null}
                >
                  <img src={preset.path} alt={preset.label} />
                  <div>
                    <strong>
                      {loadingPresetId === preset.id ? "Memuat…" : preset.label}
                    </strong>
                    <small>{preset.subtitle}</small>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      ) : status === "success" && latestRecord ? (
        <section className="analysis-success">
          <div className="result-image-pane">
            <div className="pane-label">
              <span>Area gambar yang dianalisis</span>
              <button type="button" onClick={resetSelection}>
                Analisis gambar lain
              </button>
            </div>
            <div className="image-frame">
              <img src={latestRecord.previewUrl} alt={latestRecord.fileName} />
            </div>
            <p>
              <span>{latestRecord.fileName}</span>
              <span>
                {latestRecord.imageWidth && latestRecord.imageHeight
                  ? `${latestRecord.imageWidth} × ${latestRecord.imageHeight} px · `
                  : ""}
                Diproses ke {latestRecord.prediction.input_size} ×{" "}
                {latestRecord.prediction.input_size}
              </span>
            </p>
          </div>

          <div className="quick-result">
            <div className="result-kicker">
              <span>
                <Icon name="check" size={14} />
              </span>
              Inferensi selesai
            </div>
            <p className="eyebrow">Kelas sel hasil prediksi</p>
            <h2>{formatClassLabel(latestRecord.prediction.predicted_class)}</h2>
            <div className="confidence-display">
              <strong className="tabular">
                {latestRecord.prediction.confidence_percentage.toFixed(1)}%
              </strong>
              <span>Tingkat keyakinan model (bukan diagnosis klinis)</span>
            </div>

            <LowConfidenceWarning
              confidencePercentage={latestRecord.prediction.confidence_percentage}
              confidenceLevel={latestRecord.prediction.confidence_level}
              isAmbiguous={latestRecord.prediction.is_ambiguous}
            />

            <div className="result-rule" />
            <h3>3 prediksi teratas</h3>
            <PredictionBars
              predictions={latestRecord.prediction.top_3_predictions}
              showValues={settings.showProbabilityValues}
            />
            <dl className="result-meta">
              <div>
                <dt>Model</dt>
                <dd>{latestRecord.prediction.model_name}</dd>
              </div>
              <div>
                <dt>Waktu proses</dt>
                <dd className="tabular">{latestRecord.prediction.processing_time.toFixed(3)} dtk</dd>
              </div>
              <div>
                <dt>Waktu klasifikasi</dt>
                <dd>{formatDateTime(latestRecord.createdAt, settings.dateFormat)}</dd>
              </div>
            </dl>
            <Button onClick={() => setPage("result")}>
              Lihat hasil lengkap <Icon name="arrow" size={15} />
            </Button>
          </div>
        </section>
      ) : (
        <section className="selected-workspace">
          <div className="selected-preview">
            {dimensions && crop ? (
              <ImageCropper
                imageSrc={previewUrl}
                naturalWidth={dimensions.width}
                naturalHeight={dimensions.height}
                crop={crop}
                onChange={setCrop}
                lockSquare={lockSquare}
                onToggleLockSquare={setLockSquare}
                disabled={status === "analyzing"}
              />
            ) : (
              <div className="image-frame">
                <img src={previewUrl} alt="Pratinjau citra sel darah terpilih" />
              </div>
            )}
          </div>
          <div className="selected-details">
            <p className="eyebrow">Crop interaktif &amp; prapemrosesan</p>
            <h2>{selectedFile.name}</h2>
            <dl>
              <div>
                <dt>Format</dt>
                <dd>{formatImageFormat(selectedFile.name, selectedFile.type)}</dd>
              </div>
              <div>
                <dt>Ukuran file asli</dt>
                <dd className="tabular">{formatFileSize(selectedFile.size)}</dd>
              </div>
              {dimensions && (
                <div>
                  <dt>Dimensi asli</dt>
                  <dd className="tabular">
                    {dimensions.width} × {dimensions.height} px
                  </dd>
                </div>
              )}
              {crop && (
                <div>
                  <dt>Area crop aktif</dt>
                  <dd className="tabular">
                    {crop.width} × {crop.height} px
                  </dd>
                </div>
              )}
              <div>
                <dt>Input model</dt>
                <dd className="tabular">224 × 224 px · RGB</dd>
              </div>
            </dl>

            <div className="selected-actions">
              <Button
                onClick={analyzeImage}
                icon="scan"
                disabled={status === "analyzing"}
              >
                {status === "analyzing" ? "Mengklasifikasi…" : "Jalankan Klasifikasi"}
              </Button>
              <Button
                variant="secondary"
                onClick={() => inputRef.current?.click()}
                disabled={status === "analyzing"}
              >
                Ganti Gambar
              </Button>
              <Button
                variant="text"
                onClick={resetSelection}
                disabled={status === "analyzing"}
              >
                Hapus
              </Button>
            </div>
            <input
              ref={inputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.bmp,image/jpeg,image/png,image/webp,image/bmp"
              onChange={onFileInputChange}
              hidden
            />

            {status === "analyzing" && (
              <div className="analyzing" role="status" aria-live="polite">
                <span />
                <div>
                  <strong>Memotong area &amp; menjalankan inferensi MobileNetV2</strong>
                  <small>Mengubah ukuran area crop ke 224 × 224 RGB dan mengevaluasi 13 kelas…</small>
                </div>
              </div>
            )}

            {status === "error" && errorMessage && (
              <div className="api-error-box" role="alert">
                <Icon name="alert" size={16} />
                <div>
                  <strong>Klasifikasi gagal</strong>
                  <span>{errorMessage}</span>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      <Disclaimer compact />
    </>
  );
}
