#!/bin/bash
# Arranca ChessFri en un servidor local (solo accesible desde este Mac) y lo abre en el navegador.
cd "$(dirname "$0")" || exit 1
PORT=8642
if ! command -v python3 >/dev/null 2>&1; then
  echo "Falta python3. Instala las herramientas de linea de comandos con: xcode-select --install"
  read -r -p "Pulsa Enter para salir"; exit 1
fi
if ! lsof -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; then
  python3 -m http.server $PORT --bind 127.0.0.1 >/dev/null 2>&1 &
  SERVER=$!
  sleep 1
fi
open "http://localhost:$PORT"
echo "ChessFri funcionando en http://localhost:$PORT"
echo "Deja esta ventana abierta mientras juegas. Cierrala (o Ctrl+C) para apagarlo."
[ -n "$SERVER" ] && wait $SERVER
