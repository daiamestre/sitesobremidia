// Motor do atendimento por WhatsApp (F-403). Sem Deno e sem banco: recebe tudo por parâmetro,
// por isso é testado no vitest (src/tests/unit/whatsappMotor.test.ts).
// Ordem: menu/saudação → parar → pedido de humano (pede detalhes) → triagem (F-413) → gatilho → memória → IA grátis.
// F-413: o robô só direciona para uma pessoa quando o cliente explicou e o assunto é importante; sem botão nem link.

import type { Saida } from "../_shared/whatsapp_corpo.ts";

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

export type Entrada = { texto: string; idBotao?: string | null; primeiraVez: boolean; etapaAtual?: string | null };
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
};

export const MENU: { id: string; titulo: string; descricao: string }[] = [
  { id: "menu_anunciar", titulo: "Anunciar nas telas", descricao: "Seu anúncio nas TVs dos comércios" },
  { id: "menu_telas_proprias", titulo: "Ter telas próprias", descricao: "Controle as TVs do seu negócio" },
  { id: "menu_precos", titulo: "Preços e planos", descricao: "Valores por tela" },
  { id: "menu_onde", titulo: "Onde ficam as telas", descricao: "Cidades e locais" },
  { id: "menu_cliente", titulo: "Já sou cliente", descricao: "Suporte e ajustes" },
  { id: "humano", titulo: "Falar com atendente", descricao: "Uma pessoa da equipe" },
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

export async function decidir(e: Entrada, cfg: Config, d: Deps): Promise<Decisao> {
  const vars = d.variaveis;
  const tipo = intencao(e);
  const coletando = e.etapaAtual === "coletando";

  if (tipo === "menu") return { saidas: [saidaMenu(cfg)], origem: "roteiro", etapa: "conversando" };
  if (tipo === "parar") {
    return { saidas: [{ tipo: "texto", texto: "Tudo bem, não vou mais enviar mensagens. Se precisar, é só escrever \"menu\"." }], origem: "sistema", etapa: "parou" };
  }
  if (tipo === "humano") {
    // Pediu pessoa: se já explicou o assunto na mesma mensagem, avalia; senão pede os detalhes.
    const det = e.idBotao ? "" : detalhesDoPedido(e.texto);
    if (palavras(det) >= 3) return avaliarPedido(e.texto, cfg, d);
    return pedirDetalhes(cfg, vars, coletando);
  }
  if (coletando && tipo === "livre") return avaliarPedido(e.texto, cfg, d);

  if (tipo === "gatilho" && e.idBotao) {
    const m = await d.porGatilho(e.idBotao);
    if (m) {
      return { saidas: [{ tipo: "botoes", texto: preencher(m.resposta, vars), botoes: BOTOES_FIM }], origem: "roteiro",
        memoriaId: m.id, etapa: "conversando", interesse: INTERESSE[e.idBotao] };
    }
    return { saidas: [saidaMenu(cfg)], origem: "roteiro", etapa: "conversando" };
  }

  // Pergunta livre: memória por sentido e IA grátis.
  const pergunta = String(e.texto || "").trim().slice(0, 500);
  const resp = await responder(pergunta, cfg, d);
  if (resp) return resp;

  // Sem resposta: pede detalhes para a triagem (sem botão de atendente).
  return { saidas: [{ tipo: "texto", texto: `${cfg.fora_do_menu} Se precisar de uma pessoa da equipe, me conta com detalhes o que você precisa.` }],
    origem: "sistema", etapa: "coletando" };
}
