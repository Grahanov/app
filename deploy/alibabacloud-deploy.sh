#!/bin/bash
# ==============================================================================
# REMS Deployment & Build Script untuk Alibaba Cloud Linux 4
# Domain: northbandungtrail.com
# ==============================================================================

set -e

APP_DIR="/var/www/northbandungtrail.com/app"
HTML_DIR="/var/www/northbandungtrail.com/html"

echo "📂 Menuju direktori aplikasi: $APP_DIR"
cd "$APP_DIR"

# 1. Update Backend
echo "⚙️ [1/4] Menginstall dependensi backend & setup Prisma..."
cd "$APP_DIR/backend"
npm install --silent
npx prisma generate

# Pastikan direktori uploads tersedia dan persisten
mkdir -p "$APP_DIR/backend/uploads/events" "$APP_DIR/backend/uploads/logos"
if [ -d "$APP_DIR/frontend/public/uploads" ]; then
    cp -rn "$APP_DIR/frontend/public/uploads/"* "$APP_DIR/backend/uploads/" 2>/dev/null || true
fi
chmod -R 775 "$APP_DIR/backend/uploads" || true

# Pastikan schema database sudah sinkron
echo "🗄️ Sinkronisasi schema database MySQL..."
npx prisma db push --skip-generate || true

# 2. Build Frontend
echo "🎨 [2/4] Membangun (build) frontend React..."
cd "$APP_DIR/frontend"
npm install --silent
npm run build

echo "🚚 Menyalin hasil build ke web root Nginx ($HTML_DIR)..."
sudo rm -rf "$HTML_DIR"/*
sudo cp -r "$APP_DIR/frontend/dist"/* "$HTML_DIR"/

# Hubungkan symlink /uploads di web root Nginx langsung ke folder uploads backend agar gambar upload selalu tampil
sudo rm -rf "$HTML_DIR/uploads"
sudo ln -sfn "$APP_DIR/backend/uploads" "$HTML_DIR/uploads"

sudo chown -R nginx:nginx "$HTML_DIR" || sudo chown -R www-data:www-data "$HTML_DIR" || sudo chown -R $USER:$USER "$HTML_DIR"
sudo chown -R $USER:nginx "$APP_DIR/backend/uploads" 2>/dev/null || sudo chown -R $USER:$USER "$APP_DIR/backend/uploads"

# 3. Reload Backend dengan PM2
echo "🚀 [3/4] Menjalankan/Reload Backend dengan PM2..."
cd "$APP_DIR"
pm2 startOrReload deploy/ecosystem.config.js --update-env
pm2 save

# 4. Validasi dan Reload Nginx
echo "🌐 [4/4] Memeriksa dan reload Nginx..."
sudo nginx -t
sudo systemctl reload nginx

echo "🎉 Deployment Sukses!"
echo "Aplikasi aktif di: https://northbandungtrail.com"
pm2 status
