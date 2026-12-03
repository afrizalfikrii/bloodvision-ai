import { Button } from "@/components/Button";
import { Disclaimer } from "@/components/Disclaimer";
import { Header } from "@/components/Header";
import { Icon } from "@/components/Icon";
import { API_BASE_URL } from "@/config/api";
import type {
  ClassificationRecord,
  HealthResponse,
  ModelInfoResponse,
  PageId,
  WorkspaceSettings,
} from "@/types/bloodvision";
import { formatClassLabel, formatDateTime } from "@/utils/format";

interface DashboardPageProps {
  setPage: (page: PageId) => void;
  openMenu: () => void;
  history: ClassificationRecord[];
  onSelectResult: (record: ClassificationRecord) => void;
  health: HealthResponse | null;
  modelInfo: ModelInfoResponse | null;
  backendReachable: boolean;
  checkingHealth: boolean;
  onRetryConnection: () => void;
  settings: WorkspaceSettings;
}

const DIST_COLORS = ["teal", "navy", "mint", "gray", "light"] as const;

export function DashboardPage({
  setPage,
  openMenu,
  history,
  onSelectResult,
  health,
  modelInfo,
  backendReachable,
  checkingHealth,
  onRetryConnection,
  settings,
}: DashboardPageProps) {
  const recentRecords = history.slice(0, 5);
  const metrics = modelInfo?.evaluation_metrics;

  const classCounts = new Map<string, number>();
  for (const item of history) {
    const label = item.prediction.predicted_class;
    classCounts.set(label, (classCounts.get(label) ?? 0) + 1);
  }
  const sortedClasses = [...classCounts.entries()].sort((a, b) => b[1] - a[1]);
  const topClasses = sortedClasses.slice(0, 4);
  const otherCount = sortedClasses.slice(4).reduce((sum, [, count]) => sum + count, 0);
  const distributionRows: Array<{ label: string; count: number; color: string }> = topClasses.map(
    ([label, count], idx) => ({
      label: formatClassLabel(label),
      count,
      color: DIST_COLORS[idx] ?? "light",
    }),
  );
  if (otherCount > 0) {
    distributionRows.push({ label: "Kelas lainnya", count: otherCount, color: "light" });
  }

  return (
    <>
      <Header
        title="Dasbor"
        subtitle="Ruang kerja klasifikasi citra sel darah tepi berbasis MobileNetV2."
        openMenu={openMenu}
        action={
          <Button icon="plus" onClick={() => setPage("new")}>
            Klasifikasi Baru
          </Button>
        }
      />

      {!checkingHealth && (!backendReachable || !health?.model_loaded) && (
        <div className="connection-banner" role="alert">
          <Icon name="alert" size={17} />
          <div className="connection-copy">
            <strong>
              {!backendReachable ? "Server backend tidak aktif" : "Model AI belum siap"}
            </strong>
            <span>
              {!backendReachable
                ? `Tidak dapat menjangkau ${API_BASE_URL}. Jalankan server FastAPI sebelum melakukan klasifikasi.`
                : health?.detail || "Backend aktif, tetapi model Keras gagal dimuat."}
            </span>
          </div>
          <Button variant="secondary" onClick={onRetryConnection}>
            Coba Lagi
          </Button>
        </div>
      )}

      <section className="metric-strip" aria-label="Ringkasan model dan sesi">
        <div>
          <span>Klasifikasi sesi ini</span>
          <strong className="tabular">{history.length}</strong>
          <small>Sesi browser aktif</small>
        </div>
        <div>
          <span>Kategori didukung</span>
          <strong className="tabular">{modelInfo?.num_classes ?? health?.num_classes ?? 13}</strong>
          <small>Kelas sel darah tepi</small>
        </div>
        <div>
          <span>Model AI</span>
          <strong className="metric-text">{modelInfo?.architecture ?? "MobileNetV2"}</strong>
          <small>Multi-Domain v2.1</small>
        </div>
        <div>
          <span>Akurasi uji eksternal</span>
          <strong className="tabular">
            {metrics?.external_accuracy
              ? `${metrics.external_accuracy.toFixed(2)}%`
              : "95.23%"}
          </strong>
          <small>Blind test lintas-mikroskop</small>
        </div>
      </section>

      <div className="dashboard-grid">
        <section className="activity-section">
          <div className="section-heading">
            <div>
              <h2>Klasifikasi terbaru</h2>
              <p>Prediksi yang dijalankan selama sesi ini.</p>
            </div>
            <Button variant="text" onClick={() => setPage("history")}>
              Lihat riwayat <Icon name="arrow" size={15} />
            </Button>
          </div>

          {recentRecords.length === 0 ? (
            <div className="panel-empty">
              <Icon name="scan" size={22} />
              <h3>Belum ada klasifikasi</h3>
              <p>Unggah citra mikroskopik apusan darah tepi untuk menjalankan inferensi MobileNetV2.</p>
              <Button icon="plus" onClick={() => setPage("new")}>
                Mulai Klasifikasi
              </Button>
            </div>
          ) : (
            <div className="activity-list">
              {recentRecords.map((item) => (
                <button
                  className="activity-row"
                  key={item.id}
                  onClick={() => {
                    onSelectResult(item);
                    setPage("result");
                  }}
                >
                  <img src={item.previewUrl} alt={item.fileName} />
                  <div className="activity-file">
                    <strong>{formatClassLabel(item.prediction.predicted_class)}</strong>
                    <span>{item.fileName}</span>
                  </div>
                  <div className="activity-confidence">
                    <strong className="tabular">
                      {item.prediction.confidence_percentage.toFixed(1)}%
                    </strong>
                    <span>Keyakinan</span>
                  </div>
                  <time>{formatDateTime(item.createdAt, settings.dateFormat)}</time>
                  <Icon name="chevron" size={16} />
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="distribution">
          <div className="section-heading">
            <div>
              <h2>Distribusi sesi</h2>
              <p>
                {history.length === 0
                  ? "Menunggu klasifikasi pertama"
                  : `Dari ${history.length} klasifikasi`}
              </p>
            </div>
          </div>

          {history.length === 0 ? (
            <div className="distribution-empty">
              <p>
                Ringkasan distribusi kelas akan muncul di sini secara otomatis setelah Anda
                menganalisis citra sel darah.
              </p>
              <button className="inline-link" onClick={() => setPage("model")}>
                Lihat metrik model &amp; 13 kelas <Icon name="arrow" size={14} />
              </button>
            </div>
          ) : (
            <>
              <div className="distribution-bar" aria-label="Distribusi hasil klasifikasi">
                {distributionRows.map((row) => (
                  <span
                    key={row.label}
                    style={{ width: `${(row.count / history.length) * 100}%` }}
                  />
                ))}
              </div>
              <div className="distribution-list">
                {distributionRows.map((row) => (
                  <div key={row.label}>
                    <span>
                      <i className={row.color} />
                      {row.label}
                    </span>
                    <strong className="tabular">{row.count}</strong>
                  </div>
                ))}
              </div>
            </>
          )}
          <p className="sample-note">
            Macro F1: {metrics ? metrics.macro_f1_score.toFixed(4) : "0.9224"} · Weighted F1:{" "}
            {metrics ? metrics.weighted_f1_score.toFixed(4) : "0.9521"}
          </p>
        </section>
      </div>

      <Disclaimer compact />
    </>
  );
}
