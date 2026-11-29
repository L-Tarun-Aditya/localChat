#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

PORT="${GEMINI_PROXY_PORT:-8787}"
if [ -f .env ]; then
  ENV_PORT=$(grep -E '^GEMINI_PROXY_PORT=' .env | tail -n 1 | cut -d '=' -f2- | tr -d '[:space:]"' || true)
  if [ -n "${ENV_PORT:-}" ]; then
    PORT="$ENV_PORT"
  fi
fi

if command -v adb >/dev/null 2>&1; then
  echo "Checking connected Android devices via ADB..."
  if adb get-state >/dev/null 2>&1; then
    adb reverse "tcp:${PORT}" "tcp:${PORT}"
    echo "USB reverse tunnel ready: phone http://127.0.0.1:${PORT} -> laptop http://127.0.0.1:${PORT}"
    adb reverse tcp:8081 tcp:8081 >/dev/null 2>&1 || true
  else
    echo "WARNING: No Android USB device detected yet (check USB cable + USB Debugging)."
    echo "Plug in your phone and run: adb reverse tcp:${PORT} tcp:${PORT}"
  fi
else
  echo "WARNING: adb is not installed on PATH. Install Android platform-tools to use USB reverse tunneling."
fi

exec node "$SCRIPT_DIR/gemini_proxy.js"
