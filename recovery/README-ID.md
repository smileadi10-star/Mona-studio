# Pemulihan Admin Mona melalui Gmail

Komponen ini mengirim OTP pemulihan ke alamat pemilik yang ditetapkan pada Script Properties. Alamat dan rahasia tidak ditulis di source code.

## Pengaturan privat (sekali saja)

1. Buka https://script.google.com/ dan buat project baru bernama **Mona Admin Recovery**.
2. Salin isi file `Code.gs` dari folder ini ke editor Apps Script.
3. Buka **Project Settings → Script Properties → Add script property**:
   - `MONA_RECOVERY_EMAIL` = alamat email pemulihan pemilik.
   - `MONA_SHARED_SECRET` = rahasia acak minimal 32 karakter. Buat rahasia baru; jangan gunakan token Admin yang sama.
4. Jalankan fungsi `doPost` tidak perlu dilakukan manual. Pilih **Deploy → New deployment → Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone** (endpoint hanya menerima request yang membawa rahasia server-ke-server).
5. Google akan meminta izin pengiriman email. Tinjau izin dan setujui jika sesuai.
6. Salin URL Web App yang berakhiran `/exec`. Masukkan URL dan rahasia yang sama ke Cloudflare Worker Secrets sebagai `RECOVERY_SERVICE_URL` dan `RECOVERY_SERVICE_SECRET`. Tambahkan `ADMIN_API_TOKEN` (kunci masuk Admin minimal 32 karakter), `ADMIN_SESSION_SECRET` (rahasia acak terpisah minimal 32 karakter untuk penandatanganan sesi), dan pastikan ketiganya berbeda dari `MONA_SHARED_SECRET`. Simpan nilai `ADMIN_API_TOKEN` secara privat agar dapat dimasukkan saat membuka Admin Panel.
7. Jangan pernah menaruh URL/rahasia dalam frontend, repository, atau chat. URL Web App boleh diketahui publik; rahasianya tidak.

## Perilaku

- OTP 6 digit, berlaku 10 menit, sekali pakai.
- Satu permintaan kode per 60 detik.
- Maksimal 5 percobaan verifikasi.
- Kode disimpan sebagai digest di Script Cache, bukan plaintext.
- Email hanya untuk pemulihan akses, bukan pemberian hak Admin otomatis.
- Gmail dan Apps Script memiliki kuota penggunaan Google. Tidak ada biaya yang diaktifkan oleh source ini; Google dapat mengubah batas layanan gratisnya.

## Batas penting

Apps Script harus dipasang dan diberi izin oleh pemilik Google Account. Kode ini tidak aktif hanya karena tersimpan di GitHub. Worker harus mengirim rahasia yang sama dan baru boleh menerima pemulihan setelah URL, rahasia, dan sesi Admin dikonfigurasi secara privat.


## Backup source melalui email

- Setelah pemulihan Admin berhasil dan sesi aktif, tombol **Kirim backup source ke email pemulihan** meminta Apps Script mengambil ZIP terbaru dari branch `main` dan mengirimkannya sebagai lampiran Gmail.
- Backup dibatasi satu kali per enam jam. Ukuran arsip dibatasi 18 MB agar sesuai batas lampiran email.
- Arsip hanya berisi source repository publik. Cloudflare secrets, kunci Admin, data localStorage/browser, dan file yang tidak berada di GitHub tidak termasuk.
