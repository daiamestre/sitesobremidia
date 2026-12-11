// Roteiro de vendas por perfil de cliente (F-415). Puro: sem Deno e sem banco, testado no vitest.
// Cada perfil tem apresentação curta, perguntas pontuais (com botões quando dá) e um fechamento
// que vende o produto e oferece a proposta. Preço só vem de wa_variaveis; vazio = "na proposta".

export type Botao = { id: string; titulo: string };
export type Respostas = Record<string, string>;
export type Ctx = { nome: string; humano: string; vars: Record<string, string> };
export type Passo = { id: string; rotulo: string; pergunta: (r: Respostas) => string; botoes?: Botao[] };
export type Perfil = {
  id: string;
  titulo: string; // linha da lista (≤ 24)
  descricao: string; // ≤ 72
  label: string; // como aparece para o atendente
  assunto: string; // "da última vez a gente estava falando sobre ..."
  intro: (c: Ctx) => string;
  passos: Passo[];
  fechamento: (r: Respostas, c: Ctx) => string;
  botaoProposta: string; // ≤ 20
  acao: string; // "{humano} vai ..."
  motivo: string;
};

const v = (c: Ctx, k: string) => String(c.vars[k] ?? "").trim();

export function numeroDe(t: string | undefined): number | null {
  const m = String(t || "").match(/\d+/);
  if (m) return Number(m[0]);
  const ext: Record<string, number> = { uma: 1, um: 1, duas: 2, dois: 2, tres: 3, "três": 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10 };
  const p = String(t || "").toLowerCase().split(/\s+/).find((w) => ext[w]);
  return p ? ext[p] : null;
}

const telasTxt = (t: string | undefined) => {
  const n = numeroDe(t);
  return n ? `${n} ${n === 1 ? "tela" : "telas"}` : "as suas telas";
};

export function saudacaoHora(h?: number | null): string {
  if (h === undefined || h === null || Number.isNaN(h)) return "";
  if (h >= 5 && h <= 11) return "bom dia";
  if (h >= 12 && h <= 17) return "boa tarde";
  return "boa noite";
}

export function primeiroNome(nome?: string | null): string {
  const w = String(nome || "").trim().split(/\s+/)[0] || "";
  const limpo = w.replace(/[^\p{L}'-]/gu, "");
  if ((limpo.match(/\p{L}/gu) || []).length < 2) return "";
  return (limpo.charAt(0).toUpperCase() + limpo.slice(1).toLowerCase()).slice(0, 20);
}

const SISTEMA_LISTA = [
  "• Controle as TVs pelo celular ou computador, de qualquer lugar",
  "• Playlists e agendamento por dia e horário",
  "• Conteúdo automático (notícias, clima, loterias, datas) para a tela nunca ficar vazia",
  "• Studio que cria artes e vídeos de anúncio",
  "• Anunciantes, contratos e relatórios de exibição",
  "• O Player roda num TV Box ou Android TV",
].join("\n");

const gestor: Perfil = {
  id: "gestor", titulo: "Sou gestor de mídias", descricao: "Quero usar o sistema nas minhas telas",
  label: "Gestor de mídias", assunto: "ser gestor de mídias com a SOBRE MÍDIA", motivo: "Comercial",
  intro: () => "Que legal! O gestor de mídias é quem tem (ou vai ter) telas em comércios e vende os anúncios nelas. Com a SOBRE MÍDIA você controla tudo pelo sistema e paga por tela.",
  passos: [
    { id: "telas", rotulo: "Telas", pergunta: () => "Você já tem telas instaladas ou ainda vai começar?",
      botoes: [{ id: "r_tem", titulo: "Já tenho telas" }, { id: "r_comecar", titulo: "Vou começar" }] },
    { id: "qtd", rotulo: "Quantidade", pergunta: (r) => r.telas === "Já tenho telas"
      ? "Quantas telas você tem hoje?" : "Quantas telas você pretende instalar no começo?" },
    { id: "experiencia", rotulo: "Experiência", pergunta: () => "E no mercado de mídia, você está começando ou já tem experiência?",
      botoes: [{ id: "r_inic", titulo: "Estou começando" }, { id: "r_exp", titulo: "Já tenho experiência" }] },
    { id: "cidade", rotulo: "Cidade", pergunta: () => "Em qual cidade ficam (ou vão ficar) as telas?" },
  ],
  fechamento: (r, c) => {
    const preco = v(c, "preco_plano_gestor_tela");
    const comeco = r.experiencia === "Estou começando"
      ? "Para quem está começando é o caminho mais fácil: o conteúdo automático deixa a tela sempre viva e o Studio cria as artes dos seus anunciantes, sem precisar de designer."
      : "Para quem já tem experiência, o ganho é juntar tudo num lugar só: telas, anunciantes, contratos e relatórios para mostrar ao cliente.";
    return [
      `Funciona assim: você paga por tela ativa${preco ? ` (${preco} por tela)` : " (o valor a gente passa na proposta)"} e tem acesso ao sistema completo de gestor:`,
      SISTEMA_LISTA, "", comeco, "", `Quer que eu monte uma proposta para ${telasTxt(r.qtd)}?`,
    ].join("\n");
  },
  botaoProposta: "Quero a proposta", acao: "montar a sua proposta",
};

const anunciante: Perfil = {
  id: "anunciante", titulo: "Quero anunciar", descricao: "Minha marca nas TVs dos comércios",
  label: "Anunciante", assunto: "anunciar a sua marca nas nossas telas", motivo: "Comercial",
  intro: () => "Ótima escolha! O seu anúncio passa nas TVs de comércios movimentados, onde o cliente está parado olhando: fila, balcão, espera.",
  passos: [
    { id: "negocio", rotulo: "Negócio", pergunta: () => "Qual é o seu negócio ou marca?" },
    { id: "regiao", rotulo: "Região", pergunta: () => "Em qual cidade ou bairro você quer aparecer?" },
    { id: "arte", rotulo: "Arte", pergunta: () => "Você já tem a arte ou o vídeo do anúncio?",
      botoes: [{ id: "r_tenho", titulo: "Já tenho" }, { id: "r_criar", titulo: "Preciso criar" }] },
  ],
  fechamento: (r, c) => {
    const preco = v(c, "preco_anuncio_tela_mes");
    const cidades = v(c, "cidades_atendidas");
    return [
      "Funciona assim: o seu anúncio entra no rodízio das telas junto com conteúdo que prende a atenção (notícias, clima, curiosidades), então ele é visto várias vezes por dia.",
      preco ? `O investimento é de ${preco} por tela por mês.` : "O valor por tela a gente passa na proposta, de acordo com a quantidade de telas e o tempo.",
      cidades ? `Hoje estamos em: ${cidades}.` : "",
      r.arte === "Preciso criar" ? "Sem arte? Sem problema: o nosso Studio cria o anúncio para você." : "Como você já tem a arte, é só mandar que a gente coloca no ar.",
      "", `Quer que eu monte uma proposta para ${r.negocio ? r.negocio : "a sua marca"}?`,
    ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");
  },
  botaoProposta: "Quero a proposta", acao: "montar a sua proposta",
};

const parceiro: Perfil = {
  id: "parceiro", titulo: "Ser ponto parceiro", descricao: "Receber telas da rede no meu ponto",
  label: "Ponto parceiro", assunto: "ser um ponto parceiro da rede", motivo: "Ponto parceiro",
  intro: () => "Ponto parceiro é o comércio que recebe uma tela da nossa rede: os seus clientes veem conteúdo e anúncios enquanto esperam.",
  passos: [
    { id: "negocio", rotulo: "Negócio", pergunta: () => "Qual é o tipo do seu estabelecimento? (ex.: mercado, farmácia, academia, clínica)" },
    { id: "regiao", rotulo: "Endereço", pergunta: () => "Em qual cidade e bairro ele fica?" },
    { id: "movimento", rotulo: "Movimento/dia", pergunta: () => "Mais ou menos quantas pessoas passam por aí num dia?",
      botoes: [{ id: "r_100", titulo: "Até 100" }, { id: "r_500", titulo: "100 a 500" }, { id: "r_mais", titulo: "Mais de 500" }] },
  ],
  fechamento: (_r, c) => [
    "Perfeito! Com essas informações a nossa equipe avalia o seu ponto: local da tela, fluxo de pessoas e a região.",
    `As condições da parceria são combinadas direto com ${c.humano}, de acordo com o seu ponto.`,
    "", "Quer que a gente avalie o seu ponto?",
  ].join("\n"),
  botaoProposta: "Avaliar meu ponto", acao: "avaliar o seu ponto",
};

const estabelecimento: Perfil = {
  id: "estabelecimento", titulo: "Tenho um estabelecimento", descricao: "Quero mídia indoor no meu negócio",
  label: "Estabelecimento (mídia indoor)", assunto: "colocar mídia indoor no seu negócio", motivo: "Comercial",
  intro: () => "Mídia indoor é usar as TVs do seu negócio para vender mais: ofertas, novidades, cardápio e avisos passando o dia todo.",
  passos: [
    { id: "objetivo", rotulo: "Objetivo", pergunta: () => "O que você quer com as telas?",
      botoes: [{ id: "r_divulgar", titulo: "Divulgar meu negócio" }, { id: "r_ganhar", titulo: "Ganhar com anúncios" }] },
    { id: "negocio", rotulo: "Negócio", pergunta: () => "Qual é o seu tipo de negócio?" },
    { id: "tvs", rotulo: "Telas", pergunta: () => "Quantas telas você quer colocar?" },
    { id: "tem_tv", rotulo: "Já tem TV", pergunta: () => "Você já tem as TVs aí?",
      botoes: [{ id: "r_tem_tv", titulo: "Já tenho TV" }, { id: "r_sem_tv", titulo: "Ainda não tenho" }] },
  ],
  fechamento: (r, c) => {
    const preco = v(c, "preco_plano_gestor_tela");
    return [
      "Funciona assim: você controla o que passa nas TVs pelo celular, troca ofertas na hora e agenda por horário.",
      `Você paga por tela${preco ? ` (${preco} por tela)` : " (o valor a gente passa na proposta)"}. ${r.tem_tv === "Ainda não tenho" ? "A gente te orienta na TV e no aparelho certo." : "Na sua TV basta ligar um TV Box com o nosso Player."}`,
      "E o Studio cria as artes das suas ofertas em minutos, sem precisar de designer.",
      "", `Quer que eu monte uma proposta para ${telasTxt(r.tvs)}?`,
    ].join("\n");
  },
  botaoProposta: "Quero a proposta", acao: "montar a sua proposta",
};

const representante: Perfil = {
  id: "representante", titulo: "Ser representante", descricao: "Vender a SOBRE MÍDIA na minha cidade",
  label: "Representante", assunto: "ser representante da SOBRE MÍDIA", motivo: "Representante",
  intro: () => "Show! O representante leva a SOBRE MÍDIA para a cidade dele: apresenta o sistema e as telas para comércios, gestores e anunciantes.",
  passos: [
    { id: "cidade", rotulo: "Cidade", pergunta: () => "Em qual cidade você quer atuar?" },
    { id: "experiencia", rotulo: "Experiência", pergunta: () => "Você já trabalha com vendas ou mídia?",
      botoes: [{ id: "r_ja", titulo: "Já trabalho" }, { id: "r_primeira", titulo: "Seria a primeira vez" }] },
    { id: "tempo", rotulo: "Dedicação", pergunta: () => "E quanto tempo você teria para isso?",
      botoes: [{ id: "r_integral", titulo: "Tempo integral" }, { id: "r_parcial", titulo: "Parte do tempo" }] },
  ],
  fechamento: (_r, c) => [
    "Funciona assim: você ganha pelos clientes que fechar, e a gente te dá o material e o acesso para apresentar o sistema.",
    `A comissão e a região são combinadas direto com ${c.humano}.`,
    "", "Quer seguir com o cadastro de representante?",
  ].join("\n"),
  botaoProposta: "Quero representar", acao: "conversar sobre a representação",
};

export const PERFIS: Record<string, Perfil> = { gestor, anunciante, parceiro, estabelecimento, representante };
/** Ordem da lista de perfis (o "sistema" vem antes, como apresentação). */
export const ORDEM = ["estabelecimento", "gestor", "anunciante", "parceiro", "representante"];

export const LINHA_SISTEMA = { id: "perfil_sistema", titulo: "Quero conhecer o sistema", descricao: "Veja como funciona o painel" };
export const LINHA_CLIENTE = { id: "menu_cliente", titulo: "Já sou cliente", descricao: "Suporte, financeiro e ajustes" };

export function textoSistema(): string {
  return ["A SOBRE MÍDIA é um sistema completo para TVs com mídia (DOOH e mídia indoor):", SISTEMA_LISTA, "",
    "Pra eu te mostrar a parte que mais interessa, você é:"].join("\n");
}

export const MENU_CLIENTE = [
  { id: "cli_tela", titulo: "Minha tela", descricao: "Apagada, travada ou sem o anúncio" },
  { id: "cli_anuncio", titulo: "Trocar anúncio ou arte", descricao: "Mudar o que passa nas telas" },
  { id: "cli_financeiro", titulo: "Financeiro", descricao: "Boleto, pagamento, nota fiscal" },
  { id: "cli_mais_telas", titulo: "Quero mais telas", descricao: "Aumentar o meu plano ou anúncio" },
  { id: "cli_outro", titulo: "Outro assunto", descricao: "Me conta o que você precisa" },
  { id: "menu", titulo: "Outras opções", descricao: "Voltar ao menu principal" },
];

export const CLIENTE: Record<string, { label: string; pergunta: string; motivo: string; prioridade: "normal" | "alta" }> = {
  cli_tela: { label: "Tela", motivo: "Problema técnico", prioridade: "alta",
    pergunta: "Me conta o que está acontecendo com a tela (ex.: apagada, travada, sem internet, sem o anúncio) e em qual local ela fica." },
  cli_anuncio: { label: "Anúncio/arte", motivo: "Suporte", prioridade: "normal",
    pergunta: "Claro! Me conta o que você quer trocar e em quais telas. Se tiver a arte nova, pode mandar aqui também." },
  cli_financeiro: { label: "Financeiro", motivo: "Financeiro", prioridade: "normal",
    pergunta: "Certo! Me conta o que você precisa: segunda via, comprovante, nota fiscal ou outra questão de pagamento." },
  cli_mais_telas: { label: "Mais telas", motivo: "Comercial", prioridade: "normal",
    pergunta: "Que ótimo! Quantas telas a mais você quer e em qual cidade?" },
  cli_outro: { label: "Outro assunto", motivo: "Outro", prioridade: "normal",
    pergunta: "Pode falar! Me conta em uma frase o que você precisa." },
};

export const ACK = ["Perfeito!", "Anotado!", "Show!", "Ótimo!"];
