# REMS — Race Event Management System

Aplikasi web manajemen event lari berbasis **3-Tier Architecture** (Frontend, Unified Backend, Database), dibangun dengan ReactJS (Vite) dan Node.js (Express & Prisma), menggunakan MySQL sebagai database tunggal (`rems_db`).

## Deskripsi Project

REMS (Race Event Management System) adalah platform lengkap untuk mengelola event lari (seperti *North Bandung Trail*), mulai dari desain rute, pendaftaran online, pencetakan BIB, pengambilan race pack, hingga publikasi hasil lomba.

Sistem ini telah disederhanakan menjadi **Arsitektur 3-Tier** yang efisien dan mudah di-deploy di cloud server Linux tanpa mewajibkan Docker untuk backend:
1. **Tier 1 - Presentation (Frontend):** React 18 + Vite + Tailwind CSS.
2. **Tier 2 - Application (Unified Backend):** Node.js 20 + Express + Prisma ORM (Port 5000).
3. **Tier 3 - Data (Database):** MySQL 8.0 dengan satu database tunggal `rems_db`.

*(Catatan: Modul microservices terpisah tetap tersedia di direktori `services/` bagi kebutuhan modular/skalabilitas independen di masa depan).*

### 5 Fungsi Utama

| No | Fungsi | Deskripsi |
|----|--------|-----------|
| 1 | **Survey & Route Design** | Perencanaan dan desain rute lomba yang aman dan nyaman, termasuk pemetaan tikungan, rintangan, dan pos pemantauan. |
| 2 | **Online Registration** | Pendaftaran peserta secara online tanpa pendaftaran manual, dilengkapi pembayaran digital via Midtrans. |
| 3 | **BIB Printing** | Pengelolaan dan pencetakan nomor BIB pada kertas waterproof berkualitas tinggi yang dapat didaur ulang. |
| 4 | **Race Pack Collection** | Manajemen pengambilan paket lomba (tas, baju, BIB, timing chip) beberapa hari sebelum hari perlombaan. |
| 5 | **Race Result** | Publikasi hasil lomba dan foto pada hari yang sama atau maksimal 24 jam setelah perlombaan. |

---

## Arsitektur Sistem (3-Tier)

```
┌─────────────────────────────────────────────────────────────┐
│                         BROWSER                             │
└─────────────────────────┬───────────────────────────────────┘
                          │ HTTP / HTTPS
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                TIER 1: FRONTEND (Vite / Nginx)              │
│               Domain: northbandungtrail.com                 │
│               - Web UI SPA (React 18)                       │
│               - Proxy /api/* ──► Backend:5000               │
└─────────────────────────┬───────────────────────────────────┘
                          │ HTTP API
                          ▼
┌─────────────────────────────────────────────────────────────┐
│           TIER 2: UNIFIED BACKEND API (Port 5000)           │
│             Node.js / Express / Prisma ORM                  │
│  ├── /api/auth          (Autentikasi & Profil)              │
│  ├── /api/events        (Event & Kategori Lomba)            │
│  ├── /api/registration  (Registrasi Peserta & Pembayaran)   │
│  ├── /api/survey        (Survei Rute & Checkpoint)          │
│  ├── /api/bib           (Penomoran BIB & Cetak)             │
│  ├── /api/racepack      (Pengambilan Paket Lomba)           │
│  ├── /api/result        (Leaderboard, Hasil & Foto)         │
│  └── /api/notification  (Email & Template Notifikasi)       │
└─────────────────────────┬───────────────────────────────────┘
                          │ SQL (Prisma Client)
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                 TIER 3: DATABASE (MySQL 8.0)                │
│                     Database: rems_db                       │
└─────────────────────────────────────────────────────────────┘
```

---

## Prasyarat

Sebelum menjalankan project, pastikan sudah terpasang:

- **Docker** v24+ dan **Docker Compose** v2+
- **Node.js** v20 LTS (untuk development tanpa Docker)
- **MySQL** 8.0 (untuk development tanpa Docker)
- **npm** v10+ atau **yarn** v1.22+

---

## Cara Install & Menjalankan dengan Docker Compose

### 1. Clone repository

```bash
git clone https://github.com/your-org/rems.git
cd rems
```

### 2. Salin file environment

```bash
cp .env.example .env
```

Edit file `.env` sesuai konfigurasi lokal Anda (terutama `JWT_SECRET`, `MIDTRANS_SERVER_KEY`, dan kredensial SMTP).

### 3. Jalankan semua service

```bash
docker compose up --build -d
```

### 4. Cek status container

```bash
docker compose ps
```

### 5. Akses aplikasi

| Layanan | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| API Gateway | http://localhost:80 |
| phpMyAdmin | http://localhost:8080 |

### Akun Default untuk Login (Development/Demo)

| Email | Password | Role | Keterangan |
|---|---|---|---|
| `admin@rems.id` | `password123` | `SUPER_ADMIN` | Akses penuh dashboard admin & event management |
| `admin@northbandungtrail.com` | `password123` | `SUPER_ADMIN` | Akun admin resmi North Bandung Trail |
| `organizer@rems.id` | `password123` | `EVENT_ORGANIZER` | Manajemen rute, peserta, BIB, racepack |
| `volunteer@rems.id` | `password123` | `VOLUNTEER` | Petugas scan BIB & verifikasi pengambilan paket |
| `runner@rems.id` | `password123` | `PARTICIPANT` | Akun peserta/pelari biasa |

### 6. Hentikan semua service

```bash
docker compose down
```

Untuk menghapus volume database juga:

```bash
docker compose down -v
```

---

## Cara Menjalankan Development (3-Tier Tanpa Docker)

### 1. Siapkan MySQL lokal
Buat database tunggal:
```sql
CREATE DATABASE rems_db;
```

### 2. Install dependensi & generate Prisma Client
```bash
# Backend
cd backend
cp .env.example .env   # Sesuaikan DATABASE_URL jika perlu
npm install
npx prisma generate
npx prisma db push     # Sinkronisasi schema ke MySQL
npm run seed           # (Opsional) Seeding data awal event & kategori

# Frontend
cd ../frontend
npm install
```

### 3. Jalankan aplikasi

**Opsi A — Menggunakan launcher otomatis:**
```bash
./start-dev.sh
```
Untuk menghentikan:
```bash
./stop-dev.sh
```

**Opsi B — Manual 2 Terminal:**
```bash
# Terminal 1 — Unified Backend (Port 5000)
cd backend && npm run dev

# Terminal 2 — Frontend (Port 5173)
cd frontend && npm run dev
```

---

## Daftar Endpoint Per Service

### Auth Service — `http://localhost:3000`

| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| POST | `/api/auth/register` | Registrasi akun baru |
| POST | `/api/auth/login` | Login dan mendapatkan token JWT |
| POST | `/api/auth/logout` | Logout dan invalidasi token |
| POST | `/api/auth/refresh` | Perbarui access token |
| GET | `/api/auth/me` | Ambil data profil pengguna yang login |
| PUT | `/api/auth/me` | Perbarui data profil |
| POST | `/api/auth/forgot-password` | Kirim link reset password ke email |
| POST | `/api/auth/reset-password` | Reset password dengan token |

### Survey Service — `http://localhost:3001`

| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| GET | `/api/surveys` | Daftar semua survei rute |
| POST | `/api/surveys` | Buat survei rute baru |
| GET | `/api/surveys/:id` | Detail survei rute |
| PUT | `/api/surveys/:id` | Perbarui data survei |
| DELETE | `/api/surveys/:id` | Hapus survei |
| POST | `/api/surveys/:id/checkpoints` | Tambah titik checkpoint ke rute |
| GET | `/api/surveys/:id/checkpoints` | Daftar checkpoint pada rute |
| PUT | `/api/surveys/:id/checkpoints/:cpId` | Perbarui checkpoint |
| DELETE | `/api/surveys/:id/checkpoints/:cpId` | Hapus checkpoint |
| POST | `/api/surveys/:id/publish` | Publikasikan rute final |

### Registration Service — `http://localhost:3002`

| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| GET | `/api/events` | Daftar semua event lomba |
| POST | `/api/events` | Buat event baru (admin) |
| GET | `/api/events/:id` | Detail event |
| PUT | `/api/events/:id` | Perbarui event (admin) |
| GET | `/api/events/:id/categories` | Daftar kategori lomba dalam event |
| POST | `/api/registrations` | Daftarkan peserta ke event |
| GET | `/api/registrations/:id` | Detail pendaftaran |
| GET | `/api/registrations/user/:userId` | Semua pendaftaran milik user |
| POST | `/api/registrations/:id/payment` | Inisiasi pembayaran via Midtrans |
| POST | `/api/registrations/payment/callback` | Webhook callback dari Midtrans |
| PUT | `/api/registrations/:id/cancel` | Batalkan pendaftaran |

### BIB Service — `http://localhost:3003`

| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| GET | `/api/bibs` | Daftar semua BIB |
| POST | `/api/bibs/assign` | Tetapkan nomor BIB ke peserta |
| GET | `/api/bibs/:id` | Detail BIB |
| PUT | `/api/bibs/:id` | Perbarui data BIB |
| GET | `/api/bibs/registration/:regId` | BIB berdasarkan nomor pendaftaran |
| POST | `/api/bibs/:id/print` | Tandai BIB sebagai sudah dicetak |
| GET | `/api/bibs/event/:eventId/export` | Export daftar BIB per event (CSV/PDF) |

### Race Pack Service — `http://localhost:3004`

| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| GET | `/api/racepacks` | Daftar semua race pack |
| POST | `/api/racepacks` | Buat paket race pack baru |
| GET | `/api/racepacks/:id` | Detail race pack |
| PUT | `/api/racepacks/:id` | Perbarui race pack |
| POST | `/api/racepacks/collect` | Catat pengambilan race pack oleh peserta |
| GET | `/api/racepacks/collection/:regId` | Status pengambilan berdasarkan registrasi |
| GET | `/api/racepacks/event/:eventId/summary` | Ringkasan pengambilan per event |

### Result Service — `http://localhost:3005`

| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| GET | `/api/results/event/:eventId` | Hasil lomba per event |
| POST | `/api/results` | Input hasil lomba (admin/timing) |
| GET | `/api/results/:id` | Detail hasil individu |
| PUT | `/api/results/:id` | Perbarui hasil |
| DELETE | `/api/results/:id` | Hapus hasil |
| GET | `/api/results/event/:eventId/leaderboard` | Papan skor per kategori |
| POST | `/api/results/import` | Import hasil massal (CSV) |
| GET | `/api/results/event/:eventId/export` | Export hasil ke PDF/CSV |
| POST | `/api/photos` | Upload foto event |
| GET | `/api/photos/event/:eventId` | Daftar foto per event |
| DELETE | `/api/photos/:id` | Hapus foto |

### Notification Service — `http://localhost:3006`

| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| POST | `/api/notifications/send` | Kirim notifikasi (email/push) |
| GET | `/api/notifications/user/:userId` | Daftar notifikasi milik user |
| PUT | `/api/notifications/:id/read` | Tandai notifikasi sebagai sudah dibaca |
| DELETE | `/api/notifications/:id` | Hapus notifikasi |
| POST | `/api/notifications/broadcast` | Kirim notifikasi massal ke semua peserta event |
| GET | `/api/notifications/templates` | Daftar template notifikasi |
| POST | `/api/notifications/templates` | Buat template baru |

---

## Teknologi Stack

### Frontend
- **ReactJS** v18 — UI library
- **React Router v6** — client-side routing
- **Axios** — HTTP client
- **Tailwind CSS** — utility-first styling
- **React Query (TanStack Query)** — server state management
- **Vite** — build tool dan dev server

### Backend (setiap microservice)
- **Node.js** v20 LTS
- **Express.js** v4 — HTTP framework
- **Sequelize** v6 — ORM untuk MySQL
- **JSON Web Token (jsonwebtoken)** — autentikasi stateless
- **bcryptjs** — hashing password
- **Joi** — validasi input
- **Multer** — upload file

### Infrastructure
- **MySQL** 8.0 — relational database (database terpisah per service)
- **Nginx** — reverse proxy dan API Gateway
- **Docker** & **Docker Compose** — containerisasi
- **phpMyAdmin** — administrasi database (development)

### Integrasi Pihak Ketiga
- **Midtrans** — payment gateway
- **Nodemailer + Gmail SMTP** — pengiriman email

---

## Struktur Direktori

```
rems/
├── .env.example
├── .env
├── docker-compose.yml
├── start-dev.sh                 # Launcher script development 3-tier
├── stop-dev.sh                  # Stop script
├── README.md
├── backend/                     # TIER 2: Unified Backend API (Port 5000)
│   ├── Dockerfile
│   ├── package.json
│   ├── server.js
│   ├── prisma/
│   │   ├── schema.prisma        # Skema gabungan seluruh modul
│   │   └── seed.js              # Seed data awal (event, categories, promos)
│   └── src/
│       ├── app.js
│       ├── config/              # Database Prisma Client
│       ├── controllers/         # Auth, Survey, Registration, BIB, Racepack, Result, Notification
│       ├── middleware/          # Auth JWT, Error Handler, Validation
│       ├── routes/              # Express Router per modul
│       └── utils/               # Response Formatter
├── frontend/                    # TIER 1: ReactJS Vite SPA (Port 5173)
│   ├── Dockerfile
│   ├── package.json
│   ├── vite.config.js
│   └── src/
├── gateway/                     # Nginx Reverse Proxy (Port 80)
│   ├── Dockerfile
│   └── nginx.conf
└── services/                    # (Arsip/Alternatif) Microservices individual
    ├── auth-service/
    ├── survey-service/
    ├── registration-service/
    ├── bib-service/
    ├── racepack-service/
    ├── result-service/
    └── notification-service/
```

---

## Kontribusi

1. Fork repository ini.
2. Buat branch fitur baru: `git checkout -b feat/nama-fitur`
3. Commit perubahan: `git commit -m "feat: deskripsi singkat"`
4. Push ke branch: `git push origin feat/nama-fitur`
5. Buat Pull Request ke branch `main`.

Pastikan setiap Pull Request:
- Lulus semua unit test yang ada
- Mengikuti konvensi penamaan dan gaya kode yang sudah ditetapkan
- Menyertakan dokumentasi untuk endpoint baru

---

## Lisensi

MIT License — bebas digunakan untuk keperluan pribadi maupun komersial.
