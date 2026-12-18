# Jurnal PKL (Local-First)

Aplikasi web untuk mencatat absensi dan kegiatan PKL. Tanpa login, tanpa backend, tanpa database cloud.
Semua data disimpan di IndexedDB browser pengguna (lewat Dexie.js), sehingga data tiap pengguna terpisah.

## Menjalankan

```bash
npm install
npm run dev      # pengembangan
npm run build    # build produksi ke folder dist
npm run preview  # coba hasil build
```

## Deploy ke Vercel

1. Push proyek ini ke repositori GitHub.
2. Di Vercel: Add New Project, pilih repositori. Preset Vite terdeteksi otomatis
   (Build Command `npm run build`, Output Directory `dist`).
3. Tidak ada environment variable yang dibutuhkan.

`vercel.json` sudah berisi rewrite SPA, jadi `/absensi`, `/kegiatan`, dst. tetap terbuka setelah refresh.

## Struktur data (IndexedDB `pkl-journal`, versi skema 1)

| Tabel | Kunci | Isi |
| --- | --- | --- |
| profile | `id` (selalu `me`) | identitas, sekolah, tempat PKL, periode |
| attendance | `id`, `&date` (unik) | status, checkIn, checkOut, note |
| activities | `id`, `date`, `category` | judul, kategori, deskripsi, hasil, kendala, solusi |
| settings | `key` | kota tanda tangan, pengingat backup, waktu backup terakhir |

Ubah struktur di masa depan dengan menambah `db.version(2)` di `src/lib/store.js`
dan menaikkan `SCHEMA_VERSION` di `src/lib/backup.js`.

## Catatan penting

- Data hanya ada di browser dan perangkat tempat aplikasi dipakai. Menghapus data browser menghapus catatan.
  Gunakan Pengaturan, Ekspor backup, secara berkala.
- Waktu check in dan check out diambil dari jam perangkat, bukan dari server, dan tidak diverifikasi.
- localStorage tidak dipakai sebagai database. Tidak ada data yang dikirim ke layanan eksternal;
  font di-host sendiri lewat paket @fontsource.
