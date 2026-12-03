# InfoSehat

Klasifikasi, klasterisasi, dan pencarian informasi kesehatan berbasis KNN dan K-Means dengan representasi TF-IDF.
Project mata kuliah Sains Data, Program Studi Sains Data ITERA.

Tulis keluhan dengan bahasa sehari-hari, lalu InfoSehat menebak kategori penyakit (KNN), menampilkan artikel paling relevan (cosine similarity), dan menawarkan topik terkait dari klaster yang sama (K-Means).

## Isi repo

```
infosehat_netlify/
  infosehat-netlify/      website statis yang di-deploy ke Netlify
    index.html            struktur halaman (tab Cari, Kategori, Peta, Cara kerja)
    style.css             tampilan kartu pastel + kaca ala iOS
    app.js                logika tampilan, lembar artikel, peta, maskot, penjelasan cara kerja
    engine.js             preprocessing + TF-IDF + KNN versi JavaScript (hasil sama dengan Python)
    netlify.toml          pengaturan Netlify (tanpa build)
    DESIGN.md             catatan desain
    data/
      vocab.json          kosakata dan nilai IDF
      docs.json           vektor TF-IDF semua artikel
      meta.json           label, parameter KNN, stopword, peta stemming, info artikel dan klaster
      isi.json            teks lengkap artikel (bahasa Indonesia)
  ekspor_json.py          mengubah model hasil Colab menjadi file JSON di folder data/
notebook/
  project_sains_data_kesehatan.ipynb   pengambilan data, terjemahan, preprocessing, pelatihan, evaluasi
```

## Data

Health Topics XML dari [MedlinePlus](https://medlineplus.gov/) (U.S. National Library of Medicine). Sebanyak 868 artikel dalam 11 kategori, diterjemahkan ke bahasa Indonesia dengan MarianMT (Helsinki-NLP/opus-mt-en-id).

## Metode

1. Preprocessing: case folding, pembersihan, stopword, stemming Sastrawi.
2. TF-IDF: unigram dan bigram, min_df 2, max_df 0,8, sublinear tf.
3. KNN: GridSearchCV dengan F1 makro, hasil terbaik k = 3, weights = distance, metrik cosine. Data dibagi 80 : 20 secara stratified.
4. K-Means: di atas LSA 100 dimensi (TruncatedSVD), 19 klaster, dievaluasi dengan silhouette, NMI, dan ARI.

## Menjalankan

Website: buka folder `infosehat_netlify/infosehat-netlify` dengan server lokal, misalnya
`python -m http.server` lalu buka `http://localhost:8000`. Deploy: Netlify dengan base directory `infosehat_netlify/infosehat-netlify`, tanpa build command.

Memperbarui data setelah melatih ulang model di Colab:

```
python infosehat_netlify/ekspor_json.py model medlineplus_bersih.csv infosehat_netlify/infosehat-netlify/data
```

## Batasan

InfoSehat membantu menemukan bacaan, bukan alat diagnosis.

Dibantu Claude.
