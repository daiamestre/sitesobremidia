# F-404 (8.2) — Avisos por e-mail e WhatsApp: diagnóstico (05/12/2026)

## O que já funciona no sistema
- Central `communication-core` (exige INTERNAL_CORE_SECRET): modo job_id marca PROCESSING, monta o modelo do catálogo, envia pelo provedor (Resend) e grava o resultado com `registrar_tentativa_job` (jobs.status = SENT/FAILED e jobs.erro_ultimo).
- Modo direto grava `auditoria_logs` (EMAIL_SENT, DELIVERED/FAILED) e responde 502 quando falha.
- Avisos dentro do sistema (notificacoes_central, canal IN_APP) saem normalmente.

## Por que nenhum e-mail chegou a clientes
- 114 de 115 jobs com falha têm o mesmo erro do Resend: conta em modo de teste, só envia para o próprio e-mail da conta (s***@gmail.com); domínio não verificado.
- 1 falha: job sem destinatário no payload.
- Remetente atual: padrão `onboarding@resend.dev` (segredo EMAIL_FROM não definido).

## Fila de cobrança parada (decisão do dono)
- Cerca de 1.100 jobs COLECTION_* (lembretes D10/D7/D5/D1, vencimento, atraso C1/C2/C3, pago) estão PENDING de 25/08 a 14/11 e nenhum worker os processa.
- NÃO ativado: mandaria cobranças antigas e reais a clientes. Precisa de decisão: descartar os antigos e ligar só daqui para frente, ou manter desligado.

## WhatsApp
- Depende da conta WhatsApp Business da Meta (item 9.3); o segredo não existe no Supabase.

## Fora da central (chamam o Resend direto)
- agente-seguranca, billing-worker, check-offline-screens: mesmo bloqueio do domínio.

## Para fechar (só o dono)
1. Verificar o domínio sobremidias.com.br no Resend (registros DNS que o Resend mostra).
2. Definir o segredo EMAIL_FROM com um remetente do domínio (ex.: avisos@sobremidias.com.br).
3. Dados da conta WhatsApp Business (Meta).
4. Decidir sobre os jobs de cobrança parados.
Depois disso, nenhum código precisa mudar: a central já envia e registra.
