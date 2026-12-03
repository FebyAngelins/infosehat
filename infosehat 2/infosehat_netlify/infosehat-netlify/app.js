// =========================================
// INFOSEHAT · tampilan aplikasi kartu
// Tab (Cari, Kategori, Peta, Tentang) + lembar baca artikel
// =========================================
(function () {
  "use strict";
  var $ = function (s, akar) { return (akar || document).querySelector(s); };
  var $$ = function (s, akar) { return Array.prototype.slice.call((akar || document).querySelectorAll(s)); };
  var esc = function (t) {
    return String(t).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var persen = function (x) { return Math.round(x * 100) + "%"; };
  var kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)");
  var layarLebar = window.matchMedia("(min-width: 760px)");

  var mesin = null, isiLengkap = null, nArtikel = 5, tabAktif = "cari", sudahMencari = false;

  // =========================================
  // 1. WARNA & IKON PER KATEGORI
  // =========================================
  var IKON = {
    jantung: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z"/>',
    paru: '<path d="M12 4v8"/><path d="M12 11c-1.5-1.3-2.6-3-4.6-3C5.3 8 4 11.5 4 16c0 2 1.2 3 3 3 2.4 0 5-1.6 5-4.5"/><path d="M12 11c1.5-1.3 2.6-3 4.6-3 2.1 0 3.4 3.5 3.4 8 0 2-1.2 3-3 3-2.4 0-5-1.6-5-4.5"/>',
    cerna: '<path d="M9 3.5v4c0 1.4-.8 2-1.8 2.8C5.8 11.4 5 13 5 15a5 5 0 0 0 5 5c2.6 0 3.6-1.8 5.6-1.8A3.4 3.4 0 0 0 19 14.8c0-2-1.8-3.3-3.8-3.3-1.4 0-2.2-.9-2.2-2.2V3.5"/>',
    otak: '<path d="M11.5 5.5A2.8 2.8 0 0 0 6.6 7 3 3 0 0 0 5 12.3 3 3 0 0 0 7.5 18a2.5 2.5 0 0 0 4 .5z"/><path d="M12.5 5.5A2.8 2.8 0 0 1 17.4 7a3 3 0 0 1 1.6 5.3 3 3 0 0 1-2.5 5.7 2.5 2.5 0 0 1-4 .5z"/>',
    tulang: '<path d="M8.5 6.2a2.2 2.2 0 1 0-3 2.6 2.2 2.2 0 1 0 2.6 3l7.7 7.7"/><path d="M15.5 17.8a2.2 2.2 0 1 0 3-2.6 2.2 2.2 0 1 0-2.6-3L8.2 4.5"/>',
    virus: '<circle cx="12" cy="12" r="4.5"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M6 6l2 2M16 16l2 2M6 18l2-2M16 8l2-2"/>',
    pita: '<path d="M12 4.5a3 3 0 0 0-3 3c0 3 5 7.5 6.5 12"/><path d="M12 4.5a3 3 0 0 1 3 3c0 3-5 7.5-6.5 12"/>',
    dna: '<path d="M8 4c0 5 8 6 8 16M16 4c0 5-8 6-8 16"/><path d="M9 8h6M9 16h6M10.5 12h3"/>',
    apel: '<path d="M12 8c-1.5-1-5-1.5-6 2.5S7 19 9.5 19.5c1.2.2 1.7-.5 2.5-.5s1.3.7 2.5.5C17 19 19 14.5 18 10.5S13.5 7 12 8z"/><path d="M12 8c0-2 1-3.5 2.5-4"/>',
    mata: '<path d="M3 12s3.3-6 9-6 9 6 9 6-3.3 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.6"/>',
    bunga: '<circle cx="12" cy="10" r="2.2"/><path d="M12 7.8a2.6 2.6 0 1 1 2.2 2.2 2.6 2.6 0 1 1-2.2 2.2 2.6 2.6 0 1 1-2.2-2.2A2.6 2.6 0 1 1 12 7.8z"/><path d="M12 12.5V20M12 17c-1.5-1.5-3-2-4.5-2"/>'
  };
  var KATEGORI = {
    "Imun & Genetik": { w: "toska", i: "dna" },
    "Infeksi": { w: "mint", i: "virus" },
    "Jantung & Darah": { w: "mawar", i: "jantung" },
    "Kanker": { w: "lavender", i: "pita" },
    "Kesehatan Reproduksi": { w: "mawar", i: "bunga" },
    "Kulit, Mata & Mulut": { w: "langit", i: "mata" },
    "Metabolik & Gizi": { w: "limau", i: "apel" },
    "Otak, Saraf & Mental": { w: "lavender", i: "otak" },
    "Paru & THT": { w: "langit", i: "paru" },
    "Pencernaan & Ginjal": { w: "persik", i: "cerna" },
    "Tulang, Otot & Cedera": { w: "mentega", i: "tulang" }
  };
  function kelasKat(nama) { return "k-" + ((KATEGORI[nama] || {}).w || "mint"); }
  function ikonKat(nama, besar) {
    var k = KATEGORI[nama] || { i: "virus" };
    return '<span class="ikon-kat ' + kelasKat(nama) + '" aria-hidden="true"><svg viewBox="0 0 24 24">' + IKON[k.i] + '</svg></span>';
  }
  var CENTANG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  // =========================================
  // 2. ANIMASI BANTU (Web Animations API)
  // =========================================
  function animasi(el, bingkai, durasi, kurva) {
    if (kurangiGerak.matches || !el.animate) return Promise.resolve();
    if (el._animasi) el._animasi.cancel();
    var a = el.animate(bingkai, { duration: durasi, easing: kurva || "cubic-bezier(0.32, 0.72, 0, 1)", fill: "both" });
    el._animasi = a;
    return a.finished.then(function () { if (el._animasi === a) { a.cancel(); el._animasi = null; } }, function () {});
  }

  // =========================================
  // 3. STATUS
  // =========================================
  function status(teks, keadaan) {
    $("#status-teks").textContent = teks;
    $("#status").dataset.keadaan = keadaan;
  }

  // =========================================
  // 4. TAB + NAVIGASI BAWAH
  // =========================================
  var URUTAN_TAB = ["cari", "kategori", "peta", "tentang"];
  var indeksSorot = null;
  function geserSorot() {
    var i = URUTAN_TAB.indexOf(tabAktif), sorot = $(".nav-sorot");
    var akhir = "translateX(" + (i * 100) + "%)";
    if (indeksSorot !== null && indeksSorot !== i && sorot.animate && !kurangiGerak.matches) {
      // sorotan meluncur dan sedikit memanjang seperti cairan, lalu memantul
      var dari = indeksSorot * 100, tengah = (dari + i * 100) / 2;
      sorot.animate([
        { transform: "translateX(" + dari + "%) scale(1, 1)" },
        { transform: "translateX(" + tengah + "%) scale(1.22, 0.88)", offset: 0.45 },
        { transform: "translateX(" + (i * 100 + (i > indeksSorot ? 3 : -3)) + "%) scale(0.97, 1.04)", offset: 0.78 },
        { transform: akhir + " scale(1, 1)" }
      ], { duration: 560, easing: "cubic-bezier(0.32, 0.72, 0, 1)" });
      // ikon tab baru melompat kecil
      var ikon = $('.navbar [data-tab="' + tabAktif + '"] svg');
      ikon.animate([
        { transform: "translateY(0) scale(1)" },
        { transform: "translateY(-5px) scale(1.18)", offset: 0.4 },
        { transform: "translateY(1px) scale(0.96)", offset: 0.75 },
        { transform: "translateY(0) scale(1)" }
      ], { duration: 520, easing: "cubic-bezier(0.32, 0.72, 0, 1)" });
    }
    sorot.style.transform = akhir;
    indeksSorot = i;
  }
  function tukarTab(nama) {
    if (nama === tabAktif) { window.scrollTo({ top: 0, behavior: kurangiGerak.matches ? "auto" : "smooth" }); return; }
    var arah = URUTAN_TAB.indexOf(nama) > URUTAN_TAB.indexOf(tabAktif) ? 1 : -1;
    var lama = $('[data-layar="' + tabAktif + '"]'), baru = $('[data-layar="' + nama + '"]');
    lama.hidden = true;
    baru.hidden = false;
    tabAktif = nama;
    $$(".navbar button").forEach(function (b) {
      if (b.dataset.tab === nama) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    geserSorot();
    window.scrollTo(0, 0);
    animasi(baru, [
      { opacity: 0, transform: "translateX(" + (arah * 24) + "px)" },
      { opacity: 1, transform: "none" }
    ], 420);
    if (nama === "peta") requestAnimationFrame(gambarPeta);
    try { history.replaceState(null, "", nama === "cari" ? location.pathname : "#" + nama); } catch (e) {}
  }
  $$(".navbar button").forEach(function (b) { b.addEventListener("click", function () { tukarTab(b.dataset.tab); }); });

  // =========================================
  // 5. MUAT DATA MODEL
  // =========================================
  var muat = function (f) { return fetch("data/" + f).then(function (r) { if (!r.ok) throw new Error(f); return r.json(); }); };
  function muatModel() {
    status("Memuat data…", "muat");
    Promise.all([muat("vocab.json"), muat("docs.json"), muat("meta.json")])
      .then(function (d) {
        mesin = new InfoSehatEngine(d[0], d[1], d[2]);
        var nKlaster = Object.keys(mesin.meta.nama_klaster).length;
        $("#keluhan").disabled = false; $("#tombol-cari").disabled = false;
        $("#info-k").textContent = mesin.meta.k;
        $("#info-klaster").textContent = nKlaster;
        $("#info-jumlah").textContent = mesin.artikel.length;
        hitungNaik($("#st-artikel"), mesin.artikel.length);
        hitungNaik($("#st-kategori"), mesin.meta.classes.length);
        hitungNaik($("#st-klaster"), nKlaster);
        status(mesin.artikel.length + " artikel siap", "siap");
        if (tabAktif === "cari") $("#keluhan").focus({ preventScroll: true });
        bangunKategori();
        bangunLatih();
        jejak($("#keluhan-jejak").value);
        if (tabAktif === "peta") gambarPeta();
      })
      .catch(function () {
        status("Data gagal dimuat", "galat");
        $("#hasil").innerHTML = '<div class="peringatan" role="alert">Data model gagal dimuat, jadi pencarian belum bisa dipakai. ' +
          'Periksa koneksi internet, lalu <button type="button" id="coba-lagi" class="tombol-utama">Muat ulang data</button></div>';
        $("#coba-lagi").addEventListener("click", function () {
          $("#hasil").innerHTML = '<p class="memuat">Memuat ulang data…</p>'; muatModel();
        });
      });
  }
  // angka statistik naik dari 0 (sekali, saat data siap)
  function hitungNaik(el, target) {
    if (kurangiGerak.matches) { el.textContent = target; return; }
    var mulai = performance.now(), lama = 900;
    (function langkah(t) {
      var p = Math.min(1, (t - mulai) / lama), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * e);
      if (p < 1) requestAnimationFrame(langkah);
    })(mulai);
  }

  // =========================================
  // 6. PENCARIAN
  // =========================================
  function galat(teks) { var el = $("#pesan-galat"); el.textContent = teks; el.hidden = !teks; }

  function jalankan() {
    if (!mesin) return;
    var keluhan = $("#keluhan").value.trim();
    if (!keluhan) { galat('Tulis keluhanmu dulu, misalnya "sakit kepala dan mual".'); $("#keluhan").focus(); return; }
    galat("");
    var r = mesin.cari(keluhan, nArtikel);
    var hasil = $("#hasil");
    if (r.kosong) {
      hasil.innerHTML = '<p class="peringatan muncul">Tidak ada kata dari keluhanmu yang dikenali. Tulis gejalanya lebih spesifik, misalnya bagian tubuh yang sakit dan seperti apa rasanya.</p>';
      return;
    }
    hasil.innerHTML = htmlHasil(r);
    Array.prototype.forEach.call(hasil.children, function (el, i) { el.classList.add("muncul"); el.style.setProperty("--i", i); });
    pasangBaca(hasil, r.kategori);
    $("#jumlah").addEventListener("change", function () { nArtikel = +this.value; jalankan(); });
    $("[data-jejak]", hasil).addEventListener("click", function () {
      $("#keluhan-jejak").value = keluhan; pilihPanel("alur"); tukarTab("tentang"); jejak(keluhan);
    });
    // maskot ikut bereaksi saat hasil keluar
    reaksiMaskot("senang", r.yakin >= 0.6 ? "Ketemu! Kategori " + r.kategori + " paling cocok." : "Ini tebakan terbaikku. Coba tulis lebih rinci kalau kurang pas.", 1400);
    sudahMencari = true;
    // di ponsel, gulir ke hasil
    if (!window.matchMedia("(min-width: 1000px)").matches) {
      hasil.scrollIntoView({ behavior: kurangiGerak.matches ? "auto" : "smooth", block: "start" });
    }
  }

  function barisArtikel(i, judul, sub, skor, atas) {
    var a = mesin.artikel[i];
    return '<li><button type="button" data-baca="' + i + '"' + (skor != null ? ' data-skor="' + skor + '"' : "") + '>' +
      ikonKat(a.l) + '<span class="judul-baris">' + esc(judul) + '<small>' + esc(sub) + '</small></span>' +
      (skor != null ? '<span class="skor' + (atas ? " atas" : "") + '">' + skor.toFixed(2) + '</span>' : "") +
      '</button></li>';
  }

  function htmlHasil(r) {
    var h = "";
    if (r.skorTertinggi < 0.1) h += '<p class="peringatan">Keluhanmu kurang mirip dengan artikel yang ada, jadi hasil ini kurang meyakinkan. Coba jelaskan dengan lebih rinci.</p>';

    // kartu vonis kategori
    var menang = r.tetangga.filter(function (t) { return t.label === r.kategori; }).length;
    h += '<section class="vonis ' + kelasKat(r.kategori) + '" aria-label="Perkiraan kategori">' +
      '<div class="vonis-atas">' + ikonKat(r.kategori) +
      '<div><p class="label">Perkiraan kategori</p><p class="kategori">' + esc(r.kategori) + '</p></div></div>' +
      '<div class="vonis-angka"><div><b>' + persen(r.yakin) + '</b><small>bobot suara</small></div></div>' +
      '<div class="segmen" aria-hidden="true">' + r.tetangga.map(function (t, j) {
        return '<span class="' + (t.label === r.kategori ? "isi" : "") + '" style="--j:' + j + '"></span>';
      }).join("") + '</div>' +
      '<p class="sepakat">' + menang + ' dari ' + r.tetangga.length + ' artikel terdekat memilih kategori ini</p>' +
      '<ol class="suara">';
    r.tetangga.forEach(function (t) {
      var a = mesin.artikel[t.i];
      h += '<li class="' + (t.label === r.kategori ? "menang" : "") + '"><button type="button" data-baca="' + t.i + '" data-skor="' + t.skor + '">' +
        '<span class="centang" aria-hidden="true">' + (t.label === r.kategori ? CENTANG : "") + '</span>' +
        '<span class="judul-baris">' + esc(a.j) + '<small>' + esc(t.label) + '</small></span>' +
        '<span class="skor">' + t.skor.toFixed(2) + '</span></button></li>';
    });
    h += '</ol></section>';

    // daftar artikel relevan
    h += '<div class="blok-judul"><h3>Artikel paling relevan</h3><label><span class="sr">Jumlah artikel</span><select id="jumlah">' +
      [3, 5, 8, 10].map(function (n) { return '<option value="' + n + '"' + (n === nArtikel ? " selected" : "") + '>' + n + ' artikel</option>'; }).join("") +
      '</select></label></div><ol class="daftar-artikel">';
    r.artikel.forEach(function (a, k) {
      var i = mesin.artikel.findIndex(function (x) { return x.u === a.u; });
      h += barisArtikel(i, a.j, a.l, a.skor, k === 0);
    });
    h += '</ol>';

    // topik terkait dari klaster yang sama
    if (r.terkait.length) {
      h += '<div class="blok-judul"><h3>Topik terkait</h3></div><p class="catatan">Dari klaster K-Means yang sama: ' + esc(mesin.meta.nama_klaster[r.klaster] || "") + '</p><ul class="terkait">';
      r.terkait.forEach(function (a) {
        h += '<li><button type="button" class="' + kelasKat(a.l) + '" data-baca="' + mesin.artikel.indexOf(a) + '">' + esc(a.j) + '</button></li>';
      });
      h += '</ul>';
    }
    h += '<button type="button" class="tombol-jejak" data-jejak>' +
      '<span class="fitur-ikon k-langit"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="6" r="2.2"/><circle cx="18" cy="12" r="2.2"/><circle cx="6" cy="18" r="2.2"/><path d="M8.2 6.5c5 .5 7.6 2.3 7.8 4.6M15.8 13c-.4 2.6-3.2 4.4-7.6 4.8"/></svg></span>' +
      '<span><b>Lihat cara kerjanya untuk keluhan ini</b><small>Preprocessing, TF-IDF, cosine, voting KNN, dan klaster</small></span></button>';
    return h;
  }

  function pasangBaca(akar, kategoriCari) {
    $$("[data-baca]", akar).forEach(function (b) {
      b.addEventListener("click", function () {
        bacaArtikel(+b.dataset.baca, b.dataset.skor ? +b.dataset.skor : null, b);
      });
    });
  }

  $("#form-cari").addEventListener("submit", function (e) { e.preventDefault(); jalankan(); });
  $("#keluhan").addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); jalankan(); } });
  $("#keluhan").addEventListener("input", function () { galat(""); });
  $$(".contoh .chip").forEach(function (b) {
    b.addEventListener("click", function () { $("#keluhan").value = b.textContent.trim(); jalankan(); });
  });

  // =========================================
  // 6b. MASKOT YANG BEREAKSI SAAT DISENTUH
  // =========================================
  var maskot = $("#maskot"), gelembung = $("#gelembung"), tundaReaksi, tundaGelembung;
  var sentuhan = [], urutanPesan = 0;
  var PESAN = [
    "Hai! Ceritakan keluhanmu di kotak bawah, nanti aku bantu carikan bacaannya.",
    "Jangan lupa minum air putih ya, minimal 8 gelas sehari.",
    "Aku bukan dokter, tapi aku bisa bantu cari artikel yang cocok.",
    "Tidur cukup 7 sampai 9 jam bikin badan lebih segar.",
    "Coba tulis bagian tubuh yang sakit dan rasanya seperti apa.",
    "Jalan kaki 30 menit sehari sudah bagus buat jantung.",
    "Kalau keluhan berat atau tidak membaik, periksa ke dokter ya."
  ];
  function tampilkanGelembung(teks, lama) {
    clearTimeout(tundaGelembung);
    gelembung.textContent = teks;
    var baru = gelembung.hidden;
    gelembung.hidden = false;
    if (baru) animasi(gelembung, [{ opacity: 0, transform: "scale(0.6) translateY(8px)" }, { opacity: 1, transform: "none" }], 380);
    tundaGelembung = setTimeout(function () {
      animasi(gelembung, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(0.8)" }], 200, "cubic-bezier(0.4, 0, 1, 1)")
        .then(function () { gelembung.hidden = true; });
    }, lama || 2800);
  }
  function reaksiMaskot(jenis, teks, lama) {
    clearTimeout(tundaReaksi);
    maskot.classList.remove("senang", "malu", "pusing", "lompat");
    void maskot.getBoundingClientRect();          // mulai ulang animasi
    maskot.classList.add(jenis);
    tundaReaksi = setTimeout(function () { maskot.classList.remove(jenis); }, lama || 1200);
    if (teks) tampilkanGelembung(teks, 3200);
  }
  maskot.addEventListener("click", function () {
    var kini = Date.now();
    sentuhan = sentuhan.filter(function (t) { return kini - t < 1800; });
    sentuhan.push(kini);
    if (sentuhan.length >= 6) { reaksiMaskot("pusing", "Waduh, pusing… pelan-pelan dong!", 1400); sentuhan = []; return; }
    if (sentuhan.length === 4) { reaksiMaskot("malu", "Hihi, geli!", 1000); return; }
    var teks = !sudahMencari && urutanPesan === 0 ? PESAN[0] : PESAN[1 + urutanPesan % (PESAN.length - 1)];
    urutanPesan++;
    reaksiMaskot("senang", teks, 1100);
  });
  // berkedip saat kursor mendekat
  maskot.addEventListener("pointerenter", function () {
    if (maskot.classList.length > 1) return;
    maskot.classList.add("kedip"); setTimeout(function () { maskot.classList.remove("kedip"); }, 150);
  });
  // mata mengikuti kursor (perangkat bermouse saja)
  var bisaHover = window.matchMedia("(hover: hover) and (pointer: fine)"), menunggu = false, posKursor = null;
  window.addEventListener("pointermove", function (e) {
    if (!bisaHover.matches || kurangiGerak.matches || tabAktif !== "cari") return;
    posKursor = e;
    if (menunggu) return;
    menunggu = true;
    requestAnimationFrame(function () {
      menunggu = false;
      var r = maskot.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * 0.42;
      var dx = posKursor.clientX - cx, dy = posKursor.clientY - cy, d = Math.hypot(dx, dy) || 1;
      var g = Math.min(2.8, d / 60);
      $$(".pupil", maskot).forEach(function (p) { p.style.transform = "translate(" + (dx / d * g).toFixed(2) + "px," + (dy / d * g).toFixed(2) + "px)"; });
    });
  });

  // =========================================
  // 6c. CARA KERJA MODEL (jejak langkah demi langkah)
  // =========================================
  var namaTerm = null;
  function istilah(idx) {
    if (!namaTerm) { namaTerm = []; for (var t in mesin.indeks) namaTerm[mesin.indeks[t]] = t; }
    return namaTerm[idx];
  }
  function chip(teks, jenis) { return '<span class="tok' + (jenis ? " " + jenis : "") + '">' + esc(teks) + '</span>'; }
  function batang(label, nilai, maks, teksNilai, kelas) {
    var lebar = maks > 0 ? Math.max(3, Math.round(nilai / maks * 100)) : 0;
    return '<div class="batang ' + (kelas || "") + '"><span class="batang-label">' + label + '</span>' +
      '<span class="batang-jalur"><span class="batang-isi" style="--w:' + lebar + '%"></span></span>' +
      '<span class="batang-nilai">' + teksNilai + '</span></div>';
  }
  function langkah(no, judul, jelas, contoh, warna) {
    return '<li class="langkah-alur ' + (warna || "k-mint") + '"><span class="no-alur">' + no + '</span>' +
      '<div class="isi-alur"><h3>' + judul + '</h3><p class="jelas">' + jelas + '</p>' +
      (contoh ? '<div class="contoh-alur">' + contoh + '</div>' : "") + '</div></li>';
  }

  // hitung ulang setiap tahap memakai fungsi mesin yang sama dengan pencarian
  function jejak(teks) {
    if (!mesin) return;
    teks = String(teks || "").trim();
    var ol = $("#alur");
    if (!teks) { ol.innerHTML = '<li class="peringatan">Tulis contoh keluhan dulu.</li>'; return; }
    var kecil = teks.toLowerCase();
    var denganSinonim = mesin.tambahSinonim(teks);
    var tambahan = denganSinonim.slice(kecil.length).trim();
    var token = denganSinonim.replace(/[^a-z\s]/g, " ").split(/\s+/).filter(function (k) { return k.length > 1; });
    var tanpaStop = token.filter(function (k) { return !mesin.stop.has(k); });
    var dasar = tanpaStop.map(function (k) { return mesin.stem(k); });
    var akhir = mesin.preprocessing(denganSinonim);
    var sisa = akhir.slice(), dibuangAkhir = [];
    dasar.forEach(function (k) { var p = sisa.indexOf(k); if (p >= 0) sisa.splice(p, 1); else dibuangAkhir.push(k); });
    var vek = mesin.vektor(akhir);
    var r = mesin.cari(teks, 5);
    var h = "";

    // 1. teks asli
    h += langkah(1, "Keluhan masuk", "Teks yang kamu tulis, apa adanya.", '<p class="kutip">"' + esc(teks) + '"</p>', "k-mint");

    // 2. sinonim
    h += langkah(2, "Tambah padanan istilah",
      "Kata sehari-hari ditambah istilah yang dipakai artikel, supaya keluhan dan artikel memakai kosakata yang sama.",
      tambahan ? kecil.split(/\s+/).map(function (k) { return chip(k); }).join("") + ' <span class="panah">+</span> ' +
        tambahan.split(/\s+/).map(function (k) { return chip(k, "baru"); }).join("")
        : '<p class="kecil">Tidak ada istilah sehari-hari yang perlu ditambah padanannya.</p>', "k-toska");

    // 3. case folding + pembersihan
    h += langkah(3, "Case folding dan pembersihan",
      "Semua huruf dikecilkan, angka dan tanda baca dibuang, lalu teks dipecah menjadi kata (tokenisasi).",
      token.map(function (k) { return chip(k); }).join("") + '<p class="kecil">' + token.length + ' kata</p>', "k-langit");

    // 4. stopword
    h += langkah(4, "Hapus stopword",
      "Kata umum yang tidak membawa makna (dan, yang, di, saya, …) dibuang. Daftarnya " + (mesin.stop.size + mesin.stopTambahan.size) + " kata.",
      token.map(function (k) { return chip(k, mesin.stop.has(k) ? "buang" : ""); }).join("") +
        '<p class="kecil">Tersisa ' + tanpaStop.length + ' dari ' + token.length + ' kata</p>', "k-lavender");

    // 5. stemming
    h += langkah(5, "Stemming ke kata dasar",
      "Imbuhan dilepas supaya \u201cberkeringat\u201d dan \u201ckeringat\u201d dihitung sebagai kata yang sama (Sastrawi).",
      tanpaStop.map(function (k, n) {
        return dasar[n] !== k ? '<span class="ubah">' + chip(k, "buang") + '<span class="panah">→</span>' + chip(dasar[n], "baru") + '</span>' : chip(k);
      }).join("") + (dibuangAkhir.length ? '<p class="kecil">Kata yang tidak membantu (mis. kiri, kanan, sering) juga dibuang: ' + dibuangAkhir.map(function (k) { return chip(k, "buang"); }).join("") + '</p>' : ""),
      "k-persik");

    // 6. TF-IDF
    var bobot = []; vek.forEach(function (w, idx) { bobot.push({ t: istilah(idx), w: w }); });
    bobot.sort(function (p, q) { return q.w - p.w; });
    var tidakDikenal = akhir.filter(function (k) { return mesin.indeks[k] === undefined; });
    h += langkah(6, "Ubah jadi vektor TF-IDF",
      "Setiap kata dan pasangan dua kata diberi bobot: makin jarang kata itu muncul di semua artikel, makin besar bobotnya. Hasilnya satu vektor dengan " +
        mesin.idf.length.toLocaleString("id-ID") + " dimensi, tapi hanya " + vek.size + " yang tidak nol. Ini representasi teks yang dipakai model (bukan embedding neural).",
      bobot.length ? bobot.slice(0, 8).map(function (b) { return batang(esc(b.t), b.w, bobot[0].w, b.w.toFixed(2)); }).join("") +
        (tidakDikenal.length ? '<p class="kecil">Tidak ada di kosakata, jadi diabaikan: ' + tidakDikenal.map(function (k) { return chip(k, "buang"); }).join("") + '</p>' : "")
        : '<p class="kecil">Tidak ada kata yang dikenali kosakata model, jadi pencarian berhenti di sini.</p>', "k-mentega");

    if (!r.kosong) {
      // 7. cosine similarity
      h += langkah(7, "Bandingkan dengan semua artikel",
        "Vektor keluhan dibandingkan dengan " + mesin.artikel.length + " vektor artikel memakai cosine similarity (0 = tidak mirip, 1 = sama persis).",
        r.artikel.map(function (a) { return batang(esc(a.j), a.skor, r.artikel[0].skor, a.skor.toFixed(3)); }).join(""), "k-limau");

      // 8. voting KNN
      var suara = {};
      var rinci = r.tetangga.map(function (t) {
        var d = Math.max(0, 1 - t.skor), w = d > 0 ? 1 / d : 1;
        suara[t.label] = (suara[t.label] || 0) + w;
        return '<tr><td>' + esc(mesin.artikel[t.i].j) + '<small>' + esc(t.label) + '</small></td><td>' + t.skor.toFixed(3) + '</td><td>' + d.toFixed(3) + '</td><td>' + w.toFixed(2) + '</td></tr>';
      }).join("");
      var total = Object.keys(suara).reduce(function (s, k) { return s + suara[k]; }, 0);
      var urutSuara = Object.keys(suara).sort(function (p, q) { return suara[q] - suara[p]; });
      h += langkah(8, "KNN: " + mesin.meta.k + " tetangga terdekat memberi suara",
        "Tiga artikel paling mirip memilih kategorinya masing-masing. Karena memakai bobot jarak (weights = distance), artikel yang lebih dekat suaranya lebih besar: bobot = 1 ÷ jarak, dengan jarak = 1 − cosine.",
        '<div class="tabel-gulir"><table class="tabel-suara"><thead><tr><th>Tetangga</th><th>Cosine</th><th>Jarak</th><th>Bobot</th></tr></thead><tbody>' + rinci + '</tbody></table></div>' +
        urutSuara.map(function (k) { return batang(esc(k), suara[k], total, persen(suara[k] / total), k === r.kategori ? "menang" : ""); }).join(""), "k-mawar");

      // 9. K-Means
      h += langkah(9, "K-Means: cari klaster topik",
        "Secara terpisah, semua artikel sudah dikelompokkan ke " + Object.keys(mesin.meta.nama_klaster).length + " klaster tanpa label. Artikel teratas ada di klaster " + r.klaster + ", jadi artikel lain di klaster itu ditawarkan sebagai topik terkait.",
        chip("Klaster " + r.klaster + ": " + (mesin.meta.nama_klaster[r.klaster] || ""), "baru") +
          '<p class="kecil">Topik terkait: ' + (r.terkait.slice(0, 4).map(function (a) { return esc(a.j); }).join(", ") || "tidak ada") + '</p>', "k-lavender");

      // 10. hasil
      h += langkah(10, "Hasil",
        "Kategori dengan suara terbanyak menjadi perkiraan, artikel diurutkan dari cosine tertinggi.",
        '<div class="hasil-alur ' + kelasKat(r.kategori) + '">' + ikonKat(r.kategori) + '<div><b>' + esc(r.kategori) + '</b><small>bobot suara ' + persen(r.yakin) + '</small></div></div>' +
          '<button type="button" class="tombol-utama" id="ke-hasil">Buka hasil pencarian</button>', "k-mint");
    }
    ol.innerHTML = h;
    $$(".langkah-alur", ol).forEach(function (el, i) { el.classList.add("muncul"); el.style.setProperty("--i", i * 1.6); });
    var ke = $("#ke-hasil");
    if (ke) ke.addEventListener("click", function () { $("#keluhan").value = teks; tukarTab("cari"); jalankan(); });
  }
  $("#form-jejak").addEventListener("submit", function (e) { e.preventDefault(); jejak($("#keluhan-jejak").value); });

  // proses pembuatan model (panel kedua)
  function bangunLatih() {
    var hitung = {}, n = mesin.artikel.length;
    mesin.artikel.forEach(function (a) { hitung[a.l] = (hitung[a.l] || 0) + 1; });
    var maks = Math.max.apply(null, Object.keys(hitung).map(function (k) { return hitung[k]; }));
    var nUji = Math.ceil(n * 0.2), nLatih = n - nUji, h = "";
    h += langkah(1, "Ambil data", "File XML Health Topics dari MedlinePlus (NIH) diunduh: 1.016 topik kesehatan berbahasa Inggris, lengkap dengan judul, ringkasan, dan grup topiknya.", "", "k-mint");
    h += langkah(2, "Beri label kategori", "Grup topik MedlinePlus dipetakan ke 11 kategori penyakit. Topik tanpa grup penyakit yang jelas dibuang, tersisa " + n + " artikel.",
      mesin.meta.classes.slice().sort(function (p, q) { return hitung[q] - hitung[p]; }).map(function (k) { return batang(esc(k), hitung[k], maks, hitung[k], kelasKat(k)); }).join(""), "k-toska");
    h += langkah(3, "Terjemahkan", "Teks diterjemahkan ke bahasa Indonesia dengan model MarianMT (Helsinki-NLP opus-mt-en-id) di Google Colab memakai GPU.", "", "k-langit");
    h += langkah(4, "Preprocessing", "Sama seperti pada keluhan: case folding, pembersihan, stopword (" + (mesin.stop.size + mesin.stopTambahan.size) + " kata), dan stemming Sastrawi.",
      chip("Penyakit Ginjal Kronis") + '<span class="panah">→</span>' + chip("sakit", "baru") + chip("ginjal", "baru") + chip("kronis", "baru"), "k-lavender");
    h += langkah(5, "TF-IDF", "Kosakata dibangun dari semua artikel: unigram dan bigram, kata yang muncul di minimal 2 artikel dan di maksimal 80% artikel, dengan sublinear tf.",
      '<div class="angka-besar"><b>' + mesin.idf.length.toLocaleString("id-ID") + '</b><span>istilah di kosakata</span></div>', "k-persik");
    h += langkah(6, "Bagi data latih dan uji", "Data dibagi 80 : 20 secara bertingkat (stratified), supaya proporsi tiap kategori sama di kedua bagian.",
      '<div class="bagi"><span style="flex:' + nLatih + '">Latih ' + nLatih + '</span><span style="flex:' + nUji + '">Uji ' + nUji + '</span></div>', "k-mentega");
    h += langkah(7, "Latih KNN", "GridSearchCV mencoba beberapa nilai k dan cara pembobotan dengan validasi silang, memakai F1 makro sebagai ukuran. Yang terbaik: k = " + mesin.meta.k + ", weights = " + mesin.meta.weights + ", metrik cosine.",
      chip("k = " + mesin.meta.k, "baru") + chip("weights = " + mesin.meta.weights, "baru") + chip("metric = cosine", "baru"), "k-mawar");
    h += langkah(8, "Latih K-Means", "Vektor TF-IDF diringkas menjadi 100 dimensi dengan LSA (TruncatedSVD), lalu dikelompokkan dengan K-Means. Kualitas klaster dinilai dengan silhouette, NMI, dan ARI.",
      '<div class="angka-besar"><b>' + Object.keys(mesin.meta.nama_klaster).length + '</b><span>klaster topik</span></div>', "k-limau");
    h += langkah(9, "Simpan dan pasang di web", "Model disimpan, lalu bobot TF-IDF, label, dan klaster diekspor ke JSON. Web ini menghitung ulang preprocessing, TF-IDF, dan KNN langsung di browser, hasilnya sama dengan Python.", "", "k-mint");
    $("#latih").innerHTML = h;
  }

  // segmented control: pilih panel
  function pilihPanel(nama) {
    var alur = nama === "alur";
    $("#tab-alur").setAttribute("aria-selected", String(alur)); $("#tab-latih").setAttribute("aria-selected", String(!alur));
    $("#tab-alur").tabIndex = alur ? 0 : -1; $("#tab-latih").tabIndex = alur ? -1 : 0;
    $(".segmen-pilih").classList.toggle("kanan", !alur);
    var tampil = $(alur ? "#panel-alur" : "#panel-latih"), sembunyi = $(alur ? "#panel-latih" : "#panel-alur");
    if (!tampil.hidden) return;
    sembunyi.hidden = true; tampil.hidden = false;
    animasi(tampil, [{ opacity: 0, transform: "translateX(" + (alur ? -20 : 20) + "px)" }, { opacity: 1, transform: "none" }], 380);
    if (!alur) $$(".langkah-alur", tampil).forEach(function (el, i) { el.classList.remove("muncul"); void el.offsetWidth; el.classList.add("muncul"); el.style.setProperty("--i", i); });
  }
  $("#tab-alur").addEventListener("click", function () { pilihPanel("alur"); });
  $("#tab-latih").addEventListener("click", function () { pilihPanel("latih"); });
  $(".segmen-pilih").addEventListener("keydown", function (e) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    var ke = e.key === "ArrowRight" ? "latih" : "alur"; pilihPanel(ke); $("#tab-" + ke).focus();
  });

  // =========================================
  // 7. KATEGORI
  // =========================================
  function bangunKategori() {
    var hitung = {};
    mesin.artikel.forEach(function (a) { hitung[a.l] = (hitung[a.l] || 0) + 1; });
    $("#grid-kategori").innerHTML = mesin.meta.classes.map(function (nama) {
      return '<li><button type="button" class="' + kelasKat(nama) + '" data-kat="' + esc(nama) + '" aria-pressed="false">' +
        ikonKat(nama) + '<span><b>' + esc(nama) + '</b><small>' + (hitung[nama] || 0) + ' artikel</small></span></button></li>';
    }).join("");
    $$("#grid-kategori button").forEach(function (b) {
      b.addEventListener("click", function () { tampilkanKategori(b.dataset.kat, b); });
    });
  }
  function tampilkanKategori(nama, tombol) {
    var kotak = $("#daftar-kategori");
    var sama = tombol.getAttribute("aria-pressed") === "true";
    $$("#grid-kategori button").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
    if (sama) { kotak.hidden = true; return; }
    tombol.setAttribute("aria-pressed", "true");
    var idx = [];
    mesin.artikel.forEach(function (a, i) { if (a.l === nama) idx.push(i); });
    idx.sort(function (p, q) { return mesin.artikel[p].j.localeCompare(mesin.artikel[q].j, "id"); });
    kotak.innerHTML = '<div class="blok-judul"><h3>' + esc(nama) + '</h3><span class="skor">' + idx.length + ' artikel</span></div>' +
      '<ol class="daftar-artikel">' + idx.map(function (i) {
        var a = mesin.artikel[i];
        return barisArtikel(i, a.j, "Klaster " + a.c + ": " + (mesin.meta.nama_klaster[a.c] || ""), null);
      }).join("") + '</ol>';
    kotak.hidden = false;
    pasangBaca(kotak, null);
    animasi(kotak, [{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }], 420);
    kotak.scrollIntoView({ behavior: kurangiGerak.matches ? "auto" : "smooth", block: "start" });
  }

  // =========================================
  // 8. LEMBAR BACA ARTIKEL
  // =========================================
  var lembar = $("#lembar"), pemicuLembar = null;
  function bacaArtikel(i, skor, dari) {
    var a = mesin.artikel[i];
    pemicuLembar = dari || document.activeElement;
    var meta = '<li>Klaster ' + a.c + ': ' + esc(mesin.meta.nama_klaster[a.c] || "") + '</li>';
    if (skor != null) meta += '<li>Kemiripan ' + skor.toFixed(2) + '</li>';
    $("#isi-baca").innerHTML =
      '<div class="baca-sampul ' + kelasKat(a.l) + '">' + ikonKat(a.l) +
      '<p class="baca-asli">' + esc(a.l) + '</p>' +
      '<h2 class="baca-judul" id="baca-judul">' + esc(a.j) + '</h2>' +
      '<p class="baca-asli">Judul asli: ' + esc(a.e) + '</p>' +
      '<ul class="baca-meta">' + meta + '</ul></div>' +
      '<div class="baca-isi" id="baca-isi"><p class="memuat">Memuat isi artikel…</p></div>' +
      '<p class="baca-sumber"><a href="' + esc(a.u) + '" target="_blank" rel="noopener">Baca sumber asli di MedlinePlus (bahasa Inggris)</a></p>';
    $("#isi-baca").scrollTop = 0;
    if (!lembar.open) {
      lembar.showModal();
      $("#tutup-lembar").focus();
      var dariBawah = !layarLebar.matches;
      animasi(lembar, [
        { transform: dariBawah ? "translateY(100%)" : "translateX(48px)", opacity: dariBawah ? 1 : 0 },
        { transform: "none", opacity: 1 }
      ], 520);
    }
    ambilIsi().then(function (isi) {
      var teks = isi[i] || a.s;
      var paragraf = teks.split(/(?<=[.!?])\s+(?=[A-Z])/).reduce(function (acc, kal) {
        var akhir = acc[acc.length - 1];
        if (!akhir || akhir.length > 380) acc.push(kal); else acc[acc.length - 1] = akhir + " " + kal;
        return acc;
      }, []);
      $("#baca-isi").innerHTML = paragraf.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("");
    }).catch(function () {
      $("#baca-isi").innerHTML = '<p>' + esc(a.s) + '</p><p class="peringatan">Isi lengkap gagal dimuat, jadi yang tampil hanya ringkasan. Buka sumber aslinya di bawah.</p>';
    });
  }
  function tutupLembar() {
    if (!lembar.open || lembar._menutup) return;
    lembar._menutup = true;
    var keBawah = !layarLebar.matches;
    animasi(lembar, [
      { transform: "none", opacity: 1 },
      { transform: keBawah ? "translateY(100%)" : "translateX(48px)", opacity: keBawah ? 1 : 0 }
    ], 280, "cubic-bezier(0.4, 0, 1, 1)").then(function () {
      lembar.close(); lembar._menutup = false;
      if (pemicuLembar && document.contains(pemicuLembar) && pemicuLembar.offsetParent !== null) pemicuLembar.focus();
    });
  }
  function ambilIsi() {
    if (isiLengkap) return Promise.resolve(isiLengkap);
    return muat("isi.json").then(function (d) { isiLengkap = d; return d; });
  }
  $("#tutup-lembar").addEventListener("click", tutupLembar);
  lembar.addEventListener("cancel", function (e) { e.preventDefault(); tutupLembar(); });   // tombol Esc
  lembar.addEventListener("click", function (e) {                                          // klik di luar lembar
    if (e.target !== lembar) return;
    var r = lembar.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) tutupLembar();
  });

  // =========================================
  // 9. PETA TOPIK
  // =========================================
  var sorot = null, titik = [];
  function warna(c, n) { return "hsl(" + (Math.round((c * 360) / n + 150) % 360) + " 40% 60%)"; }

  function gambarPeta() {
    if (!mesin || tabAktif !== "peta") return;
    var kanvas = $("#peta"), ctx = kanvas.getContext("2d");
    var rasio = window.devicePixelRatio || 1, w = kanvas.clientWidth, h = kanvas.clientHeight;
    if (!w || !h) return;
    kanvas.width = w * rasio; kanvas.height = h * rasio; ctx.setTransform(rasio, 0, 0, rasio, 0, 0);
    var art = mesin.artikel, n = Object.keys(mesin.meta.nama_klaster).length;
    var xs = art.map(function (a) { return a.x; }), ys = art.map(function (a) { return a.y; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var pad = 16;
    titik = art.map(function (a, i) {
      return { x: pad + (a.x - x0) / (x1 - x0) * (w - 2 * pad), y: h - pad - (a.y - y0) / (y1 - y0) * (h - 2 * pad), a: a, i: i };
    });
    ctx.clearRect(0, 0, w, h);
    titik.forEach(function (t) {
      var aktif = sorot === null || sorot === t.a.c;
      ctx.globalAlpha = aktif ? 0.9 : 0.1;
      ctx.fillStyle = warna(t.a.c, n);
      ctx.beginPath(); ctx.arc(t.x, t.y, aktif && sorot !== null ? 5 : 3.8, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
    daftarKlaster(n);
  }

  function daftarKlaster(n) {
    var ul = $("#daftar-klaster");
    if (!ul.childElementCount) {
      var hitung = {};
      mesin.artikel.forEach(function (a) { hitung[a.c] = (hitung[a.c] || 0) + 1; });
      Object.keys(mesin.meta.nama_klaster).forEach(function (c) {
        var li = document.createElement("li");
        li.innerHTML = '<button type="button" data-c="' + c + '" aria-pressed="false"><span class="warna" style="background:' + warna(+c, n) + '"></span>' +
          esc(mesin.meta.nama_klaster[c]) + '<small>' + (hitung[c] || 0) + '</small></button>';
        li.firstChild.addEventListener("click", function () { sorot = sorot === +c ? null : +c; gambarPeta(); });
        ul.appendChild(li);
      });
    }
    $$("button", ul).forEach(function (b) { b.setAttribute("aria-pressed", String(+b.dataset.c === sorot)); });
  }

  function titikTerdekat(e) {
    var b = $("#peta").getBoundingClientRect(), mx = e.clientX - b.left, my = e.clientY - b.top, dekat = null, jd = 100;
    titik.forEach(function (t) {
      var d = (t.x - mx) * (t.x - mx) + (t.y - my) * (t.y - my);
      if (d < jd && (sorot === null || sorot === t.a.c)) { jd = d; dekat = t; }
    });
    return { t: dekat, b: b };
  }
  $("#peta").addEventListener("mousemove", function (e) {
    var hasil = titikTerdekat(e), tip = $("#tip"), t = hasil.t;
    $("#peta").style.cursor = t ? "pointer" : "crosshair";
    if (!t) { tip.hidden = true; return; }
    tip.innerHTML = esc(t.a.j) + '<small>' + esc(t.a.l) + ', klaster ' + t.a.c + '</small>';
    tip.style.left = Math.min(t.x + 24, hasil.b.width - 210) + "px";
    tip.style.top = (t.y + 18) + "px";
    tip.hidden = false;
  });
  $("#peta").addEventListener("mouseleave", function () { $("#tip").hidden = true; });
  $("#peta").addEventListener("click", function (e) {
    var t = titikTerdekat(e).t; if (t) bacaArtikel(t.i, null, $('[data-tab="peta"]'));
  });
  var tundaUkur;
  window.addEventListener("resize", function () { clearTimeout(tundaUkur); tundaUkur = setTimeout(gambarPeta, 120); });

  // =========================================
  // 10. MULAI
  // =========================================
  var awal = location.hash.replace("#", "");
  if (URUTAN_TAB.indexOf(awal) > 0) {
    $('[data-layar="cari"]').hidden = true;
    $('[data-layar="' + awal + '"]').hidden = false;
    tabAktif = awal;
    $$(".navbar button").forEach(function (b) {
      if (b.dataset.tab === awal) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
  }
  geserSorot();
  muatModel();

  // tombol fitur di kartu "Apa itu InfoSehat?"
  $$(".fitur button").forEach(function (b) {
    b.addEventListener("click", function () {
      if (b.dataset.ke === "cari") { $("#keluhan").focus(); $(".kotak-cari").scrollIntoView({ behavior: kurangiGerak.matches ? "auto" : "smooth", block: "center" }); }
      else tukarTab(b.dataset.ke);
    });
  });

  // kepala berubah menjadi bilah kaca setelah halaman digulir
  var kepala = $(".kepala");
  function cekGulir() { kepala.classList.toggle("kaca", window.scrollY > 8); }
  window.addEventListener("scroll", cekGulir, { passive: true }); cekGulir();

  // navigasi meringkas saat menggulir ke bawah, kembali saat menggulir ke atas
  var navbar = $(".navbar"), gulirLalu = window.scrollY;
  window.addEventListener("scroll", function () {
    var y = window.scrollY;
    if (Math.abs(y - gulirLalu) < 6) return;
    navbar.classList.toggle("ringkas", y > gulirLalu && y > 120);
    gulirLalu = y;
  }, { passive: true });
  // navigasi masuk dari bawah sekali saat halaman dibuka
  animasi(navbar, [{ transform: "translateY(130%)", opacity: 0 }, { transform: "none", opacity: 1 }], 700);
})();
