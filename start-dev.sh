#!/usr/bin/env bash

# ==============================================================================
# REMS (Race Event Management System) - Development Launcher Script
# ==============================================================================

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PID_FILE="$ROOT_DIR/.rems_pids"
LOGS_DIR="$ROOT_DIR/logs"

mkdir -p "$LOGS_DIR"

echo "============================================================"
echo "  🚀 Menjalankan Semua Layanan REMS (Development Mode)"
echo "============================================================"

# Cek apakah service sebelumnya masih berjalan
if [ -f "$PID_FILE" ]; then
    echo "⚠️  File $PID_FILE ditemukan. Menghentikan proses lama terlebih dahulu..."
    "$ROOT_DIR/stop-dev.sh" > /dev/null 2>&1 || true
    rm -f "$PID_FILE"
fi

# 1. Cek Koneksi MySQL (Port 3306)
echo -n "🔍 Memeriksa ketersediaan MySQL di port 3306... "
if nc -z localhost 3306 2>/dev/null || (echo > /dev/tcp/localhost/3306) 2>/dev/null; then
    echo "✅ [AKTIF]"
else
    echo "⚠️  [TIDAK TERDETEKSI]"
    echo "   Tips: Jika menggunakan Docker, jalankan: docker compose up -d mysql"
    echo "   Atau pastikan MySQL lokal Anda sudah berjalan."
fi

echo ""
echo "📦 Memulai Backend (Port 5001) & Frontend (Port 5173)..."

# Array of services: "NAME:DIR:COMMAND:LOG_FILE:PORT"
SERVICES=(
    "Backend API:backend:node server.js:$LOGS_DIR/backend.log:5001"
    "Frontend (Vite):frontend:npm run dev:$LOGS_DIR/frontend.log:5173"
)

PIDS=()

for item in "${SERVICES[@]}"; do
    IFS=":" read -r NAME DIR CMD LOG PORT <<< "$item"
    echo -n "   ▶ Menjalankan $NAME (Port $PORT)... "
    
    (
        cd "$ROOT_DIR/$DIR" && $CMD > "$LOG" 2>&1
    ) &
    PID=$!
    PIDS+=("$PID")
    echo "$PID:$NAME:$PORT" >> "$PID_FILE"
    echo "✅ (PID: $PID)"
done

echo ""
echo "============================================================"
echo "  🎉 Aplikasi 3-Tier Berhasil Dijalankan di Background!"
echo "============================================================"
echo "  🌐 Frontend URL   : http://localhost:5173"
echo "  🔑 Admin Events   : http://localhost:5173/admin/events"
echo "  🚀 Backend API    : http://localhost:5001"
echo "     - Health Check : http://localhost:5001/health"
echo "     - API Endpoint : http://localhost:5001/api"
echo ""
echo "  📝 Log file tersedia di folder: $LOGS_DIR/"
echo "     Contoh: tail -f logs/backend.log"
echo "             tail -f logs/frontend.log"
echo ""
echo "  🛑 Untuk mematikan seluruh service, jalankan:"
echo "     ./stop-dev.sh"
echo "============================================================"
