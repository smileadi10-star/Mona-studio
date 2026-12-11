MONA STUDIO WEB 0.1.0
====================

TUJUAN
Mona Studio adalah ruang kreatif berbasis web yang dapat dibuka di HP Android
dan dipasang sebagai PWA. Proyek ini dikembangkan bertahap menuju Beta penuh.

FITUR YANG SUDAH TERSEDIA
- Dashboard responsif dan navigasi studio.
- Mona Chat melalui Mona AI Gateway pada Mode Online.
- Mode Offline untuk fungsi lokal; tidak mengirim pesan chat ke Gateway.
- Image Studio memiliki jalur generator Cloudflare Workers AI (FLUX.1 Schnell).
- Story Studio untuk menyimpan naskah, sinopsis, dan dialog.
- Audio Studio untuk menyimpan naskah, memutar audio lokal, dan memakai suara bawaan perangkat jika didukung.
- Video Studio untuk menyusun adegan dan memutar file video lokal.
- Media Library untuk menyimpan proyek di browser.
- Ekspor dan impor cadangan JSON.
- Manifest PWA dan Service Worker untuk cache dasar offline.
- Pemeriksaan sistem untuk penyimpanan, PWA, suara, media, adapter, dan status Gateway.

STATUS KONEKSI AI
- Chat AI: Gateway telah dikonfigurasi dan pemilik proyek telah mengonfirmasi jawaban Chat pada aplikasi.
- Image AI: satu uji generasi nyata berhasil melalui Cloudflare Workers AI (FLUX.1 Schnell); ketersediaan tetap bergantung pada kuota dan layanan.
- Audio AI/TTS: belum dikonfigurasi. Suara perangkat dan alur manual tetap tersedia.
- Video AI: belum dikonfigurasi. Perencanaan dan pemutaran file lokal tersedia.

BATASAN PENTING
- Mode Offline tidak menjalankan model AI lokal; mode ini hanya menggunakan fungsi perangkat dan data lokal yang tersedia.
- Riwayat Chat dan proyek tersimpan di localStorage pada browser/perangkat yang digunakan. Belum ada database server atau sinkronisasi lintas perangkat.
- PWA menyimpan berkas aplikasi yang di-cache, bukan layanan AI online atau semua file eksternal.
- APK/native Android belum diverifikasi melalui repositori ini. Jika APK merupakan proyek terpisah, konfigurasi Gateway perlu diperiksa di proyek tersebut.
- Generator gambar telah berhasil menghasilkan satu gambar uji. Ini bukan jaminan ketersediaan tanpa batas.
- Jangan menaruh API key atau token rahasia di file JavaScript browser atau GitHub. Rahasia layanan harus disimpan di backend.
- Jangan mengaktifkan layanan berbayar atau menaikkan paket tanpa persetujuan pemilik proyek.

CARA MENGGUNAKAN
1. Buka URL GitHub Pages Mona Studio.
2. Pilih Mona Online untuk menggunakan Chat AI dan jalur Image AI yang tersedia.
3. Pilih Mona Offline untuk menggunakan fungsi lokal tanpa mengirim pesan Chat ke Gateway.
4. Gunakan Story Studio, Audio Studio, Video Studio, dan Media Library untuk mengelola proyek.
5. Ekspor cadangan secara berkala karena data proyek dan riwayat chat masih tersimpan di browser.

PENGEMBANGAN SELANJUTNYA
1. Uji ulang hasil generasi gambar seperlunya dan pantau kuota Workers AI.
2. Uji PWA pada HP Android: instalasi, ikon, pembaruan, dan pembukaan saat mode pesawat.
3. Unduh dan uji pemulihan arsip cadangan; buat salinan independen di luar GitHub.
4. Verifikasi konfigurasi Gateway pada APK jika APK merupakan proyek terpisah.
5. Tambahkan database dan sinkronisasi hanya setelah kebutuhan akun dan privasi ditetapkan.
6. Pilih penyedia Audio/TTS dan Video setelah kualitas, batas gratis, biaya, dan persyaratan teknis diperiksa.
7. Lengkapi dokumentasi Beta dan lakukan audit keamanan sebelum peningkatan besar.

STRUKTUR UTAMA
index.html            Halaman aplikasi
styles.css            Tampilan dan responsif
app.js                Navigasi, mode, proyek, media, dan adapter kreatif
chat.js               Chat Online/Offline
config.js             URL Gateway publik (tanpa rahasia)
core.js               Identitas Mona dan pemeriksaan sistem
engine-registry.js    Registry adapter modul
worker/index.js       Cloudflare Worker dan endpoint AI
wrangler.toml         Konfigurasi Worker
manifest.webmanifest  Identitas PWA
service-worker.js     Cache dasar offline
README-ID.txt         Panduan bahasa Indonesia

HOSTING
GitHub Pages: https://smileadi10-star.github.io/Mona-studio/
Gateway: https://mona-ai-gateway.smileadi10.workers.dev/health
