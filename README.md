# BloodVision

**BloodVision** adalah aplikasi web klasifikasi citra sel darah tepi (*peripheral blood cell classification*) dan sistem pendukung edukasi hematologi berbasis deep learning **MobileNetV2 Multi-Domain (v2.1)** dengan visualisasi **Explainable AI (Grad-CAM)**, panduan crop berbasis skala, edukasi morfologi 13 kelas, mode hitung jenis leukosit (*Differential Count*), serta ekspor laporan PDF.

> **Disclaimer Penelitian & Edukasi:** BloodVision merupakan prototipe penelitian dan edukasi, **bukan alat diagnosis medis**. Hasil klasifikasi, heatmap Grad-CAM, maupun hitung jenis sesi tidak boleh digunakan sebagai dasar keputusan klinis.

---

## Fitur Utama

1. **Klasifikasi 13 Kelas Sel Darah Tepi**
   - Mengklasifikasikan citra apusan darah tepi ke dalam 13 kategori: `band_neutrophil`, `basophil`, `blast`, `eosinophil`, `erythroblast`, `giant_platelet`, `lymphocyte`, `metamyelocyte`, `monocyte`, `myelocyte`, `platelet_cluster`, `reactive_lymphocyte`, dan `segmented_neutrophil`.
2. **Explainable AI — Grad-CAM Heatmap**
   - Backend menghitung aktivasi kelas dengan `tf.GradientTape` pada layer konvolusi terakhir sub-model `MobileNetV2` (`out_relu` / `Conv_1`) dan menghasilkan overlay colormap `JET` beresolusi `224 × 224` dalam format Base64 PNG (`gradcam_base64`).
   - Pengguna dapat mengaktifkan toggle **"Tampilkan Fokus AI (Grad-CAM)"** beserta legenda intensitas fokus pada halaman hasil.
3. **Crop Interaktif dengan Panduan Skala & Confidence Guardrails**
   - Alat crop interaktif `1:1` / bebas dilengkapi lingkaran panduan skala (`42%` diameter kotak crop) untuk memposisikan 1 sel target di tengah beserta margin 2–3 eritrosit di sekitarnya.
   - Tersedia preset **"Coba Contoh Gambar"** untuk menguji alur inferensi secara instan.
   - Guardrail otomatis pada `/predict` menyertakan `confidence_level` (`high` $\ge 75\%$, `medium` $55\text{–}74{,}9\%$, `low` $< 55\%$) dan `is_ambiguous` (selisih Top-1 & Top-2 $< 15\%$).
4. **Kartu Edukasi Morfologi Klinis (13 Kelas)**
   - Menampilkan nama klinis (Indonesia & Inggris), kategori sel (*Leukosit Matur*, *Sel Imatur*, *Kelainan Trombosit & Eritroid*), bentuk inti, pola kromatin, sitoplasma & granula, ukuran relatif terhadap eritrosit, serta catatan edukasi.
5. **Mode Sesi *Differential Count* (Hitung Jenis Leukosit)**
   - Mengelompokkan hasil analisis terpilih dari `localStorage` ke dalam **Neutrophil** (*segmented* + *band*), **Lymphocyte** (*lymphocyte* + *reactive*), **Monocyte**, **Eosinophil**, dan **Basophil**, lalu membandingkannya dengan rentang rujukan dewasa normal (`Normal` / `Rendah` / `Tinggi`) serta mendeteksi kehadiran sel imatur atau kelainan trombosit.
6. **Ekspor Laporan PDF**
   - Menghasilkan dokumen *BloodVision Laboratory Report* (`BloodVision_Laporan_<ID>.pdf`) via `jsPDF` lengkap dengan citra sampel, overlay Grad-CAM, Top 3 prediksi, referensi morfologi, waktu inferensi, dan disclaimer.

---

## Ringkasan Model (v2.1 — Multi-Domain)

| Spesifikasi | Detail |
| :--- | :--- |
| **Model Aktif** | `BloodVision MobileNetV2 Multi-Domain` (`ai-model/bloodvision_mobilenetv2_v2_1_balanced.keras`) |
| **Arsitektur** | MobileNetV2 + GlobalAveragePooling2D + BatchNorm/Dropout/Dense Head (`13` kelas) |
| **Input Citra** | `224 × 224 × 3` RGB (`float32 / 255.0`; internal `Rescaling(scale=2.0, offset=-1.0)`) |
| **Strategi Pelatihan** | *Multi-Domain Transfer Learning* (KU-Optofil, Raabin-WBC, Barcelona-PBC) dengan *Patient-Level Split*, *Domain Randomization*, dan *Controlled Class Weighting* |
| **Evaluasi Internal (KU-Optofil)** | Akurasi **94,59%** · Weighted F1 **0,9521** (`5.765` citra uji) |
| **Evaluasi Eksternal Lintas-Mikroskop (Raabin-WBC TestA)** | Akurasi **95,23%** · Macro F1 **0,9224** (`4.339` citra *blind test*) |

---

## Tech Stack

- **Backend:** Python 3.12, FastAPI, Uvicorn, TensorFlow / Keras 3, Pillow, NumPy, Pydantic
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, jsPDF

---

## Struktur Proyek

```text
BloodVision/
├── ai-model/
│   ├── bloodvision_mobilenetv2_v2_1_balanced.keras
│   ├── class_names.json
│   └── config.json
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py
│   │   ├── model.py
│   │   ├── schemas.py
│   │   └── services/
│   │       ├── __init__.py
│   │       └── prediction_service.py
│   ├── requirements.txt
│   └── README.md
├── frontend/
│   ├── public/
│   │   ├── assets/
│   │   └── favicon.png
│   ├── src/
│   │   ├── components/
│   │   ├── config/
│   │   ├── data/
│   │   ├── pages/
│   │   ├── types/
│   │   └── utils/
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── README.md
├── .gitignore
└── README.md
```

---

## Cara Menjalankan di Lokal (Windows 11 / VS Code)

Buka dua terminal di VS Code (`Ctrl + Shift + ~`):

### Terminal 1 — Backend (FastAPI + TensorFlow)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Verifikasi backend di `http://127.0.0.1:8000/health` atau dokumentasi interaktif Swagger di `http://127.0.0.1:8000/docs`.

### Terminal 2 — Frontend (React + TypeScript + Vite)

```powershell
cd frontend
pnpm install
pnpm dev
```

*(atau gunakan `npm install` dan `npm run dev`)*

Buka **`http://127.0.0.1:5173`** di browser.

---

## Endpoint API

| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/` | Ringkasan API dan daftar endpoint |
| `GET` | `/health` | Status backend dan kesiapan model Keras |
| `GET` | `/model-info` | Metadata model v2.1, metrik evaluasi, dan 13 kelas |
| `POST` | `/predict` | Unggah gambar (`multipart/form-data`, field `file`), mengembalikan prediksi, confidence guardrails, Top 3 probabilitas, waktu proses, dan `gradcam_base64` |

Contoh respons `POST /predict`:

```json
{
  "predicted_class": "eosinophil",
  "confidence": 0.999999,
  "confidence_percentage": 100.0,
  "confidence_level": "high",
  "is_ambiguous": false,
  "gradcam_base64": "<base64-png-overlay>",
  "top_3_predictions": [
    { "class_name": "eosinophil", "probability": 0.999999, "percentage": 100.0 },
    { "class_name": "platelet_cluster", "probability": 0.0, "percentage": 0.0 },
    { "class_name": "segmented_neutrophil", "probability": 0.0, "percentage": 0.0 }
  ],
  "processing_time": 0.34,
  "model_name": "MobileNetV2",
  "input_size": 224,
  "disclaimer": "Khusus prototipe penelitian dan edukasi..."
}
```
