# REMS — Race Event Management System

Aplikasi web manajemen event lari berbasis microservices, dibangun dengan ReactJS (frontend) dan Node.js (backend), menggunakan MySQL sebagai database, dan Nginx sebagai API Gateway.

## Deskripsi Project

REMS (Race Event Management System) adalah platform lengkap untuk mengelola event lari, mulai dari desain rute, pendaftaran online, pencetakan BIB, pengambilan race pack, hingga publikasi hasil lomba. Sistem dirancang dengan arsitektur microservices agar setiap fungsi dapat dikembangkan, di-deploy, dan diskalakan secara independen.

### 5 Fungsi Utama

| No | Fungsi | Deskripsi |
|----|--------|-----------|
| 1 | **Survey & Route Design** | Perencanaan dan desain rute lomba yang aman dan nyaman, termasuk pemetaan tikungan, rintangan, dan pos pemantauan. |
| 2 | **Online Registration** | Pendaftaran peserta secara online tanpa pendaftaran manual, dilengkapi pembayaran digital via Midtrans. |
| 3 | **BIB Printing** | Pengelolaan dan pencetakan nomor BIB pada kertas waterproof berkualitas tinggi yang dapat didaur ulang. |
| 4 | **Race Pack Collection** | Manajemen pengambilan paket lomba (tas, baju, BIB, timing chip) beberapa hari sebelum hari perlombaan. |
| 5 | **Race Result** | Publikasi hasil lomba dan foto pada hari yang sama atau maksimal 24 jam setelah perlombaan. |

---

## Arsitektur Sistem

```
┌─────────────────────────────────────────────────────────────┐
│                         BROWSER                             │
└─────────────────────────┬───────────────────────────────────┘
                          │ HTTP/HTTPS
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                   NGINX API GATEWAY                         │
│                     (port 80/443)                           │
└──┬──────┬──────┬──────┬──────┬──────┬──────┬───────────────┘
   │      │      │      │      │      │      │
   ▼      ▼      ▼      ▼      ▼      ▼      ▼
┌──────┐┌──────┐┌──────┐┌────┐┌──────┐┌────┐┌──────────────┐
│auth  ││survey││regis-││bib-││race- ││res-││notification  │
│:3000 ││:3001 ││:3002 ││3003││pack  ││ult ││  :3006       │
│      ││      ││      ││    ││:3004 ││3005││              │
└──┬───┘└──┬───┘└──┬───┘└─┬──┘└──┬───┘└─┬──┘└──────┬───────┘
   │       │       │      │      │      │           │
   └───────┴───────┴──────┴──────┴──────┴───────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                     MySQL 8.0                               │
│  rems_auth | rems_survey | rems_registration | rems_bib     │
│  rems_racepack | rems_result | rems_notification            │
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

### 6. Hentikan semua service

```bash
docker compose down
```

Untuk menghapus volume database juga:

```bash
docker compose down -v
```

---

## Cara Menjalankan Development Tanpa Docker

### 1. Siapkan MySQL lokal

Buat database untuk masing-masing service:

```sql
CREATE DATABASE rems_auth;
CREATE DATABASE rems_survey;
CREATE DATABASE rems_registration;
CREATE DATABASE rems_bib;
CREATE DATABASE rems_racepack;
CREATE DATABASE rems_result;
CREATE DATABASE rems_notification;
```

### 2. Install dependensi — jalankan per service

```bash
# Frontend
cd frontend && npm install

# Gateway
cd ../gateway && npm install

# Semua backend service
cd ../services/auth-service && npm install
cd ../services/survey-service && npm install
cd ../services/registration-service && npm install
cd ../services/bib-service && npm install
cd ../services/racepack-service && npm install
cd ../services/result-service && npm install
cd ../services/notification-service && npm install
```

### 3. Jalankan masing-masing service

Buka terminal terpisah untuk setiap service:

```bash
# Terminal 1 — Frontend
cd frontend && npm run dev

# Terminal 2 — Auth Service
cd services/auth-service && npm run dev

# Terminal 3 — Survey Service
cd services/survey-service && npm run dev

# Terminal 4 — Registration Service
cd services/registration-service && npm run dev

# Terminal 5 — BIB Service
cd services/bib-service && npm run dev

# Terminal 6 — Race Pack Service
cd services/racepack-service && npm run dev

# Terminal 7 — Result Service
cd services/result-service && npm run dev

# Terminal 8 — Notification Service
cd services/notification-service && npm run dev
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
├── README.md
├── frontend/                   # ReactJS app
│   ├── Dockerfile
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── services/
│       └── App.jsx
├── gateway/                    # Nginx reverse proxy
│   ├── Dockerfile
│   └── nginx.conf
└── services/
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
