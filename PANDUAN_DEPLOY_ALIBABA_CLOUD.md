# Panduan Deploy REMS — Alibaba Cloud Linux 4
**Domain Target:** `northbandungtrail.com` & `www.northbandungtrail.com`  
**Arsitektur:** 3-Tier (Frontend Nginx SPA + Unified Backend PM2 + Database MySQL 8.0)

---

## 📑 Daftar Isi
1. [Ringkasan Arsitektur Production](#1-ringkasan-arsitektur-production)
2. [Langkah 1: Konfigurasi di Alibaba Cloud Console (ECS & DNS)](#langkah-1-konfigurasi-di-alibaba-cloud-console-ecs--dns)
3. [Langkah 2: Setup Awal Server Alibaba Cloud Linux 4](#langkah-2-setup-awal-server-alibaba-cloud-linux-4)
4. [Langkah 3: Konfigurasi Database MySQL](#langkah-3-konfigurasi-database-mysql)
5. [Langkah 4: Deploy Backend (Node.js & PM2)](#langkah-4-deploy-backend-nodejs--pm2)
6. [Langkah 5: Deploy Frontend & Konfigurasi Nginx](#langkah-5-deploy-frontend--konfigurasi-nginx)
7. [Langkah 6: Pasang SSL HTTPS (Let's Encrypt / Certbot)](#langkah-6-pasang-ssl-https-lets-encrypt--certbot)
8. [Langkah 7: Skrip Pembaruan Otomatis & Pemeliharaan](#langkah-7-skrip-pembaruan-otomatis--pemeliharaan)

---

## 1. Ringkasan Arsitektur Production

```
┌─────────────────────────────────────────────────────────────┐
│                    PENGUNJUNG / BROWSER                     │
│               https://northbandungtrail.com                 │
└─────────────────────────────┬───────────────────────────────┘
                              │ Port 443 (HTTPS)
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                       NGINX WEB SERVER                      │
│  ├── /*           ──► /var/www/northbandungtrail.com/html   │
│  │                    (Frontend React 18 SPA)               │
│  └── /api/*       ──► Proxy ke http://127.0.0.1:5001        │
└─────────────────────────────┬───────────────────────────────┘
                              │ Port 5001 (Internal)
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                 PM2: UNIFIED BACKEND API                    │
│             Node.js 20 / Express / Prisma ORM               │
│             Direktori: /var/www/.../app/backend             │
└─────────────────────────────┬───────────────────────────────┘
                              │ Port 3306 (Localhost)
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                 DATABASE SERVER (MySQL 8.0)                 │
│                      Database: rems_db                      │
└─────────────────────────────────────────────────────────────┘
```

* **Keuntungan:** Tidak membebani server dengan overhead banyak container Docker, performa loading frontend instan via static cache Nginx, dan backend berjalan dalam cluster mode via PM2.

---

## Langkah 1: Konfigurasi di Alibaba Cloud Console (ECS & DNS)

### 1.1 Buka Security Group (Firewall ECS)
Buka menu **ECS Console > Security Groups > Inbound Rules**, pastikan port-port berikut dibuka:
* **Port 22 (SSH):** Akses remote terminal (bisa dibatasi ke IP Anda).
* **Port 80 (HTTP):** Akses web dan verifikasi SSL Let's Encrypt.
* **Port 443 (HTTPS):** Akses web aman berenkripsi SSL.

> ⚠️ **Penting:** Port `3306` (MySQL) dan `5001` (Backend) **TIDAK PERLU** dibuka ke publik (0.0.0.0/0) demi keamanan, karena Nginx dan Backend berkomunikasi secara internal di `127.0.0.1`.

### 1.2 Arahkan DNS Domain `northbandungtrail.com`
Di panel DNS (Alibaba Cloud DNS / Cloudflare / Registrar Anda), tambahkan **A Record**:
| Tipe | Host / Name | Nilai / Value | TTL |
|------|-------------|---------------|-----|
| **A** | `@` | `<IP_PUBLIK_SERVER_ECS>` | 600 / Auto |
| **A** | `www` | `<IP_PUBLIK_SERVER_ECS>` | 600 / Auto |

---

## Langkah 2: Setup Awal Server Alibaba Cloud Linux 4

Login ke server ECS Anda via SSH:
```bash
ssh root@<IP_PUBLIK_SERVER>
```

### 2.1 Jalankan Skrip Setup Otomatis
Project ini sudah dilengkapi skrip otomatis khusus Alibaba Cloud Linux 4:

```bash
# Update dan install Git
sudo dnf update -y
sudo dnf install -y git

# Clone project ke direktori web
sudo mkdir -p /var/www/northbandungtrail.com/app
sudo chown -R $USER:$USER /var/www/northbandungtrail.com

# Masuk dan clone repository (ganti URL sesuai repo Anda)
git clone <URL_REPOSITORY_ANDA> /var/www/northbandungtrail.com/app
cd /var/www/northbandungtrail.com/app

# Jalankan skrip persiapan server
bash deploy/setup-alinux4.sh
```

Skrip `setup-alinux4.sh` di atas secara otomatis akan menginstall:
1. Node.js 20 LTS & npm
2. PM2 (Process Manager)
3. MySQL Server 8.0
4. Nginx
5. Certbot (untuk SSL gratis)
6. Membuat struktur direktori `/var/www/northbandungtrail.com/html` dan `/var/log/rems`

---

## Langkah 3: Konfigurasi Database MySQL

### 3.1 Amankan MySQL
Jalankan wizard pengamanan:
```bash
sudo mysql_secure_installation
```
Ikuti petunjuk di layar (atur password root dan hapus database test).

### 3.2 Buat Database & User Khusus
Masuk ke MySQL console:
```bash
sudo mysql -u root -p
```

Eksekusi perintah SQL berikut (ganti `PasswordKuat123!` dengan password pilihan Anda):
```sql
CREATE DATABASE rems_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE USER 'rems_user'@'localhost' IDENTIFIED BY 'PasswordKuat123!';
GRANT ALL PRIVILEGES ON rems_db.* TO 'rems_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

### 3.3 Import Skema & Data Awal
Import file dump `rems_db_init.sql`:
```bash
cd /var/www/northbandungtrail.com/app
mysql -u rems_user -p rems_db < rems_db_init.sql
```

---

## Langkah 4: Deploy Backend (Node.js & PM2)

### 4.1 Konfigurasi Environment Backend
```bash
cd /var/www/northbandungtrail.com/app/backend
cp .env.production.example .env
nano .env
```

Sesuaikan isi `.env`:
```env
PORT=5001
NODE_ENV=production
DATABASE_URL="mysql://rems_user:PasswordKuat123!@127.0.0.1:3306/rems_db"
JWT_SECRET="buat_string_acak_panjang_minimal_64_karakter"
JWT_EXPIRES_IN=1d
JWT_REFRESH_EXPIRES_IN=7d
MIDTRANS_SERVER_KEY=SB-Mid-server-xxxx
MIDTRANS_CLIENT_KEY=SB-Mid-client-xxxx
MIDTRANS_IS_PRODUCTION=false
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=info@northbandungtrail.com
SMTP_PASS=app_password_email
SMTP_FROM="North Bandung Trail <noreply@northbandungtrail.com>"
FRONTEND_URL=https://northbandungtrail.com
```

### 4.2 Install Dependensi & Generate Prisma
```bash
cd /var/www/northbandungtrail.com/app/backend
npm install
npx prisma generate
```

### 4.3 Jalankan Backend dengan PM2
```bash
cd /var/www/northbandungtrail.com/app
pm2 start deploy/ecosystem.config.js
pm2 save
pm2 startup
```
*(Salin dan jalankan perintah `sudo env PATH=...` yang disarankan oleh output `pm2 startup` agar service otomatis berjalan kembali saat server restart).*

---

## Langkah 5: Deploy Frontend & Konfigurasi Nginx

### 5.1 Build Frontend
```bash
cd /var/www/northbandungtrail.com/app/frontend
npm install
npm run build

# Salin aset statis ke direktori Nginx
sudo cp -r dist/* /var/www/northbandungtrail.com/html/
sudo chown -R nginx:nginx /var/www/northbandungtrail.com/html
```

### 5.2 Pasang Konfigurasi Nginx
Salin konfigurasi server block yang sudah disiapkan:
```bash
sudo cp /var/www/northbandungtrail.com/app/deploy/nginx/northbandungtrail.com.conf /etc/nginx/conf.d/northbandungtrail.com.conf

# Tes sintaks Nginx
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
```

Pada titik ini, website sudah dapat diakses melalui browser dengan alamat:  
`http://northbandungtrail.com`

---

## Langkah 6: Pasang SSL HTTPS (Let's Encrypt / Certbot)

Untuk mengamankan website dengan HTTPS gratis dan auto-renew:

```bash
sudo certbot --nginx -d northbandungtrail.com -d www.northbandungtrail.com
```

* Masukkan email Anda saat diminta.
* Setujui Term of Service (pilih `Y`).
* Pilih opsi redirect HTTP ke HTTPS otomatis (pilih opsi `2`).

Certbot akan otomatis memperbarui file konfigurasi Nginx dengan sertifikat SSL.

Uji auto-renewal sertifikat:
```bash
sudo certbot renew --dry-run
```

Sekarang website Anda aktif dengan gembok hijau di:  
👉 **`https://northbandungtrail.com`**

---

## Langkah 7: Skrip Pembaruan Otomatis & Pemeliharaan

### 7.1 Cara Update Aplikasi Setelah Ada Perubahan Kode (CI/CD Praktis)
Jika ada update kode baru di Git, Anda cukup login ke server dan menjalankan:

```bash
cd /var/www/northbandungtrail.com/app
git pull origin main
bash deploy/alibabacloud-deploy.sh
```
Skrip `alibabacloud-deploy.sh` akan otomatis:
1. Menginstall dependensi baru jika ada.
2. Menjalankan migrasi database Prisma.
3. Membangun ulang (*build*) frontend React dan memindahkannya ke Nginx.
4. Me-reload backend via PM2 tanpa *downtime*.
5. Me-reload Nginx.

### 7.2 Perintah Monitoring Bermanfaat
```bash
# Cek status proses backend
pm2 status

# Cek log aplikasi backend realtime
pm2 logs rems-backend

# Cek log Nginx
sudo tail -f /var/log/nginx/northbandungtrail_error.log

# Cek status MySQL
sudo systemctl status mysqld
```

### 7.3 Backup Database Otomatis (Cron Job Harian)
Buat jadwal backup setiap pukul 02:00 pagi:
```bash
crontab -e
```
Tambahkan baris berikut:
```cron
0 2 * * * mysqldump -u rems_user -p'PasswordKuat123!' rems_db | gzip > /var/backups/rems_db_$(date +\%Y\%m\%d).sql.gz
```
*(Pastikan folder `/var/backups` sudah dibuat: `sudo mkdir -p /var/backups`).*
