#!/usr/bin/env bash
# 2.13 - SOBRE MÍDIA no PC do telão de LED (Linux: Ubuntu, Debian, Mint, Raspberry Pi OS).
# Abre o /led em tela cheia (modo quiosque) e reabre se fechar.
# Uso: PAINEIS="CODIGO@0,0,448,256" ./iniciar-led-linux.sh
# Para abrir sozinho ao ligar: ./iniciar-led-linux.sh --instalar   (cria ~/.config/autostart/sobremidia-led.desktop)
# Dois cliques na tela voltam para a configuração do /led.
set -u
SITE="${SITE:-https://sitesobremidia.vercel.app}"
PAINEIS="${PAINEIS:-CODIGO@0,0,448,256}"
PERFIL="${HOME}/.config/sobremidia-led"

if [ "${1:-}" = "--instalar" ]; then
  mkdir -p "${HOME}/.config/autostart"
  cat > "${HOME}/.config/autostart/sobremidia-led.desktop" <<DESK
[Desktop Entry]
Type=Application
Name=SOBRE MÍDIA LED
Exec=env "SITE=${SITE}" "PAINEIS=${PAINEIS}" "$(readlink -f "$0")"
X-GNOME-Autostart-enabled=true
DESK
  echo "Pronto: abre sozinho no próximo login."
  exit 0
fi

NAV=""
for n in google-chrome google-chrome-stable chromium chromium-browser microsoft-edge; do
  if command -v "$n" >/dev/null 2>&1; then NAV="$n"; break; fi
done
[ -n "$NAV" ] || { echo "Chrome/Chromium não encontrado. Instale o Chromium."; exit 1; }

# Sem descanso de tela nem economia de energia (quando houver X11).
command -v xset >/dev/null 2>&1 && { xset s off; xset -dpms; xset s noblank; } 2>/dev/null

while true; do
  "$NAV" --kiosk --user-data-dir="$PERFIL" --autoplay-policy=no-user-gesture-required --noerrdialogs \
    --disable-infobars --disable-session-crashed-bubble --disable-features=Translate --no-first-run --start-fullscreen \
    "${SITE}/led?paineis=${PAINEIS}"
  sleep 10   # fechou: abre de novo
done
