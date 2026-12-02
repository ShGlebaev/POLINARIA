#!/usr/bin/env bash
# Запуск сайта-портфолио. Двойной клик в файловом менеджере или ./start.sh в терминале.
# Остановить — Ctrl+C в этом окне.

set -u

cd "$(dirname "$0")" || exit 1

PORT="${PORT:-8080}"

if ! command -v python3 >/dev/null 2>&1; then
  echo "Не найден python3. Установите Python 3.10 или новее и запустите снова."
  exit 1
fi

PORT="$PORT" exec python3 -u src/server.py
