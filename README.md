# PCD Workbench

Jalankan dari folder proyek dengan Node.js 26 dan npm. Dependensi sudah terpasang. Gunakan `npm ci` bila menyalin proyek tanpa node_modules.

- `npm run dev` membuka server pengembangan lokal. Buka alamat yang dicetak Vite.
- `npm run build` memeriksa TypeScript dan menghasilkan dist.
- `node numeric.mjs` menguji matematika dengan citra sintetis.
- `node verify.mjs` menguji build terakhir di Microsoft Edge melalui Playwright. Port 4197 harus tersedia.

Edit nama dan NPM di `src/config/student.ts`. Semua pemrosesan berlangsung di peramban. Pilih modul dan operasi di kiri. Hasil diperbarui otomatis. Gunakan hasil sebagai input untuk merangkai operasi. Reset mengembalikan citra yang terakhir diunggah atau dipilih dan parameter awal operasi aktif.

## Urutan demonstrasi

1. Bandingkan senja dengan grayscale, lalu gunakan mode geser dan arahkan kursor ke detail gunung. Y menunjukkan luminans.
2. Pilih ambang global, hitung Otsu, lalu amati dua puncak histogram hasil.
3. Pilih rotasi dan ubah interpolasi. Sudut transparan memperlihatkan pola papan catur.
4. Pilih median untuk derau impuls. Bandingkan semua metode, kemudian uji Wiener dengan kabur gerak. Pilihan tahap di atas kanvas mengubah pratinjau. Ekspor PNG selalu memakai hasil akhir.
5. Bandingkan DCT pada kualitas 20 dan 90. Ulangi dengan sampel tipografi untuk melihat pengaruh deret konstan terhadap RLE.

## Interpretasi

Ambang adaptif, pemulihan dan pemampatan menggunakan sisi terpanjang maksimal 512 piksel. Perbandingan menggunakan masukan kerja yang sama. Angka waktu bergantung pada perangkat. MSE dihitung per kanal RGB tanpa alfa bila dimensi sama. Grafik histogram memakai skala vertikal otomatis per citra, dengan nilai puncak di kiri atas.

Wiener menggunakan FFT radix-2 pada kisi pangkat dua, dengan batas melingkar pada kisi tersebut. Pemotongan hasil degradasi dan pembulatan 8 bit dapat menyisakan artefak tepi. K mengatur kompromi antara ketajaman dan penguatan derau.

Tabel kompresi memakai data RGB planar mentah, tanpa alfa atau metadata. DCT memakai tabel luminans JPEG untuk ketiga kanal. Estimasi menghitung 3 byte per pasangan panjang nol dan koefisien bukan nol serta 1 byte per akhir blok. RLE memakai 2 byte per deret. Huffman menyertakan tabel frekuensi 1024 byte. Nilai negatif pada penghematan menunjukkan data membesar. Berkas PNG unduhan berisi piksel rekonstruksi dan ukurannya berbeda dari tabel.
