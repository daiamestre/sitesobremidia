// Motor do atendimento por WhatsApp (F-403). Sem Deno e sem banco: recebe tudo por parâmetro,
// por isso é testado no vitest (src/tests/unit/whatsappMotor.test.ts).
// Ordem: menu/saudação → parar → pedido de humano (pede detalhes) → triagem (F-413) → gatilho → memória → IA grátis.
// F-413: o robô só direciona para uma pessoa quando o cliente explicou e o assunto é importante; sem botão nem link.

import type { Saida } from "../_shared/whatsapp_corpo.ts";
import { ACK, CLIENTE, LINHA_CLIENTE, LINHA_SISTEMA, MENU_CLIENTE, ORDEM, PERFIS, primeiroNome, saudacaoHora, textoSistema,
  type Ctx, type Passo, type Perfil, type Respostas } from "./roteiro.ts";

export type Config = {
  ligado: boolean;
  numero_humano: string | null;
  nome_humano: string;
  boas_vindas: string;
  fora_do_menu: string;
  aprovacao_automatica: boolean;
  usar_ia: boolean;
  limiar: number;
};

export type Entrada = {
  texto: string; idBotao?: string | null; primeiraVez: boolean; etapaAtual?: string | null;
  /** F-415: memória do contato (nome do WhatsApp, perfil escolhido, pergunta em que parou, respostas). */
  nome?: string | null; perfil?: string | null; passo?: string | null; respostas?: Respostas | null;
  /** Número já é de cliente (empresa, usuário ou contato cadastrado). */
  cliente?: boolean; /** Hora em São Paulo (0..23) para o bom dia/boa tarde. */ hora?: number | null;
};
export type Memoria = { id: string; pergunta: string; resposta: string; similaridade?: number };

export type Deps = {
  /** Resposta aprovada do roteiro pelo gatilho (id do botão/lista). */
  porGatilho: (gatilho: string) => Promise<Memoria | null>;
  /** Memórias aprovadas mais parecidas, já ordenadas (similaridade 0..1). */
  parecidas: (texto: string, limiar: number, qtd: number) => Promise<Memoria[]>;
  /** IA grátis; null = sem IA disponível. */
  ia: ((sistema: string, pergunta: string) => Promise<string | null>) | null;
  variaveis: Record<string, string>;
};

export type Decisao = {
  saidas: Saida[];
  origem: "roteiro" | "memoria" | "ia" | "sistema";
  memoriaId?: string;
  etapa?: "conversando" | "coletando" | "quer_humano" | "parou";
  /** Só quando direciona para uma pessoa (F-413). */
  motivo?: string;
  resumo?: string;
  prioridade?: "normal" | "alta";
  interesse?: string;
  /** Resposta nova da IA para guardar na memória (pendente ou aprovada). */
  aprender?: { pergunta: string; resposta: string };
  /** F-415: o que gravar no contato (undefined = não mexe). */
  perfil?: string | null;
  passo?: string | null;
  respostas?: Respostas;
  cliente?: boolean;
};

// F-415: o menu é a pergunta "o que você procura?" — cada linha abre o roteiro de um perfil.
export const MENU: { id: string; titulo: string; descricao: string }[] = [
  LINHA_SISTEMA,
  ...ORDEM.map((id) => ({ id: `perfil_${id}`, titulo: PERFIS[id].titulo, descricao: PERFIS[id].descricao })),
  LINHA_CLIENTE,
];

const INTERESSE: Record<string, string> = {
  menu_anunciar: "anunciar", menu_telas_proprias: "telas próprias", menu_precos: "preços",
  menu_onde: "locais", menu_cliente: "cliente",
};

/** Tira acento e caixa para comparar palavras. */
export function normalizar(t: string): string {
  return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
}

const SAUDACAO = /^(oi+|ola|ole|opa|eai|e ai|bom dia|boa tarde|boa noite|menu|inicio|comecar|hello|hi|alo|oie)( .{0,20})?$/;
const HUMANO = /\b(atendente|humano|pessoa|vendedor|consultor|falar com (alguem|voce|voces)|ligar|ligacao)\b/;
const PARAR = /^(parar|pare|sair|stop|cancelar|nao quero mais|descadastrar)$/;

/** F-425: tempo sem ninguém da equipe responder (ou desde o "parar") depois do qual o robô volta a atender. */
export const JANELA_VOLTA_MS = 24 * 60 * 60 * 1000;

/**
 * F-425: fila de atendente, atendimento humano e "parar" não calam o robô para sempre.
 * - quer_humano/humano: calado só enquanto a equipe esteve ativa nas últimas 24 h
 *   (última resposta de pessoa ou pedido de atendente). Passou disso, o cliente que escreve é atendido na hora.
 * - parou: volta a responder quando o cliente escreve de novo depois de 24 h.
 * Retorna true quando o robô deve responder.
 */
export function roboVoltaAResponder(c: {
  etapa?: string | null; ultimaEntradaAnterior?: string | null; pedidoHumanoEm?: string | null; ultimaRespostaHumana?: string | null;
}, agora: number = Date.now()): boolean {
  const ms = (v?: string | null) => { const t = v ? Date.parse(v) : NaN; return Number.isFinite(t) ? t : null; };
  if (c.etapa === "parou") {
    const ultima = ms(c.ultimaEntradaAnterior);
    return ultima === null || agora - ultima >= JANELA_VOLTA_MS;
  }
  if (c.etapa !== "quer_humano" && c.etapa !== "humano") return true;
  const marcas = [ms(c.ultimaRespostaHumana), ms(c.pedidoHumanoEm)].filter((t): t is number => t !== null);
  const ref = marcas.length ? Math.max(...marcas) : ms(c.ultimaEntradaAnterior);
  return ref === null || agora - ref >= JANELA_VOLTA_MS;
}

export function intencao(e: Entrada): "menu" | "humano" | "parar" | "gatilho" | "livre" {
  if (e.idBotao === "humano") return "humano";
  if (e.idBotao === "menu") return "menu";
  if (e.idBotao) return "gatilho";
  const n = normalizar(e.texto);
  if (!n) return "menu";
  if (PARAR.test(n)) return "parar";
  if (HUMANO.test(n)) return "humano";
  if (SAUDACAO.test(n) || e.primeiraVez && n.split(" ").length <= 4) return "menu";
  return "livre";
}

/** Troca {{chave}} pelo valor; vazio ou desconhecido vira aviso (nunca inventa preço). */
export function preencher(texto: string, variaveis: Record<string, string>): string {
  return String(texto || "").replace(/\{\{\s*([a-z0-9_]+)\s*\}\}/g, (_m, k: string) => {
    const v = String(variaveis[k] ?? "").trim();
    return v || "(o atendente confirma o valor)";
  });
}

/** Pergunta com dado pessoal não vira memória (CPF, e-mail, telefone, CEP, número longo). */
export function temDadoPessoal(texto: string): boolean {
  const t = String(texto || "");
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(t)) return true;
  if (/\d{3}\.?\d{3}\.?\d{3}-?\d{2}/.test(t)) return true; // CPF
  if (/\d{5}-?\d{3}\b/.test(t)) return true; // CEP
  if (/\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}/.test(t)) return true; // CNPJ
  if (/(\d[\s.-]?){7,}/.test(t)) return true; // telefone ou outro número longo
  return false;
}

/** Resposta da IA só entra na memória se não tiver preço em número nem dado pessoal. */
export function respostaGuardavel(resposta: string): boolean {
  if (temDadoPessoal(resposta)) return false;
  if (/r\$\s*\d/i.test(resposta)) return false; // preço tem de vir como {{chave}}
  return resposta.trim().length >= 10;
}

export function linkHumano(cfg: Config, texto = "Olá! Vim pelo atendimento automático da SOBRE MÍDIA."): string | null {
  const n = String(cfg.numero_humano || "").replace(/\D/g, "");
  if (n.length < 12) return null;
  return `https://wa.me/${n}?text=${encodeURIComponent(texto)}`;
}

// F-413: depois de cada resposta só "Ver menu". Atendente não é botão: o cliente explica e o robô decide.
const BOTOES_FIM = [{ id: "menu", titulo: "Ver menu" }];

function saidaMenu(cfg: Config): Saida {
  return { tipo: "lista", texto: cfg.boas_vindas, botao: "Ver opções", linhas: MENU };
}

export type Avaliacao = { pode_responder: boolean; importante: boolean; resumo: string; motivo: string; prioridade: "normal" | "alta" };

/** Assuntos que só uma pessoa resolve (mexem em conta, dinheiro, contrato ou tela com defeito). */
const ASSUNTOS: [RegExp, string, "normal" | "alta"][] = [
  [/\b(nao funciona|nao liga|nao aparece|parou|apagad|travad|travou|desligad|sem imagem|tela preta|defeito|problema|quebr|offline|fora do ar|nao esta passando|sumiu)/, "Problema técnico", "alta"],
  [/\b(reclam|insatisfeit|absurdo|pessimo|procon|enganad)/, "Reclamação", "alta"],
  [/\b(cancel|rescind|desistir|encerrar (o )?contrato)/, "Cancelamento", "alta"],
  [/\b(boleto|pix|pagamento|pagar|paguei|fatura|cobranc|cobrad|nota fiscal|reembols|estorno|segunda via|vencimento|vencid)/, "Financeiro", "normal"],
  [/\b(contrato|aditivo|renovar|renovacao)/, "Contrato", "normal"],
  [/\b(orcamento|proposta|fechar negocio|quero fechar|contratar|quero comprar|negociar|desconto|parceria|revend)/, "Comercial", "normal"],
];

/** Classificação por palavras (reserva quando a IA não responde). */
export function assuntoImportante(texto: string): { motivo: string; prioridade: "normal" | "alta" } | null {
  const n = normalizar(texto);
  for (const [re, motivo, prioridade] of ASSUNTOS) if (re.test(n)) return { motivo, prioridade };
  return null;
}

/** Tira o pedido de atendente e devolve o que sobrou (os detalhes). */
export function detalhesDoPedido(texto: string): string {
  return normalizar(texto)
    .replace(/\b(quero|queria|gostaria de|preciso|pode|posso|me|por favor|pfv|pf|falar|conversar|com|um|uma|o|a|de|do|da|atendente|humano|pessoa|vendedor|consultor|alguem|voce|voces|ligar|ligacao|atendimento)\b/g, " ")
    .replace(/\s+/g, " ").trim();
}

const palavras = (t: string) => normalizar(t).split(" ").filter(Boolean).length;

function horarioDe(vars: Record<string, string>): string {
  const h = String(vars.horario_atendente || "").trim();
  return h ? ` Atendimento ${h}.` : "";
}

function pedirDetalhes(cfg: Config, vars: Record<string, string>, denovo = false): Decisao {
  const texto = denovo
    ? "Para te direcionar preciso entender o assunto. Me conta em uma frase o que aconteceu ou o que você precisa (por exemplo: \"minha tela não está passando o anúncio\" ou \"quero uma proposta para 3 telas\")."
    : `Claro! Me conta com detalhes o que você precisa. Se for algo que eu mesmo resolvo, já te respondo agora; se precisar de uma pessoa, eu te direciono para ${cfg.nome_humano} com o resumo pronto.${horarioDe(vars)}`;
  return { saidas: [{ tipo: "texto", texto }], origem: "sistema", etapa: "coletando" };
}

function direcionar(cfg: Config, vars: Record<string, string>, a: Omit<Avaliacao, "pode_responder" | "importante">): Decisao {
  const texto = `Entendi. Esse assunto precisa de uma pessoa da nossa equipe: estou te direcionando agora para ${cfg.nome_humano}, que já recebeu o resumo do que você me contou. É só aguardar aqui mesmo, a resposta vem por este número.${horarioDe(vars)}`;
  return { saidas: [{ tipo: "texto", texto }], origem: "sistema", etapa: "quer_humano",
    motivo: a.motivo.slice(0, 60), resumo: a.resumo.slice(0, 500), prioridade: a.prioridade };
}

export function promptSistema(vars: Record<string, string>, exemplos: Memoria[]): string {
  const chaves = Object.keys(vars).map((k) => `{{${k}}}`).join(", ") || "(nenhuma)";
  const ex = exemplos.map((m) => `P: ${m.pergunta}\nR: ${m.resposta}`).join("\n\n");
  return [
    "Você é o atendimento automático da SOBRE MÍDIA, empresa de mídia em TVs (DOOH) em comércios: vende anúncios nas telas e o painel para quem quer ter as próprias telas.",
    "Responda em português do Brasil, em no máximo 3 frases curtas, tom simpático e direto, sem emojis em excesso.",
    `Preços, cidades e dados da empresa: NUNCA escreva valores; use só estes marcadores exatamente assim: ${chaves}.`,
    "Não invente prazos, descontos, garantias nem promessas. Se não souber, diga que o atendente confirma.",
    "Não peça nem repita CPF, endereço, e-mail ou telefone.",
    ex ? `Respostas já aprovadas pela empresa (use como base):\n\n${ex}` : "",
  ].filter(Boolean).join("\n");
}

export const PROMPT_TRIAGEM = [
  "Você faz a triagem do atendimento da SOBRE MÍDIA (anúncios em TVs de comércios e painel para telas próprias).",
  "O cliente pediu uma pessoa e explicou o que precisa. Decida e responda SÓ com JSON, sem texto fora dele:",
  '{"pode_responder": true|false, "importante": true|false, "resumo": "uma frase para o atendente", "motivo": "Comercial|Financeiro|Contrato|Problema técnico|Cancelamento|Reclamação|Dúvida|Outro", "prioridade": "normal|alta"}',
  "pode_responder = é dúvida geral que um robô explica (como funciona, onde ficam as telas, o que é o painel, formatos de arquivo).",
  "importante = precisa de ação de uma pessoa: proposta ou fechamento, pagamento, contrato, cancelamento, tela com problema, reclamação, ajuste na conta.",
  "Conversa social, teste, brincadeira ou assunto fora da empresa: importante=false.",
  "prioridade alta só para problema técnico, reclamação ou cancelamento.",
].join("\n");

/** Lê o JSON da triagem; null se a IA não devolveu algo aproveitável. */
export function lerTriagem(bruto: string | null | undefined): Avaliacao | null {
  const m = String(bruto || "").match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    const j = JSON.parse(m[0]);
    if (typeof j.importante !== "boolean" || typeof j.pode_responder !== "boolean") return null;
    return { pode_responder: j.pode_responder, importante: j.importante, resumo: String(j.resumo || "").trim(),
      motivo: String(j.motivo || "Outro").trim() || "Outro", prioridade: j.prioridade === "alta" ? "alta" : "normal" };
  } catch { return null; }
}

/** Memória por sentido e, se não houver, IA grátis. null = sem resposta. */
async function responder(pergunta: string, cfg: Config, d: Deps): Promise<Decisao | null> {
  const vars = d.variaveis;
  const proximas = await d.parecidas(pergunta, Math.min(cfg.limiar, 0.75), 5);
  const melhor = proximas[0];
  if (melhor && (melhor.similaridade ?? 0) >= cfg.limiar) {
    return { saidas: [{ tipo: "botoes", texto: preencher(melhor.resposta, vars), botoes: BOTOES_FIM }], origem: "memoria",
      memoriaId: melhor.id, etapa: "conversando" };
  }
  if (cfg.usar_ia && d.ia) {
    let resposta: string | null = null;
    try { resposta = await d.ia(promptSistema(vars, proximas), pergunta); } catch { resposta = null; }
    resposta = String(resposta || "").trim().slice(0, 1200);
    if (resposta) {
      const guardar = !temDadoPessoal(pergunta) && respostaGuardavel(resposta);
      return { saidas: [{ tipo: "botoes", texto: preencher(resposta, vars), botoes: BOTOES_FIM }], origem: "ia", etapa: "conversando",
        ...(guardar ? { aprender: { pergunta, resposta } } : {}) };
    }
  }
  return null;
}

/** O cliente explicou o pedido: responde se o robô sabe, direciona se for importante, senão fica com o robô. */
async function avaliarPedido(texto: string, cfg: Config, d: Deps): Promise<Decisao> {
  const vars = d.variaveis;
  const pergunta = String(texto || "").trim().slice(0, 500);
  const porPalavra = assuntoImportante(pergunta);
  if (porPalavra) return direcionar(cfg, vars, { ...porPalavra, resumo: pergunta });

  let tri: Avaliacao | null = null;
  if (cfg.usar_ia && d.ia) {
    try { tri = lerTriagem(await d.ia(PROMPT_TRIAGEM, pergunta)); } catch { tri = null; }
  }
  if (tri?.importante && !tri.pode_responder) return direcionar(cfg, vars, { ...tri, resumo: tri.resumo || pergunta });

  const resp = await responder(pergunta, cfg, d);
  if (resp) {
    resp.saidas[0] = { tipo: "botoes", texto: `${(resp.saidas[0] as { texto: string }).texto}\n\nSe ainda ficar alguma dúvida, me conta o que faltou.`, botoes: BOTOES_FIM };
    return resp;
  }
  if (tri?.importante || (!tri && palavras(pergunta) >= 6)) {
    return direcionar(cfg, vars, { motivo: tri?.motivo || "Outro", prioridade: tri?.prioridade || "normal", resumo: tri?.resumo || pergunta });
  }
  return { saidas: [{ tipo: "botoes", texto: "Entendi! Esse assunto não precisa de um atendente. Me pergunte de outro jeito ou veja as opções no menu que eu te ajudo por aqui.", botoes: BOTOES_FIM }],
    origem: "sistema", etapa: "conversando" };
}

// ---------- F-415: roteiro por perfil, cliente novo x cliente da casa, memória de onde parou ----------

function ctx(e: Entrada, cfg: Config, vars: Record<string, string>): Ctx {
  const h = String(cfg.nome_humano || "nosso atendente").trim();
  return { nome: primeiroNome(e.nome), humano: /^(o|a|os|as) /i.test(h) ? h : `o ${h}`, vars };
}

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

function proximoPasso(p: Perfil, r: Respostas): Passo | null {
  return p.passos.find((x) => !r[x.id]) ?? null;
}

function saidaPasso(passo: Passo, r: Respostas, prefixo = ""): Saida {
  const texto = (prefixo + passo.pergunta(r)).slice(0, 1024);
  return passo.botoes?.length ? { tipo: "botoes", texto, botoes: passo.botoes.slice(0, 3) } : { tipo: "texto", texto };
}

function botoesFecho(p: Perfil) {
  return [{ id: "proposta", titulo: p.botaoProposta }, { id: "duvida", titulo: "Tenho uma dúvida" }, { id: "menu", titulo: "Ver opções" }];
}

function fechar(p: Perfil, r: Respostas, c: Ctx, prefixo = ""): Decisao {
  return { saidas: [{ tipo: "botoes", texto: (prefixo + p.fechamento(r, c)).slice(0, 1024), botoes: botoesFecho(p) }],
    origem: "roteiro", etapa: "conversando", interesse: p.label, perfil: p.id, passo: "fim", respostas: r };
}

/** Pergunta o próximo passo (ou fecha, se já respondeu tudo). */
function avancar(p: Perfil, r: Respostas, c: Ctx, prefixo = ""): Decisao {
  const passo = proximoPasso(p, r);
  if (!passo) return fechar(p, r, c, prefixo);
  return { saidas: [saidaPasso(passo, r, prefixo)], origem: "roteiro", etapa: "conversando", interesse: p.label,
    perfil: p.id, passo: passo.id, respostas: r };
}

const ack = (r: Respostas) => ACK[Object.keys(r).length % ACK.length] + " ";

function responderPasso(p: Perfil, passoId: string, valor: string, r0: Respostas, c: Ctx): Decisao {
  const r: Respostas = { ...r0, [passoId]: valor.trim().slice(0, 120) };
  // Dono de estabelecimento que quer GANHAR com anúncios é ponto parceiro.
  if (p.id === "estabelecimento" && passoId === "objetivo" && /ganhar/i.test(valor)) {
    const par = PERFIS.parceiro;
    return avancar(par, r, c, `Então o seu caminho é ser ponto parceiro! ${par.intro(c)}\n\n`);
  }
  return avancar(p, r, c, ack(r0));
}

function proposta(p: Perfil, r: Respostas, c: Ctx, vars: Record<string, string>): Decisao {
  const det = p.passos.filter((x) => r[x.id]).map((x) => `${x.rotulo}: ${r[x.id]}`).join(" · ");
  const resumo = `${p.label}${det ? " · " + det : ""}`.slice(0, 500);
  const texto = `Show${c.nome ? ", " + c.nome : ""}! Já passei tudo que você me contou para ${c.humano}, que vai ${p.acao} e te chama aqui mesmo, por este número.${horarioDe(vars)}`;
  return { saidas: [{ tipo: "texto", texto }], origem: "sistema", etapa: "quer_humano", motivo: p.motivo.slice(0, 60),
    resumo, prioridade: "normal", interesse: p.label, perfil: p.id, passo: "proposta", respostas: r };
}

function menuCliente(texto: string): Decisao {
  return { saidas: [{ tipo: "lista", texto: texto.slice(0, 1024), botao: "Ver opções", linhas: MENU_CLIENTE }],
    origem: "roteiro", etapa: "conversando", perfil: "cliente", passo: null, cliente: true };
}

function listaPerfis(cfgTexto: string, extra: Partial<Decisao> = {}): Decisao {
  return { saidas: [{ tipo: "lista", texto: cfgTexto.slice(0, 1024), botao: "Ver opções", linhas: MENU }],
    origem: "roteiro", etapa: "conversando", ...extra };
}

function boasVindas(e: Entrada, cfg: Config, c: Ctx): Decisao {
  const s = saudacaoHora(e.hora);
  // F-425: boas-vindas acolhedora, direta e completa (quem somos + como ajudo + próximo passo).
  const ola = `Olá${c.nome ? ", " + c.nome : ""}! ${s ? cap(s) + "! " : ""}Seja muito bem-vindo(a) à SOBRE MÍDIA 😊`;
  const apres = "Somos especialistas em mídia indoor: colocamos anúncios em TVs de lojas, mercados, academias, clínicas e outros pontos com movimento, tudo controlado por um painel online.";
  const ajuda = "Posso te ajudar a:\n• anunciar a sua marca para o público da sua região;\n• ter TVs no seu estabelecimento e ganhar com os anúncios;\n• gerenciar as suas próprias telas pelo nosso sistema;\n• trabalhar com a gente como representante.";
  return listaPerfis(`${ola}\n\n${apres}\n\n${ajuda}\n\nEscolha uma das opções abaixo ou, se preferir, escreva sua dúvida que eu respondo na hora.`, { cliente: false });
}

export async function decidir(e: Entrada, cfg: Config, d: Deps): Promise<Decisao> {
  const vars = d.variaveis;
  const tipo = intencao(e);
  const coletando = e.etapaAtual === "coletando";
  const c = ctx(e, cfg, vars);
  const r0: Respostas = { ...(e.respostas || {}) };
  const perfil = e.perfil && PERFIS[e.perfil] ? PERFIS[e.perfil] : null;
  const passoAtual = perfil && e.passo ? perfil.passos.find((x) => x.id === e.passo) ?? null : null;
  const bot = e.idBotao || "";

  if (tipo === "parar") {
    return { saidas: [{ tipo: "texto", texto: "Tudo bem, não vou mais enviar mensagens. Se precisar, é só escrever \"menu\"." }], origem: "sistema", etapa: "parou" };
  }

  // ---- Botões do roteiro ----
  if (bot === "perfil_sistema") {
    return { saidas: [{ tipo: "lista", texto: textoSistema().slice(0, 1024), botao: "Eu sou...",
      linhas: ORDEM.map((id) => ({ id: `perfil_${id}`, titulo: PERFIS[id].titulo, descricao: PERFIS[id].descricao })) }],
      origem: "roteiro", etapa: "conversando", interesse: "conhecer o sistema", perfil: "sistema", passo: null };
  }
  if (bot.startsWith("perfil_") && PERFIS[bot.slice(7)]) {
    const p = PERFIS[bot.slice(7)];
    return avancar(p, {}, c, `${p.intro(c)}\n\n`);
  }
  if (bot === "menu_cliente") return menuCliente(`Que bom ter você com a gente${c.nome ? ", " + c.nome : ""}! Em que posso te ajudar?`);
  if (bot.startsWith("cli_") && CLIENTE[bot]) {
    return { saidas: [{ tipo: "texto", texto: CLIENTE[bot].pergunta }], origem: "roteiro", etapa: "coletando",
      perfil: "cliente", passo: bot, cliente: true, interesse: CLIENTE[bot].label };
  }
  if (bot.startsWith("r_")) {
    const titulo = passoAtual?.botoes?.find((b) => b.id === bot)?.titulo;
    if (perfil && passoAtual && titulo) return responderPasso(perfil, passoAtual.id, titulo, r0, c);
    if (perfil) return avancar(perfil, r0, c);
    return listaPerfis(cfg.boas_vindas);
  }
  if (bot === "continuar" && perfil) return avancar(perfil, r0, c, "Beleza! Continuando: ");
  if (bot === "proposta" && perfil) return proposta(perfil, r0, c, vars);
  if (bot === "duvida") {
    return { saidas: [{ tipo: "texto", texto: "Pode perguntar! Me escreve a sua dúvida que eu te respondo agora." }],
      origem: "roteiro", etapa: "conversando" };
  }

  const texto = String(e.texto || "").trim();
  const n = normalizar(texto);

  // ---- Respondendo uma pergunta do roteiro (texto livre conta como resposta) ----
  if (perfil && passoAtual && !bot && n && tipo !== "humano" && !(tipo === "menu" && SAUDACAO.test(n))) {
    if (texto.includes("?")) {
      const resp = await responder(texto.slice(0, 500), cfg, d);
      const t1 = resp?.saidas.find((s) => s.tipo === "texto" || s.tipo === "botoes") as { texto: string } | undefined;
      const resposta = t1?.texto || `Boa pergunta! Quem te explica isso direitinho é ${c.humano}, na proposta.`;
      return { saidas: [{ tipo: "texto", texto: resposta.slice(0, 1024) }, saidaPasso(passoAtual, r0, "Voltando: ")],
        origem: resp?.origem ?? "sistema", memoriaId: resp?.memoriaId, aprender: resp?.aprender,
        etapa: "conversando", interesse: perfil.label, perfil: perfil.id, passo: passoAtual.id, respostas: r0 };
    }
    return responderPasso(perfil, passoAtual.id, texto, r0, c);
  }

  // ---- Já fechou o roteiro e mandou texto: responde e oferece a proposta ----
  if (perfil && e.passo === "fim" && !bot && n && tipo === "livre") {
    const resp = await responder(texto.slice(0, 500), cfg, d);
    const t1 = resp?.saidas.find((s) => s.tipo === "texto" || s.tipo === "botoes") as { texto: string } | undefined;
    const base = t1?.texto || `Boa pergunta! Quem te explica isso direitinho é ${c.humano}, na proposta.`;
    return { saidas: [{ tipo: "botoes", texto: `${base}\n\nQuer que eu já monte a sua proposta?`.slice(0, 1024),
      botoes: [{ id: "proposta", titulo: perfil.botaoProposta }, { id: "menu", titulo: "Ver opções" }] }],
      origem: resp?.origem ?? "sistema", memoriaId: resp?.memoriaId, aprender: resp?.aprender,
      etapa: "conversando", interesse: perfil.label, perfil: perfil.id, passo: "fim", respostas: r0 };
  }

  // ---- Cliente da casa explicou o pedido ----
  if (e.perfil === "cliente" && e.passo && CLIENTE[e.passo] && !bot && n && tipo === "livre") {
    if (e.passo === "cli_outro") return { ...(await avaliarPedido(texto, cfg, d)), perfil: "cliente", passo: null, cliente: true };
    const k = CLIENTE[e.passo];
    return { ...direcionar(cfg, vars, { motivo: k.motivo, resumo: `Cliente · ${k.label}: ${texto}`, prioridade: k.prioridade }),
      perfil: "cliente", passo: null, cliente: true };
  }

  if (tipo === "humano") {
    const det = bot ? "" : detalhesDoPedido(texto);
    if (palavras(det) >= 3) return avaliarPedido(texto, cfg, d);
    return pedirDetalhes(cfg, vars, coletando);
  }

  // ---- Saudação / menu: cliente novo, cliente da casa, ou quem volta ----
  if (tipo === "menu") {
    const s = saudacaoHora(e.hora);
    if (bot === "menu" || n === "menu" || n === "inicio") {
      return e.cliente ? menuCliente("Claro! Em que posso te ajudar?") : listaPerfis(cfg.boas_vindas);
    }
    if (e.primeiraVez) {
      if (e.cliente) {
        return menuCliente(`Olá${c.nome ? ", " + c.nome : ""}!${s ? " " + cap(s) + "!" : ""} Vi aqui que você já é cliente da SOBRE MÍDIA 😊 Como posso te ajudar?`);
      }
      return boasVindas(e, cfg, c);
    }
    const oi = `Oi${c.nome ? ", " + c.nome : ""}!`;
    if (e.cliente && !perfil) return menuCliente(`${oi} Que bom falar com você de novo 😊 Em que posso te ajudar hoje?`);
    if (perfil && passoAtual) {
      return { saidas: [{ tipo: "botoes", texto: `Oi de novo${c.nome ? ", " + c.nome : ""}! Da última vez a gente estava falando sobre ${perfil.assunto}. Quer continuar de onde parou?`,
        botoes: [{ id: "continuar", titulo: "Continuar" }, { id: "menu", titulo: "Outro assunto" }] }],
        origem: "roteiro", etapa: "conversando", interesse: perfil.label, perfil: perfil.id, passo: passoAtual.id, respostas: r0 };
    }
    if (perfil && (e.passo === "fim" || e.passo === "proposta")) {
      return { saidas: [{ tipo: "botoes", texto: `Oi de novo${c.nome ? ", " + c.nome : ""}! Da última vez a gente falou sobre ${perfil.assunto}. Quer que eu já monte a sua proposta?`,
        botoes: [{ id: "proposta", titulo: perfil.botaoProposta }, { id: "menu", titulo: "Outro assunto" }] }],
        origem: "roteiro", etapa: "conversando", interesse: perfil.label, perfil: perfil.id, passo: "fim", respostas: r0 };
    }
    return listaPerfis(`Oi de novo${c.nome ? ", " + c.nome : ""}! Que bom te ver por aqui 😊 Me conta: o que você procura hoje?`);
  }

  if (coletando && tipo === "livre") return avaliarPedido(texto, cfg, d);

  if (tipo === "gatilho" && bot) {
    const m = await d.porGatilho(bot);
    if (m) return { saidas: [{ tipo: "botoes", texto: preencher(m.resposta, vars), botoes: BOTOES_FIM }], origem: "roteiro", memoriaId: m.id, etapa: "conversando", interesse: INTERESSE[bot] };
    return { saidas: [saidaMenu(cfg)], origem: "roteiro", etapa: "conversando" };
  }

  const pergunta = texto.slice(0, 500);
  const resp = await responder(pergunta, cfg, d);
  if (resp) return resp;

  // Sem resposta: pede detalhes para a triagem (sem botão de atendente).
  return { saidas: [{ tipo: "texto", texto: `${cfg.fora_do_menu} Se precisar de uma pessoa da equipe, me conta com detalhes o que você precisa.` }],
    origem: "sistema", etapa: "coletando" };
}
