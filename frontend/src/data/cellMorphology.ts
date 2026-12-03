export type CellCategoryGroup =
  | "Leukosit Matur"
  | "Sel Imatur"
  | "Kelainan Trombosit & Eritroid";

export interface CellMorphologyInfo {
  id: string;
  namaIndonesia: string;
  namaInggris: string;
  kategori: CellCategoryGroup;
  ciriMorfologi: {
    bentukInti: string;
    polaKromatin: string;
    sitoplasmaGranula: string;
    ukuranRelatif: string;
  };
  catatanEdukasi: string;
}

export const CELL_MORPHOLOGY: Record<string, CellMorphologyInfo> = {
  segmented_neutrophil: {
    id: "segmented_neutrophil",
    namaIndonesia: "Neutrofil Segmen",
    namaInggris: "Segmented Neutrophil",
    kategori: "Leukosit Matur",
    ciriMorfologi: {
      bentukInti: "2–5 lobus yang terhubung oleh filamen kromatin tipis.",
      polaKromatin: "Kasar, padat, dan bergumpal gelap (ungu tua).",
      sitoplasmaGranula:
        "Sitoplasma pucat merah muda-ungu dengan granula spesifik halus berwarna ungu-merah muda yang tersebar merata.",
      ukuranRelatif: "12–15 μm (± 1,5–2× diameter eritrosit normal).",
    },
    catatanEdukasi:
      "Leukosit terbanyak pada orang dewasa sehat (50–70%). Berperan utama sebagai fagosit lini pertama terhadap infeksi bakteri.",
  },
  band_neutrophil: {
    id: "band_neutrophil",
    namaIndonesia: "Neutrofil Batang",
    namaInggris: "Band Neutrophil",
    kategori: "Leukosit Matur",
    ciriMorfologi: {
      bentukInti:
        "Memanjang berbentuk huruf C, U, atau S tanpa penyempitan filamen tipis di antara lobus.",
      polaKromatin: "Padat dan menggumpal, sedikit lebih halus dibanding neutrofil segmen.",
      sitoplasmaGranula:
        "Sitoplasma merah muda pucat berisi granula spesifik halus yang identik dengan neutrofil segmen.",
      ukuranRelatif: "12–15 μm (± 1,5–2× diameter eritrosit normal).",
    },
    catatanEdukasi:
      "Bentuk transisi akhir sebelum menjadi neutrofil segmen. Peningkatan jumlahnya di darah tepi dikenal sebagai 'shift to the left' yang sering menyertai infeksi akut atau inflamasi.",
  },
  lymphocyte: {
    id: "lymphocyte",
    namaIndonesia: "Limfosit",
    namaInggris: "Lymphocyte",
    kategori: "Leukosit Matur",
    ciriMorfologi: {
      bentukInti: "Bulat atau sedikit berlekuk, menempati sebagian besar volume sel (rasio N:C tinggi).",
      polaKromatin: "Sangat padat, homogen, dan berwarna ungu gelap tanpa anak inti yang tampak jelas.",
      sitoplasmaGranula:
        "Lapisan tipis sitoplasma biru langit di tepi inti; umumnya tidak bergranula (atau sedikit granula azurofilik pada limfosit besar).",
      ukuranRelatif: "7–12 μm (limfosit kecil seukuran 1–1,3× eritrosit normal).",
    },
    catatanEdukasi:
      "Komponen kunci imunitas adaptif (sel T, sel B, dan sel NK). Rentang rujukan dewasa berkisar 20–40% dari total leukosit.",
  },
  reactive_lymphocyte: {
    id: "reactive_lymphocyte",
    namaIndonesia: "Limfosit Reaktif (Atipikal)",
    namaInggris: "Reactive / Atypical Lymphocyte",
    kategori: "Leukosit Matur",
    ciriMorfologi: {
      bentukInti: "Besar, oval, berlekuk, atau tidak beraturan dan sering terdorong ke tepi.",
      polaKromatin: "Lebih renggang dan halus dibanding limfosit matur istirahat, kadang tampak nukleolus samar.",
      sitoplasmaGranula:
        "Sitoplasma melimpah berwarna biru tua (basofilik), terutama lebih gelap di bagian tepi yang sering melekuk mengikuti eritrosit sekitar.",
      ukuranRelatif: "14–22 μm (± 2–3× diameter eritrosit normal).",
    },
    catatanEdukasi:
      "Menggambarkan limfosit yang teraktivasi oleh stimulasi antigenik, misalnya pada infeksi virus (seperti mononukleosis infeksiosa) atau respons imun pascavaksinasi.",
  },
  monocyte: {
    id: "monocyte",
    namaIndonesia: "Monosit",
    namaInggris: "Monocyte",
    kategori: "Leukosit Matur",
    ciriMorfologi: {
      bentukInti: "Berbentuk ginjal, tapal kuda, atau berlobus lipatan lembut.",
      polaKromatin: "Halus seperti renda atau berpilin longgar (lebih pucat dari limfosit).",
      sitoplasmaGranula:
        "Sitoplasma luas berwarna biru keabuan ('ground-glass'), sering mengandung vakuola bening dan granula azurofilik sangat halus.",
      ukuranRelatif: "15–20 μm (leukosit matur terbesar di darah tepi, ± 2–2,5× eritrosit).",
    },
    catatanEdukasi:
      "Prekursor makrofag dan sel dendritik di jaringan. Rentang normal dewasa 2–8% dari total leukosit.",
  },
  eosinophil: {
    id: "eosinophil",
    namaIndonesia: "Eosinofil",
    namaInggris: "Eosinophil",
    kategori: "Leukosit Matur",
    ciriMorfologi: {
      bentukInti: "Umumnya terdiri atas 2 lobus (bilobus) yang dihubungkan benang kromatin tipis.",
      polaKromatin: "Padat dan menggumpal gelap.",
      sitoplasmaGranula:
        "Sitoplasma dipenuhi granula bulat seragam berukuran sedang-besar berwarna oranye kemerahan terang (eosinofilik).",
      ukuranRelatif: "12–17 μm (± 1,8–2,2× diameter eritrosit normal).",
    },
    catatanEdukasi:
      "Berperan dalam respons alergi, asma, dan pertahanan terhadap infeksi parasit. Rentang rujukan dewasa 1–4%.",
  },
  basophil: {
    id: "basophil",
    namaIndonesia: "Basofil",
    namaInggris: "Basophil",
    kategori: "Leukosit Matur",
    ciriMorfologi: {
      bentukInti: "Berlobus atau berbentuk huruf S, namun sering tertutup oleh granula sitoplasma.",
      polaKromatin: "Padat namun tampak lebih samar karena tertindih granula gelap.",
      sitoplasmaGranula:
        "Granula kasar berjumlah banyak berwarna ungu tua kehitaman (basofilik), tersebar tidak merata hingga menutupi batas inti.",
      ukuranRelatif: "10–14 μm (± 1,4–1,8× diameter eritrosit normal).",
    },
    catatanEdukasi:
      "Leukosit paling jarang di darah tepi normal (0–1%). Granulanya mengandung histamin dan heparin yang terlibat dalam reaksi hipersensitivitas.",
  },
  blast: {
    id: "blast",
    namaIndonesia: "Sel Blas",
    namaInggris: "Blast Cell",
    kategori: "Sel Imatur",
    ciriMorfologi: {
      bentukInti: "Bulat atau oval besar dengan rasio inti terhadap sitoplasma (N:C) sangat tinggi.",
      polaKromatin: "Sangat halus, merata seperti saringan lembut (lacy/open), biasanya tampak 1 atau lebih nukleolus jelas.",
      sitoplasmaGranula:
        "Sempit, berwarna biru sedang hingga biru tua, umumnya tanpa granula (atau granula azurofilik sangat minimal).",
      ukuranRelatif: "14–20 μm (± 2–2,5× diameter eritrosit normal).",
    },
    catatanEdukasi:
      "Sel prekursor hematopoietik paling muda yang secara normal berada di sumsum tulang. Kehadirannya di darah tepi memerlukan evaluasi hematologi lanjutan.",
  },
  myelocyte: {
    id: "myelocyte",
    namaIndonesia: "Mielosit",
    namaInggris: "Myelocyte",
    kategori: "Sel Imatur",
    ciriMorfologi: {
      bentukInti: "Bulat hingga oval dengan satu sisi mulai agak rata/eksenterik, belum berlekuk.",
      polaKromatin: "Mulai memadat sebagian dibanding promielosit, nukleolus umumnya sudah tidak terlihat.",
      sitoplasmaGranula:
        "Sitoplasma biru pucat-kemerahan dengan granula primer dan mulai muncul granula sekunder/spesifik.",
      ukuranRelatif: "12–18 μm (± 1,8–2,3× diameter eritrosit normal).",
    },
    catatanEdukasi:
      "Tahap prekursor granulosit yang masih mampu membelah di sumsum tulang. Ditemukan di darah tepi pada keadaan respons infeksi berat atau kelainan mieloproliferatif.",
  },
  metamyelocyte: {
    id: "metamyelocyte",
    namaIndonesia: "Metamielosit",
    namaInggris: "Metamyelocyte",
    kategori: "Sel Imatur",
    ciriMorfologi: {
      bentukInti: "Berlekuk dangkal berbentuk kacang atau ginjal (lekukan < 50% diameter inti).",
      polaKromatin: "Lebih padat dan menggumpal dibanding mielosit, tanpa nukleolus.",
      sitoplasmaGranula:
        "Sitoplasma merah muda pucat yang didominasi granula spesifik halus (mirip neutrofil matang).",
      ukuranRelatif: "12–16 μm (± 1,6–2,1× diameter eritrosit normal).",
    },
    catatanEdukasi:
      "Tahap pematangan tepat sebelum neutrofil batang. Tidak lagi membelah dan dapat muncul di darah tepi saat produksi sumsum tulang meningkat.",
  },
  erythroblast: {
    id: "erythroblast",
    namaIndonesia: "Eritroblas (NRBC)",
    namaInggris: "Erythroblast / Nucleated RBC",
    kategori: "Kelainan Trombosit & Eritroid",
    ciriMorfologi: {
      bentukInti: "Bulat sempurna, terletak di tengah atau sedikit eksentrik dengan batas tegas.",
      polaKromatin: "Sangat padat seperti gumpalan tinta ungu kehitaman (piknotik pada normoblas ortokromatik).",
      sitoplasmaGranula:
        "Tidak bergranula; berwarna biru keabuan (polikromatik) hingga merah muda pucat keunguan (ortokromatik) seiring peningkatan hemoglobin.",
      ukuranRelatif: "8–12 μm (± 1–1,5× diameter eritrosit normal).",
    },
    catatanEdukasi:
      "Prekursor sel darah merah yang masih memiliki inti. Pada orang dewasa sehat tidak ditemukan di darah tepi dan bukan merupakan bagian dari hitung jenis leukosit (harus dikoreksi terhadap total leukosit).",
  },
  giant_platelet: {
    id: "giant_platelet",
    namaIndonesia: "Trombosit Raksasa",
    namaInggris: "Giant Platelet",
    kategori: "Kelainan Trombosit & Eritroid",
    ciriMorfologi: {
      bentukInti: "Tidak memiliki inti sel (fragmen sitoplasma megakariosit).",
      polaKromatin: "Tidak ada inti; tampak granulomer ungu kemerahan di bagian tengah dan hialomer biru pucat di tepi.",
      sitoplasmaGranula:
        "Fragmen sitoplasma biru keabuan dengan granula azurofilik ungu halus yang berkelompok di tengah.",
      ukuranRelatif: "≥ 7–10 μm (seukuran atau lebih besar dari eritrosit normal).",
    },
    catatanEdukasi:
      "Mengindikasikan peningkatan turnover trombosit atau kondisi trombositopenia imun/kelainan trombosit herediter; tidak dihitung sebagai leukosit dalam differential count.",
  },
  platelet_cluster: {
    id: "platelet_cluster",
    namaIndonesia: "Gumpalan Trombosit",
    namaInggris: "Platelet Cluster / Clumping",
    kategori: "Kelainan Trombosit & Eritroid",
    ciriMorfologi: {
      bentukInti: "Tidak berinti; berupa agregat beberapa hingga puluhan trombosit kecil.",
      polaKromatin: "Tidak ada inti sel; tampak kumpulan granula ungu kemerahan yang saling berdempetan.",
      sitoplasmaGranula:
        "Massa granula azurofilik padat dengan tepi sitoplasma biru pucat yang saling menempel.",
      ukuranRelatif: "Bervariasi, sering melebihi ukuran eritrosit atau leukosit tergantung jumlah trombosit yang beragregasi.",
    },
    catatanEdukasi:
      "Sering disebabkan oleh artefak antikoagulan EDTA (pseudotrombositopenia) atau aktivasi trombosit saat pengambilan darah. Penting dikenali agar tidak disalahartikan sebagai jumlah trombosit rendah.",
  },
};
