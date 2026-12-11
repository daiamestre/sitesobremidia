# 1. O sistema em uma página

- **Painel web** (React + Vite, Vercel: https://sitesobremidia.vercel.app): telas, playlists, mídias, biblioteca com conteúdo automático, widgets, agenda, CRM (clientes, propostas, contratos), financeiro (PIX), Studio.
- **Portais por função:** dono e ADM (`/dashboard`, `/workspace`), anunciante (`/portal`), representante (`/representantes`), gestor. Cada conta vê só o que é seu.
- **Banco e servidor:** Supabase (PostgreSQL com regras de acesso, RPC e Edge Functions). Arquivos no Cloudflare R2. Robôs no GitHub Actions. Backup diário próprio no R2 (F-401).
- **Player Android** (`native-android-player/`): toca as playlists nas TVs. **Comercial: 5.7.10.** Versão nova só como teste.
- **Sobre Mídia Studio** (`/studio`): modelos por segmento, editor, logos, encartes e Palco de Ofertas, vídeos (motor Playwright + FFmpeg).
- **Cartaz Digital** (`tabloide`) e **catálogo de produtos** com fotos oficiais sem fundo.
- **Agentes de IA:** "Trabalhar com IA" (`agente-ia`, só age depois de "Confirmar"), vídeo por agentes, Creative Core.
- **Atendimento (WhatsApp, Messenger, Instagram Direct):** robô 24 h que recebe cliente novo com boas-vindas, botões por perfil (gestor, anunciante, estabelecimento, ponto parceiro, representante) e perguntas próprias; lembra cada número e onde a conversa parou. Painel `/workspace/atendimento` e **Central de Atendimento** `/workspace/central-atendimento` (fila, passar para humano, atendentes só-Central). F-403, F-413, F-415.
- **Redes sociais:** fábrica diária de posts de mídia indoor (Flux para imagens, reel montado no motor de vídeo) e aprovação do dono em `/workspace/postagens` antes de postar. F-408 a F-414.
- **E-mails e domínio:** sobremidias.com.br; e-mails em português com a moldura Onda de Luz (Resend), vigia de e-mail recusado. F-405, F-406.
- **Bloco de notas** (`/workspace/notas`): notas salvas com pastas, busca e microfone.
- **Mapa do sistema** (só o dono): menu lateral → Mapa Sobre Mídia (`/workspace/mapa`) e a página https://claude.ai/artifact/DF1QsY3LL47ce8WaWf7cHh.

Completo: `docs/ESTADO_DO_SISTEMA.md` (seção 2).
