import { Button } from "@/components/Button";
import { Disclaimer } from "@/components/Disclaimer";
import { Header } from "@/components/Header";
import { API_BASE_URL } from "@/config/api";
import type { HealthResponse, WorkspaceSettings } from "@/types/bloodvision";

interface SettingsPageProps {
  openMenu: () => void;
  settings: WorkspaceSettings;
  onUpdateSettings: (next: WorkspaceSettings) => void;
  historyCount: number;
  onClearHistory: () => void;
  health: HealthResponse | null;
  backendReachable: boolean;
  onTestConnection: () => void;
}

export function SettingsPage({
  openMenu,
  settings,
  onUpdateSettings,
  historyCount,
  onClearHistory,
  health,
  backendReachable,
  onTestConnection,
}: SettingsPageProps) {
  return (
    <>
      <Header
        title="Pengaturan"
        subtitle="Atur preferensi tampilan ruang kerja dan periksa konektivitas API backend."
        openMenu={openMenu}
      />

      <section className="settings-section">
        <div>
          <h2>Preferensi analisis</h2>
          <p>Pengaturan yang diterapkan pada hasil inferensi baru.</p>
        </div>
        <div className="setting-row">
          <div>
            <strong>Simpan hasil secara otomatis</strong>
            <span>Catat klasifikasi yang berhasil ke dalam riwayat sesi.</span>
          </div>
          <button
            type="button"
            className={`toggle ${settings.autoSaveHistory ? "active" : ""}`}
            aria-label="Simpan hasil secara otomatis"
            aria-pressed={settings.autoSaveHistory}
            onClick={() =>
              onUpdateSettings({
                ...settings,
                autoSaveHistory: !settings.autoSaveHistory,
              })
            }
          >
            <span />
          </button>
        </div>
        <div className="setting-row">
          <div>
            <strong>Tampilkan nilai probabilitas</strong>
            <span>Perlihatkan persentase numerik di samping grafik bar prediksi.</span>
          </div>
          <button
            type="button"
            className={`toggle ${settings.showProbabilityValues ? "active" : ""}`}
            aria-label="Tampilkan nilai probabilitas"
            aria-pressed={settings.showProbabilityValues}
            onClick={() =>
              onUpdateSettings({
                ...settings,
                showProbabilityValues: !settings.showProbabilityValues,
              })
            }
          >
            <span />
          </button>
        </div>
      </section>

      <section className="settings-section">
        <div>
          <h2>Ruang kerja &amp; Backend</h2>
          <p>Format tanggal, data sesi, dan status endpoint FastAPI.</p>
        </div>
        <div className="setting-row">
          <div>
            <strong>Format tanggal</strong>
            <span>Digunakan pada stempel waktu di dasbor dan riwayat.</span>
          </div>
          <select
            value={settings.dateFormat}
            onChange={(e) =>
              onUpdateSettings({
                ...settings,
                dateFormat: e.target.value as WorkspaceSettings["dateFormat"],
              })
            }
          >
            <option value="day-month-year">HH Bulan TTTT</option>
            <option value="month-day-year">Bulan HH, TTTT</option>
          </select>
        </div>
        <div className="setting-row">
          <div>
            <strong>URL API Backend</strong>
            <span>
              {API_BASE_URL} ·{" "}
              {backendReachable
                ? health?.model_loaded
                  ? "Terhubung & model siap"
                  : "Terhubung (model bermasalah)"
                : "Tidak terjangkau"}
            </span>
          </div>
          <Button variant="secondary" onClick={onTestConnection}>
            Uji Koneksi
          </Button>
        </div>
        <div className="setting-row">
          <div>
            <strong>Riwayat sesi</strong>
            <span>{historyCount} klasifikasi tersimpan pada sesi browser saat ini.</span>
          </div>
          <Button
            variant="secondary"
            onClick={onClearHistory}
            disabled={historyCount === 0}
          >
            Hapus Riwayat
          </Button>
        </div>
      </section>

      <Disclaimer compact />
    </>
  );
}
