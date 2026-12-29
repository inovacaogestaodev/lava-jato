#!/bin/bash
# Monta a saída da Vercel (Build Output API) a partir desta pasta. Uso: bash montar.sh <destino>
set -euo pipefail
cd "$(dirname "$0")"; O="$1/.vercel/output"; F="$O/functions/api.func"
rm -rf "$O"; mkdir -p "$F" "$O/static"
npm ci --omit=dev --no-audit --no-fund
cp -r public/. "$O/static/"; cp -r api package.json node_modules "$F/"
echo '{"runtime":"nodejs24.x","handler":"api/index.js","launcherType":"Nodejs","shouldAddHelpers":true,"regions":["gru1"],"maxDuration":30}' > "$F/.vc-config.json"
cat > "$O/config.json" <<'J'
{"version":3,"routes":[
 {"src":"/(.*)","headers":{"X-Content-Type-Options":"nosniff","Referrer-Policy":"same-origin","X-Frame-Options":"DENY","Strict-Transport-Security":"max-age=31536000"},"continue":true},
 {"src":"/api(?:/.*)?","headers":{"Cache-Control":"no-store"},"dest":"/api"},
 {"handle":"filesystem"}
]}
J
