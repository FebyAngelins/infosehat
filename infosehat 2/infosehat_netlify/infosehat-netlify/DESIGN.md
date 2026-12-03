# DESIGN.md · InfoSehat (tampilan aplikasi kartu lembut)

Reading this as: aplikasi web pencarian informasi kesehatan untuk masyarakat umum dan dosen penguji, bergaya aplikasi kesehatan modern (kartu putih, blok warna pastel, navigasi pil di bawah), dial ENERGY 3 / RHYTHM 2 / MOTION 3.

## Arah
Pemilik mengirim tiga contoh UI aplikasi kesehatan (habit tracker, mood tracker, calorie counter) dan meminta warna yang rapi seperti contoh itu. Diterjemahkan menjadi: latar netral terang, kartu putih bersudut besar, satu keluarga warna pastel untuk kategori, satu warna aksi hijau, navigasi pil gelap di bawah. Gaya diambil dari contoh atas permintaan pemilik (R-37 menimpa R-30); isi, ikon, dan maskot dibuat sendiri.

## Warna
- Latar #F4F6F5, kartu #FFFFFF, tinta #1E2A33, teks pudar #5F6B73 (kontras 5,3:1 di atas putih).
- Aksi: hijau #1E8A5A. Navigasi: pil #1E2A33 dengan sorotan hijau.
- Kategori memakai 8 pasangan pastel + tinta sewarna dengan kecerahan setara, sehingga tidak ada warna yang saling bertabrakan:
  mint, langit, mentega, persik, lavender, mawar, toska, limau. Tinta di atas pastelnya selalu di atas 4,5:1.
- Peta klaster memakai warna lembut (saturasi 40%, kecerahan 60%) supaya tidak terlihat seperti pelangi.
- Mode gelap mengikuti pengaturan perangkat.

## Bentuk & huruf
- Nunito (huruf membulat seperti pada contoh), berat 500 sampai 800.
- Sudut 28 / 22 / 16 / 12 px, mengecil ke dalam.
- Bayangan dua lapis yang sangat lembut, tanpa garis tepi pada kartu.

## Lapisan kaca
- Atas permintaan pemilik, kartu, kotak cari, chip, kepala (saat digulir), navigasi, dan lembar artikel memakai kaca buram ala iOS (blur 22 px, saturasi 180%), di atas empat bola warna pastel yang sangat lembut. Kartu vonis tetap pastel padat supaya kategori mudah dibaca.
- Browser tanpa backdrop-filter mendapat latar padat.

## Kartu "Apa itu InfoSehat?"
- Ada di halaman Cari, di bawah contoh keluhan. Isinya penjelasan singkat, tiga tombol fitur berwarna pastel (Cari, Kategori, Peta) yang langsung membuka tab terkait, dan catatan sumber data serta batasan.

## Maskot
- Maskot kapsul adalah tombol. Sentuhan 1 sampai 3 kali: melompat girang dengan mata ^^ dan gelembung tips kesehatan bergantian. Sentuhan ke-4 cepat: malu ("Hihi, geli!"). Sentuhan ke-6 cepat: pusing dengan mata X.
- Di laptop, mata mengikuti kursor dan berkedip saat kursor mendekat. Setelah pencarian, maskot ikut bereaksi dan berkomentar tentang hasilnya.
- Gelembung diumumkan ke pembaca layar (role status).

## Tab "Cara kerja"
- Menggantikan tab Tentang. Kontrol segmen kaca memilih dua panel.
- Dari keluhan ke hasil: garis waktu 10 langkah yang dihitung langsung dari keluhan contoh (atau keluhan terakhir lewat tombol di bawah hasil). Langkahnya: teks asli, padanan istilah, case folding, stopword, stemming, bobot TF-IDF, cosine ke semua artikel, tabel voting KNN (cosine, jarak, bobot 1/jarak), klaster K-Means, dan hasil. Angka-angkanya keluar dari fungsi mesin yang sama dengan pencarian.
- Dari data ke model: 9 langkah pembuatan model, dari unduh XML MedlinePlus, pelabelan 11 kategori (batang jumlah per kategori), terjemahan, preprocessing, TF-IDF, pembagian 80:20, GridSearchCV KNN, K-Means di atas LSA, sampai ekspor ke web.
- Ditegaskan bahwa representasi teksnya TF-IDF, bukan embedding neural.

## Gerak
- Navigasi bawah: pil kaca terang (blur 26 px), sorotan tab hijau muda yang meluncur sambil memanjang seperti cairan lalu memantul (560 ms), ikon tab baru melompat kecil. Navigasi masuk dari bawah saat halaman dibuka, dan sedikit mengecil saat menggulir ke bawah. Kontrol segmen di tab Cara kerja memakai gaya yang sama.
- Pindah tab: layar baru bergeser 24 px dari arah tab dan memudar masuk (420 ms), sorotan navigasi meluncur (450 ms).
- Hasil pencarian muncul berurutan (jeda 60 ms), batang suara tumbuh dari kiri, maskot melompat sekali.
- Artikel dibuka sebagai lembar dari bawah di ponsel dan dari kanan di layar lebar (520 ms), ditutup lebih cepat (280 ms).
- Angka statistik naik dari nol sekali saat data siap.
- Semua gerak dimatikan bila pengguna memilih reduced motion.
