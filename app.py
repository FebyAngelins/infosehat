# =========================================
# WEBSITE INFORMASI KESEHATAN
# Klasifikasi & Pencarian (KNN) + Klasterisasi (K-Means)
# Jalankan: streamlit run app.py
# =========================================

# =========================================
# 1. IMPORT LIBRARY
# =========================================
import re
import json
from functools import lru_cache
from pathlib import Path

import joblib
import pandas as pd
import streamlit as st
from Sastrawi.Stemmer.StemmerFactory import StemmerFactory
from Sastrawi.StopWordRemover.StopWordRemoverFactory import StopWordRemoverFactory

st.set_page_config(page_title="InfoSehat", page_icon="🩺", layout="centered")


# =========================================
# 2. MUAT MODEL DAN DATA (sekali saja, disimpan di cache)
# =========================================
# folder model dicari relatif terhadap lokasi app.py,
# jadi tetap jalan walaupun app.py ada di dalam subfolder repo
FOLDER_MODEL = Path(__file__).parent / "model"

@st.cache_resource
def muat_model():
    model = {
        "tfidf": joblib.load(FOLDER_MODEL / "tfidf.joblib"),
        "knn": joblib.load(FOLDER_MODEL / "knn.joblib"),
        "svd": joblib.load(FOLDER_MODEL / "svd.joblib"),
        "normalizer": joblib.load(FOLDER_MODEL / "normalizer.joblib"),
        "kmeans": joblib.load(FOLDER_MODEL / "kmeans.joblib"),
        "data": pd.read_csv(FOLDER_MODEL / "data_web.csv"),
    }
    with open(FOLDER_MODEL / "konfigurasi.json") as f:
        model["konfig"] = json.load(f)
    return model

@st.cache_resource
def muat_preprocessing():
    stemmer = StemmerFactory().create_stemmer()
    stopword = set(StopWordRemoverFactory().get_stop_words())
    return stemmer, stopword

M = muat_model()
DATA = M["data"]
NAMA_KLASTER = {int(k): v for k, v in M["konfig"]["nama_klaster"].items()}
STOPWORD_TAMBAHAN = set(M["konfig"]["stopword_tambahan"])
stemmer, STOPWORD = muat_preprocessing()


# =========================================
# 3. KAMUS SINONIM BAHASA SEHARI-HARI
#    keluhan pengguna ditambah istilah yang dipakai di artikel
#    (hanya untuk input pengguna, tidak mengubah model)
# =========================================
KAMUS_SINONIM = {
    "kencing manis": "diabetes gula darah",
    "darah tinggi": "tekanan darah tinggi hipertensi",
    "kencing": "buang air kecil kemih",
    "pipis": "buang air kecil kemih",
    "pusing": "sakit kepala",
    "mencret": "diare",
    "sembelit": "sulit buang air besar konstipasi",
    "maag": "lambung asam lambung",
    "sesak": "sesak napas",
    "pilek": "hidung tersumbat flu",
    "telat haid": "kehamilan menstruasi terlambat",
    "haid": "menstruasi",
    "deg-degan": "jantung berdebar",
    "benjolan": "benjolan tumor",
    "gatal": "gatal kulit ruam",
}

def tambah_sinonim(teks):
    teks = teks.lower()
    for asal, tambahan in KAMUS_SINONIM.items():
        if asal in teks:
            teks += " " + tambahan
    return teks


# =========================================
# 4. PREPROCESSING (harus sama dengan saat melatih model)
# =========================================
@lru_cache(maxsize=None)
def stem_kata(kata):
    return stemmer.stem(kata)

def preprocessing(teks):
    teks = str(teks).lower()
    teks = re.sub(r"[^a-z\s]", " ", teks)
    kata = [k for k in teks.split() if k not in STOPWORD and len(k) > 1]
    kata = [stem_kata(k) for k in kata]
    kata = [k for k in kata if k not in STOPWORD_TAMBAHAN and len(k) > 1]
    return " ".join(kata)


# =========================================
# 5. FUNGSI PENCARIAN
# =========================================
def cari(keluhan, n_artikel=5):
    vektor = M["tfidf"].transform([preprocessing(tambah_sinonim(keluhan))])

    # kategori: voting dari k tetangga terdekat
    kategori = M["knn"].predict(vektor)[0]
    yakin = M["knn"].predict_proba(vektor).max()

    # artikel: n artikel paling mirip (cosine similarity)
    jarak, idx = M["knn"].kneighbors(vektor, n_neighbors=n_artikel)
    hasil = DATA.iloc[idx[0]].copy()
    hasil["skor"] = 1 - jarak[0]

    # klaster K-Means untuk topik terkait
    klaster = M["kmeans"].predict(M["normalizer"].transform(M["svd"].transform(vektor)))[0]
    return kategori, yakin, hasil, int(klaster)


# =========================================
# 6. TAMPILAN
# =========================================
halaman = st.sidebar.radio("Menu", ["Cari informasi", "Peta topik", "Tentang"])
st.sidebar.caption("Sumber data: MedlinePlus.gov, U.S. National Library of Medicine. "
                   "Teks diterjemahkan otomatis ke bahasa Indonesia.")

# ---------- HALAMAN 1: CARI INFORMASI ----------
if halaman == "Cari informasi":
    st.title("🩺 InfoSehat")
    st.write("Tulis keluhan atau pertanyaan kesehatanmu dengan bahasa sehari-hari.")

    contoh = ["sering haus dan sering kencing", "batuk lama dan berkeringat malam",
              "nyeri dada saat naik tangga", "sulit tidur dan sering cemas"]
    pilihan = st.selectbox("Atau pilih contoh:", ["—"] + contoh)

    keluhan = st.text_input("Keluhan", value="" if pilihan == "—" else pilihan,
                            placeholder="contoh: sakit kepala sebelah dan mual")
    n_artikel = st.slider("Jumlah artikel yang ditampilkan", 3, 10, 5)

    if keluhan.strip():
        if not preprocessing(tambah_sinonim(keluhan)):
            st.warning("Keluhan terlalu umum. Coba tulis gejala yang lebih spesifik.")
            st.stop()

        kategori, yakin, hasil, klaster = cari(keluhan, n_artikel)
        skor_tertinggi = hasil["skor"].max()

        # --- kategori ---
        st.subheader("Kategori penyakit")
        kol1, kol2 = st.columns([2, 1])
        kol1.metric("Perkiraan kategori", kategori)
        kol2.metric("Keyakinan", f"{yakin:.0%}")
        st.progress(float(yakin))
        if skor_tertinggi < 0.1:
            st.warning("Kemiripan dengan artikel yang ada rendah, jadi hasil ini kurang meyakinkan. "
                       "Coba jelaskan keluhan dengan lebih rinci.")

        # --- artikel relevan ---
        st.subheader("Artikel paling relevan")
        for _, r in hasil.iterrows():
            with st.container(border=True):
                st.markdown(f"**{r['judul_id']}**  \n"
                            f"<small>{r['label_id']} · kemiripan {r['skor']:.2f} · "
                            f"<a href='{r['url']}' target='_blank'>sumber</a></small>",
                            unsafe_allow_html=True)
                st.caption(str(r["isi_teks_id"])[:250] + "…")

        # --- topik terkait ---
        st.subheader("Topik terkait")
        terkait = DATA[(DATA["klaster"] == klaster) & (~DATA["id"].isin(hasil["id"]))]
        st.caption(f"Klaster {klaster}: {NAMA_KLASTER.get(klaster, '')}")
        st.write(", ".join(terkait["judul_id"].head(8)))

    st.divider()
    st.caption("⚠️ Informasi ini bukan diagnosis medis. Konsultasikan keluhanmu dengan tenaga kesehatan.")

# ---------- HALAMAN 2: PETA TOPIK ----------
elif halaman == "Peta topik":
    st.title("Peta topik")
    st.write("Setiap titik adalah satu artikel. Warna menunjukkan klaster hasil K-Means; "
             "artikel yang isinya mirip berada berdekatan.")

    peta = DATA.copy()
    peta["klaster_nama"] = peta["klaster"].map(lambda c: f"{c}: {NAMA_KLASTER.get(c, '')}")
    st.scatter_chart(peta, x="x", y="y", color="klaster_nama", height=500)

    st.subheader("Isi tiap klaster")
    ringkas = (peta.groupby("klaster_nama")
               .agg(jumlah=("id", "size"),
                    kategori_dominan=("label_id", lambda s: s.value_counts().index[0]),
                    contoh_topik=("judul_id", lambda s: ", ".join(s.head(4))))
               .reset_index().rename(columns={"klaster_nama": "klaster"}))
    st.dataframe(ringkas, hide_index=True, width="stretch")

# ---------- HALAMAN 3: TENTANG ----------
else:
    st.title("Tentang sistem")
    st.markdown(f"""
Sistem ini membantu mencari informasi kesehatan dari keluhan yang ditulis dengan bahasa sehari-hari.

| Komponen | Metode |
|---|---|
| Representasi teks | TF-IDF (kata tunggal dan pasangan kata) |
| Kategori penyakit | K-Nearest Neighbors, k = {M['konfig']['k_terbaik']}, cosine similarity |
| Artikel relevan | Tetangga terdekat dengan kemiripan cosine tertinggi |
| Topik terkait | K-Means Clustering ({len(NAMA_KLASTER)} klaster) |

**Data:** {len(DATA)} topik kesehatan dari MedlinePlus (U.S. National Library of Medicine),
diterjemahkan otomatis ke bahasa Indonesia dengan model MarianMT opus-mt-en-id.

**Keterbatasan:** hasil terjemahan mesin kadang kurang tepat, dan sistem ini bukan alat diagnosis.
""")
