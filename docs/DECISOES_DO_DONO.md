# Decisões permanentes do dono — SOBRE MÍDIA

> Regras que o dono já decidiu e **não devem ser perguntadas de novo**, venha a IA ou ferramenta que vier. Antes estavam só na memória de uma IA; agora ficam no repositório.
>
> Para mudar uma regra é preciso pedido novo do dono; anote aqui com a data.
>
> Este repositório é **público**: aqui não entram chaves, senhas, e-mails pessoais nem dados de clientes.

## 1. Forma de trabalhar

- **Idioma:** tudo em **português do Brasil**: respostas, avisos de progresso, tabelas e mensagens de commit. Evite jargão em inglês ("publicar" em vez de deploy, "regra de acesso do banco" em vez de RLS, "dono" em vez de owner). Termo inevitável (APK, Vercel, Supabase) vai com explicação ao lado.
- **Explique o que está fazendo** em linguagem simples, passo a passo, com avisos curtos durante trabalhos longos. O dono se irrita quando fica sem notícia ou quando o trabalho para.
- **Autonomia total (31/10/2026 e 02/11/2026):** fazer tudo o que precisar (comandos, testes, migrações, publicar) **sem pedir licença**.
  - Se uma trava da ferramenta de IA negar, não contornar: seguir com o resto e relatar o que ficou parado.
  - Continuam proibidos: criar contas de terceiros, digitar senhas, fazer pagamento ou PIX real, expor ou commitar chaves.
- **Sempre terminar o ciclo:** corrigir → testar → commitar → publicar (Vercel + Supabase; OTA só quando for Player e com a aprovação dele).
- **Testes** só com a conta de teste (`scripts/ops/sessao-teste.mjs`). Nunca usar as contas pessoais do dono.
- **Prova antes de dizer "pronto":** teste automático + conferência no navegador. No Player, prova por captura de tela; o registro de exibição não basta.

## 2. Publicação e custos
- **Vercel no plano GRÁTIS** (10 GB de funções):
  - publicar só com `node scripts/ops/publicar-main.mjs` (teto de 12 por dia) e juntar correções num envio só;
  - nunca criar função nova em `api/`;
  - nunca pôr APK ou vídeo em `public/` (limite de 2 MB por arquivo);
  - só o ramo `main` publica. Docs, testes, Android, banco e scripts não publicam.
- **Ramos:** `release/player-5.2.4` e `main` andam juntos. Se o `main` do GitHub estiver na frente, junte com `git merge origin/main` (nunca force push).
- **Créditos de IA:** o dono acompanha o gasto. Se ele reclamar, pare na hora. Use as opções grátis (Cloudflare para imagem; Groq → Gemini → OpenRouter para texto). A OpenAI só funciona com saldo posto por ele.
- **Segredos:** ficam só em `~/.sobremidia-secrets/tokens.env`, fora do repositório. Nunca imprimir nem commitar. Antes de commitar, procure no diff os começos das chaves de Groq, OpenRouter, Google, Supabase e OpenAI (os mesmos que `src/tests/unit/memoriaDoSistema.test.ts` barra).

## 3. Player Android
- O **5.7.10 é a versão comercial** (canal estável).
  - APK novo sai SEMPRE como teste (`publicar-player.mjs`); promover só com aprovação do dono (`--promover`).
  - Painel e servidor nunca quebram o 5.7.10: rode `node scripts/ops/contrato-player.mjs` antes e depois de toda mudança no banco.
- **TV Box real = Android 7.1:** ensaie sempre no emulador `TVBox_API25` (sem `java.time`; usa desugaring).
- **Posição física da TV** é a autoridade única (F-212). Em pé, tudo fica em 9:16. Mídia mantém a orientação dela.
- **Login em qualquer aparelho.** Só é recusada a tela de um aparelho VIVO (sinal nos últimos 10 min).
- **Atualização (OTA):** sem nenhum toque só em Device Owner; nos demais aparelhos o Android pede um toque. Ensaie a instalação real no emulador.
- O APK é feito sempre em `native-android-player/` (saída padrão do Android Studio). Nunca em pastas paralelas.
- **Launcher Sobre Mídia:** opcional, sem apps de streaming, logo da empresa logada. O login continua obrigatório para escolher a tela. Regra do Home: 1º e 2º toque voltam ao Player em 3 s; o 3º libera por 60 s.

## 4. Painel, perfis e anunciante
- **Cada conta vê só o que é seu** (trava restritiva no banco, F-195). Só o dono e o ADM veem tudo.
- **Login por função:** cada perfil entra só pela sua porta. Quem usa a porta errada é levado sozinho à porta certa (`src/lib/portalAccess.ts`, F-204).
- **Anunciante:** não vê a Biblioteca. Ganha 1 mídia grátis só na 1ª playlist; depois paga o valor dele (padrão R$ 19,99) por PIX. Dono e ADM mudam o valor e liberam mídias grátis, sempre com motivo.
  - Aviso "excluído" = só dispensado, nunca apagado.
  - Inserções vêm das exibições reais do Player.
- **Duração de mídia:** anunciante até 30 s (F-532, 30/12/2026; antes 20 s); gestor até 30 s; dono e ADM sem limite. A moderação usa análise própria (modelos abertos), sem chave paga.
- **Prévia de widget = tela do Player, só que menor.** Use só `cqmin`, nunca `clamp` em px.
- **Escolher uma TELA** = a mídia entra na playlist que essa tela já está passando (F-229).

## 5. Studio, encartes e palco

- **Manual de criação (24/11/2026, F-359, dono muito bravo):** toda criação, edição ou prévia de imagem, vídeo e áudio segue `docs/studio/MANUAL_DE_CRIACAO_DO_STUDIO.md`. **Produto NUNCA tem fundo** (branco, cinza ou quadrado) em lugar nenhum: arte, vídeo, prévia, capa, miniatura da lista e galeria. **Nunca mostrar maquete feita à mão:** toda imagem mostrada ao dono sai do desenhista real do sistema, com balão por `ESTILOS_DE_BALAO`.
Padrão completo em `docs/studio/PADRAO_DE_ENCARTES_E_PALCOS.md`. Em resumo:
- **"Sobre Mídia Studio"** fica no menu de todos os usuários. Só o dono e o ADM criam ou arquivam modelos. Os demais pagam R$ 4,99 por criação com IA, por PIX.
- **Agente SOBRE MÍDIA próprio:** roda na Cloudflare e segue o Creative Core (`supabase/functions/_shared/studio/core/`). Sem arquitetura paralela, uma só cota e uma só biblioteca. Nunca dizer "gerado por IA" para plano ou modelo.
- **Balões e botões** sempre com texto e valor centralizados, só por `ESTILOS_DE_BALAO`.
- **Edição completa** ao toque em toda tela de encarte e modelo.
- **Capas das pastas** passam todas as mídias, 8 s cada. Se a pasta tem vídeo, a capa é animada.
- **Fundo novo enviado pelo dono** é para ADICIONAR como oficial, não para criar outro palco ou encarte do zero.
- **Logos oficiais do dono:** nunca redesenhar nem trocar o botão ou o fundo; só deixar nítidas e idênticas às originais.
- **Cor das logos é escolha do dono (24/11/2026):** cor NUNCA "lota" e NUNCA se sugere/pede cor ao dono. Ele manda nas cores que quiser; a IA só guarda, organiza e NOMEIA cada logo pela característica dela (`<frase>-<cor>` + traço). A meta de 15 por pasta mede cobertura, não é ordem de cor (mostrar contagem só se ele pedir). Mesma frase/cor nova entra separada; só imagem idêntica é repetida.
- **Farmácia (08/11/2026):** saúde e remédios são prioridade, junto com Pernambuco. O aviso legal é obrigatório. Só remédio isento de prescrição. No Creative Core (vídeo por agentes) a farmácia é segmento PRÓPRIO, com ambiente de farmácia e nunca cenário de supermercado (F-261).
- **Segmentos (09/11/2026, F-277):** todo segmento que expõe produto tem ENCARTE e PALCO DE OFERTAS próprios, no padrão do mercado e da farmácia: padaria, adega, açougue, suplementos, quitanda e hortifrúti, pet shop, beleza e perfumaria, eletrônicos e moda. Ficam SEPARADOS das pastas de modelos de arte (anúncio/chamada para ação). Adega leva "BEBA COM MODERAÇÃO. VENDA PROIBIDA PARA MENORES DE 18 ANOS".
- **Logo e redes no encarte (F-278):** "SUA LOGO AQUI" é um botão que se arrasta; ao tocar abre a pasta Logos e o envio do aparelho; com a logo escolhida o quadrado some e fica só a logo (que também se move). As redes sociais (Instagram, Facebook, YouTube, loja, TikTok, WhatsApp) são UMA linha separada que se arrasta junta; ao tocar, escolhe quais aparecem e escreve o nome de cada uma embaixo do ícone. Nada disso fica gravado no fundo.
- **Logo criada por nós é 100% editável (F-288):** em todo encarte e palco, a logo que o SOBRE MÍDIA criou (farmácia e todos os segmentos) se edita inteira: cada texto (trocar, separar palavras, cor, borda, tamanho), textos novos, os ícones soltos dos lados, o círculo (ícone da galeria por segmento ou a logo do cliente) e as cores. Logo enviada pelo cliente fica como veio (imagem única). A edição fica SEMPRE na lateral direita (também no tablet em pé) e abre o que foi tocado: logo, produto, balão ou botão.
- **Cada encarte e cada palco é dono de si (10/11/2026, F-296):** os MODELOS DE ANTES ficam EXATAMENTE como eram (o dono não pediu para redesenhá-los). Nada do encarte/palco de MERCADO pode aparecer na edição dos outros: cor de fundo do documento, fundo do vídeo, trocas de cena, dados salvos e projeto têm de ser do próprio modelo. Flash, clarão, luz e brilho saem na COR DO ENCARTE, girada pelo tom que o cliente escolheu (rosa → flash rosa). Desenho novo entra como MODELO COMPLEMENTAR (nunca no lugar do original), na GALERIA DE MODELOS (pastas) do segmento, para o cliente escolher qual editar.
- **Edição de vídeo como mesa de edição (10/11/2026, F-297):** na edição do palco (encarte animado) há UMA visualização só — a arte animada é a primeira coisa que se vê e, ao mexer na linha do tempo, o mesmo lugar mostra o vídeo naquele instante. A lateral direita de botões rola só na altura da arte; a LINHA DO TEMPO fica embaixo, de largura inteira, sempre à vista junto com a arte (sem rolar a tela); a arte diminui o quanto for preciso para caber. Nunca voltar a ter uma segunda prévia do vídeo embaixo.
- **Modelo antes da edição (11/11/2026, F-298):** ao abrir uma pasta do Studio (encartes ou palco) a pessoa vê primeiro os MODELOS para escolher; só depois vai para a edição. A tela de edição NUNCA mostra a galeria de modelos nem frases de dica como "toque no modelo que quer editar" ou o cartão "Editar elemento". A lateral de edição é um painel só, legível no celular: nenhum texto passando de botão nem quebrando linha torto.
- **Uma pasta por segmento (11/11/2026, F-299):** no Studio, cada segmento (Mercado, Farmácia, Padaria, Adega, Suplementos…) é UMA pasta com as pastas "Encartes" e "Palco de Ofertas" dentro. Todas as capas passam em loop e em movimento, como na tela inicial: o cartão do segmento alterna um encarte e um palco; cada subpasta passa os modelos dela; na escolha, os modelos se mexem. "Editar este modelo" vai direto para a tela de edição (encarte → editor do encarte; palco → mesa do palco).
- **Locutor da casa = voz do próprio dono (11/11/2026, P-33):** o dono autorizou, por escrito nesta conversa, que a voz DELE seja copiada e usada como locutor do SOBRE MÍDIA (amostras tiradas das ofertas da loja dele). Não há termo a assinar para a voz do dono. Vozes de OUTRAS pessoas continuam exigindo o termo `docs/juridico/TERMO_DE_AUTORIZACAO_DE_VOZ.md` assinado. Vozes inventadas por IA (VoiceDesign) foram REPROVADAS pelo dono. Nenhuma voz entra no sistema sem o dono ouvir a prévia e aprovar.
- **Locutor com ElevenLabs (11/11/2026, F-300):** 5 vozes no sistema — a voz do dono (clone, `eleven_v4_turbo`), Leonardo, Carlos, Aline (farmácia é sempre voz feminina) e Diego. Vozes de modelos abertos reprovadas. Economizar créditos: cada frase gerada uma vez e guardada; ouvir amostra não gasta. Locução é OPCIONAL (interruptor). Exportação padrão do vídeo: quadro a quadro em qualidade máxima (F-301).
- **Vídeos criados (12/11/2026, F-304):** a Biblioteca de Loop (capas em vídeo do sistema) é só de owner/ADM. Os outros usuários criam os próprios vídeos; depois de criar, ELE decide: só salvar em Meus Projetos, salvar e publicar numa tela (escolhe a tela) ou baixar no aparelho.
- **Logos de promoção do dono (20/11/2026, F-355):** toda logo que o dono mandar vai para a galeria de logos da SOBRE MÍDIA EXATAMENTE como ele mandou: o mesmo arquivo, SEM recorte e sem mexer em nada, nem por fora nem por dentro, em NENHUMA logo, para TODOS os usuários usarem na criação de vídeos (e nos palcos e encartes). As mais novas aparecem primeiro. Ele manda várias e diz "adicione as logos": tudo entra numa publicação só.
- **Espaço da loja nas logos (22/11/2026, F-355):**
  - Onde a logo tem "YOUR LOGO HERE", "SUA LOGO", "ALPHA BACKGROUND" ou xadrez, SÓ esses dizeres saem.
  - O usuário pode pôr ali a logo da empresa dele. É OPCIONAL: sem ela, o espaço não existe e a logo funciona completa sozinha.
  - Toda faixa, placa ou espaço vazio vira texto editável, que começa com o nome da empresa. O texto fica preso na logo e acompanha quando ela se move, aumenta ou gira.
  - Vale para todas as logos da pasta, inclusive as que já estavam lá.
  - NUNCA recortar o desenho (aro, disco, pano): só os dizeres saem; o texto do usuário segue o formato da faixa (reta ou curva) e o estilo da logo.
- **Pastas de logos (22/11/2026, F-355):** as logos ficam separadas em pastas por segmento (mercado, açougue, farmácia, padaria, Black Friday...) e por data comemorativa (Natal, Dia das Mães, Dia dos Pais, São João, Carnaval...). Abriu a pasta, vê todas as logos dela. META (23/11/2026): pelo menos 15 logos em cada pasta (era 8; depois talvez 20); o sistema indica a próxima pasta a completar; cada pasta tem capa que gira com o nome do segmento. Logo GENÉRICA (sem segmento: oferta do dia, super ofertas, mega oferta…) aparece em TODAS as pastas de segmento que combinam com a COR dela (ex.: verde → farmácia, hortifrúti; vermelho → mercado, farmácia, açougue…). Depois das logos, o dono manda os FUNDOS para combinar com elas (objetivo: ficar melhor que o concorrente).
- **Faixas (23/11/2026, F-355, NÃO PERGUNTAR DE NOVO):** TODA faixa/placa EM BRANCO é sempre editável; TODA faixa com "YOUR LOGO"/"YOUR TEXT HERE"/"SUA LOGO" tem o dizer apagado e vira editável. Vale para as logos já adicionadas e as que vierem. O texto segue o estilo e o formato da logo. Só a faixa que já traz palavras da frase da logo ("DE OFERTAS", "DA SEMANA", "IMBATÍVEL"…) não muda.
- **Correções pedidas nas logos da fila (23/11/2026):** "Año" da Feliz Ano Novo (fita) vira "Ano" (só o til sai); Boas Festas vai para a pasta Natal; Fecha Mês de Dezembro fica em Fim de Ano. Texto errado numa arte só se corrige quando o dono manda.
- **Fluxo das logos (23/11/2026):** a cada logo recebida, dizer quanto falta na pasta e a próxima pasta da meta; publicar só no "adicione as logos"; manual completo em `docs/studio/LOGOS_E_FUNDOS_DO_DONO.md`.
- **MESMA FRASE NÃO É REPETIDA (dono, 24/11/2026, bravo):** várias logos podem ter a MESMA frase e até o MESMO desenho em CORES diferentes (Carnaval de Ofertas azul/verde/vermelho, Mega Oferta 4 cores…). NUNCA descartar, separar nem perguntar por ter a mesma frase: todas entram, separadas por COR (id com a cor: `<frase>-<cor>`). Só é repetida a imagem IDÊNTICA (mesmo arquivo ou a mesma imagem na mesma cor, já no ar ou na fila); na dúvida, entra.
- **Faixa limpa e texto das faixas (23/11/2026, F-358, NÃO PERGUNTAR):** a faixa onde saiu o "your…" fica EXATAMENTE igual à original (mesma cor, brilho e frisos, sem falha). O texto editável fica CENTRALIZADO no meio da faixa, nunca passa das listras (acentos e Ç incluídos) e, se for comprido, quebra em 2 linhas compactas (próximas, sem colar). Vale para todas as logos, atuais e novas.
- **Continuar de onde parou (23/11/2026, ORDEM do dono):** (mudou em 26/11: SÓ quando o dono pedir) a conversa lê `docs/PONTO_DE_RETOMADA.md` e continua dali sem perguntar; toda conversa atualiza esse arquivo ao terminar cada etapa. Resumo do que já foi feito: `docs/historico/`.
- **Foto de produto (24/11/2026, reforço):** procurar no site OFICIAL da marca; se não achar, nos sites PARCEIROS (lojas que vendem a marca); senão vira pedido de foto. Manual: `docs/studio/PROCURA_DE_PRODUTOS.md`.
- **Padrão de criação de vídeo (20/11/2026, F-353):**
  - **Etapas:** 1) logo da promoção e fundo; 2) loja (nome e logo); 3) produtos; 4) locutor e música na mesma etapa. NÃO existe etapa de edição do vídeo: o vídeo sai pronto no padrão e depois se edita tudo (efeitos, sons, produtos, fundo, logos, posição dos balões).
  - **Início:** sempre a logo da promoção, ou a do cliente se ele quiser, caindo e batendo no fundo, com o mesmo som de impacto para todas.
  - **Som de dinheiro** a cada produto, opcional.
  - **Frases** do início e do fim em letra 3D profissional.
  - **Sem fogo** no fundo e nos preços.
- **Produto nunca com fundo (20/11/2026, F-351, reforço):** nenhuma arte, capa, prévia ou vídeo mostra produto com fundo. Se a nuvem não tirar o fundo, o próprio aparelho tira antes de desenhar.
- **Sistema de vídeo blindado (20/11/2026, F-350):** o sistema de criação não pode ter falhas. Toda mudança no Studio passa pela blindagem do vídeo antes de publicar (o envio é bloqueado se falhar) e pela prova em Chrome e Safari/iPhone (`scripts/ops/testar-fundo-do-video.mjs`). O fundo escolhido aparece SEMPRE, em todo aparelho.
- **Passo a passo do vídeo com locução (19/11/2026, F-349):** a ordem é 1) logo da PROMOÇÃO e fundo; 2) informações da empresa (nome e a logo DA EMPRESA, nunca a da promoção); 3) produtos; 4) edição do vídeo só com música de fundo, frases de abertura e fechamento e efeitos; 5) locução. O vídeo é criado sozinho no padrão do concorrente e, depois de criado, a pessoa pode mudar qualquer coisa.
- **Edição profissional da voz (19/11/2026, F-348):** o dono REPROVOU a voz acelerada, com palavras cortadas e frases atropeladas.
  - NUNCA acelerar a fala e NUNCA cortar palavra.
  - Só as pausas longas são editadas: o respiro e o ruído viram silêncio, e a pausa fica natural (fim de frase 0,30 s, vírgula 0,20 s).
  - Nunca colar uma frase na outra.
  - A base aprovada é o "Teste 1" (conversão direta), limpo, sem os respiros (TESTE 3).
- **REGRA ABSOLUTA — voz tratada antes de copiar (19/11/2026, F-346):** nenhuma gravação do dono é convertida ou usada para clonar sem antes passar por `scripts/studio/tratar-voz.mjs`:
  - limpar barulho de fundo, chiado e estalos;
  - tirar TODA respiração e espaço entre as falas;
  - acertar o ritmo do locutor do outro projeto (o "concorrente", 7,97 sílabas/s enquanto fala), sem ficar lento;
  - só então converter para o timbre do locutor (clone B).
  O dono grava do jeito dele, com respiro e pausas, e o sistema corrige.
- **Voz Eletro por conversão (19/11/2026, F-344):** a voz editada do dono (do outro projeto) entra como 6ª voz, "Sérgio Vaz — Eletro". Por texto o clone fala "morto"; o dono aprovou a CONVERSÃO (energia gerada numa voz expressiva → convertida para o timbre dele). Não baixar vídeos do Instagram em massa (termos da plataforma): áudios novos para treino só pelo Histórico da ElevenLabs da outra conta ou por "Baixar suas informações" do Instagram.
- **Criar no Studio (12/11/2026, F-306/F-307):** ao escolher o modelo, a pessoa decide: **"Passo a passo"** (assistente guiado, fácil no celular: produtos → loja/logo → locução opcional → revisar) ou **"Editar direto"** (vai à tela de edição de sempre, para quem já sabe). Os dois terminam na MESMA tela de edição, que não muda; nela, "Visualizar vídeo e salvar" monta o vídeo e oferece salvar, publicar ou baixar.
- **Modelo é só o começo (12/11/2026, F-308):** em qualquer modelo (encarte, palco, arte), a pessoa troca TUDO: fundo (outro da galeria, imagem dela ou só cor), logo, produtos, textos, cores e o movimento de cada elemento, inclusive o MOVIMENTO DO FUNDO. Fundo novo nunca mostra borda ao se mexer.
- **Acervo (12/11/2026, F-310):** fundos, logos e imagens enviados e os vídeos/artes salvos pelos usuários ficam no SOBRE MÍDIA, por segmento, sem interromper o usuário; só dono/ADM veem e transformam em modelo do sistema, SEM a marca, a logo, os contatos e os preços do cliente. Os Termos de Uso devem ter a cláusula (rascunho em docs/juridico/CLAUSULA_CRIACOES_E_ARQUIVOS.md).
- **Código de barras (12/11/2026, F-311):** câmera do aparelho, pistola USB/Bluetooth de qualquer ramo (mesmo sem o campo selecionado) e digitação à mão; cada leitura gravada faz o bipe de pistola, e repetido ou inválido faz o bipe de erro.
- **Vídeo pelo passo a passo (15/11/2026, F-312):** 1) empresa · 2) produtos · 3) edição do vídeo (fundo, logo, elementos) · 4) locução criada pelo locutor com tudo o que foi informado, sincronizada com cada produto. Na edição, a PRÉVIA em tamanho real fica embaixo da linha do tempo, com tocar/pausar no meio, e mostra as edições na hora, antes de salvar.
- **Vídeo com impacto (16/11/2026, F-316):** o vídeo de ofertas segue o concorrente que gera vídeos com IA (não o de modelos do Canva). Ele já sai com trilha, sirene, whoosh e impacto, chamas e estrelas na frente do fundo, fundo balançando, preço estourando, abertura e fechamento com a logo, e é entregue pronto. As trilhas e os sons são nossos, nunca os do concorrente.
- **Editor de Áudio no celular: regras de toque FIXAS (19/11/2026, F-331/F-332):**
  - Toque num clipe = escolhe e põe a linha amarela ali.
  - **PASSAR O DEDO no clipe = rola a linha do tempo**, como a régua; o clipe não vem junto (F-333).
  - **SEGURAR o clipe ~0,4 s e arrastar = move** (outra faixa, ou a área de baixo cria faixa nova; em cima de áudio, entra no meio).
  - Segurar a borda do clipe = apara.
  - Vazio ou régua = rola.
  - "Marcar trecho" ligado = arrastar marca.
  - "Desmarcar" limpa.
  - ▼/linha amarela = cursor; na borda, o áudio acompanha.
  - **ANTES de publicar qualquer mudança no editor:** `node scripts/ops/testar-editor-audio.mjs` (18 passos em tamanho de celular). Se algum falhar, não publica.
- **Cortar e arrastar (18/11/2026, F-325):**
  - "Cortar" sem trecho marcado = cortar o clipe na linha amarela.
  - A parte cortada pode ser apagada ou arrastada para o meio, para o fim, para a faixa de baixo ou para uma faixa nova.
  - Soltar em cima de áudio INSERE: empurra o resto.
- **Dedo no Editor de Áudio (18/11/2026, F-324):**
  - Deslizar na faixa NUNCA marca trecho: rola o áudio.
  - Marcar só segurando e arrastando.
  - O cursor tem um triângulo ▼ para arrastar, e na borda da tela o áudio rola sozinho.
- **Marca de edição (18/11/2026, F-323):**
  - Todo áudio salvo ou baixado pelo editor sai marcado como "Editado no SOBRE MÍDIA Studio", e o editor reconhece a marca.
  - A marca registra a EDIÇÃO; não transforma material de terceiros em obra própria.
- **Editor de Áudio no celular (18/11/2026, F-323):** tela de app profissional, com os botões grandes e com nome sempre visíveis embaixo.
- **Pasta de Áudios (18/11/2026, F-322):**
  - Todo áudio salvo fica numa pasta, com nome e versão, para rever, reeditar e salvar por cima.
  - **Não se faz:** camuflar áudio de Instagram, YouTube ou outros para não ser reconhecido, nem marcá-lo como original da SOBRE MÍDIA. Isso infringe direitos autorais.
- **Editor de Áudio (18/11/2026, F-321):**
  - Só owner/ADM veem e usam.
  - Ferramentas de corte com nome escrito em cada botão, setinhas Voltar/Avançar, enviar áudio do aparelho e baixar o áudio editado.
  - Tudo roda no navegador; nada é enviado a servidor.
- **Vídeo de impacto igual ao do concorrente (16/11/2026, F-320):**
  - Só UMA fita "Alerta de Oferta" em cada um dos 3 lugares, passando para a direita.
  - Nunca botão em cima de botão, nem fita em cima de fita: o fundo não tem nada gravado que o nosso desenho repita.
  - A logo batendo no centro tem um som; o texto importante e o preço têm o som de bater numa parede de concreto.
  - A sirene é um único "uóóó-uuu" de 3,5 s.
  - Nada de listra de rachadura desenhada.
  - O padrão vale para TODO vídeo criado.
- **Efeitos de impacto REAIS (16/11/2026, F-319):** o fogo, as explosões, a fumaça e as brasas dos vídeos são filmagens reais de efeitos (gratuitas, Pixabay, autorizadas pelo dono), como nas do concorrente; nunca só desenho. Cada efeito é um elemento que o usuário move, troca, muda a hora ou apaga. Trilhas e efeitos só gratuitos com licença; créditos da ElevenLabs só com ordem do dono.
- **Cartaz Digital** (nome para o usuário; o código usa `tabloide`): funciona como a QR Ofertas, mas sem copiar arte, tema ou texto deles. Tudo o que o usuário envia é aceito na hora.

## 6. Catálogo de produtos (fotos)
- **Foto vem da MARCA**, produto por produto, com o código de barras no nome do arquivo e nos dados da imagem. O dono decidiu seguir assim, ciente do risco.
  - Nunca chute código de barras.
  - Lado maior de no mínimo 350 px.
  - Confira em tamanho GRANDE antes de gravar.
- **Pernambuco primeiro:** marcas populares em Recife, Caruaru e região. Depois as de saúde e farmácia.
- **Embalagem vendida no Brasil:** site estrangeiro é recusado.
- **Lotes do Open Food Facts estão PARADOS:** o dono reprovou ("falhas grotescas"). Não retome sem pedido dele.
- Foto escolhida ou enviada pelo cliente: sai sem fundo, inspecionada, e vira a oficial do produto pelo nome. Reprovada nunca é entregue.
- **Recorte sem defeito (09/11/2026, F-276):** só entra foto em que o recorte e a IA (BiRefNet) CONCORDAM: parte do produto comida, sombra, reflexo ou sobra = recusada. Nunca trazer foto que precise "consertar".
- **Ordem das fontes da foto (F-275):** 1) site oficial da marca → 2) a mesma foto do fabricante nas grandes lojas que permitem leitura → 3) busca aberta no encarte → 4) imagem criada por IA. Bloqueio de site (robots.txt, CAPTCHA) NUNCA é contornado: passa para a próxima fonte.
- **Pedido de foto (F-284, ORDEM):** produto sem foto no encarte = os agentes procuram na hora (oficial → lojas que vendem a marca, mesma qualidade); o dono não precisa pedir de novo.
- **Produto certo (F-282/F-283):** sem variante escrita vale o TRADICIONAL da marca, do mesmo tipo e da mesma medida; nunca outro tipo da marca (arroz ≠ feijão), nunca foto de banco de imagens em produto embalado (estátua, campo, prato).
- **Sem PC e sem Claude (10/11/2026, F-295):** o cliente descreve o produto e o PRÓPRIO sistema procura (Worker /procurar nas lojas que vendem a marca + agentes na nuvem a cada 2 h). Só imagem OFICIAL ou a da loja que vende a marca, recortada e aprovada (nítida, sem sombra/reflexo forte; brilho pequeno passa). Produto EMBALADO nunca recebe imagem inventada pela IA nem foto com fundo: fica procurando e vira pedido.
- **Busca contínua (F-277):** a busca de fotos roda em ciclo no PC (`scripts/ops/catalogo-ciclo.mjs`), enquanto o resto do trabalho segue.
- **Removedor de fundo próprio (F-276):** quando a cota da Cloudflare acaba, o navegador tira o fundo (liso na hora; outro fundo pela IA da SOBRE MÍDIA, BiRefNet MIT).
- Método e comandos em `docs/MISSAO_CATALOGO_DE_PRODUTOS.md` (scripts `scripts/ops/marca-*`).

## 7. Conteúdo automático das pastas
- Notícias: a foto da própria notícia, sem alterar, com o crédito na tela.
- Memes, charadas e curiosidades: texto próprio, com graça, e sempre com uma foto que combina (Pexels/Pixabay com crédito).
- Apostas: só os jogos da rodada, nunca odds. Vídeos de esporte: encerrados.

- **Fundos de palco do dono (23/11/2026, F-357):** entram inteiros, sem recorte, com a logo como camada; o usuário escolhe o fundo na criação de vídeo (trocar fundo). Se o dono só manda a versão em pé, a deitada é a mesma arte no centro com as laterais desfocadas, até ele mandar a deitada.

## 8. Clientes reais, comparação com concorrentes e segurança (dono, 04/12/2026)

- **Cliente real hoje: 1 só — Hotel Maxsuel**, com **contrato ativo** e **3 telas de divulgação exclusivas**. É cliente verdadeiro: tratar com cuidado de produção (nada que derrube, troque ou apague o que roda nas telas dele).
- **As outras 16 telas cadastradas são de TESTE.** Não contam como telas do negócio, nem em relatório, nem em página de evolução.
- **Nunca comparar o sistema com concorrentes por número de telas, de clientes ou de contratos.** O projeto está começando; isso não mede qualidade.
- **Comparar só em funcionamento:** estrutura, funções, funcionalidades, ecossistema (Player, painel, portal, Studio, integrações), **segurança** e **plano contra ataques de hackers**. A meta é subir de patamar nesses pontos.
- **Segurança é prioridade permanente.** Sempre que qualquer IA observar uma falha ou brecha de segurança: (1) anotar no `docs/engineering/FINDINGS_LEDGER.md` com número F-NN; (2) colocar no plano de ação; (3) corrigir (banco pela receita `migracao-segura`); (4) mostrar na página de evolução (Mapa do projeto, cartão Segurança). Não deixar falha só "anotada".
- No banco o cadastro do Hotel Maxsuel ainda não reflete isso (sem cliente nem contrato ativo ligado às telas, em 04/12/2026): ajustar o cadastro só com o OK do dono, porque contrato ativo pode disparar cobrança e automações.
- **Conferido em 05/12/2026:** o contrato já existe, **CTR-2026-10013** (id c2a4cb7f…), anunciante, modelo oficial v2, R$ 522/mês PIX, permuta, 15/09/2026 a 15/09/2027, cliente 909114 (ativo). Está "aguardando pagamento", documento em rascunho, sem a assinatura da empresa e **sem telas ligadas**. Não foi criado outro, para não duplicar. O hotel tem 2 fichas de empresa com o mesmo CNPJ (3e92bc89 e 2b8b64ad; o contrato está na segunda) e 4 telas no banco (2 "Recepção" e 2 "TOTEM"). Falta o dono dizer quais 3 telas entram no contrato.
- **Telas por dono (05/12/2026):** cada cliente (anunciante ou gestor) cria e vê só as próprias telas; é proibido um cliente ver telas de outro. O dono vê todas, separadas: "Minhas telas" (criadas com login de dono/ADM, inclui as de teste) e "Telas de {cliente}". As 3 telas do Hotel Maxsuel são as da conta de gestor do hotel; as do dono são cópias de teste. **Regra absoluta: tela parceira só o dono cria** (nem anunciante nem gestor de mídia), travado no banco (F-395, aplicada).

## MAPA DO SISTEMA SEMPRE ATUALIZADO (04/12/2026)

Ordem do dono: tudo o que for mexido no sistema — correções, melhorias, novas implementações e novas estruturas — é publicado na página do mapa do sistema (https://claude.ai/artifact/DF1QsY3LL47ce8WaWf7cHh) na mesma entrega. Cada estrutura no mapa explica: o que é, como funciona, pontos fortes, pontos críticos a melhorar e o que já foi feito. A entrega fecha com "de N objetivos, X feitos, faltam Y". O agente de segurança (tarefas agendadas diária 03:00 e domingo 04:00) também atualiza a seção de segurança do mapa. O mapa também fica no site, só para o dono: menu lateral → Mapa Sobre Mídia (abaixo de Configurações), em /workspace/mapa; atualizar com node scripts/ops/publicar-mapa.mjs <arquivo.html>.

## 2FA NÃO É META (05/12/2026)

Ordem do dono: a verificação em duas etapas (2FA) sai das metas do mapa, do gráfico de evolução e da lista do que falta fazer. O cartão em Configurações continua no site só como opção (quem quiser liga; quem não ligou entra só com senha). Não cobrar o dono por isso nem contar como pendência. Itens 8.11 (agora "Limite de tentativas no login e backup testado") e 9.9 (removido) ajustados.

## LOGO NOS E-MAILS SÓ NO MODO GRÁTIS (10/12/2026)

Ordem do dono: a logo Sm aparece só onde é grátis: BIMI sem certificado (Yahoo/AOL) e foto das contas Google de avisos@ e cobranca@ (Gmail). Nunca comprar certificado VMC/CMC nem outro serviço pago para mostrar a logo, e não oferecer de novo.

## GUIAR O DONO SEMPRE, TELA POR TELA (10/12/2026)

Ordem do dono: em tudo que ele mesmo precisa fazer (Meta/WhatsApp, Registro.br, Google, contas, painéis de terceiros), guiar sempre passo a passo, uma tela por vez: onde clicar, o que escolher e o que digitar, explicando em palavras simples o que é cada coisa. Nunca mandar só uma lista resumida nem perguntar se ele quer ser guiado.

## O SITE É SÓ sobremidias.com.br, COM "S" (15/12/2026)

Ordem do dono: o único endereço do sistema é sobremidias.com.br (com "s"). O domínio sem "s" não é dele, não tem nada na Locaweb e nenhum usuário entra por ele. Nunca citar, verificar, alertar nem pôr no mapa nada sobre o endereço sem "s" (certificado, Locaweb, DNS). Os logins de teste antigos que terminam assim são só nomes de usuário no banco, não site.

## HORTIFRÚTI ABRE COM A LOGO FEIRINHA (17/12/2026)

Ordem do dono: a logo "Feirinha do Hortifrúti" (placa de madeira com alface) fica disponível para todos os encartes e é a logo padrão dos encartes de hortifrúti (modelos 1 e 2). Continua sendo camada trocável. Fundos de encarte nunca são feitos por IA nem esticados: o dono cria no tamanho certo (em pé 1080x1920, deitado 1920x1080).

## LOGO DO ENCARTE OCUPA O ESPAÇO TODO (17/12/2026)

Ordem do dono: a logo do encarte é sempre do tamanho do espaço que ela pode ocupar (na Roleta de Ofertas, a roleta inteira), encaixada e fazendo parte da composição. Nunca logo pequena no meio do espaço. Continua camada trocável.

---

## MODELOS DE VÍDEO APROVADOS (26/12/2026)

O dono aprovou os 6 modelos de impacto. Em pé (9x16) e em TV deitada (16x9): Onda de choque (`video-onda-de-choque`), Explosão de cinema (`video-explosao-de-cinema`), Encarte explosivo (`video-encarte-explosivo`) e Festa de ofertas (`video-festa-de-ofertas`). Só em pé até agora: Queima de Estoque (`video-explosao-de-fogo`) e Concreto quebrando (`video-vidro-quebrando`); a versão em TV destes dois o dono ainda não viu.

- São a referência para criar vídeos novos. O estilo deles (abertura, efeitos e trocas) só muda com pedido novo do dono.
- A pessoa pode trocar fundo, logos, produtos, balões de preço e textos; nunca o estilo do vídeo.

## VÍDEOS DO STUDIO: TEXTO, TV E AMOSTRAS (26/12/2026)

- **Texto:** "Ofertas Imperdíveis" é só o padrão. O usuário escreve qualquer frase e escolhe o modelo de letra 3D no passo a passo. A frase pronta segue o segmento e o modelo do vídeo. Nada de letra 3D toda branca.
- **TV 16:9:** só com fundo feito para TV; nunca fundo de Stories/Totem com as bordas borradas ou escurecidas. O dono envia os fundos.
- **Efeitos na TV:** proporcionais e pelas laterais. Os carrinhos vêm da direita e da esquerda, maiores, e batem no centro. Em pé continuam de cima e de baixo.
- **Fita "Alerta de Oferta":** atravessa a tela inteira nos dois formatos, sem ponta cortada.
- **Amostras:** todo modelo novo aparece nos cards que já existem, em vídeo pronto e leve (nunca montado em tempo real).
- **Narração:** estilo varejo, chamando para o sistema da Sobre Mídia. Cada geração na ElevenLabs só com ordem do dono.

## TELA INICIAL, CABEÇALHO E STUDIO (26/12/2026)

- **Tela inicial:** cabeçalho em uma linha, cards de acesso 2 em 2. O botão Instalar só aparece dentro do sistema, depois do cadastro.
- **Dentro do sistema:** logo do cabeçalho do tamanho da foto de perfil.
- **Studio:** card pequeno, botões lado a lado, carrossel visível na primeira tela do celular e acima de Categorias. Explorar e Editar levam ao mesmo passo a passo.
- **Grade:** vídeos em pé de 2 em 2, em cima; TV empilhada, embaixo; logos como TV.

## ESTILOS DE TEXTO APROVADOS (27/12/2026, F-477)

- **Aprovados, 17:** Bold 3D, Charlie, Cinematic, Lightbox, Popcorn, Muesli, Plump, Goldix/Super, Bonbon, Gold, Comic, Rusteel, Bender, Neon, Sparky Fire, Milk e Shrikhand. Os textos de metal criados antes saíram da lista; artes salvas com eles continuam abrindo.
- **Regra:** todo estilo reescreve qualquer texto do usuário e aceita cor, tamanho e posição (arrastar). Não criar estilo de texto por conta própria: trazer modelos profissionais para o dono aprovar.
- **Crédito:** 7 estilos têm licença grátis com link para o GraphicsFuel; o link fica embaixo da lista de estilos e não pode sair.

## FUNDOS COM IA (28/12/2026, F-479)

- **Padrão fixo:** todo fundo criado com IA segue a receita ultra realista de `docs/studio/FUNDOS_COM_IA.md`. A versão feita por cima de desenho-guia foi descartada.
- **Fidelidade:** o fundo tem de trazer os mesmos objetos, composição e detalhes da referência. Conferir objeto por objeto antes de mandar.
- **Sem arcos:** nunca arcos nem arcos de neon no fundo.
- **Aprovação:** o dono aprova cada fundo antes de entrar no sistema.

## DOIS PRODUTOS QUE SE CONECTAM (29/12/2026, F-490 a F-495)

- **Studio:** R$ 49,99 por mês. Só criação de mídias, salva no aparelho, não publica em telas. Cadastro e login próprios; a primeira tela é o Studio.
- **Telas:** R$ 19,99 por mês por tela criada, somado aos R$ 49,99, numa cobrança só (2 telas = R$ 89,97).
- **Telas parceiras:** paga o valor definido em cada tela.
- **Cobrança:** PIX novo todo mês, com aviso. Confirmado o PIX, o acesso é liberado sozinho.
- **Atraso:** com 2 dias, bloqueia e avisa por e-mail e WhatsApp. Nada é apagado; volta ao pagar.
- **Upgrade:** cards animados dentro do Studio, tela exclusiva explicando as telas, mesmo login.

## EDIÇÃO DIRETO NA PRÉVIA, EM 3 PASSOS (30/12/2026, F-499 a F-507)

- **3 passos:** a etapa "Sua empresa" saiu; nome e logo ficam nos outros passos.
- **Um só botão no fim:** "Criar meu vídeo". O botão "Gerar vídeo" (F-496) saiu; a troca na hora continua.
- **Prévia:** maior, sempre visível, com linha do tempo; nada pode cobri-la.
- **Arrastar:** textos, logos, balão, cápsula, nome e produto, em qualquer modelo; posição própria por produto; o vídeo sai como foi editado.
- **Texto:** tocar nele abre tamanho, largura, posição e cor embaixo. Não existe botão "Ajustar a frase".
- **Fundo "Só cor":** degradês em qualquer modelo, inclusive Oferta Relâmpago.
- **Cabeçalho (F-508):** só volta quando a pessoa chega ao topo de tudo ("Formato do vídeo"). Durante a edição nunca aparece.
- **Modelo em uso (F-509):** o cartão "Modelo de vídeo" mostra sempre a imagem do modelo escolhido, nunca em branco.
- **Sem sugestões (F-510):** nunca sugerir trocar fundo, logo ou modelo depois que a pessoa escolheu.
- **Balão sem fundo (F-511):** a miniatura mostra só o balão de preço, inteiro e na forma dele.
- **Miniaturas na proporção real (F-512):** fundo e modelo de vídeo aparecem em 16:9 ou 9:16, conforme o vídeo.
- **Ordem do passo 1 (F-513):** modelo de vídeo, fundo, logo da promoção, logo do estabelecimento, balão de preço.
- **Galeria do Palco com 9 modelos (F-514 a F-519, F-523):** o original (logo quebrando o vidro) fica em primeiro, como sempre foi; os 8 novos só se somam. Todos em 9:16 e 16:9, com a miniatura no formato do vídeo. O botão chama "Criar vídeo passo a passo".
- **Rascunho e voltar (F-516, F-520):** ao sair sem terminar, perguntar se quer salvar o rascunho; ao tocar num modelo, oferecer continuar ou criar novo.
- **Mover elementos (F-521, F-522):** só o elemento escolhido se move, tocar fora desmarca e cada um volta sozinho ao seu lugar.
- **Efeitos sem travar (F-524):** todo efeito novo é medido com `node scripts/studio/medir-previa.mjs` antes de publicar.
- **Efeitos leves na prévia (F-526):** toda filmagem de efeito nova ganha a versão leve com `scripts/studio/efeitos-leves.sh`; o vídeo final usa a completa.
- **Início e fim juntos (F-527):** "o vídeo começa com" e "o vídeo finaliza com" ficam lado a lado na escolha.
- **Cápsula de oferta (F-528):** fica abaixo do final do vídeo e cresce conforme o texto digitado.
- **Nome da loja (F-529):** sem logo, o nome digitado é o texto do início e do fim, sempre legível e nunca atrás da logo. Se a pessoa escrever outro texto, vale o dela.
- **Produtos no vídeo (F-530):** até 10; o botão verde coloca todos; código de barras e QR entram na lista; foto real do produto pedido, nunca de kit; preço exatamente como na lista.
- **Balão do modelo (F-531):** o passo a passo abre com o balão de preço do próprio modelo; o escolhido pela pessoa tem prioridade.
- **Textos das telas:** curtos e diretos em todo o sistema, só o necessário.

## LETRA REAL NA LISTA, PRÉVIA QUE ESCONDE A ROLAGEM E CAMPO SOB MEDIDA (30/12/2026, F-497 e F-498)
- Na lista de modelos de texto, cada nome aparece com a letra que vai no vídeo.
- No celular, o que rola para cima entra por baixo da prévia e não reaparece entre o cabeçalho e ela.
- O campo do texto tem a altura exata das linhas digitadas; frase comprida numa linha só diminui a letra do campo até caber, sem quebrar a linha (F-436 continua valendo).

## TROCA NA HORA E BOTÃO GERAR VÍDEO (29/12/2026, F-496)

- **Troca imediata:** trocar fundo, logo, balão de preço ou modelo muda na hora, no modelo já selecionado. Nunca gerar o vídeo de novo por causa de uma troca.
- **Sem tela preta:** a prévia mostra sempre todas as opções escolhidas.
- **Gerar vídeo:** o vídeo só é criado quando a pessoa toca no botão.

## FARMÁCIA: SÓ 3 MODELOS E O FARMA OFERTAS COM CORES (02/01/2027, F-535)
- No Palco de Ofertas – Farmácia, por enquanto, só Impacto Animado, Farma Ofertas e Oferta Relâmpago.
- Farma Ofertas é exclusivo da farmácia: amarelo e azul + 7 cores à escolha; a logo da campanha é igual em todas.
- Preço do Farma Ofertas: etiqueta azul sem cordão, triângulo com furo à esquerda, nome e preço dentro.
- Produto sempre na frente do balão; logo da campanha flutua e só pulsa na troca do produto; 3 peças flutuando, discretas; sem cruzes.
