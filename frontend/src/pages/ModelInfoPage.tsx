import { Button } from "@/components/Button";
import { Disclaimer } from "@/components/Disclaimer";
import { Header } from "@/components/Header";
import { Icon } from "@/components/Icon";
import type { ModelInfoResponse } from "@/types/bloodvision";
import { formatClassLabel } from "@/utils/format";

const FALLBACK_CLASSES = [
  "band_neutrophil",
  "basophil",
  "blast",
  "eosinophil",
  "erythroblast",
  "giant_platelet",
  "lymphocyte",
  "metamyelocyte",
  "monocyte",
  "myelocyte",
  "platelet_cluster",
  "reactive_lymphocyte",
  "segmented_neutrophil",
];

interface ModelInfoPageProps {
  openMenu: () => void;
  modelInfo: ModelInfoResponse | null;
  backendReachable: boolean;
  onRefresh: () => void;
}

export function ModelInfoPage({
  openMenu,
  modelInfo,
  backendReachable,
  onRefresh,
}: ModelInfoPageProps) {
  const classes = modelInfo?.classes?.length ? modelInfo.classes : FALLBACK_CLASSES;
  const metrics = modelInfo?.evaluation_metrics;
  const inputSize = modelInfo?.input_size ?? 224;
  const numClasses = modelInfo?.num_classes ?? 13;

  const internalAcc = metrics?.internal_accuracy ?? 94.59;
  const internalWeightedF1 = metrics?.internal_weighted_f1 ?? 0.9521;
  const internalCount = metrics?.internal_sample_count ?? 5765;
  const internalDataset = metrics?.internal_dataset ?? "KU-Optofil";

  const externalAcc = metrics?.external_accuracy ?? 95.23;
  const externalMacroF1 = metrics?.external_macro_f1 ?? 0.9224;
  const externalCount = metrics?.external_sample_count ?? 4339;
  const externalDataset = metrics?.external_dataset ?? "Raabin-WBC TestA (Blind Test)";

  return (
    <>
      <Header
        title="Informasi Model"
        subtitle="Spesifikasi arsitektur, strategi pelatihan multi-domain, metrik evaluasi resmi v2.1, dan 13 kelas sel."
        openMenu={openMenu}
        action={
          <Button variant="secondary" onClick={onRefresh}>
            Muat Ulang Info
          </Button>
        }
      />

      <div className="model-intro">
        <div>
          <span className="model-badge">v2.1</span>
        </div>
        <div>
          <p className="eyebrow">Model klasifikasi aktif</p>
          <h2>{modelInfo?.model_name ?? "BloodVision MobileNetV2 Multi-Domain"}</h2>
          <p>
            Model klasifikasi citra sel darah tepi berbasis <b>MobileNetV2</b> (input{" "}
            <span className="tabular">
              {inputSize} × {inputSize} × 3
            </span>{" "}
            RGB, {numClasses} kelas morfologi) yang dilatih dengan strategi{" "}
            <i>Multi-Domain Transfer Learning</i> lintas tiga dataset (KU-Optofil, Raabin-WBC,
            Barcelona-PBC).
          </p>
        </div>
        <dl>
          <div>
            <dt>Versi</dt>
            <dd className="tabular">{modelInfo?.model_version ?? "v2.1"}</dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd
              className={`status-inline ${backendReachable && modelInfo?.model_loaded ? "" : "offline"}`}
            >
              <i /> {backendReachable && modelInfo?.model_loaded ? "Siap" : "Offline"}
            </dd>
          </div>
        </dl>
      </div>

      <section className="model-section">
        <div className="section-number">01</div>
        <div className="section-copy">
          <h2>Konfigurasi &amp; Strategi Pelatihan</h2>
          <p>Arsitektur jaringan, teknik generalisasi domain, dan kontrak prapemrosesan.</p>
        </div>
        <div className="spec-grid">
          {[
            ["Arsitektur", `${modelInfo?.architecture ?? "MobileNetV2"} (Multi-Domain v2.1)`],
            [
              "File model aktif",
              modelInfo?.model_file ?? "bloodvision_mobilenetv2_v2_1_balanced.keras",
            ],
            [
              "Strategi pelatihan",
              modelInfo?.training_method ??
                "Multi-Domain Transfer Learning (KU-Optofil, Raabin-WBC, Barcelona-PBC)",
            ],
            [
              "Generalisasi & pembagian data",
              modelInfo?.fine_tuning ??
                "Patient-Level Split, Domain Randomization & Controlled Class Weighting",
            ],
            ["Input citra", `${inputSize} × ${inputSize} × 3 RGB`],
            ["Jumlah kelas morfologi", `${numClasses} kelas`],
          ].map(([label, value]) => (
            <div key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="model-section">
        <div className="section-number">02</div>
        <div className="section-copy">
          <h2>Metrik Evaluasi Resmi v2.1</h2>
          <p>Hasil pengujian internal dan validasi eksternal lintas-mikroskop.</p>
        </div>
        <div>
          <div className="performance-grid">
            <div className="highlight">
              <span>Akurasi Internal ({internalDataset})</span>
              <strong className="tabular">{internalAcc.toFixed(2)}%</strong>
              <small className="tabular">
                {internalCount.toLocaleString("id-ID")} citra uji
              </small>
            </div>
            <div>
              <span>Weighted F1 Internal</span>
              <strong className="tabular">{internalWeightedF1.toFixed(4)}</strong>
              <small>{internalDataset}</small>
            </div>
            <div className="highlight">
              <span>Akurasi Eksternal Lintas-Mikroskop</span>
              <strong className="tabular">{externalAcc.toFixed(2)}%</strong>
              <small className="tabular">
                {externalCount.toLocaleString("id-ID")} citra {externalDataset}
              </small>
            </div>
            <div>
              <span>Macro F1 Eksternal</span>
              <strong className="tabular">{externalMacroF1.toFixed(4)}</strong>
              <small>{externalDataset}</small>
            </div>
          </div>
          <div className="limitation-note">
            <Icon name="alert" size={18} />
            <p>
              <strong>Catatan evaluasi klinis &amp; domain:</strong> Akurasi internal sebesar{" "}
              {internalAcc.toFixed(2)}% (Weighted F1: {internalWeightedF1.toFixed(4)}) dan
              akurasi eksternal lintas-mikroskop {externalAcc.toFixed(2)}% (Macro F1:{" "}
              {externalMacroF1.toFixed(4)}) menunjukkan stabilitas antar kelas dan antar alat
              mikroskop. Namun demikian, kualitas crop sel tunggal dan margin eritrosit tetap
              memengaruhi keyakinan prediksi.
            </p>
          </div>
        </div>
      </section>

      <section className="model-section categories-section">
        <div className="section-number">03</div>
        <div className="section-copy">
          <h2>Kategori sel didukung</h2>
          <p>
            {backendReachable
              ? "Dimuat secara dinamis dari class_names.json melalui endpoint /model-info."
              : "Backend sedang offline — menampilkan daftar 13 kelas target yang terkonfigurasi."}
          </p>
        </div>
        <ol className="category-list">
          {classes.map((category, index) => (
            <li key={category}>
              <span className="tabular">{String(index + 1).padStart(2, "0")}</span>
              <div>
                <strong>{formatClassLabel(category)}</strong>
                <small>{category}</small>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <Disclaimer />
    </>
  );
}
