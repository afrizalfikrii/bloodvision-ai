import { Icon } from "@/components/Icon";

export function Disclaimer({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`disclaimer ${compact ? "compact" : ""}`}>
      <Icon name="alert" size={17} />
      <div>
        <strong>Khusus penelitian &amp; edukasi</strong>
        <span>
          BloodVision adalah prototipe penelitian dan edukasi. Hasil prediksi model AI bukan
          merupakan diagnosis medis dan tidak boleh digunakan sebagai dasar keputusan klinis.
        </span>
      </div>
    </div>
  );
}
