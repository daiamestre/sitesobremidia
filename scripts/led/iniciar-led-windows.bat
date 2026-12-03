@echo off
REM 2.13 - SOBRE MIDIA no PC do telao de LED (Windows). Abre o /led em tela cheia (modo quiosque) e reabre se fechar.
REM Uso: copie este arquivo para o PC, troque PAINEIS pelo seu (CODIGO@x,y,largura,altura;...) e coloque um atalho dele em
REM   Win+R -> shell:startup   (assim ele abre sozinho quando o Windows liga).
REM Dois cliques na tela voltam para a configuracao do /led.
setlocal
set "SITE=https://sitesobremidia.vercel.app"
set "PAINEIS=CODIGO@0,0,448,256"
set "PERFIL=%LOCALAPPDATA%\SobreMidiaLed"

set "NAV=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%NAV%" set "NAV=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not exist "%NAV%" set "NAV=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"
if not exist "%NAV%" set "NAV=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%NAV%" (
  echo Chrome ou Edge nao encontrado. Instale o Google Chrome.
  pause
  exit /b 1
)

:abrir
"%NAV%" --kiosk --user-data-dir="%PERFIL%" --autoplay-policy=no-user-gesture-required --noerrdialogs --disable-infobars ^
  --disable-session-crashed-bubble --disable-features=Translate --no-first-run --start-fullscreen ^
  "%SITE%/led?paineis=%PAINEIS%"
REM Fechou (queda, atualizacao do navegador, alguem fechou): espera 10 s e abre de novo.
timeout /t 10 /nobreak >nul
goto abrir
