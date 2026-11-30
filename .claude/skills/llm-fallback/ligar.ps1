# SOBRE MÍDIA — liga o fallback grátis no Claude Code (Windows PowerShell).
# 1) sobe o roteador local (se não estiver no ar)  2) aponta o Claude pra ele.
# Uso:  . .\.claude\skills\llm-fallback\ligar.ps1     (com o ponto na frente, pra valer na sessão)
$raiz = (Resolve-Path "$PSScriptRoot\..\..\..").Path
$porta = 3001
$saude = $null
try { $saude = Invoke-RestMethod "http://localhost:$porta/health" -TimeoutSec 2 } catch {}
if (-not $saude) {
  Write-Host "[fallback] subindo o roteador em http://localhost:$porta ..."
  Start-Process -WindowStyle Hidden node -ArgumentList "`"$raiz\scripts\ops\roteador-llm.mjs`""
  Start-Sleep -Seconds 2
  try { $saude = Invoke-RestMethod "http://localhost:$porta/health" -TimeoutSec 3 } catch {}
}
if ($saude) { Write-Host "[fallback] roteador no ar. Provedores:" ($saude.provedores -join ' > ') }
else { Write-Host "[fallback] ATENÇÃO: o roteador não respondeu — confira as chaves no cofre." ; return }
$env:ANTHROPIC_BASE_URL = "http://localhost:$porta"
$env:ANTHROPIC_AUTH_TOKEN = "local"
Write-Host "[fallback] LIGADO nesta janela. Rode:  claude    (pra voltar ao Claude normal, rode desligar.ps1)"
