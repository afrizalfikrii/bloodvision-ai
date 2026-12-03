import { useMemo, useState } from "react";
import { Button } from "@/components/Button";
import { Disclaimer } from "@/components/Disclaimer";
import { Header } from "@/components/Header";
import { Icon } from "@/components/Icon";
import type {
  ClassificationRecord,
  PageId,
  WorkspaceSettings,
} from "@/types/bloodvision";
import {
  formatClassLabel,
  formatDateTime,
  formatImageFormat,
} from "@/utils/format";

interface HistoryPageProps {
  history: ClassificationRecord[];
  differentialSessionIds: string[];
  setPage: (page: PageId) => void;
  openMenu: () => void;
  onSelectResult: (record: ClassificationRecord) => void;
  onToggleDifferentialItem: (recordId: string) => void;
  onAddManyToDifferential: (recordIds: string[]) => void;
  onClearDifferentialSession: () => void;
  onClearHistory: () => void;
  settings: WorkspaceSettings;
}

const PAGE_SIZE = 8;

interface ReferenceRow {
  key: string;
  label: string;
  count: number;
  refMin: number;
  refMax: number;
  refLabel: string;
}

const IMMATURE_OR_ABNORMAL_CLASSES = new Set([
  "blast",
  "myelocyte",
  "metamyelocyte",
  "erythroblast",
]);

const PLATELET_ANOMALY_CLASSES = new Set(["giant_platelet", "platelet_cluster"]);

export function HistoryPage({
  history,
  differentialSessionIds,
  setPage,
  openMenu,
  onSelectResult,
  onToggleDifferentialItem,
  onAddManyToDifferential,
  onClearDifferentialSession,
  onClearHistory,
  settings,
}: HistoryPageProps) {
  const [activeTab, setActiveTab] = useState<"history" | "differential">("history");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Semua kategori");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "confidence">("newest");
  const [currentPage, setCurrentPage] = useState(1);

  const availableCategories = useMemo(
    () => [...new Set(history.map((row) => row.prediction.predicted_class))].sort(),
    [history],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = history.filter((row) => {
      const matchesQuery =
        !query ||
        row.fileName.toLowerCase().includes(query) ||
        row.prediction.predicted_class.toLowerCase().includes(query) ||
        formatClassLabel(row.prediction.predicted_class).toLowerCase().includes(query);
      const matchesCategory =
        category === "Semua kategori" || row.prediction.predicted_class === category;
      return matchesQuery && matchesCategory;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "oldest") {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (sortBy === "confidence") {
        return b.prediction.confidence - a.prediction.confidence;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [history, search, category, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // Differential Count calculations
  const sessionRecords = useMemo(() => {
    const idSet = new Set(differentialSessionIds);
    return history.filter((row) => idSet.has(row.id));
  }, [history, differentialSessionIds]);

  const diffStats = useMemo(() => {
    let neutrophil = 0;
    let lymphocyte = 0;
    let monocyte = 0;
    let eosinophil = 0;
    let basophil = 0;
    let immatureWbc = 0;
    let erythroblast = 0;
    let plateletAnomaly = 0;
    const abnormalDetails: Record<string, number> = {};

    for (const rec of sessionRecords) {
      const cls = rec.prediction.predicted_class;
      if (cls === "segmented_neutrophil" || cls === "band_neutrophil") {
        neutrophil += 1;
      } else if (cls === "lymphocyte" || cls === "reactive_lymphocyte") {
        lymphocyte += 1;
      } else if (cls === "monocyte") {
        monocyte += 1;
      } else if (cls === "eosinophil") {
        eosinophil += 1;
      } else if (cls === "basophil") {
        basophil += 1;
      } else if (cls === "blast" || cls === "myelocyte" || cls === "metamyelocyte") {
        immatureWbc += 1;
        abnormalDetails[cls] = (abnormalDetails[cls] ?? 0) + 1;
      } else if (cls === "erythroblast") {
        erythroblast += 1;
        abnormalDetails[cls] = (abnormalDetails[cls] ?? 0) + 1;
      } else if (PLATELET_ANOMALY_CLASSES.has(cls)) {
        plateletAnomaly += 1;
        abnormalDetails[cls] = (abnormalDetails[cls] ?? 0) + 1;
      }
    }

    const totalWbc = neutrophil + lymphocyte + monocyte + eosinophil + basophil + immatureWbc;

    const rows: ReferenceRow[] = [
      {
        key: "neutrophil",
        label: "Neutrophil (Segmented + Band)",
        count: neutrophil,
        refMin: 50,
        refMax: 70,
        refLabel: "50 – 70%",
      },
      {
        key: "lymphocyte",
        label: "Lymphocyte (Matur + Reactive)",
        count: lymphocyte,
        refMin: 20,
        refMax: 40,
        refLabel: "20 – 40%",
      },
      {
        key: "monocyte",
        label: "Monocyte",
        count: monocyte,
        refMin: 2,
        refMax: 8,
        refLabel: "2 – 8%",
      },
      {
        key: "eosinophil",
        label: "Eosinophil",
        count: eosinophil,
        refMin: 1,
        refMax: 4,
        refLabel: "1 – 4%",
      },
      {
        key: "basophil",
        label: "Basophil",
        count: basophil,
        refMin: 0,
        refMax: 1,
        refLabel: "0 – 1%",
      },
    ];

    return {
      totalSamples: sessionRecords.length,
      totalWbc,
      immatureWbc,
      erythroblast,
      plateletAnomaly,
      abnormalDetails,
      rows,
    };
  }, [sessionRecords]);

  return (
    <>
      <Header
        title="Riwayat Klasifikasi"
        subtitle="Catatan analisis individual dan sesi hitung jenis leukosit (Differential Count)."
        openMenu={openMenu}
        action={
          <Button icon="plus" onClick={() => setPage("new")}>
            Klasifikasi Baru
          </Button>
        }
      />

      <div className="history-tabs" role="tablist" aria-label="Mode tampilan riwayat">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "history"}
          className={`history-tab ${activeTab === "history" ? "active" : ""}`}
          onClick={() => setActiveTab("history")}
        >
          Riwayat Analisis ({history.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "differential"}
          className={`history-tab ${activeTab === "differential"} ${
            activeTab === "differential" ? "active" : ""
          }`}
          onClick={() => setActiveTab("differential")}
        >
          Sesi Differential Count ({sessionRecords.length})
        </button>
      </div>

      {activeTab === "history" ? (
        history.length === 0 ? (
          <section className="history-table-wrap">
            <div className="empty-state">
              <Icon name="history" size={24} />
              <h3>Belum ada klasifikasi yang tercatat</h3>
              <p>
                Gambar yang diunggah diproses di memori tanpa disimpan permanen di server dan
                disimpan secara lokal di browser untuk evaluasi riwayat maupun sesi hitung jenis.
              </p>
              <div className="empty-actions">
                <Button icon="plus" onClick={() => setPage("new")}>
                  Klasifikasi Gambar Pertama
                </Button>
              </div>
            </div>
          </section>
        ) : (
          <>
            <div className="table-tools">
              <label className="search-control">
                <Icon name="search" size={17} />
                <input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Cari berdasarkan nama file atau kelas"
                />
              </label>
              <div className="filters">
                <label>
                  <span>Kategori sel</span>
                  <select
                    value={category}
                    onChange={(e) => {
                      setCategory(e.target.value);
                      setCurrentPage(1);
                    }}
                  >
                    <option value="Semua kategori">Semua kategori</option>
                    {availableCategories.map((cell) => (
                      <option key={cell} value={cell}>
                        {formatClassLabel(cell)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Urutkan</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as "newest" | "oldest" | "confidence")}
                  >
                    <option value="newest">Terbaru</option>
                    <option value="oldest">Terlama</option>
                    <option value="confidence">Keyakinan tertinggi</option>
                  </select>
                </label>
              </div>
            </div>

            <div className="session-toolbar">
              <span>
                Centang baris untuk dimasukkan ke <b>Sesi Differential Count</b> (
                {sessionRecords.length} dipilih).
              </span>
              <div className="session-toolbar-actions">
                <Button
                  variant="secondary"
                  onClick={() => onAddManyToDifferential(filtered.map((item) => item.id))}
                >
                  Pilih Semua Hasil Filter ({filtered.length})
                </Button>
                <Button variant="primary" onClick={() => setActiveTab("differential")}>
                  Buka Hitung Jenis ({sessionRecords.length})
                </Button>
              </div>
            </div>

            <section className="history-table-wrap">
              <table className="history-table">
                <thead>
                  <tr>
                    <th>Sesi</th>
                    <th>Gambar</th>
                    <th>Nama file</th>
                    <th>Kelas prediksi</th>
                    <th>Keyakinan</th>
                    <th>Waktu</th>
                    <th>
                      <span className="sr-only">Aksi</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedRows.map((row) => {
                    const checked = differentialSessionIds.includes(row.id);
                    return (
                      <tr key={row.id}>
                        <td>
                          <input
                            type="checkbox"
                            className="history-checkbox"
                            checked={checked}
                            onChange={() => onToggleDifferentialItem(row.id)}
                            aria-label={`Masukkan ${row.fileName} ke Sesi Differential Count`}
                          />
                        </td>
                        <td>
                          <img src={row.previewUrl} alt={row.fileName} />
                        </td>
                        <td>
                          <strong>{row.fileName}</strong>
                          <small>Gambar {formatImageFormat(row.fileName, row.mimeType)}</small>
                        </td>
                        <td>
                          <span className="class-label">
                            {formatClassLabel(row.prediction.predicted_class)}
                          </span>
                        </td>
                        <td>
                          <strong className="tabular">
                            {row.prediction.confidence_percentage.toFixed(1)}%
                          </strong>
                          {row.prediction.confidence_percentage < 75 && (
                            <span className="confidence-low-badge">Keyakinan &lt; 75%</span>
                          )}
                        </td>
                        <td>
                          <span>{formatDateTime(row.createdAt, settings.dateFormat)}</span>
                          <small className="tabular">
                            {row.prediction.processing_time.toFixed(3)} dtk
                          </small>
                        </td>
                        <td>
                          <button
                            className="view-button"
                            onClick={() => {
                              onSelectResult(row);
                              setPage("result");
                            }}
                          >
                            Lihat detail <Icon name="chevron" size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {filtered.length === 0 && (
                <div className="empty-state">
                  <Icon name="search" size={24} />
                  <h3>Tidak ada klasifikasi yang cocok</h3>
                  <p>Coba ubah kata kunci pencarian atau filter kategori sel.</p>
                </div>
              )}

              <div className="pagination">
                <span>
                  Menampilkan {paginatedRows.length} dari {filtered.length} hasil
                </span>
                <div>
                  <button
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  >
                    Sebelumnya
                  </button>
                  {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      className={pageNum === safePage ? "current" : ""}
                      onClick={() => setCurrentPage(pageNum)}
                    >
                      {pageNum}
                    </button>
                  ))}
                  <button
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Berikutnya
                  </button>
                </div>
              </div>
            </section>

            <div className="page-actions">
              <Button variant="secondary" onClick={onClearHistory}>
                Hapus Semua Riwayat
              </Button>
            </div>
          </>
        )
      ) : (
        <section className="diff-panel">
          {sessionRecords.length === 0 ? (
            <div className="history-table-wrap">
              <div className="empty-state">
                <Icon name="scan" size={24} />
                <h3>Sesi Differential Count masih kosong</h3>
                <p>
                  Pilih beberapa hasil klasifikasi dari tab <b>Riwayat Analisis</b> atau tambahkan
                  langsung melalui tombol <b>Tambah ke Sesi Hitung Jenis</b> di halaman hasil.
                </p>
                <div className="empty-actions">
                  <Button onClick={() => setActiveTab("history")}>Pilih dari Riwayat</Button>
                  <Button variant="secondary" icon="plus" onClick={() => setPage("new")}>
                    Klasifikasi Baru
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="diff-summary-strip">
                <div>
                  <span>Total sampel terpilih</span>
                  <strong className="tabular">{diffStats.totalSamples}</strong>
                  <small>Citra dalam sesi preparat</small>
                </div>
                <div>
                  <span>Total leukosit dihitung</span>
                  <strong className="tabular">{diffStats.totalWbc}</strong>
                  <small>Penyebut hitung jenis WBC</small>
                </div>
                <div>
                  <span>Sel imatur / NRBC</span>
                  <strong className="tabular">
                    {diffStats.immatureWbc + diffStats.erythroblast}
                  </strong>
                  <small>Blast, Myelocyte, Metamyelocyte, Erythroblast</small>
                </div>
                <div>
                  <span>Temuan trombosit</span>
                  <strong className="tabular">{diffStats.plateletAnomaly}</strong>
                  <small>Giant platelet / Platelet cluster</small>
                </div>
              </div>

              {(diffStats.immatureWbc > 0 ||
                diffStats.erythroblast > 0 ||
                diffStats.plateletAnomaly > 0) && (
                <div className="diff-abnormal-alert" role="status">
                  <Icon name="alert" size={18} />
                  <div>
                    <strong>Terdeteksi Sel Imatur atau Temuan Non-Leukosit Matur</strong>
                    <span>
                      Sesi ini memuat{" "}
                      {Object.entries(diffStats.abnormalDetails)
                        .map(([cls, count]) => `${formatClassLabel(cls)} (${count})`)
                        .join(", ")}
                      .{" "}
                      {Object.keys(diffStats.abnormalDetails).some((c) =>
                        IMMATURE_OR_ABNORMAL_CLASSES.has(c),
                      )
                        ? "Kehadiran sel imatur (Blast/Myelocyte/Metamyelocyte) atau Eritroblas (NRBC) pada apusan darah tepi merupakan temuan edukasi penting yang memerlukan verifikasi mikroskopik manual."
                        : "Temuan trombosit tidak dimasukkan ke persentase hitung jenis leukosit."}
                    </span>
                  </div>
                </div>
              )}

              <section className="history-table-wrap">
                <table className="history-table diff-table">
                  <thead>
                    <tr>
                      <th>Kelompok Leukosit</th>
                      <th>Jumlah Sel</th>
                      <th>Persentase Sesi</th>
                      <th>Rujukan Normal Dewasa</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {diffStats.rows.map((row) => {
                      const pct =
                        diffStats.totalWbc > 0 ? (row.count / diffStats.totalWbc) * 100 : 0;
                      const status =
                        diffStats.totalWbc === 0
                          ? "none"
                          : pct < row.refMin
                            ? "low"
                            : pct > row.refMax
                              ? "high"
                              : "normal";
                      const statusLabel =
                        status === "none"
                          ? "—"
                          : status === "low"
                            ? "Rendah"
                            : status === "high"
                              ? "Tinggi"
                              : "Normal";

                      return (
                        <tr key={row.key}>
                          <td>
                            <strong>{row.label}</strong>
                          </td>
                          <td className="tabular">{row.count}</td>
                          <td>
                            <strong className="tabular">{pct.toFixed(1)}%</strong>
                          </td>
                          <td className="tabular">{row.refLabel}</td>
                          <td>
                            <span className={`diff-status diff-${status}`}>{statusLabel}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </section>

              <div className="diff-selected-list">
                <div className="section-heading">
                  <div>
                    <h2>Sampel dalam Sesi Hitung Jenis</h2>
                    <p>Klik hapus untuk mengeluarkan sampel dari perhitungan sesi ini.</p>
                  </div>
                  <Button variant="secondary" onClick={onClearDifferentialSession}>
                    Kosongkan Sesi
                  </Button>
                </div>
                <div className="diff-chips">
                  {sessionRecords.map((rec) => (
                    <div className="diff-chip" key={rec.id}>
                      <img src={rec.previewUrl} alt={rec.fileName} />
                      <div>
                        <strong>{formatClassLabel(rec.prediction.predicted_class)}</strong>
                        <small>{rec.fileName}</small>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleDifferentialItem(rec.id)}
                        aria-label={`Keluarkan ${rec.fileName} dari sesi`}
                      >
                        <Icon name="close" size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </section>
      )}

      <Disclaimer compact />
    </>
  );
}
