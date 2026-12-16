# Kontrak Frame V3 — Mona AI Studio

Status: kontrak kerja untuk upgrade visual pada branch preview; belum digabung ke `main`.

## Tujuan
Menjadikan frame dan slot aplikasi asli sebagai standar tetap. PNG adalah isi visual yang dipasang ke slot tersebut; PNG tidak menentukan ukuran, posisi, atau struktur frame.

## Baseline frame asli
- Sidebar: `252px`.
- Konten utama: `margin-left: 252px` pada layout desktop.
- Item navigasi: padding `12px 13px`.
- Ikon navigasi: slot/tampilan `25 × 25px`.
- Ikon kartu studio: slot/tampilan `35 × 35px`.
- Markup, selector, jarak, posisi, dan perilaku frame mengikuti HTML/CSS asli repository. Jangan mengubah frame hanya untuk menyesuaikan PNG.

## Tujuh aset V3
Simpan dengan nama dan path stabil berikut:
1. `assets/icons/v3/01_Dashboard.png` — Dashboard
2. `assets/icons/v3/02_Mona_Chat.png` — Mona Chat
3. `assets/icons/v3/03_Image_Studio.png` — Image Studio
4. `assets/icons/v3/04_Video_Studio.png` — Video Studio
5. `assets/icons/v3/05_Audio_Studio.png` — Audio Studio
6. `assets/icons/v3/06_Story_Studio.png` — Story Studio
7. `assets/icons/v3/07_Media_Library.png` — Media Library

## Aturan resolusi dan render
- Paket sumber V3 saat ini berisi PNG RGBA berukuran `35 × 35px`.
- Navigasi menampilkan aset pada `25 × 25px`; kartu studio menampilkannya pada `35 × 35px`.
- Upgrade resolusi berikutnya cukup mengganti isi PNG pada path/nama yang sama.
- Sumber PNG boleh beresolusi lebih tinggi; ukuran tampilan tetap dikunci oleh frame CSS yang tercatat di atas.
- Tidak perlu membuat frame baru, mengubah ukuran slot, menggeser layout, atau mengubah selector saat hanya meningkatkan resolusi gambar.

## Batas perubahan
- Pekerjaan visual ini tidak boleh mengubah JavaScript, fungsi aplikasi, gateway, backend, API, autentikasi, OTP, atau konfigurasi.
- `main` tetap tidak disentuh. Perubahan dilakukan di branch `preview/v3-icons` untuk diperiksa sebelum merge.
- Preview harus memakai frame aplikasi asli sebagai acuan; file localhost hanya acuan dimensi/posisi, bukan proyek yang disalin ke repository.

## Pemeriksaan penerimaan
- [x] Tujuh nama aset dan path stabil ditetapkan.
- [x] Ukuran tampilan slot navigasi dan kartu ditetapkan.
- [x] Aturan upgrade resolusi tanpa mengubah frame ditetapkan.
- [ ] Preview browser diverifikasi terhadap frame asli.
- [ ] Pengguna menyetujui hasil sebelum merge ke `main`.
