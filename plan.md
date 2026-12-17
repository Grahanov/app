# Rencana Implementasi Detail: Modul Online Registration (REMS)

Dokumen ini disusun oleh **Agent Planner** berdasarkan analisis menyeluruh terhadap scaffold yang sudah ada di proyek **Race Event Management System (REMS)**, spesifikasi fitur (FEAT-001, FEAT-002, FEAT-003), arsitektur microservices, gateway Nginx, dan antarmuka React Vite.

---

## 1. Ringkasan Arsitektur & Scaffold Terbaca

| Komponen | Status Scaffold & Konfigurasi |
|---|---|
| **Arsitektur** | React SPA (Vite) + 7 Node.js Microservices (ES Modules) di belakang Nginx API Gateway |
| **Routing Gateway** | `/api/registration/*` di-proxy ke `registration-service:3002`, prefix `/api/registration` distrip |
| **Frontend BaseURL** | Axios instance di `frontend/src/services/api.js` menggunakan baseURL `/api`, sehingga pemanggilan service registrasi menggunakan prefix `/registration/...` |
| **Database & ORM** | MySQL + Prisma ORM. Prisma schema di `services/registration-service/prisma/schema.prisma` |
| **Payment Gateway** | Midtrans Snap (Sandbox & Production toggle via ENV). Frontend memuat Snap SDK dari CDN |
| **Form & Validasi** | Frontend: `react-hook-form` + `zod`. Backend: `express-validator` |

---

## 2. Pemetaan 23 Komponen Utama

Berikut adalah daftar 23 komponen yang diimplementasikan dan diverifikasi dalam siklus build:

### A. Prisma Schema Lengkap (5 Komponen Model)
1. **Model `Event`**: Menyimpan detail event, slug unik, deskripsi, lokasi, tanggal event, tanggal buka/tutup pendaftaran, status enum (`REGISTRATION_OPEN`, `REGISTRATION_CLOSED`, dll.), banner/logo, dan relasi ke categories, registrations, dan promoCodes.
2. **Model `Registration`**: Menyimpan pendaftaran peserta dengan profil lengkap (identitas KTP/Paspor, golongan darah, ukuran jersey, kontak darurat, riwayat medis, deklarasi kesehatan & syarat ketentuan), kode registrasi unik `MTC2025-XXXXXX`, amount & diskon, serta status registrasi.
3. **Model `Payment`**: Terhubung 1-to-1 dengan Registration, melacak amount, metode pembayaran (Midtrans), status pembayaran (`PENDING`, `WAITING`, `PAID`, `FAILED`, `EXPIRED`), order ID Midtrans, token Snap, dan redirect URL.
4. **Model `PromoCode`**: Mendukung jenis diskon `PERCENTAGE` atau `FIXED_AMOUNT`, kuota penggunaan (`maxUses`), `usedCount`, masa berlaku (`validFrom`, `validUntil`), dan status aktif.
5. **Model `Waitlist`**: Menampung peserta otomatis saat kuota kategori pendaftaran telah penuh (`currentCount >= maxParticipants`).

### B. Backend Controllers & Middleware (3 Controllers + Support)
6. **`event.controller.js`**:
   - `getEvents`: Menampilkan daftar event dengan paginasi, filter status, dan data kategori aktif.
   - `getEventBySlug`: Menampilkan detail event lengkap beserta kalkulasi otomatis tier harga (`EARLY_BIRD`, `REGULAR`, `LATE`) berdasarkan tanggal berlaku.
   - `createEvent`, `updateEvent`, `deleteEvent`: Operasi administratif manajemen event.
7. **`registration.controller.js`**:
   - `createRegistration`: Validasi status event, pengecekan kuota (routing ke waitlist bila penuh), pengecekan duplikasi pendaftar aktif, validasi kode promo, penentuan harga sesuai tier, pembuatan kode registrasi unik, transaksi atomik Prisma (`Registration` + `Payment` + increment `currentCount`).
   - `getMyRegistrations` & `getRegistrationById`: Pengambilan data pendaftaran untuk peserta dengan proteksi hak akses.
   - `getAllRegistrations`: Endpoint khusus admin untuk listing semua pendaftaran dengan pencarian, filter event, kategori, status pendaftaran, status pembayaran, dan paginasi.
   - `exportRegistrationsCSV`: Ekspor data pendaftar ke format CSV untuk kebutuhan operasional race pack dan panitia.
   - `updateRegistrationStatus`: Update status administratif pendaftaran (misal penomoran BIB, konfirmasi manual).
   - `cancelRegistration`: Pembatalan pendaftaran oleh peserta (jika belum lunas).
   - `checkDuplicate`: Verifikasi instan duplikasi pendaftaran via query email & categoryId.
8. **`payment.controller.js` (+ Midtrans)**:
   - `initiatePayment`: Membuka sesi transaksi pembayaran Midtrans Snap, membuat token transaksi Snap, dan memperbarui status payment ke `WAITING`.
   - `paymentCallback`: Webhook handler dari Midtrans dengan verifikasi SHA-512 signature key dan pembaruan status atomik (`settlement` / `capture` -> `PAID` & `CONFIRMED`).
   - `getPaymentStatus`: Pengecekan status transaksi pembayaran terkini.
   - `verifyPromoCode`: Validasi kode promo dan kalkulasi diskon secara real-time.

### C. 9 Halaman Frontend
9. **`HomePage.jsx`**: Halaman utama portal dengan hero banner, info event unggulan, dan alur pendaftaran.
10. **`EventsPage.jsx`**: Direktori event dengan filter kategori event, tab status pendaftaran (`REGISTRATION_OPEN`, dll.), pencarian teks, dan fallback data.
11. **`EventDetailPage.jsx`**: Detail event terpadu dengan tab informasi, Kategori & Harga (menampilkan badge tier early bird, progress bar kuota terisi, tombol daftar langsung dengan query param categoryId), Galeri, dan Hasil.
12. **`RegisterPage.jsx` (4-Step Multi-step Form)**:
    - Step 1: Pilih Kategori & pengecekan duplikasi pendaftaran langsung.
    - Step 2: Data Diri Peserta (validasi form komprehensif zod: nama, NIK, tanggal lahir, kontak darurat, ukuran kaos, pilihan 38 provinsi BPS).
    - Step 3: Deklarasi Kesehatan & Syarat Ketentuan + Input & Verifikasi Kode Promo + Ringkasan Biaya.
    - Step 4: Pembayaran langsung melalui Midtrans Snap Popup (`window.snap.pay`).
13. **`RegistrationSuccessPage.jsx`**: Halaman konfirmasi sukses dengan animasi visual, penampil kode pendaftaran tebal monospace, ringkasan transaksi, opsi salin/bagikan, dan panduan langkah berikutnya.
14. **`DashboardPage.jsx`**: Dashboard peserta dengan tab navigasi: Registrasi Saya (tabel dengan StatusBadge, tombol Bayar & Batalkan), BIB Saya, Pengambilan Race Pack, dan Hasil Lomba.
15. **`RegistrationDetailPage.jsx`**: Halaman rincian pendaftaran peserta dengan status badge, detail kontak, rincian biaya, dan akses pembayaran.
16. **`AdminDashboardPage.jsx`**: Dashboard ikhtisar admin untuk ringkasan metrik event dan pendaftaran.
17. **`RegistrationsPage.jsx` (Admin)**: Manajemen pendaftar admin dengan kartu statistik (Total, Lunas, Menunggu, Batal), pencarian debounced, filter multifaset, tabel paginasi, aksi konfirmasi/batal, dan tombol Ekspor CSV.

### D. Utility Functions & Shared Components (4 Komponen)
18. **`frontend/src/utils/currency.js`**: Formatter mata uang IDR standar (`formatIDR`) dan ringkas (`formatIDRShort`) berbasis `Intl.NumberFormat`.
19. **`frontend/src/utils/date.js`**: Formatter tanggal Indonesia (`formatDate`, `formatDateShort`), helper deteksi tier harga (`getPricingTier`), dan kalkulasi harga aktif (`getCurrentPrice`).
20. **`frontend/src/data/provinces.js`**: Dataset 38 provinsi resmi Indonesia menurut BPS untuk dropdown data diri peserta.
21. **`frontend/src/components/common/StatusBadge.jsx`**: Komponen visual status pendaftaran & pembayaran dengan palet warna semantik Tailwind dan label Bahasa Indonesia.
22. **`frontend/src/services/registrationService.js`**: Layer API frontend lengkap yang mencakup 13 fungsi integrasi backend.

### E. Konfigurasi Container & Environment (1 Komponen)
23. **`docker-compose.yml` & `.env.example`**:
    - Konfigurasi environment `registration-service` pada `docker-compose.yml` untuk menyertakan `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, dan `MIDTRANS_IS_PRODUCTION`.
    - Sinkronisasi `.env.example` dan `.env` lokal untuk memuat kredensial dan konfigurasi database serta Midtrans.

---

## 3. Rencana Eksekusi Build Loop (Maksimal 4 Iterasi)

### Iterasi 1 — Backend Core & Admin Enhancements
- Implementasikan endpoint admin `getAllRegistrations` di `registration.controller.js` (dengan filtering: status, paymentStatus, eventId, search, pagination).
- Implementasikan endpoint `exportRegistrationsCSV` di `registration.controller.js` untuk mengalirkan file CSV dengan header lengkap.
- Hubungkan route `/admin/registrations` dan `/admin/export` di `registration.routes.js`.
- Perkuat toleransi parameter di `registration.controller.js` (support `eventId` / `eventSlug` dan `dateOfBirth` / `birthDate`).
- Perkuat validasi di `validation.middleware.js` untuk nomor telepon Indonesia dan tanggal lahir.

### Iterasi 2 — Frontend Integration & Page Completeness
- Sinkronkan payload di `RegisterPage.jsx` agar mengirimkan `eventId` dan `dateOfBirth` secara eksplisit sesuai ekspektasi validasi backend.
- Lengkapi halaman `RegistrationDetailPage.jsx` agar menjadi halaman detail pendaftaran yang fungsional (menampilkan detail tiket, status pembayaran, info peserta, dan aksi pembayaran Snap jika belum lunas).
- Jalankan verifikasi build frontend (`npm run build`).

### Iterasi 3 — Konfigurasi Lingkungan & Docker
- Pastikan `docker-compose.yml` memiliki variabel environment Midtrans pada service `registration-service`.
- Pastikan `.env.example` mencakup seluruh variabel konfigurasi yang diperlukan.
- Siapkan file `.env` jika belum ada dengan nilai default aman untuk testing lokal.

### Iterasi 4 — Review Semantik & Kualitas Kode (Semantic Reviewer)
- Periksa konsistensi tipe data, penanganan error, dan keamanan endpoint.
- Verifikasi bahwa seluruh 23 komponen terhubung dengan baik tanpa error sintaks atau runtime breaking changes.
- Uji startup backend service dan bundle frontend build.
