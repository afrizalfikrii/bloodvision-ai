import type { WorkspaceSettings } from "@/types/bloodvision";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const SUPPORTED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/bmp",
]);
export const SUPPORTED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".bmp"];

export function validateImageFile(file: File): string | null {
  if (file.size === 0) {
    return "File yang dipilih kosong (0 byte). Silakan pilih gambar yang valid.";
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return "Ukuran gambar melebihi batas maksimal 10 MB.";
  }
  const lowerName = file.name.toLowerCase();
  const hasSupportedExt = SUPPORTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const hasSupportedMime = !file.type || SUPPORTED_MIME_TYPES.has(file.type.toLowerCase());

  if (!hasSupportedExt && !SUPPORTED_MIME_TYPES.has(file.type.toLowerCase())) {
    return "Format file tidak didukung. Silakan unggah gambar JPG, JPEG, PNG, WEBP, atau BMP.";
  }
  if (file.type && !hasSupportedMime) {
    return `Tipe media tidak didukung (${file.type}). Silakan unggah gambar JPG, JPEG, PNG, WEBP, atau BMP.`;
  }
  return null;
}

export function formatClassLabel(rawClassName: string): string {
  const cleaned = rawClassName.replace(/_/g, " ").trim();
  if (!cleaned) return rawClassName;
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatImageFormat(fileName: string, mimeType: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".png") || mimeType === "image/png") return "PNG";
  if (lower.endsWith(".webp") || mimeType === "image/webp") return "WEBP";
  if (lower.endsWith(".bmp") || mimeType === "image/bmp") return "BMP";
  return "JPEG";
}

export function formatDateTime(
  isoString: string,
  dateFormat: WorkspaceSettings["dateFormat"],
): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;

  const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const month = months[date.getMonth()];
  const day = String(date.getDate()).padStart(2, "0");
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  const datePart =
    dateFormat === "day-month-year" ? `${day} ${month} ${year}` : `${month} ${day}, ${year}`;
  return `${datePart} · ${hours}:${minutes}`;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Tidak dapat membaca pratinjau gambar."));
      }
    };
    reader.onerror = () => reject(new Error("Tidak dapat membaca pratinjau gambar."));
    reader.readAsDataURL(file);
  });
}

export function readImageDimensions(src: string): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = src;
  });
}
