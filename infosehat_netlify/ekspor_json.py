# =========================================
# EKSPOR MODEL KE JSON UNTUK WEBSITE STATIS (NETLIFY)
# Jalankan ulang setiap kali model di notebook dilatih ulang:
#   python ekspor_json.py model medlineplus_bersih.csv infosehat-netlify/data
# =========================================
import json, re, sys
import numpy as np, pandas as pd, joblib
from Sastrawi.Stemmer.StemmerFactory import StemmerFactory
from Sastrawi.StopWordRemover.StopWordRemoverFactory import StopWordRemoverFactory

M = sys.argv[1]; BERSIH = sys.argv[2]; OUT = sys.argv[3]
tfidf = joblib.load(f"{M}/tfidf.joblib"); knn = joblib.load(f"{M}/knn.joblib")
web = pd.read_csv(f"{M}/data_web.csv"); konf = json.load(open(f"{M}/konfigurasi.json"))
bersih = pd.read_csv(BERSIH)
assert list(bersih["id"]) == list(web["id"])

# --- kosakata dan idf
vocab = tfidf.vocabulary_
terms = [None]*len(vocab)
for t, i in vocab.items(): terms[i] = t
idf = tfidf.idf_.round(5).tolist()
p = tfidf.get_params()
print("tfidf params:", {k: p[k] for k in ["ngram_range","min_df","max_df","sublinear_tf","norm","lowercase","token_pattern"]})

# --- matriks dokumen (sudah dinormalisasi L2 oleh TF-IDF)
X = knn._fit_X.tocsr()
norms = np.sqrt(X.multiply(X).sum(axis=1)).A.ravel(); print("norm min/max", norms.min(), norms.max())
docs = []
for r in range(X.shape[0]):
    s, e = X.indptr[r], X.indptr[r+1]
    idx = X.indices[s:e]; val = X.data[s:e]
    order = np.argsort(idx)
    docs.append([idx[order].tolist(), np.round(val[order], 4).tolist()])

# --- peta kata -> kata dasar (Sastrawi) untuk semua kata di korpus yang kata dasarnya ada di kosakata
stemmer = StemmerFactory().create_stemmer()
STOP = sorted(set(StopWordRemoverFactory().get_stop_words()))
stopset = set(STOP)
unigram = {t for t in terms if " " not in t}
kata = set()
for teks in bersih["teks"].astype(str):
    teks = re.sub(r"[^a-z\s]", " ", teks.lower())
    kata.update(k for k in teks.split() if k not in stopset and len(k) > 1)
extra = "haus lelah kelelahan pusing kencing mual muntah batuk demam sesak nyeri gatal benjolan cemas gelisah tidur berkeringat bengkak kesemutan pegal sakit mencret sembelit haid menstruasi pingsan lemas kabur berdebar meriang flu pilek bersin ruam bintik luka berdarah keputihan".split()
kata.update(extra)
stemmap = {}
for k in sorted(kata):
    s = stemmer.stem(k)
    if s != k and (s in unigram or s in set(konf["stopword_tambahan"])):
        stemmap[k] = s
print("kata korpus:", len(kata), "| entri stemmap:", len(stemmap))

meta = {
    "k": int(knn.n_neighbors), "weights": knn.weights,
    "classes": knn.classes_.tolist(),
    "y": knn._y.tolist(),  # label tiap artikel (indeks ke classes)
    "stopwords": STOP, "stopword_tambahan": konf["stopword_tambahan"],
    "nama_klaster": konf["nama_klaster"],
    "stemmap": stemmap,
    "artikel": [{"j": r.judul_id, "e": r.judul_topik, "l": r.label_id, "u": r.url,
                 "s": (str(r.isi_teks_id)[:260].rsplit(" ", 1)[0] + "…"),
                 "c": int(r.klaster), "x": round(float(r.x), 4), "y": round(float(r.y), 4)} for r in web.itertuples()],
}
json.dump({"terms": terms, "idf": idf}, open(f"{OUT}/vocab.json", "w"), ensure_ascii=False, separators=(",", ":"))
json.dump(docs, open(f"{OUT}/docs.json", "w"), separators=(",", ":"))
json.dump(meta, open(f"{OUT}/meta.json", "w"), ensure_ascii=False, separators=(",", ":"))
print("k", meta["k"], meta["weights"], "classes", len(meta["classes"]), "y sample", meta["y"][:5])

# --- isi lengkap artikel untuk jendela "Baca artikel" (dimuat saat dibutuhkan)
json.dump([str(t) for t in web["isi_teks_id"]], open(f"{OUT}/isi.json", "w"), ensure_ascii=False, separators=(",", ":"))
print("isi.json ditulis")
