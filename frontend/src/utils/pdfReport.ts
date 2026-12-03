import { jsPDF } from "jspdf";
import { CELL_MORPHOLOGY } from "@/data/cellMorphology";
import type { ClassificationRecord, WorkspaceSettings } from "@/types/bloodvision";
import { formatClassLabel, formatDateTime, formatFileSize } from "@/utils/format";

function wrapTextLines(doc: jsPDF, text: string, maxWidth: number): string[] {
  return doc.splitTextToSize(text, maxWidth) as string[];
}

export function exportResultToPdf(
  record: ClassificationRecord,
  dateFormat: WorkspaceSettings["dateFormat"],
  includeGradCam: boolean,
): void {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  let y = 16;

  // Header band
  doc.setFillColor(20, 42, 54); // #142A36
  doc.rect(0, 0, pageWidth, 28, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("BloodVision Laboratory Report", margin, 12);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(196, 214, 218);
  doc.text(
    "Laporan Klasifikasi Citra Sel Darah Tepi · MobileNetV2 Multi-Domain (v2.1)",
    margin,
    18,
  );
  doc.text(`ID: ${record.id}`, pageWidth - margin, 12, { align: "right" });
  doc.text(formatDateTime(record.createdAt, dateFormat), pageWidth - margin, 18, {
    align: "right",
  });

  y = 36;

  // Section 1: Sample metadata & visual images
  doc.setTextColor(20, 42, 54);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("1. Citra Sampel & Fokus AI", margin, y);
  y += 5;

  const hasGradcam = Boolean(includeGradCam && record.prediction.gradcam_base64);
  const imgSize = hasGradcam ? 52 : 58;

  try {
    const imgFormat = record.previewUrl.startsWith("data:image/jpeg") ? "JPEG" : "PNG";
    doc.setDrawColor(226, 232, 230);
    doc.rect(margin, y, imgSize, imgSize);
    doc.addImage(record.previewUrl, imgFormat, margin, y, imgSize, imgSize);

    if (hasGradcam && record.prediction.gradcam_base64) {
      const gradSrc = record.prediction.gradcam_base64.startsWith("data:")
        ? record.prediction.gradcam_base64
        : `data:image/png;base64,${record.prediction.gradcam_base64}`;
      const gradX = margin + imgSize + 6;
      doc.rect(gradX, y, imgSize, imgSize);
      doc.addImage(gradSrc, "PNG", gradX, y, imgSize, imgSize);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(117, 131, 138);
      doc.text("Citra Input (Crop)", margin, y + imgSize + 4);
      doc.text("Overlay Grad-CAM (Fokus AI)", gradX, y + imgSize + 4);
    } else {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(117, 131, 138);
      doc.text("Citra Input yang Dianalisis", margin, y + imgSize + 4);
    }
  } catch {
    // Tetap lanjutkan pembuatan PDF bila gambar gagal dirender
  }

  // Summary box to the right of images
  const summaryX = margin + (hasGradcam ? imgSize * 2 + 12 : imgSize + 8);
  const summaryW = pageWidth - margin - summaryX;
  const morph = CELL_MORPHOLOGY[record.prediction.predicted_class];

  doc.setTextColor(117, 131, 138);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("PREDIKSI UTAMA", summaryX, y + 4);

  doc.setTextColor(20, 42, 54);
  doc.setFontSize(13);
  const predTitle = morph
    ? `${morph.namaIndonesia} (${morph.namaInggris})`
    : formatClassLabel(record.prediction.predicted_class);
  const titleLines = wrapTextLines(doc, predTitle, summaryW);
  doc.text(titleLines, summaryX, y + 10);

  let sy = y + 10 + titleLines.length * 5.5;
  doc.setTextColor(20, 125, 120);
  doc.setFontSize(18);
  doc.text(`${record.prediction.confidence_percentage.toFixed(1)}%`, summaryX, sy + 2);

  doc.setTextColor(117, 131, 138);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  const levelText =
    record.prediction.confidence_level === "low"
      ? "Rendah"
      : record.prediction.confidence_level === "medium"
        ? "Sedang"
        : "Tinggi";
  doc.text(
    `Keyakinan model (${levelText}${record.prediction.is_ambiguous ? " · Ambigu" : ""})`,
    summaryX,
    sy + 7,
  );

  sy += 13;
  doc.setTextColor(36, 52, 59);
  doc.setFontSize(8.5);
  const metaPairs = [
    `File: ${record.fileName}`,
    `Ukuran: ${formatFileSize(record.fileSizeBytes)} (${record.imageWidth ?? 224}×${record.imageHeight ?? 224} px)`,
    `Input Model: ${record.prediction.input_size}×${record.prediction.input_size} px RGB`,
    `Waktu Inferensi: ${record.prediction.processing_time.toFixed(3)} detik`,
  ];
  for (const line of metaPairs) {
    const wrapped = wrapTextLines(doc, line, summaryW);
    doc.text(wrapped, summaryX, sy);
    sy += wrapped.length * 4.2;
  }

  y = Math.max(y + imgSize + 10, sy + 4);

  // Ambiguity / low confidence warning in PDF if triggered
  if (
    record.prediction.confidence_level === "low" ||
    record.prediction.is_ambiguous ||
    record.prediction.confidence_percentage < 75
  ) {
    doc.setFillColor(253, 248, 239);
    doc.setDrawColor(230, 210, 181);
    doc.rect(margin, y, contentWidth, 13, "FD");
    doc.setTextColor(107, 76, 36);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.text("Catatan Kualitas / Keyakinan:", margin + 3, y + 5);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    const warnLines = wrapTextLines(
      doc,
      "Keyakinan model rendah atau morfologi sel mirip dengan kelas lain. Pastikan area crop berfokus pada satu sel tunggal dengan margin sel darah merah di sekitarnya.",
      contentWidth - 6,
    );
    doc.text(warnLines, margin + 3, y + 9);
    y += 17;
  }

  // Section 2: Top 3 Predictions
  doc.setTextColor(20, 42, 54);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("2. Distribusi Probabilitas (Top 3 Prediksi)", margin, y);
  y += 5;

  for (let i = 0; i < record.prediction.top_3_predictions.length; i += 1) {
    const item = record.prediction.top_3_predictions[i];
    const label = formatClassLabel(item.class_name);
    doc.setFont("helvetica", i === 0 ? "bold" : "normal");
    doc.setFontSize(9);
    doc.setTextColor(36, 52, 59);
    doc.text(`${i + 1}. ${label} (${item.class_name})`, margin, y + 4);
    doc.text(`${item.percentage.toFixed(2)}%`, pageWidth - margin, y + 4, { align: "right" });

    doc.setFillColor(232, 237, 235);
    doc.rect(margin, y + 6, contentWidth, 2.2, "F");
    doc.setFillColor(i === 0 ? 20 : 148, i === 0 ? 125 : 170, i === 0 ? 120 : 169);
    doc.rect(margin, y + 6, Math.max(1, (contentWidth * item.percentage) / 100), 2.2, "F");
    y += 11;
  }

  y += 3;

  // Section 3: Clinical Morphology Reference
  if (morph) {
    doc.setTextColor(20, 42, 54);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("3. Referensi Morfologi Klinis", margin, y);
    y += 5;

    doc.setFontSize(8.5);
    doc.setTextColor(20, 125, 120);
    doc.text(`Kategori: ${morph.kategori}`, margin, y);
    y += 5;

    const morphRows: Array<[string, string]> = [
      ["Bentuk Inti", morph.ciriMorfologi.bentukInti],
      ["Pola Kromatin", morph.ciriMorfologi.polaKromatin],
      ["Sitoplasma & Granula", morph.ciriMorfologi.sitoplasmaGranula],
      ["Ukuran Relatif", morph.ciriMorfologi.ukuranRelatif],
      ["Catatan Edukasi", morph.catatanEdukasi],
    ];

    for (const [k, v] of morphRows) {
      doc.setFont("helvetica", "bold");
      doc.setTextColor(20, 42, 54);
      doc.text(`${k}:`, margin, y);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(55, 71, 79);
      const valLines = wrapTextLines(doc, v, contentWidth - 40);
      doc.text(valLines, margin + 40, y);
      y += Math.max(5, valLines.length * 4.2) + 1.5;
    }
  }

  // Footer Disclaimer
  const footerY = doc.internal.pageSize.getHeight() - 18;
  doc.setFillColor(242, 248, 246);
  doc.setDrawColor(217, 229, 225);
  doc.rect(margin, footerY - 4, contentWidth, 14, "FD");
  doc.setTextColor(20, 42, 54);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("Pernyataan Khusus Penelitian & Edukasi:", margin + 3, footerY);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(79, 98, 104);
  const discLines = wrapTextLines(
    doc,
    "BloodVision adalah prototipe penelitian dan edukasi. Hasil klasifikasi berbasis AI ini bukan merupakan diagnosis medis dan tidak boleh digunakan untuk pengambilan keputusan klinis.",
    contentWidth - 6,
  );
  doc.text(discLines, margin + 3, footerY + 4);

  doc.save(`BloodVision_Laporan_${record.id}.pdf`);
}
