import { useEffect, useState } from "react";
import { Button } from "@/components/Button";
import { Disclaimer } from "@/components/Disclaimer";
import { Header } from "@/components/Header";
import { Icon } from "@/components/Icon";
import { LowConfidenceWarning } from "@/components/LowConfidenceWarning";
import { PredictionBars } from "@/components/PredictionBars";
import { CELL_MORPHOLOGY } from "@/data/cellMorphology";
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
} from "@/utils/format";
import { exportResultToPdf } from "@/utils/pdfReport";

interface ResultPageProps {
  record: ClassificationRecord | null;
  setPage: (page: PageId) => void;
  openMenu: () => void;
  onSaveToHistory: (record: ClassificationRecord) => void;
  onAddToDifferential: (record: ClassificationRecord) => void;
  isInDifferentialSession: boolean;
  settings: WorkspaceSettings;
}

export function ResultPage({
  record,
  setPage,
  openMenu,
  onSaveToHistory,
  onAddToDifferential,
  isInDifferentialSession,
  settings,
}: ResultPageProps) {
  const [showGradCam, setShowGradCam] = useState(false);

  useEffect(() => {
    setShowGradCam(false);
  }, [record?.id]);

  if (!record) {
    return (
      <>
        <Header
          title="Hasil Klasifikasi"
          subtitle="Rincian keluaran model dari proses klasifikasi citra sel darah."
          openMenu={openMenu}
          action={
            <Button icon="plus" onClick={() => setPage("new")}>
              Klasifikasi Baru
            </Button>
          }
        />
        <div className="history-table-wrap">
          <div className="empty-state">
            <Icon name="scan" size={24} />
            <h3>Belum ada hasil klasifikasi yang dipilih</h3>
            <p>
              Jalankan klasifikasi gambar baru atau pilih salah satu catatan dari Riwayat
              Klasifikasi.
            </p>
            <div className="empty-actions">
              <Button icon="plus" onClick={() => setPage("new")}>
                Klasifikasi Baru
              </Button>
              <Button variant="secondary" onClick={() => setPage("history")}>
                Buka Riwayat
              </Button>
            </div>
          </div>
        </div>
        <Disclaimer compact />
      </>
    );
  }

  const gradcamBase64 = record.prediction.gradcam_base64;
  const hasGradCam = Boolean(gradcamBase64);
  const activeImageSrc =
    showGradCam && gradcamBase64
      ? gradcamBase64.startsWith("data:")
        ? gradcamBase64
        : `data:image/png;base64,${gradcamBase64}`
      : record.previewUrl;

  const morphology = CELL_MORPHOLOGY[record.prediction.predicted_class];

  const downloadImage = () => {
    const link = document.createElement("a");
    link.href = activeImageSrc;
    link.download = showGradCam ? `gradcam_${record.fileName}.png` : record.fileName;
    link.click();
  };

  return (
    <>
      <Header
        title="Hasil Klasifikasi"
        subtitle={`Keluaran model untuk ${record.fileName}`}
        openMenu={openMenu}
        action={<span className="result-id tabular">HASIL · {record.id}</span>}
      />

      <div className="result-layout">
        <section className="result-visual">
          <div className="visual-toolbar">
            <span className="visual-mode-label">
              {showGradCam && hasGradCam ? "Overlay Grad-CAM (224 × 224)" : "Citra Sampel Asli"}
            </span>
            {hasGradCam && (
              <button
                type="button"
                className={`gradcam-toggle-btn ${showGradCam ? "active" : ""}`}
                onClick={() => setShowGradCam((prev) => !prev)}
                aria-pressed={showGradCam}
              >
                {showGradCam ? "Tampilkan Citra Asli" : "Tampilkan Fokus AI (Grad-CAM)"}
              </button>
            )}
          </div>

          <div className="image-frame large">
            <img
              src={activeImageSrc}
              alt={
                showGradCam && hasGradCam
                  ? `Overlay Grad-CAM untuk ${record.fileName}`
                  : `Sampel yang dianalisis ${record.fileName}`
              }
            />
          </div>

          {showGradCam && hasGradCam && (
            <div className="gradcam-legend" aria-label="Legenda skala fokus Grad-CAM">
              <span>Fokus rendah</span>
              <div className="gradcam-legend-bar" />
              <span>Fokus tinggi (inti / sitoplasma)</span>
            </div>
          )}

          <div className="image-caption">
            <div>
              <strong>{record.fileName}</strong>
              <span>
                {formatImageFormat(record.fileName, record.mimeType)} ·{" "}
                {formatFileSize(record.fileSizeBytes)}
                {record.imageWidth && record.imageHeight
                  ? ` · ${record.imageWidth} × ${record.imageHeight} px`
                  : ""}
              </span>
            </div>
            <Button variant="text" icon="download" onClick={downloadImage}>
              Unduh Gambar
            </Button>
          </div>
        </section>

        <section className="result-report">
          <div className="result-kicker">
            <span>
              <Icon name="check" size={14} />
            </span>
            Klasifikasi selesai
          </div>

          <p className="eyebrow">Kategori sel hasil prediksi</p>
          <h2>{formatClassLabel(record.prediction.predicted_class)}</h2>

          <div className="report-confidence">
            <div>
              <strong className="tabular">
                {record.prediction.confidence_percentage.toFixed(1)}%
              </strong>
              <span>Tingkat keyakinan model</span>
            </div>
            <p>
              Nilai ini adalah probabilitas statistik dari model AI, bukan kepastian klinis atau
              diagnosis medis.
            </p>
          </div>

          <LowConfidenceWarning
            confidencePercentage={record.prediction.confidence_percentage}
            confidenceLevel={record.prediction.confidence_level}
            isAmbiguous={record.prediction.is_ambiguous}
          />

          <div className="report-section">
            <div className="section-heading">
              <div>
                <h3>3 prediksi teratas</h3>
                <p>Kategori dengan skor tertinggi dari 13 kelas sel darah yang didukung</p>
              </div>
            </div>
            <PredictionBars
              predictions={record.prediction.top_3_predictions}
              detailed
              showValues={settings.showProbabilityValues}
            />
          </div>

          <div className="report-section metadata">
            <h3>Detail inferensi</h3>
            <dl>
              <div>
                <dt>Arsitektur model</dt>
                <dd>{record.prediction.model_name}</dd>
              </div>
              <div>
                <dt>ID kelas model</dt>
                <dd>{record.prediction.predicted_class}</dd>
              </div>
              <div>
                <dt>Ukuran input model</dt>
                <dd className="tabular">
                  {record.prediction.input_size} × {record.prediction.input_size} px
                </dd>
              </div>
              <div>
                <dt>Waktu pemrosesan</dt>
                <dd className="tabular">{record.prediction.processing_time.toFixed(3)} dtk</dd>
              </div>
              <div>
                <dt>Waktu klasifikasi</dt>
                <dd>{formatDateTime(record.createdAt, settings.dateFormat)}</dd>
              </div>
            </dl>
          </div>
        </section>
      </div>

      {morphology && (
        <section className="morphology-card" aria-label="Kartu edukasi morfologi klinis">
          <div className="morphology-header">
            <div>
              <p className="eyebrow">Kartu Edukasi Morfologi Klinis</p>
              <h3>
                {morphology.namaIndonesia}{" "}
                <span className="morphology-en">({morphology.namaInggris})</span>
              </h3>
            </div>
            <span className="morphology-category">{morphology.kategori}</span>
          </div>

          <dl className="morphology-grid">
            <div>
              <dt>Bentuk inti</dt>
              <dd>{morphology.ciriMorfologi.bentukInti}</dd>
            </div>
            <div>
              <dt>Pola kromatin</dt>
              <dd>{morphology.ciriMorfologi.polaKromatin}</dd>
            </div>
            <div>
              <dt>Sitoplasma &amp; granula</dt>
              <dd>{morphology.ciriMorfologi.sitoplasmaGranula}</dd>
            </div>
            <div>
              <dt>Ukuran relatif terhadap eritrosit</dt>
              <dd>{morphology.ciriMorfologi.ukuranRelatif}</dd>
            </div>
          </dl>

          <div className="morphology-note">
            <strong>Catatan edukasi:</strong> {morphology.catatanEdukasi}
          </div>
        </section>
      )}

      <Disclaimer />

      <div className="page-actions">
        <Button onClick={() => setPage("new")} icon="plus">
          Analisis Gambar Lain
        </Button>
        <Button
          variant="secondary"
          icon="download"
          onClick={() => exportResultToPdf(record, settings.dateFormat, showGradCam)}
        >
          Unduh Laporan PDF
        </Button>
        <Button
          variant="secondary"
          onClick={() => onAddToDifferential(record)}
          icon={isInDifferentialSession ? "check" : "plus"}
          disabled={isInDifferentialSession}
        >
          {isInDifferentialSession
            ? "Ada di Sesi Hitung Jenis"
            : "Tambah ke Sesi Hitung Jenis"}
        </Button>
        <Button
          variant="secondary"
          onClick={() => onSaveToHistory(record)}
          icon={record.savedToHistory ? "check" : undefined}
          disabled={record.savedToHistory}
        >
          {record.savedToHistory ? "Tersimpan di Riwayat" : "Simpan ke Riwayat"}
        </Button>
        <Button variant="text" onClick={() => setPage("history")}>
          Kembali ke Riwayat
        </Button>
      </div>
    </>
  );
}
