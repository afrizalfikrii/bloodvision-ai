import { Icon } from "@/components/Icon";
import type { HealthResponse, IconName, PageId } from "@/types/bloodvision";

const navItems: { id: PageId; label: string; icon: IconName }[] = [
  { id: "overview", label: "Dasbor", icon: "grid" },
  { id: "new", label: "Klasifikasi Baru", icon: "scan" },
  { id: "result", label: "Hasil Klasifikasi", icon: "check" },
  { id: "history", label: "Riwayat Klasifikasi", icon: "history" },
  { id: "model", label: "Informasi Model", icon: "model" },
  { id: "settings", label: "Pengaturan", icon: "settings" },
];

interface SidebarProps {
  page: PageId;
  setPage: (page: PageId) => void;
  open: boolean;
  close: () => void;
  health: HealthResponse | null;
  backendReachable: boolean;
  checkingHealth: boolean;
}

export function Sidebar({
  page,
  setPage,
  open,
  close,
  health,
  backendReachable,
  checkingHealth,
}: SidebarProps) {
  const statusLabel = checkingHealth
    ? "Memeriksa"
    : backendReachable && health?.model_loaded
      ? "Siap"
      : backendReachable
        ? "Terganggu"
        : "Offline";

  const statusClass =
    checkingHealth ? "checking" : backendReachable && health?.model_loaded ? "ready" : "offline";

  return (
    <>
      {open && <button className="sidebar-scrim" onClick={close} aria-label="Tutup navigasi" />}
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">
            <span />
            <span />
            <span />
          </div>
          <span>BloodVision</span>
          <button className="mobile-close" onClick={close} aria-label="Tutup navigasi">
            <Icon name="close" />
          </button>
        </div>
        <nav className="nav-list" aria-label="Navigasi utama">
          <p className="nav-label">Menu Utama</p>
          {navItems.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${page === item.id ? "active" : ""}`}
              onClick={() => {
                setPage(item.id);
                close();
              }}
            >
              <Icon name={item.icon} size={17} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="model-status">
          <div>
            <span>Model</span>
            <strong>{health?.model_name || "MobileNetV2"}</strong>
          </div>
          <div>
            <span>Backend</span>
            <strong className={statusClass}>
              <i /> {statusLabel}
            </strong>
          </div>
          <div>
            <span>Ukuran Input</span>
            <strong className="tabular">
              {health?.input_size || 224} × {health?.input_size || 224}
            </strong>
          </div>
        </div>
      </aside>
    </>
  );
}
