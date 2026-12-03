# BloodVision Frontend (React + TypeScript + Vite)

Antarmuka web BloodVision berbasis React, TypeScript, Vite, dan Tailwind CSS v4 yang terintegrasi dengan backend FastAPI (`http://127.0.0.1:8000`).

## Struktur Direktori

- `src/config/api.ts` — Konfigurasi terpusat `API_BASE_URL` dan REST client bertipe TypeScript
- `src/data/cellMorphology.ts` — Referensi morfologi klinis terstruktur untuk seluruh 13 kelas sel darah
- `src/types/bloodvision.ts` — Tipe TypeScript untuk response API, riwayat, dan pengaturan
- `src/utils/format.ts` — Validasi unggah citra, format tanggal, dan helper nama kelas
- `src/utils/pdfReport.ts` — Generator laporan PDF (*BloodVision Laboratory Report*) menggunakan `jsPDF`
- `src/components/` — Komponen UI modular (`ImageCropper`, `LowConfidenceWarning`, `PredictionBars`, `Sidebar`, `Header`, `Button`, `Disclaimer`, `Icon`)
- `src/pages/` — `DashboardPage`, `NewClassificationPage`, `ResultPage`, `HistoryPage` (termasuk tab *Differential Count*), `ModelInfoPage`, `SettingsPage`

## Instalasi & Menjalankan (Windows 11 / PowerShell)

```powershell
cd frontend
pnpm install
pnpm dev
```

Atau menggunakan npm:

```powershell
cd frontend
npm install
npm run dev
```

Secara default Vite berjalan di `http://127.0.0.1:5173`. Untuk mengganti alamat backend, atur `VITE_API_BASE_URL` di `frontend/.env.local`.
