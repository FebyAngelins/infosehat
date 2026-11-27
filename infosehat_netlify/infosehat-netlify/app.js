// =========================================
// TAMPILAN INFOSEHAT
// =========================================
(function () {
  "use strict";
  var mesin = null;
  var nArtikel = 5;
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (t) {
    return String(t).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var persen = function (x) { return Math.round(x * 100) + "%"; };

  // ---------- 1. muat data ----------
  var muat = function (f) {
    return fetch("data/" + f).then(function (r) {
      if (!r.ok) throw new Error(f);
      return r.json();
    });
  };
  Promise.all([muat("vocab.json"), muat("docs.json"), muat("meta.json")])
    .then(function (d) {
      mesin = new InfoSehatEngine(d[0], d[1], d[2]);
      $("#keluhan").disabled = false;
      $("#tombol-cari").disabled = false;
      $("#tombol-cari").textContent = "Cari";
      $("#info-k").textContent = mesin.meta.k;
      $("#info-klaster").textContent = Object.keys(mesin.meta.nama_klaster).length;
      $("#info-jumlah").textContent = mesin.artikel.length;
      $("#keluhan").focus();
      if (location.hash === "#peta") gambarPeta();
    })
    .catch(function () {
      $("#tombol-cari").textContent = "Gagal memuat";
      tampilGalat("Data model gagal dimuat. Muat ulang halaman, atau pastikan folder data ikut ter-upload.");
    });

  function tampilGalat(teks) {
    var el = $("#pesan-galat");
    el.textContent = teks;
    el.hidden = !teks;
  }

  // ---------- 2. navigasi halaman ----------
  function buka(hal) {
    ["cari", "peta", "tentang"].forEach(function (h) { $("#hal-" + h).hidden = h !== hal; });
    document.querySelectorAll(".menu a").forEach(function (a) {
      if (a.dataset.hal === hal) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    if (hal === "peta" && mesin) gambarPeta();
  }
  window.addEventListener("hashchange", function () { buka(location.hash.slice(1) || "cari"); });
  buka(location.hash.slice(1) || "cari");

  // ---------- 3. pencarian ----------
  function jalankan() {
    var keluhan = $("#keluhan").value.trim();
    if (!mesin) return;
    if (!keluhan) { tampilGalat("Tulis keluhanmu dulu, misalnya \"sakit kepala dan mual\"."); return; }
    tampilGalat("");
    var r = mesin.cari(keluhan, nArtikel);
    if (r.kosong) {
      $("#hasil").innerHTML = '<p class="peringatan">Tidak ada kata dari keluhanmu yang dikenali. Coba tulis gejala yang lebih spesifik, misalnya bagian tubuh yang sakit dan rasanya.</p>';
      return;
    }
    $("#hasil").innerHTML = htmlHasil(r);
    $("#hasil").firstElementChild.classList.add("muncul");
    // di layar kecil, gulir ke hasil supaya langsung terlihat
    var atasHasil = $("#hasil").getBoundingClientRect().top;
    if (atasHasil > window.innerHeight * 0.6) {
      var halus = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      $("#hasil").scrollIntoView({ behavior: halus ? "smooth" : "auto", block: "start" });
    }
    var pilih = $("#jumlah");
    pilih.value = String(nArtikel);
    pilih.addEventListener("change", function () { nArtikel = +pilih.value; jalankan(); });
  }

  function htmlHasil(r) {
    var h = '<div>';
    if (r.skorTertinggi < 0.1) {
      h += '<p class="peringatan">Keluhanmu kurang mirip dengan artikel yang ada, jadi hasil ini kurang meyakinkan. Coba jelaskan dengan lebih rinci.</p>';
    }

    // kategori dan suara tetangga
    h += '<section class="vonis" aria-label="Perkiraan kategori">' +
      '<div><p class="label">Perkiraan kategori</p><p class="kategori">' + esc(r.kategori) + '</p></div>' +
      '<div class="yakin"><strong>' + persen(r.yakin) + '</strong><span>bobot suara</span></div>' +
      '<div class="suara"><p>Ditentukan oleh ' + r.tetangga.length + ' artikel paling mirip (K-Nearest Neighbors):</p><ol>';
    r.tetangga.forEach(function (t) {
      var a = mesin.artikel[t.i];
      h += '<li class="' + (t.label === r.kategori ? "pilih" : "") + '"><span class="titik" aria-hidden="true"></span>' +
        '<span class="judul">' + esc(a.j) + '<small>' + esc(t.label) + '</small></span>' +
        '<span class="angka">' + t.skor.toFixed(2) + '</span></li>';
    });
    h += '</ol></div></section>';

    // artikel relevan
    h += '<div class="blok-judul"><h2>Artikel paling relevan</h2>' +
      '<label><span class="sr">Jumlah artikel</span><select id="jumlah">' +
      [3, 5, 8, 10].map(function (n) { return '<option value="' + n + '">' + n + ' artikel</option>'; }).join("") +
      '</select></label></div><ol class="artikel">';
    var maks = r.artikel[0].skor || 1;
    r.artikel.forEach(function (a) {
      h += '<li class="' + (a.l === r.kategori ? "sekategori" : "") + '">' +
        '<h3><a href="' + esc(a.u) + '" target="_blank" rel="noopener">' + esc(a.j) + '</a></h3>' +
        '<p class="detail">' + esc(a.l) + ' &nbsp;·&nbsp; kemiripan <span class="skor">' + a.skor.toFixed(2) + '</span>' +
        '<span class="bilah" aria-hidden="true"><i style="width:' + Math.round(a.skor / maks * 100) + '%"></i></span></p>' +
        '<p class="isi">' + esc(a.s) + '</p></li>';
    });
    h += '</ol>';

    // topik terkait dari klaster K-Means
    if (r.terkait.length) {
      h += '<div class="blok-judul"><h2>Topik terkait</h2></div>' +
        '<p class="catatan-klaster">Dari klaster yang sama (K-Means): ' + esc(mesin.meta.nama_klaster[r.klaster] || "") + '</p><ul class="terkait">';
      r.terkait.forEach(function (a) {
        h += '<li><a href="' + esc(a.u) + '" target="_blank" rel="noopener">' + esc(a.j) + '</a></li>';
      });
      h += '</ul>';
    }
    return h + '</div>';
  }

  $("#form-cari").addEventListener("submit", function (e) { e.preventDefault(); jalankan(); });
  $("#keluhan").addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); jalankan(); }
  });
  $("#keluhan").addEventListener("input", function () { tampilGalat(""); });
  document.querySelectorAll(".contoh button").forEach(function (b) {
    b.addEventListener("click", function () { $("#keluhan").value = b.textContent; jalankan(); });
  });

  // ---------- 4. peta topik ----------
  var sorot = null, titik = [];
  function warna(c, n) { return "hsl(" + Math.round((c * 360) / n + 12) % 360 + " 58% 46%)"; }

  function gambarPeta() {
    var kanvas = $("#peta"), ctx = kanvas.getContext("2d");
    var rasio = window.devicePixelRatio || 1, w = kanvas.clientWidth, h = kanvas.clientHeight;
    kanvas.width = w * rasio; kanvas.height = h * rasio; ctx.setTransform(rasio, 0, 0, rasio, 0, 0);
    var art = mesin.artikel, n = Object.keys(mesin.meta.nama_klaster).length;
    var xs = art.map(function (a) { return a.x; }), ys = art.map(function (a) { return a.y; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var pad = 18, sx = function (v) { return pad + (v - x0) / (x1 - x0) * (w - 2 * pad); };
    var sy = function (v) { return h - pad - (v - y0) / (y1 - y0) * (h - 2 * pad); };
    ctx.clearRect(0, 0, w, h);
    titik = art.map(function (a) { return { x: sx(a.x), y: sy(a.y), a: a }; });
    titik.forEach(function (t) {
      var aktif = sorot === null || sorot === t.a.c;
      ctx.globalAlpha = aktif ? 0.85 : 0.12;
      ctx.fillStyle = warna(t.a.c, n);
      ctx.beginPath(); ctx.arc(t.x, t.y, aktif && sorot !== null ? 4.5 : 3.5, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
    daftarKlaster(n);
  }

  function daftarKlaster(n) {
    var ul = $("#daftar-klaster");
    if (ul.childElementCount) {
      ul.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(+b.dataset.c === sorot)); });
      return;
    }
    var hitung = {}, dominan = {};
    mesin.artikel.forEach(function (a) {
      hitung[a.c] = (hitung[a.c] || 0) + 1;
      dominan[a.c] = dominan[a.c] || {}; dominan[a.c][a.l] = (dominan[a.c][a.l] || 0) + 1;
    });
    Object.keys(mesin.meta.nama_klaster).forEach(function (c) {
      var d = dominan[c] || {}, top = Object.keys(d).sort(function (p, q) { return d[q] - d[p]; })[0] || "";
      var li = document.createElement("li");
      li.innerHTML = '<button type="button" data-c="' + c + '" aria-pressed="false"><span class="warna" style="background:' + warna(+c, n) + '"></span>' +
        '<span>Klaster ' + c + ': ' + esc(mesin.meta.nama_klaster[c]) + '<small>' + (hitung[c] || 0) + ' artikel · terbanyak ' + esc(top) + '</small></span></button>';
      li.firstChild.addEventListener("click", function () { sorot = sorot === +c ? null : +c; gambarPeta(); });
      ul.appendChild(li);
    });
  }

  $("#peta").addEventListener("mousemove", function (e) {
    var b = e.target.getBoundingClientRect(), mx = e.clientX - b.left, my = e.clientY - b.top, dekat = null, jd = 64;
    titik.forEach(function (t) {
      var d = (t.x - mx) * (t.x - mx) + (t.y - my) * (t.y - my);
      if (d < jd && (sorot === null || sorot === t.a.c)) { jd = d; dekat = t; }
    });
    var tip = $("#tip");
    if (!dekat) { tip.hidden = true; return; }
    tip.innerHTML = esc(dekat.a.j) + '<small>' + esc(dekat.a.l) + ' · klaster ' + dekat.a.c + '</small>';
    tip.style.left = Math.min(dekat.x + 18, b.width - 200) + "px";
    tip.style.top = (dekat.y + 6) + "px";
    tip.hidden = false;
  });
  $("#peta").addEventListener("mouseleave", function () { $("#tip").hidden = true; });
  window.addEventListener("resize", function () { if (!$("#hal-peta").hidden && mesin) gambarPeta(); });
})();
