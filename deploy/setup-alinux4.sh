#!/bin/bash
# ==============================================================================
# REMS Setup Script untuk Alibaba Cloud Linux 4
# Domain: northbandungtrail.com
# ==============================================================================

set -e

echo "🚀 [1/7] Memperbarui paket sistem Alibaba Cloud Linux 4..."
sudo dnf update -y
sudo dnf install -y epel-release || true
sudo dnf install -y git curl wget unzip tar nginx certbot python3-certbot-nginx

echo "📦 [2/7] Menginstall Node.js 20 LTS..."
if ! command -v node &> /dev/null; then
    curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -
    sudo dnf install -y nodejs
fi
node -v
npm -v

echo "⚡ [3/7] Menginstall PM2 Process Manager..."
sudo npm install -g pm2

echo "🗄️ [4/7] Menginstall dan Mengaktifkan MySQL 8.0 Server..."
sudo dnf install -y mysql-server
sudo systemctl enable mysqld
sudo systemctl start mysqld

echo "📁 [5/7] Menyiapkan direktori aplikasi dan log..."
sudo mkdir -p /var/www/northbandungtrail.com/html
sudo mkdir -p /var/www/northbandungtrail.com/app
sudo mkdir -p /var/log/rems
sudo chown -R $USER:$USER /var/www/northbandungtrail.com
sudo chown -R $USER:$USER /var/log/rems

echo "🌐 [6/7] Menyiapkan dan Mengaktifkan Nginx..."
sudo systemctl enable nginx
sudo systemctl start nginx

echo "✅ [7/7] Instalasi dasar selesai!"
echo "Langkah berikutnya:"
echo "1. Amankan MySQL: sudo mysql_secure_installation"
echo "2. Buat database 'rems_db' dan user MySQL"
echo "3. Clone/copy kode project ke /var/www/northbandungtrail.com/app"
echo "4. Jalankan script deploy: bash deploy/alibabacloud-deploy.sh"
