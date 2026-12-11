# Implementações feitas (arquivo morto: SÓ GUARDAR)

> **Nunca ler este arquivo por conta própria.** Ele só guarda o registro do que foi construído.
> Para trabalhar, use `docs/MAPA_DO_PROJETO.md` (só a linha) ou grep "F-NN" no `docs/engineering/FINDINGS_LEDGER.md`.
> Acrescentar sempre no fim, em poucas linhas por entrega. Não reescrever o que já está aqui.

## Dezembro de 2026 (07/12 a 11/12): conversa do bloco de notas, atendimento e redes

### Bloco de notas (07/12 e 08/12)
- Notas salvas no sistema (`/workspace/notas`), com pastas, busca, datas e "abertas recentes"; abrir em nova guia.
- A nota do bloco da TV, salva no navegador, vai sozinha para o sistema; mantém títulos, parágrafos e tópicos.
- Tela cheia própria do site (funciona no iPhone); A+ e A- respeitam o texto selecionado.
- Barra de rolagem larga, botões subir e descer, microfone que leva ao tópico falado (tecla M liga, desliga e muta), placa Behringer como entrada.
- Menu: Bloco de notas abaixo de Agente de Segurança; Configurações abaixo de Meu Perfil.

### Domínio e e-mails (09/12 e 10/12, F-405 e F-406)
- O site responde em sobremidias.com.br; as telas seguem no domínio antigo.
- E-mails do login e do sistema em português, com a marca e a moldura "Onda de Luz"; cor travada contra o modo escuro do Gmail (iPhone).
- Resend com domínio verificado; DMARC e SPF no Registro.br; recebimento de e-mail via ImprovMX; foto de perfil do cobranca@.
- Vigia de e-mail recusado (DMARC/SPF) e logo BIMI do Sm (modo grátis, sem certificado pago).

### Robô de WhatsApp e Central de Atendimento (08/12 a 11/12)
- **F-403**: robô de WhatsApp 24 h (Cloud API da Meta) com memória que aprende; painel `/workspace/atendimento` (Atendimento WhatsApp, só o dono).
- **F-407**: o mesmo agente atende no Messenger e no Instagram Direct.
- **F-409** e **F-412**: ligar o atendimento num comando só; aceitar o ID fixo da conta.
- **F-413**: Central de Atendimento profissional (`/workspace/central-atendimento`): fila, conversa, passar para humano, notas, atendentes (`wa_atendentes`).
- Central no menu lateral, logo abaixo de Atendimento WhatsApp (commit fdbe24a8).
- **F-415**: atendimento humanizado por perfil.
  - Cliente novo recebe boas-vindas, uma apresentação curta e botões: conhecer o sistema, gestor de mídia, anunciante, dono de estabelecimento, ponto parceiro, representante.
  - Cada perfil tem perguntas próprias (telas, se é iniciante, cidade, etc.); o resumo vai para a fila do dono.
  - Memória do contato: perfil, passo, respostas e "quer continuar de onde parou?". Quem tem contrato é reconhecido (RPC `wa_e_cliente`).
  - Atendente só-Central: com login de Funcionário cadastrado em Atendentes, só vê a Central (hook `useSoAtendente`), sem o menu do resto do sistema.
  - Arquivos: `supabase/functions/whatsapp-webhook/{index,motor,roteiro}.ts` e as migrações `20261403` e `20261404`.

### Redes sociais (11/12)
- **F-408**: aprovar postagens do Facebook e do Instagram (`/workspace/postagens`); nada é postado sem aprovação.
- **F-410** e **F-411**: fábrica diária só de mídia indoor, com análise de concorrentes quadro a quadro e um assunto do sistema por dia.
- **F-414**: imagens do Flux nas redes. O Flux não gera vídeo: o reel 9:16 é montado com as fotos dele como cenas, com movimento, textos e trilha.
- Studio: textos do vídeo com largura e fonte ajustáveis.

### Ferramentas usadas
Supabase (banco, RPC, Edge Functions), Vercel, Cloud API da Meta (WhatsApp, Messenger, Instagram), Resend, ImprovMX, Registro.br, Flux, motor de vídeo Playwright e FFmpeg, vitest. Os mapas ficam no artifact e em `/workspace/mapa`.
