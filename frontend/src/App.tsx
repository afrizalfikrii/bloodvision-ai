import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { Sidebar } from "@/components/Sidebar";
import { fetchHealth, fetchModelInfo } from "@/config/api";
import { DashboardPage } from "@/pages/DashboardPage";
import { HistoryPage } from "@/pages/HistoryPage";
import { ModelInfoPage } from "@/pages/ModelInfoPage";
import { NewClassificationPage } from "@/pages/NewClassificationPage";
import { ResultPage } from "@/pages/ResultPage";
import { SettingsPage } from "@/pages/SettingsPage";
import type {
  ClassificationRecord,
  HealthResponse,
  ModelInfoResponse,
  PageId,
  WorkspaceSettings,
} from "@/types/bloodvision";

const HISTORY_STORAGE_KEY = "bloodvision_history_v1";
const LEGACY_SESSION_KEY = "bloodvision_session_history_v1";
const DIFF_SESSION_STORAGE_KEY = "bloodvision_diff_session_v1";
const SETTINGS_STORAGE_KEY = "bloodvision_workspace_settings_v1";

const DEFAULT_SETTINGS: WorkspaceSettings = {
  autoSaveHistory: true,
  showProbabilityValues: true,
  dateFormat: "day-month-year",
};

function loadInitialHistory(): ClassificationRecord[] {
  try {
    const raw =
      localStorage.getItem(HISTORY_STORAGE_KEY) || sessionStorage.getItem(LEGACY_SESSION_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ClassificationRecord[]) : [];
  } catch {
    return [];
  }
}

function loadInitialDiffSession(): string[] {
  try {
    const raw = localStorage.getItem(DIFF_SESSION_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function loadInitialSettings(): WorkspaceSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<WorkspaceSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function persistHistorySafely(records: ClassificationRecord[]): void {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Jika quota localStorage penuh karena gambar base64, pangkas gradcam pada entri lama
    try {
      const compact = records.slice(0, 30).map((item, idx) =>
        idx >= 5 && item.prediction.gradcam_base64
          ? { ...item, prediction: { ...item.prediction, gradcam_base64: null } }
          : item,
      );
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // Abaikan jika penyimpanan lokal tetap penuh
    }
  }
}

export default function App() {
  const [page, setPage] = useState<PageId>("overview");
  const [menuOpen, setMenuOpen] = useState(false);

  const [history, setHistory] = useState<ClassificationRecord[]>(loadInitialHistory);
  const [selectedRecord, setSelectedRecord] = useState<ClassificationRecord | null>(
    () => history[0] ?? null,
  );
  const [differentialSessionIds, setDifferentialSessionIds] =
    useState<string[]>(loadInitialDiffSession);
  const [settings, setSettings] = useState<WorkspaceSettings>(loadInitialSettings);

  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [modelInfo, setModelInfo] = useState<ModelInfoResponse | null>(null);
  const [backendReachable, setBackendReachable] = useState(false);
  const [checkingHealth, setCheckingHealth] = useState(true);

  const loadBackendStatus = useCallback(async () => {
    setCheckingHealth(true);
    try {
      const [healthData, infoData] = await Promise.all([fetchHealth(), fetchModelInfo()]);
      setHealth(healthData);
      setModelInfo(infoData);
      setBackendReachable(true);
    } catch {
      setHealth(null);
      setBackendReachable(false);
    } finally {
      setCheckingHealth(false);
    }
  }, []);

  useEffect(() => {
    void loadBackendStatus();
  }, [loadBackendStatus]);

  useEffect(() => {
    persistHistorySafely(history);
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(DIFF_SESSION_STORAGE_KEY, JSON.stringify(differentialSessionIds));
    } catch {
      // Abaikan kegagalan penyimpanan
    }
  }, [differentialSessionIds]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Abaikan kegagalan penyimpanan
    }
  }, [settings]);

  const handleClassificationComplete = (record: ClassificationRecord) => {
    setSelectedRecord(record);
    if (settings.autoSaveHistory) {
      setHistory((prev) => [record, ...prev]);
    }
  };

  const handleSaveToHistory = (record: ClassificationRecord) => {
    const savedRecord: ClassificationRecord = { ...record, savedToHistory: true };
    setSelectedRecord(savedRecord);
    setHistory((prev) => {
      if (prev.some((item) => item.id === record.id)) {
        return prev.map((item) => (item.id === record.id ? savedRecord : item));
      }
      return [savedRecord, ...prev];
    });
  };

  const handleAddToDifferentialSession = (record: ClassificationRecord) => {
    handleSaveToDifferentialList(record);
  };

  const handleSaveToDifferentialList = (record: ClassificationRecord) => {
    const savedRecord: ClassificationRecord = { ...record, savedToHistory: true };
    setSelectedRecord(savedRecord);
    setHistory((prev) => {
      if (prev.some((item) => item.id === record.id)) {
        return prev;
      }
      return [savedRecord, ...prev];
    });
    setDifferentialSessionIds((prev) => (prev.includes(record.id) ? prev : [...prev, record.id]));
  };

  const handleToggleDifferentialItem = (recordId: string) => {
    setDifferentialSessionIds((prev) =>
      prev.includes(recordId) ? prev.filter((id) => id !== recordId) : [...prev, recordId],
    );
  };

  const handleAddManyToDifferentialSession = (recordIds: string[]) => {
    setDifferentialSessionIds((prev) => {
      const merged = new Set(prev);
      for (const id of recordIds) {
        merged.add(id);
      }
      return [...merged];
    });
  };

  const handleClearDifferentialSession = () => {
    setDifferentialSessionIds([]);
  };

  const handleClearHistory = () => {
    setHistory([]);
    setSelectedRecord(null);
    setDifferentialSessionIds([]);
    localStorage.removeItem(HISTORY_STORAGE_KEY);
    localStorage.removeItem(DIFF_SESSION_STORAGE_KEY);
    sessionStorage.removeItem(LEGACY_SESSION_KEY);
  };

  const openMenu = () => setMenuOpen(true);

  let content;
  if (page === "overview") {
    content = (
      <DashboardPage
        setPage={setPage}
        openMenu={openMenu}
        history={history}
        onSelectResult={setSelectedRecord}
        health={health}
        modelInfo={modelInfo}
        backendReachable={backendReachable}
        checkingHealth={checkingHealth}
        onRetryConnection={() => void loadBackendStatus()}
        settings={settings}
      />
    );
  } else if (page === "new") {
    content = (
      <NewClassificationPage
        setPage={setPage}
        openMenu={openMenu}
        onClassificationComplete={handleClassificationComplete}
        settings={settings}
      />
    );
  } else if (page === "result") {
    content = (
      <ResultPage
        record={selectedRecord}
        setPage={setPage}
        openMenu={openMenu}
        onSaveToHistory={handleSaveToHistory}
        onAddToDifferential={handleAddToDifferentialSession}
        isInDifferentialSession={
          selectedRecord ? differentialSessionIds.includes(selectedRecord.id) : false
        }
        settings={settings}
      />
    );
  } else if (page === "history") {
    content = (
      <HistoryPage
        history={history}
        differentialSessionIds={differentialSessionIds}
        setPage={setPage}
        openMenu={openMenu}
        onSelectResult={setSelectedRecord}
        onToggleDifferentialItem={handleToggleDifferentialItem}
        onAddManyToDifferential={handleAddManyToDifferentialSession}
        onClearDifferentialSession={handleClearDifferentialSession}
        onClearHistory={handleClearHistory}
        settings={settings}
      />
    );
  } else if (page === "model") {
    content = (
      <ModelInfoPage
        openMenu={openMenu}
        modelInfo={modelInfo}
        backendReachable={backendReachable}
        onRefresh={() => void loadBackendStatus()}
      />
    );
  } else {
    content = (
      <SettingsPage
        openMenu={openMenu}
        settings={settings}
        onUpdateSettings={setSettings}
        historyCount={history.length}
        onClearHistory={handleClearHistory}
        health={health}
        backendReachable={backendReachable}
        onTestConnection={() => void loadBackendStatus()}
      />
    );
  }

  return (
    <div className="app-shell">
      <Sidebar
        page={page}
        setPage={setPage}
        open={menuOpen}
        close={() => setMenuOpen(false)}
        health={health}
        backendReachable={backendReachable}
        checkingHealth={checkingHealth}
      />
      <main className="main-content">
        <div className="mobile-topbar">
          <button onClick={openMenu} aria-label="Buka menu navigasi">
            <Icon name="menu" />
          </button>
          <div className="brand compact">
            <div className="brand-mark">
              <span />
              <span />
              <span />
            </div>
            <span>BloodVision</span>
          </div>
        </div>
        <div className="content-wrap">{content}</div>
      </main>
    </div>
  );
}
