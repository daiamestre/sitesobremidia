# 1. O sistema em uma página

- **Painel web** (React + Vite, Vercel: https://sitesobremidia.vercel.app): telas, playlists, mídias, biblioteca com conteúdo automático, widgets, agenda, CRM (clientes, propostas, contratos), financeiro (PIX), Studio.
- **Portais por função:** dono e ADM (`/dashboard`, `/workspace`), anunciante (`/portal`), representante (`/representantes`), gestor. Cada conta vê só o que é seu.
- **Banco e servidor:** Supabase (PostgreSQL com regras de acesso, RPC e Edge Functions). Arquivos no Cloudflare R2. Robôs no GitHub Actions. Backup diário próprio no R2 (F-401).
- **Player Android** (`native-android-player/`): toca as playlists nas TVs. **Comercial: 5.7.10.** Versão nova só como teste.
- **Sobre Mídia Studio** (`/studio`): modelos por segmento, editor, logos, encartes e Palco de Ofertas, vídeos (motor Playwright + FFmpeg).
- **Cartaz Digital** (`tabloide`) e **catálogo de produtos** com fotos oficiais sem fundo.
- **Agentes de IA:** "Trabalhar com IA" (`agente-ia`, só age depois de "Confirmar"), vídeo por agentes, Creative Core.
- **Mapa do sistema** (só o dono): menu lateral → Mapa Sobre Mídia (`/workspace/mapa`) e a página https://claude.ai/artifact/DF1QsY3LL47ce8WaWf7cHh.

Completo: `docs/ESTADO_DO_SISTEMA.md` (seção 2).
