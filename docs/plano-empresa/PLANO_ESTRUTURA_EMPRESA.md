# Plano da estrutura da empresa SOBRE MÍDIA (Onda 10)

Criado em 07/12/2026. O sistema já existe (painel, Player, Studio, cobrança). Este plano monta **a empresa em volta dele**: quem atrai, quem conversa, quem vende e quem posta. São 6 estruturas mais uma base comum (a 6ª veio do vídeo de referência 1 do dono, em 07/12). Tudo segue o padrão do sistema: Supabase (banco + Edge Functions), Vercel (site), R2 (arquivos), motor de vídeo Playwright+FFmpeg, LLM grátis com Claude quando precisar de qualidade.

## O caminho do cliente (o funil)

```
Anúncio (Meta/Google)  ─┐
Post/Reel/Story diário ─┼─► Página de vendas (vídeo) ─► WhatsApp (agente vende) ─► Fechou → cadastro + cobrança
Indicação / orgânico   ─┘            │                          │
                                     └── evento gravado ────────┴── lead no CRM ─► recontato automático
```

Cada passo grava no banco (tabelas `leads`, `lead_mensagens`, `vendas_eventos`, `marketing_pecas`), com o **código do lead** (ex.: `SM-7K2Q`) que nasce na página e vai junto na mensagem do WhatsApp. Assim dá para saber qual anúncio ou post trouxe cada venda e quanto custou.

---

## Base comum — CRM de leads e fila de aprovação (10.1)

**O que é:** as tabelas que todas as estruturas usam.
- `leads`: telefone, nome, segmento, cidade, origem (anúncio/post/orgânico), UTM, código, etapa (novo → conversando → proposta → fechado/perdido), próximo recontato, quantos recontatos já foram feitos, "não quer mais contato".
- `lead_mensagens`: toda a conversa (cliente, agente ou humano).
- `vendas_eventos`: visita na página, deu play, ligou o som, assistiu 25/50/75/100%, clicou no WhatsApp.
- `marketing_pecas`: vídeos, fotos, reels, stories e anúncios com status (rascunho → aguardando aprovação → aprovado → publicado). É a **fila onde o dono aprova**.

**Regras:** só o dono vê (RLS com `is_owner()`). A página pública só grava evento por uma função limitada (`fn_registrar_evento_vendas`), sem ler nada.

**Status:** migração `20261397_empresa_crm_leads.sql` escrita e provada sem gravar. Falta o dono dizer "aplique".

---

## Estrutura 1 — Agente de WhatsApp 100% automático (10.2 a 10.4)

**O que faz:**
1. Responde na hora, 24 h, qualquer pergunta sobre o sistema (planos, preços, como funciona a TV, Player, Studio, cobrança, instalação).
2. Entende o segmento do cliente (mercado, farmácia, academia, clínica...) e mostra o exemplo certo (arte, encarte, vídeo do Studio).
3. Conduz para o fechamento: proposta, link de cadastro, cobrança.
4. Passa para um humano quando: o cliente pede, há reclamação, ou a dúvida foge da base.
5. Recontato automático com quem não fechou: 1 dia, 3 dias, 7 dias e 15 dias, com mensagem diferente a cada vez. Para se o cliente disser "pare" ou "não quero".

**Como funciona por dentro:**
- **WhatsApp Cloud API (Meta)**, oficial e sem mensalidade. Webhook numa **Edge Function do Supabase** (`whatsapp-agente`), nunca em `api/`.
- **Cérebro do agente:** a mesma estrutura do `agente-ia` (modelos grátis Groq → Gemini → OpenRouter), com Claude nas conversas de fechamento se o dono quiser mais qualidade.
- **Base de conhecimento:** gerada a partir de `docs/cerebro` + tabela de preços + perguntas frequentes (`docs/plano-empresa/BASE_DO_AGENTE.md`, a criar). O agente **não inventa preço** (mesma trava do agente-ia).
- **Recontato:** `pg_cron` a cada hora procura leads com `proximo_followup_em` vencido e manda a mensagem.
- **Painel:** tela `/workspace/leads` (só o dono) com a lista, a conversa e o botão "assumir conversa".

**Custos de verdade (Meta, Brasil):**
- Responder quem chamou: **grátis** dentro de 24 h da última mensagem do cliente.
- Cliente que veio de anúncio "clique para WhatsApp": janela **grátis de 72 h**.
- Recontato depois de 24 h: precisa de **modelo de mensagem de marketing aprovado pela Meta**, que é **pago** (cerca de US$ 0,06 por mensagem; conferir a tabela atual da Meta). Com 100 recontatos por mês ≈ US$ 6.

**O que o dono faz:**
- Um número de celular só para a empresa (chip novo, que não esteja no WhatsApp comum).
- Conta no Meta Business (business.facebook.com) verificada com o CNPJ.
- Criar o app na Meta (developers.facebook.com) e passar: ID do número, ID da conta WhatsApp e token permanente (usuário do sistema). Isso já é o item 9.3.
- Aprovar os 4 modelos de recontato que eu escrevo.
- Cartão na Meta para os recontatos pagos.

---

## Estrutura 2 — Gestor de tráfego pago: vender e gastar pouco (10.5 a 10.7)

**Regra principal:** o dono **só aprova**. Nada gasta dinheiro sem o OK e sem teto.

**O que acontece quando o dono clica "Aprovar" num vídeo ou criativo:**
1. **Lê a peça:** segmento (ex.: farmácia), cidade, oferta, duração.
2. **Analisa o mercado do segmento:** quantos negócios desse tipo há na região (dados públicos do IBGE/Google), o que os concorrentes anunciam (Biblioteca de Anúncios da Meta, grátis), qual dor o dono do negócio tem (atrair cliente para a loja, divulgar oferta).
3. **Define quem é o cliente:** dono ou gerente de comércio local, 25–60 anos, raio de X km, interesses (pequenas empresas, varejo, o segmento), páginas de administradores de empresa.
4. **Monta o plano antes de anunciar** (gravado em `marketing_pecas.plano`): objetivo (mensagens no WhatsApp), público, raio, orçamento diário, duração do teste, texto do anúncio em 3 versões, título, chamada, e o resultado esperado (custo por conversa).
5. **Palavras-chave:**
   - No Google (Rede de Pesquisa): "tv para propaganda em loja", "painel de led para comércio", "mídia indoor [cidade]", "como divulgar minha farmácia"..., com palavras negativas ("emprego", "curso", "grátis", "download").
   - Na Meta não existe palavra-chave: usa interesses + público parecido com quem já virou lead.
6. **Cria a campanha PAUSADA** na conta do dono e mostra o resumo: "R$ 20/dia por 5 dias, máximo R$ 100". Só liga quando o dono clicar "Ligar campanha".
7. **Vigia todo dia:** se o custo por conversa passar do limite por 2 dias, pausa sozinho e avisa; se uma versão estiver muito melhor, tira verba das piores.

**Para gastar pouco:**
- Começar só pela Meta com objetivo "mensagens no WhatsApp" (as conversas vindas daí têm 72 h grátis).
- Público local (raio da cidade), teste de R$ 15–30/dia, 3 versões de texto, corte rápido do que não funciona.
- Google só depois, em palavras de intenção alta, com teto diário baixo.
- Pixel da Meta + API de Conversões na página de vendas e evento de "lead" quando o WhatsApp fecha, para a Meta aprender quem compra.

**Ferramentas:** Meta Marketing API (grátis), Google Ads API (grátis, precisa de token de desenvolvedor), Biblioteca de Anúncios da Meta, Edge Function `trafego-agente`, `pg_cron` para a vigia diária, LLM para a análise e o plano.

**O que o dono faz:**
- Conta de anúncios no Gerenciador da Meta com cartão e limite de gasto da conta (trava extra).
- Dar ao app da Meta a permissão de anúncios (`ads_management`) para a conta de anúncios.
- Google Ads (depois): conta, cartão e pedido do token de desenvolvedor.
- Definir o teto mensal (ex.: R$ 600/mês).
- Aprovar cada criativo e ligar cada campanha.

---

## Estrutura 3 — Página de vendas de alta conversão (10.8 e 10.9)

**O que é:** a página pública `/conheca`, no mesmo visual do Studio (fundo escuro, roxo `#B04DFF → #8A2EFF → #5D1BFF`, "SOBRE MÍDIA" branco e "STUDIO" roxo espaçado).

**Como funciona:**
- **Vídeo que não pausa:** sem controles, sem avançar, sem pausar no clique. Começa sem som; o botão "Clique para ouvir" recomeça do início com som. Se a pessoa sair da aba, o vídeo espera e continua de onde parou quando ela volta.
- **Barra de progresso** fina, só para mostrar que está andando.
- **Botão do WhatsApp aparece depois de X segundos** (quando o vídeo chega na oferta) e fica fixo no rodapé no celular.
- O botão abre o WhatsApp com a mensagem pronta e o **código do lead** + UTM (de onde veio).
- Abaixo do vídeo: o que o sistema faz, exemplos reais do Studio, como funciona em 3 passos, perguntas frequentes, chamada final.
- Grava os eventos (visita, play, som, 25/50/75/100%, clique) em `vendas_eventos`.

**Status:** página construída em 07/12 (`src/pages/PaginaVendas.tsx`, rota `/conheca`), testada no computador. Falta o vídeo do dono, o número do WhatsApp e publicar.

**O que o dono faz:**
- Gravar o vídeo explicando o sistema (roteiro sugerido abaixo), 3 a 6 minutos, celular na horizontal ou vertical.
- Passar o número do WhatsApp da empresa.
- Dar o OK para publicar.

**Roteiro sugerido do vídeo (o dono fala):**
1. (0:00) Gancho: "Seu cliente passa na frente da sua loja e não vê sua oferta."
2. (0:20) Quem sou e o que é a SOBRE MÍDIA.
3. (0:50) Como funciona: a TV, o Player, o painel no celular.
4. (1:50) O Studio cria as artes e vídeos sozinho (mostrar a tela).
5. (2:50) Resultados e exemplos (mercado, farmácia).
6. (3:30) Oferta e como começar.
7. (4:00) Chamada: "Clica no botão e fala comigo no WhatsApp."

---

## Estrutura 4 — Segundo cérebro da empresa (10.10)

**O que é:** `docs/cerebro` passa a guardar também a empresa, não só o sistema:
- `6-A_EMPRESA.md`: oferta, preços, planos, público, segmentos, tom de voz, objeções e respostas.
- `7-VENDAS_E_MARKETING.md`: funil, números da semana (visitas, leads, fechamentos, custo por lead), campanhas ativas, o que funcionou.
- `AGORA.md` (já gerado por `scripts/ops/atualizar-cerebro.mjs`) ganha o resumo comercial do dia.

**Como o Claude usa:** toda manhã a tarefa agendada lê o cérebro + os números do banco e faz o "dia da empresa": leads parados, campanhas a cortar, posts do dia para aprovar, recontatos do dia. A mesma base alimenta o agente do WhatsApp (estrutura 1).

**O que o dono faz:** responder uma vez as perguntas da oferta (preços, planos, garantias, cidades atendidas).

---

## Estrutura 5 — Agente de postagens diárias (10.11 a 10.13)

**O que faz todo dia:**
- Planeja a semana (calendário): dica para comerciantes, antes e depois de uma TV, exemplo do Studio, oferta, bastidores, prova social.
- Cria as peças com o **motor de vídeo do projeto** (skill criar-video, Plano B: reels 9:16) e com o Studio (fotos e encartes).
- Escreve a legenda com hashtags locais.
- Coloca tudo na fila `marketing_pecas` como "aguardando aprovação".
- **Depois do OK do dono**, publica no horário: feed (foto/carrossel), Reels e Stories no Instagram e no Facebook.

**Como funciona por dentro:**
- **Instagram Graph API + API de Páginas do Facebook** (grátis; até 50 publicações por dia no Instagram).
- O vídeo precisa de um link público: vai para o R2 (que já usamos).
- **Onde o vídeo é feito:** Playwright+FFmpeg não roda em Edge Function. Roda no **GitHub Actions** (grátis no repositório, como o backup) ou no computador do dono.
- **Publicação:** Edge Function `social-publicar` chamada pelo `pg_cron` no horário marcado, só para peças aprovadas.
- **Painel:** aba "Postagens" na fila de aprovação (ver a peça, editar legenda, Aprovar/Recusar).

**O que o dono faz:**
- Instagram como conta Profissional (Empresa) ligada à Página do Facebook.
- Dar ao app da Meta as permissões de publicação (`instagram_content_publish`, `pages_manage_posts`).
- Aprovar as peças (de preferência a semana de uma vez).
- Mandar fotos reais de clientes e TVs instaladas, com permissão deles.

## Estrutura 6 — A empresa de uma pessoa só (referência 1 do dono, 10.15 a 10.21)

**O que o vídeo mostra:** uma empresa de uma pessoa só que parece ter 150 funcionários, com agentes divididos em 5 setores. Funciona em ciclo e o dono só aprova. Canais: WhatsApp, Instagram, Messenger, Meta, **Google e TikTok**. Toda manhã de dia útil chega um resumo às 7h.

**Os setores do vídeo e quem faz isso na SOBRE MÍDIA:**

| Setor do vídeo | Funcionários (agentes) | Na SOBRE MÍDIA |
|---|---|---|
| 1. Atendimento e vendas | Captura de leads, Atendente, Sucesso do cliente, Vendedor, Prospector B2B | /conheca + código SM-XXXX (10.8), agente WhatsApp (10.2), recontato (10.3), Direct/Messenger/comentários (10.21), prospector de comércios por cidade (10.21) |
| 2. Conteúdo e anúncios | Social media, Copywriter, Designer de capas, Editor de vídeo, Anúncios | agente criador de vídeos e criativos (10.15), postagens (10.11/10.12), tráfego Meta (10.5–10.7), **Google (10.16)** e **TikTok (10.17)** |
| 3. Números | Analista de dados, Financeiro, Analista de retrospectiva | rastreamento "de qual anúncio veio cada venda" e retrospectiva semanal que vira a pauta da próxima (10.19); o financeiro já existe (cobrança Inter) |
| 4. Operações | Assistente pessoal, Gerente de operações, Secretário executivo | resumo do dia às 7h no WhatsApp do dono, com o botão Aprovar (10.20) |
| 5. Engenharia | Programador, Testador de fluxos | o Claude e os testes do sistema (já existem) |

**O ritmo (igual ao vídeo):**
- **De madrugada:** o agente responde quem escreveu no WhatsApp, Direct, Messenger e comentários.
- **Toda segunda:** o social media entrega o calendário da semana e as peças prontas (reels, carrosséis, criativos de anúncio) para aprovar de uma vez.
- **Todo dia útil, 7h:** resumo do dia (respondidos de madrugada, reuniões, posts publicados ontem, gasto e vendas por anúncio).
- **Toda semana:** a retrospectiva mostra o que vendeu e isso vira a pauta da semana seguinte.

**Agente criador de vídeos e criativos (10.15):** reúne copywriter, designer de capas e editor de vídeo.
- Escreve o roteiro e o texto.
- Faz a capa e o vídeo com o **motor do projeto** (skill criar-video: reel 9:16 para Instagram/TikTok, 1:1 e 16:9 para Google/YouTube), com voz grátis (ElevenLabs só com ordem do dono).
- Cada peça nasce em 3 variações (gancho diferente) para o tráfego testar.
- Vai para a fila `marketing_pecas` como "aguardando aprovação". Nada sai sem o OK.

**Google Ads (10.16):** Google Ads API (grátis; o anúncio é pago).
- Campanhas de **Pesquisa** ("tela de propaganda para comércio em <cidade>").
- **YouTube/Performance Max** com os vídeos aprovados.
- Sempre criadas **pausadas**, com teto diário; o dono ativa. A vigia diária (10.7) vale para Google também.

**TikTok (10.17):**
- **Orgânico:** Content Posting API publica os vídeos aprovados.
- **Pago:** TikTok Marketing API cria a campanha pausada com teto.
- Os comentários entram no atendimento (10.21).

**Rastreamento (10.19):** cada anúncio leva UTM + código SM-XXXX até o WhatsApp. A venda fechada volta para a Meta (API de Conversões), o Google (conversões offline) e o TikTok (Events API), e o painel mostra qual anúncio vendeu.

**O que o dono faz:** criar a conta do Google Ads e a TikTok Business (com conta de anúncios), dar as permissões das APIs e aprovar as peças.

---

## Ordem de construção (do mais rápido ao que depende de terceiros)

| Etapa | O que | Depende de |
|---|---|---|
| 10.1 | Banco: leads, conversas, eventos, fila de peças | "aplique" do dono |
| 10.8 | Página de vendas `/conheca` | pronta; falta vídeo, número e OK para publicar |
| 10.10 | Cérebro da empresa (oferta, preços, objeções) | respostas do dono |
| 10.2 | Agente WhatsApp: responder | dados da Meta (9.3) + número |
| 10.3 | Agente WhatsApp: recontato | 10.2 + modelos aprovados pela Meta |
| 10.4 | Painel de leads | 10.1 |
| 10.11 | Agente de postagens: criar e pôr na fila | 10.1 |
| 10.12 | Agente de postagens: publicar no Instagram/Facebook | conta profissional + permissões |
| 10.5 | Tráfego: análise + plano ao aprovar | 10.1 |
| 10.6 | Tráfego: criar campanha pausada na Meta | conta de anúncios + permissão |
| 10.7 | Tráfego: vigia diária e Google Ads | 10.6 + token do Google |
| 10.14 | Relatório da empresa no cérebro todo dia | 10.1 + 10.10 |
| 10.15 | Agente criador de vídeos e criativos (3 variações por peça) | 10.1 |
| 10.19 | Rastreamento: de qual anúncio veio cada venda + retrospectiva | 10.1 + 10.2 |
| 10.20 | Resumo do dia às 7h no WhatsApp do dono | 10.2 |
| 10.21 | Atender Direct, Messenger e comentários + prospector B2B | 10.2 + permissões da Meta |
| 10.16 | Google Ads (Pesquisa, YouTube, Performance Max) pausado com teto | conta Google Ads + token (10.18) |
| 10.17 | TikTok: postagem orgânica + anúncios pausados | TikTok Business + apps aprovados (10.18) |

## Ferramentas (todas grátis, salvo onde dito)

| Para quê | Ferramenta | Custo |
|---|---|---|
| Banco, funções, agendador | Supabase (já usamos) + pg_cron | grátis no plano atual |
| Site e página de vendas | Vercel (já usamos) | grátis |
| Vídeos e fotos | Motor Playwright+FFmpeg (já temos) + R2 | grátis até 10 GB |
| Render diário | GitHub Actions | grátis |
| IA | Groq / Gemini / OpenRouter grátis; Claude quando precisar de qualidade | grátis / centavos |
| WhatsApp | WhatsApp Cloud API | respostas grátis; recontato de marketing pago |
| Anúncios | Meta Marketing API, Google Ads API, TikTok Marketing API | API grátis; o anúncio é pago |
| Postagens | Instagram Graph API, Facebook Pages API, TikTok Content Posting API | grátis |
| Medição | Pixel da Meta + API de Conversões, conversões offline do Google, TikTok Events API, UTM | grátis |

## Riscos e cuidados
- WhatsApp bloqueia número que manda spam: recontato só para quem já falou com a gente, com opção de sair.
- Google e TikTok também revisam: o token de desenvolvedor do Google Ads e o app do TikTok (postagem e anúncios) passam por aprovação antes de funcionar em produção.
- Meta revisa o app: as permissões de anúncios e publicação podem pedir análise do app (alguns dias).
- Gasto: campanha sempre nasce pausada, com teto diário e limite na conta de anúncios.
- Postagem só com OK do dono (regra já existente).
- Nada de depoimento inventado: só clientes reais com permissão.

## Registro do que já foi implementado
Guardado em [IMPLEMENTACOES_FEITAS.md](IMPLEMENTACOES_FEITAS.md). É arquivo morto: só se acrescenta, nunca se lê para trabalhar.
