# Panduan Penerbitan di Netlify — Administrasi Kurikulum SMP Islam Al Azhar 26

Aplikasi ini dibangun sebagai SPA statis (Vite + React + Firebase) sehingga dapat diterbitkan langsung di Netlify tanpa server backend tambahan.

## 1. Langkah Deploy ke Netlify
1. Unggah proyek ini ke repositori GitHub / GitLab Anda (atau tarik folder `dist/` hasil build ke Netlify Drop).
2. Jika terhubung via Git, Netlify otomatis membaca `netlify.toml`:
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
   - **SPA Redirect**: sudah dikonfigurasi di `netlify.toml` dan `public/_redirects`.
3. Klik **Deploy site**.

## 2. Izinkan Domain Netlify di Firebase Authentication
Agar tombol login Google (untuk Guru & Admin Kurikulum) bekerja pada domain Netlify:
1. Buka **Firebase Console** → proyek Anda → **Authentication** → **Settings** → **Authorized domains**.
2. Klik **Add domain** dan tambahkan domain Netlify Anda (contoh: `kurikulum-smpia26.netlify.app`).
3. Simpan perubahan.

## 3. Akses Admin Pertama
- Email koordinator kurikulum awal yang terdaftar pada `firestore.rules`: `ernaresindra31@gmail.com`.
- Setelah masuk ke tab **Admin Kurikulum**, koordinator dapat menambahkan email staf kurikulum lain melalui menu **Guru & Staf** agar staf tersebut otomatis memiliki akses dasbor pemantauan.
