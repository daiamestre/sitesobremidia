# SOBRE MÍDIA — desliga o fallback e volta o Claude Code pro normal.
# Uso:  . .\.claude\skills\llm-fallback\desligar.ps1
Remove-Item Env:ANTHROPIC_BASE_URL -ErrorAction SilentlyContinue
Remove-Item Env:ANTHROPIC_AUTH_TOKEN -ErrorAction SilentlyContinue
Write-Host "[fallback] DESLIGADO nesta janela — o Claude voltou a usar a conta Anthropic normal."
Write-Host "[fallback] (o roteador local pode continuar no ar; feche a janela dele se quiser parar de vez.)"
