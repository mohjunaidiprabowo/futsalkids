# FutsalKids 3D World — Modular

Proyek website 3D pembelajaran futsal berbasis HTML, CSS, JavaScript, dan Three.js.

## Menjalankan proyek

1. Ekstrak folder `FutsalKids_Modular`.
2. Buka folder tersebut di Visual Studio Code.
3. Jalankan `index.html` menggunakan ekstensi **Live Server**.
4. Pastikan koneksi internet aktif karena Three.js dimuat dari CDN.

> Jangan membuka `index.html` dengan double-click jika browser memblokir ES Modules. Gunakan Live Server.

## Struktur folder

- `index.html` — struktur halaman dan HUD.
- `css/style.css` — tampilan dan responsivitas.
- `js/main.js` — inisialisasi aplikasi dan game loop.
- `js/world.js` — lapangan, garis, tribun, dan gawang.
- `js/player.js` — karakter dan animasi langkah.
- `js/physics.js` — bola, tendangan, dan gerak bola sederhana.
- `js/interaction.js` — klik objek dan tombol interaksi.
- `assets/` — tempat menambahkan model GLB, tekstur, dan audio.

## Kontrol

- WASD / tombol panah: bergerak.
- Mouse: mengubah arah pandang.
- Spasi atau tombol TENDANG: menendang bola ketika dekat.
- Tombol INTERAKSI: menampilkan informasi objek terdekat.
- Klik lapangan, gawang, atau bola: membuka informasi objek.

## Catatan pengembangan

Versi ini merupakan prototipe modular. Karakter dan objek 3D masih dibuat secara prosedural dengan geometri Three.js, belum memakai model GLB eksternal. Gerak bola memakai simulasi sederhana, belum physics engine penuh. Ukuran lapangan pada visual adalah miniatur, bukan skala meter-ke-unit yang akurat. Materi aturan dan ukuran perlu dicocokkan dengan sumber resmi yang digunakan dalam penelitian sebelum produk divalidasi.
\n\n## Field Upgrade V2\nPitch markings (touchlines, goal lines, halfway line, center circle, penalty arcs, spots, and corner arcs) have been raised above the grass and stripe layers so they render visibly.\n