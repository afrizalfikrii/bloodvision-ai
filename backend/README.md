# BloodVision Backend (FastAPI + TensorFlow)

Server inferensi FastAPI untuk klasifikasi citra sel darah tepi menggunakan model MobileNetV2 Multi-Domain (`../../ai-model/bloodvision_mobilenetv2_v2_1_balanced.keras`) dengan dukungan Explainable AI **Grad-CAM**.

## Prasyarat

- Python 3.10 – 3.12
- Dependensi pada `requirements.txt`

## Instalasi & Menjalankan (Windows 11 / PowerShell)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Dokumentasi Swagger UI tersedia di `http://127.0.0.1:8000/docs`.

## Endpoint API

- `GET /` — Informasi ringkas API
- `GET /health` — Status kesiapan backend dan pemuatan model
- `GET /model-info` — Konfigurasi model v2.1, metrik evaluasi internal & eksternal, dan 13 kelas sel
- `POST /predict` — Unggah citra (`file`) dan terima `predicted_class`, `confidence`, `confidence_percentage`, `confidence_level`, `is_ambiguous`, `gradcam_base64`, `top_3_predictions`, dan `processing_time`

## Pipeline Inferensi & Grad-CAM

1. Validasi ukuran file (maksimal 10 MB) dan format gambar (`JPG`, `JPEG`, `PNG`, `WEBP`, `BMP`) langsung di memori tanpa menyimpan file ke disk.
2. Konversi ke RGB, ubah ukuran ke `224 × 224`, konversi ke `float32`, dan bagi `255.0` (tanpa mengulang rescaling `[-1, 1]` karena sudah berada di dalam model).
3. Jalankan prediksi probabilitas 13 kelas serta hitung `confidence_level` (`high`/`medium`/`low`) dan `is_ambiguous` (selisih Top-1 dan Top-2 `< 15%`).
4. Hitung Grad-CAM via `tf.GradientTape` pada layer konvolusi terakhir sub-model `MobileNetV2`, buat overlay `JET` (`alpha = 0.45`), lalu encode sebagai PNG Base64 (`gradcam_base64`) dengan blok `try-except` yang aman.
