// =========================================
// MESIN PENCARIAN INFOSEHAT
// Preprocessing + TF-IDF + KNN, sama dengan model Python di notebook.
// Dipakai di browser (window.InfoSehatEngine) dan di Node (module.exports) untuk pengujian.
// =========================================
(function (root) {
  "use strict";

  // kamus sinonim bahasa sehari-hari: keluhan pengguna ditambah istilah yang dipakai di artikel
  var KAMUS_SINONIM = {
    "kencing manis": "diabetes gula darah",
    "darah tinggi": "tekanan darah tinggi hipertensi",
    "kencing": "buang air kecil kemih",
    "pipis": "buang air kecil kemih",
    "anyang": "infeksi saluran kemih",
    "pusing": "sakit kepala",
    "sakit kepala sebelah": "migrain",
    "migren": "migrain",
    "mencret": "diare",
    "sembelit": "sulit buang air besar konstipasi",
    "maag": "lambung asam lambung",
    "dada panas": "heartburn asam lambung",
    "dada perih": "heartburn asam lambung",
    "ulu hati": "heartburn asam lambung",
    "perut perih": "asam lambung",
    "sesak": "sesak napas",
    "pilek": "hidung tersumbat flu",
    "berdahak": "lendir batuk",
    "dahak": "lendir batuk",
    "meriang": "demam",
    "panas dingin": "demam menggigil",
    "tipes": "tifoid demam",
    "tifus": "tifoid demam",
    "mimisan": "hidung berdarah",
    "telinga berdenging": "tinnitus telinga",
    "telat haid": "kehamilan menstruasi terlambat",
    "haid": "menstruasi",
    "keputihan": "vagina cairan infeksi jamur",
    "deg-degan": "jantung berdebar",
    "kaki bengkak": "bengkak edema",
    "pinggang": "punggung bawah ginjal",
    "encok": "punggung bawah nyeri sendi",
    "pegal": "nyeri otot",
    "kesemutan": "mati rasa saraf",
    "kebas": "mati rasa saraf",
    "benjolan": "benjolan tumor",
    "gatal": "gatal kulit ruam",
    "bisul": "kulit infeksi nanah",
    "sakit gigi": "gigi gusi",
    "gusi": "gusi gigi",
    "susah tidur": "insomnia",
    "sulit tidur": "insomnia",
    "sedih": "depresi",
    "stres": "stres cemas",
    "cemas": "kecemasan",
    "lemas": "lelah lemah"
  };

  // kata keterangan yang tidak membedakan penyakit tapi bisa menyesatkan
  // (misalnya "kiri" banyak muncul di artikel jantung: "bilik kiri")
  var KATA_PENGGANGGU = new Set(("kiri kanan belah sebelah terus kadang kali asa rasa suka banget sekali " +
    "parah mulai hari ini kemarin minggu bulan tahun saya aku sudah udah lagi").split(" "));

  // imbuhan untuk stemming cadangan (kata yang tidak ada di peta kata dasar)
  var AWALAN = ["meng", "meny", "mem", "men", "me", "peng", "peny", "pem", "pen", "pe",
                "ber", "be", "ter", "te", "per", "di", "ke", "se"];
  var AKHIRAN = ["kannya", "annya", "kan", "an", "nya", "lah", "kah", "pun", "i"];
  // peluluhan: menyapu -> sapu, menulis -> tulis, memukul -> pukul, mengupas -> kupas
  var LULUH = { meny: "s", peny: "s", men: "t", pen: "t", mem: "p", pem: "p", meng: "k", peng: "k" };

  function Engine(vocab, docs, meta) {
    this.idf = vocab.idf;
    this.indeks = Object.create(null);
    for (var i = 0; i < vocab.terms.length; i++) this.indeks[vocab.terms[i]] = i;
    this.kataDasar = Object.create(null);           // semua unigram di kosakata
    for (var j = 0; j < vocab.terms.length; j++) {
      if (vocab.terms[j].indexOf(" ") < 0) this.kataDasar[vocab.terms[j]] = true;
    }
    this.docs = docs;
    this.meta = meta;
    this.artikel = meta.artikel;
    this.stop = new Set(meta.stopwords);
    this.stopTambahan = new Set(meta.stopword_tambahan);
    this.stemmap = meta.stemmap;
  }

  // ---------- 1. sinonim ----------
  Engine.prototype.tambahSinonim = function (teks) {
    teks = String(teks).toLowerCase();
    Object.keys(KAMUS_SINONIM).forEach(function (asal) {
      if (teks.indexOf(asal) >= 0) teks += " " + KAMUS_SINONIM[asal];
    });
    return teks;
  };

  // ---------- 2. stemming ----------
  Engine.prototype.stemCadangan = function (kata) {
    var kd = this.kataDasar, kandidat = [kata];
    AKHIRAN.forEach(function (a) {
      if (kata.length > a.length + 2 && kata.slice(-a.length) === a) kandidat.push(kata.slice(0, -a.length));
    });
    var dasar = kandidat.slice();
    dasar.forEach(function (k) {
      AWALAN.forEach(function (p) {
        if (k.length > p.length + 2 && k.indexOf(p) === 0) {
          var sisa = k.slice(p.length);
          kandidat.push(sisa);
          if (LULUH[p]) kandidat.push(LULUH[p] + sisa);
          // awalan bertumpuk: memper-, diper-, keber-
          AWALAN.forEach(function (p2) {
            if (sisa.length > p2.length + 2 && sisa.indexOf(p2) === 0) kandidat.push(sisa.slice(p2.length));
          });
        }
      });
    });
    // kandidat terlalu pendek (< 4 huruf) diabaikan supaya tidak salah tebak, mis. "menelan" -> "tel"
    for (var i = 1; i < kandidat.length; i++) if (kandidat[i].length >= 4 && kd[kandidat[i]]) return kandidat[i];
    return kata;
  };

  Engine.prototype.stem = function (kata) {
    if (this.stemmap[kata]) return this.stemmap[kata];
    if (this.kataDasar[kata]) return kata;
    return this.stemCadangan(kata);
  };

  // ---------- 3. preprocessing (sama dengan notebook) ----------
  Engine.prototype.preprocessing = function (teks) {
    var self = this;
    var kata = String(teks).toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/)
      .filter(function (k) { return k.length > 1 && !self.stop.has(k); })
      .map(function (k) { return self.stem(k); })
      .filter(function (k) { return k.length > 1 && !self.stopTambahan.has(k) && !KATA_PENGGANGGU.has(k); });
    return kata;
  };

  // ---------- 4. TF-IDF (ngram 1-2, sublinear tf, normalisasi L2) ----------
  Engine.prototype.vektor = function (kata) {
    var hitung = Object.create(null), i, t;
    for (i = 0; i < kata.length; i++) {
      t = kata[i]; hitung[t] = (hitung[t] || 0) + 1;
      if (i + 1 < kata.length) { t = kata[i] + " " + kata[i + 1]; hitung[t] = (hitung[t] || 0) + 1; }
    }
    var vek = new Map(), norma = 0;
    for (t in hitung) {
      var idx = this.indeks[t];
      if (idx === undefined) continue;
      var w = (1 + Math.log(hitung[t])) * this.idf[idx];
      vek.set(idx, w); norma += w * w;
    }
    norma = Math.sqrt(norma);
    if (norma > 0) vek.forEach(function (w, idx) { vek.set(idx, w / norma); });
    return vek;
  };

  // ---------- 5. KNN ----------
  Engine.prototype.cari = function (keluhan, nArtikel) {
    nArtikel = nArtikel || 5;
    var kata = this.preprocessing(this.tambahSinonim(keluhan));
    var vek = this.vektor(kata);
    if (vek.size === 0) return { kosong: true, kata: kata };

    // kemiripan cosine = perkalian titik (kedua vektor sudah dinormalisasi L2)
    var skor = new Float64Array(this.docs.length);
    for (var d = 0; d < this.docs.length; d++) {
      var ind = this.docs[d][0], bobot = this.docs[d][1], s = 0;
      for (var j = 0; j < ind.length; j++) { var q = vek.get(ind[j]); if (q !== undefined) s += q * bobot[j]; }
      skor[d] = s;
    }
    var urut = Array.from(skor.keys()).sort(function (a, b) { return skor[b] - skor[a]; });

    // voting k tetangga terdekat
    var k = this.meta.k, kelas = this.meta.classes, suara = new Array(kelas.length).fill(0);
    var tetangga = urut.slice(0, k), jarak = tetangga.map(function (i) { return Math.max(0, 1 - skor[i]); });
    var adaNol = jarak.some(function (x) { return x === 0; });
    var self = this;
    tetangga.forEach(function (i, n) {
      var w = self.meta.weights === "distance" ? (adaNol ? (jarak[n] === 0 ? 1 : 0) : 1 / jarak[n]) : 1;
      suara[self.meta.y[i]] += w;
    });
    var total = suara.reduce(function (a, b) { return a + b; }, 0);
    var menang = 0;
    for (var c = 1; c < suara.length; c++) if (suara[c] > suara[menang]) menang = c;

    // klaster K-Means: klaster artikel yang paling mirip
    var klaster = this.artikel[urut[0]].c;
    var tampil = urut.slice(0, nArtikel);
    var terkait = urut.filter(function (i) { return self.artikel[i].c === klaster && tampil.indexOf(i) < 0; }).slice(0, 6);

    return {
      kosong: false,
      kata: kata,
      kategori: kelas[menang],
      yakin: total > 0 ? suara[menang] / total : 0,
      tetangga: tetangga.map(function (i) { return { i: i, label: kelas[self.meta.y[i]], skor: skor[i] }; }),
      artikel: tampil.map(function (i) { return Object.assign({ skor: skor[i] }, self.artikel[i]); }),
      klaster: klaster,
      terkait: terkait.map(function (i) { return self.artikel[i]; }),
      skorTertinggi: skor[urut[0]]
    };
  };

  if (typeof module !== "undefined" && module.exports) module.exports = Engine;
  else root.InfoSehatEngine = Engine;
})(this);
