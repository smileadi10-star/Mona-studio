MONA STUDIO WEB 0.1.0
====================

TUJUAN
Kerangka awal Web Mona Studio yang bisa dibuka di HP Android, dipasang sebagai PWA,
dan kelak dikembangkan menjadi APK Android.

FITUR YANG SUDAH ADA
- Dashboard responsif untuk layar HP.
- Menu Image Studio, Video Studio, Audio Studio, Story Studio.
- Media Library untuk menyimpan proyek di browser.
- Ekspor dan impor cadangan JSON.
- Mode Online/Offline sebagai status kerja.
- Manifest PWA dan Service Worker untuk cache dasar.
- Tidak membutuhkan API key untuk menjalankan kerangka ini.

BATASAN
- Tombol simpan menyimpan teks/proyek secara lokal, bukan menghasilkan gambar/video/audio AI.
- Mode Offline tidak menjalankan model AI lokal; ia hanya mengizinkan pengelolaan proyek lokal.
- Data localStorage hanya ada pada browser/perangkat tersebut. Ekspor cadangan secara berkala.
- Jangan memasukkan API key rahasia ke file JavaScript di browser. Integrasi AI kelak harus memakai backend/proxy yang aman.

CARA MENJALANKAN DI HP
Pilihan paling mudah:
1. Unggah isi folder ini ke repositori GitHub baru.
2. Buka Settings > Pages.
3. Pada Build and deployment, pilih Deploy from a branch.
4. Pilih branch main dan folder /(root), lalu Save.
5. Tunggu URL GitHub Pages muncul.
6. Buka URL itu di Chrome Android.
7. Pilih menu Chrome > Tambahkan ke layar utama / Install app.
Catatan: PWA dan Service Worker memerlukan HTTPS; GitHub Pages menyediakan HTTPS.

CARA MENGUJI SEBELUM HOSTING
- Ekstrak ZIP.
- Buka index.html untuk melihat tampilan dasar. Beberapa fitur PWA/offline
  tidak aktif jika dibuka langsung sebagai file://.
- Untuk uji penuh, jalankan melalui server lokal atau hosting HTTPS.

CARA MENGGUNAKAN
1. Buka dashboard.
2. Pilih Story Studio / Image Studio / Video Studio / Audio Studio.
3. Isi judul dan deskripsi.
4. Tekan tombol Simpan.
5. Buka Media Library untuk melihat, menghapus, mengekspor, atau mengimpor proyek.

STRUKTUR FOLDER
index.html            Halaman aplikasi
styles.css            Tampilan dan responsif
app.js                Navigasi, simpan proyek, ekspor/impor
manifest.webmanifest  Identitas PWA
service-worker.js     Cache dasar offline
assets/icon.svg       Ikon aplikasi
README-ID.txt         Panduan bahasa Indonesia

TAHAP PENGEMBANGAN SELANJUTNYA
1. Uji web di realme Note 70.
2. Rapikan UI berdasarkan tangkapan layar perangkat.
3. Tambahkan backend aman untuk integrasi AI teks/gambar.
4. Tambahkan layanan video/audio setelah biaya, batas, dan dukungan jelas.
5. Bungkus sebagai APK dengan Capacitor atau Trusted Web Activity setelah web stabil.

HOSTING GRATIS
GitHub Pages: https://docs.github.com/en/pages
Dokumentasi PWA: https://developer.mozilla.org/docs/Web/Progressive_web_apps
