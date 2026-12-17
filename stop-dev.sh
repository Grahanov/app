#!/usr/bin/env bash

# ==============================================================================
# REMS (Race Event Management System) - Development Stop Script
# ==============================================================================

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PID_FILE="$ROOT_DIR/.rems_pids"

echo "============================================================"
echo "  🛑 Menghentikan Semua Layanan REMS..."
echo "============================================================"

# Hentikan berdasarkan file PID jika ada
if [ -f "$PID_FILE" ]; then
    while IFS=":" read -r PID NAME PORT; do
        if [ -n "$PID" ] && kill -0 "$PID" 2>/dev/null; then
            echo -n "   ⏹ Menghentikan $NAME (PID: $PID)... "
            kill "$PID" 2>/dev/null || kill -9 "$PID" 2>/dev/null
            echo "✅ [Dihentikan]"
        fi
    done < "$PID_FILE"
    rm -f "$PID_FILE"
fi

# Pastikan port 5001, 5000, 3000..3006, dan 5173 benar-benar bersih
PORTS=(5001 5000 3000 3001 3002 3003 3004 3005 3006 5173)

for PORT in "${PORTS[@]}"; do
    PID=$(lsof -ti tcp:"$PORT" 2>/dev/null || true)
    if [ -n "$PID" ]; then
        echo -n "   🧹 Membersihkan proses di port $PORT (PID: $PID)... "
        kill -9 $PID 2>/dev/null || true
        echo "✅"
    fi
done

echo ""
echo "============================================================"
echo "  ✨ Seluruh Layanan Telah Berhasil Dihentikan."
echo "============================================================"
