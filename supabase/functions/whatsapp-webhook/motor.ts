// Motor do atendimento por WhatsApp (F-403). Sem Deno e sem banco: recebe tudo por parâmetro,
// por isso é testado no vitest (src/tests/unit/whatsappMotor.test.ts).
// Ordem: menu/saudação → pedido de humano → parar → gatilho do roteiro → memória por sentido → IA grátis → humano.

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

export type Entrada = { texto: string; idBotao?: string | null; primeiraVez: boolean };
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
  etapa?: "conversando" | "quer_humano" | "parou";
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

const BOTOES_FIM = [{ id: "menu", titulo: "Ver menu" }, { id: "humano", titulo: "Falar com atendente" }];

function saidaMenu(cfg: Config): Saida {
  return { tipo: "lista", texto: cfg.boas_vindas, botao: "Ver opções", linhas: MENU };
}

function saidaHumano(cfg: Config, vars: Record<string, string>): Saida {
  const url = linkHumano(cfg);
  const horario = String(vars.horario_atendente || "").trim();
  const texto = `Vou te passar para ${cfg.nome_humano}.${horario ? ` Atendimento ${horario}.` : ""} Toque no botão para abrir a conversa; se preferir, ${cfg.nome_humano} te chama por aqui assim que possível.`;
  if (!url) return { tipo: "texto", texto: `Anotei seu pedido: ${cfg.nome_humano} vai te chamar por aqui assim que possível.${horario ? ` Atendimento ${horario}.` : ""}` };
  return { tipo: "link", texto, rotulo: "Falar com atendente", url };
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

export async function decidir(e: Entrada, cfg: Config, d: Deps): Promise<Decisao> {
  const vars = d.variaveis;
  const tipo = intencao(e);

  if (tipo === "menu") return { saidas: [saidaMenu(cfg)], origem: "roteiro", etapa: "conversando" };
  if (tipo === "humano") return { saidas: [saidaHumano(cfg, vars)], origem: "roteiro", etapa: "quer_humano" };
  if (tipo === "parar") {
    return { saidas: [{ tipo: "texto", texto: "Tudo bem, não vou mais enviar mensagens. Se precisar, é só escrever \"menu\"." }], origem: "sistema", etapa: "parou" };
  }

  if (tipo === "gatilho" && e.idBotao) {
    const m = await d.porGatilho(e.idBotao);
    if (m) {
      return { saidas: [{ tipo: "botoes", texto: preencher(m.resposta, vars), botoes: BOTOES_FIM }], origem: "roteiro",
        memoriaId: m.id, etapa: "conversando", interesse: INTERESSE[e.idBotao] };
    }
    return { saidas: [saidaMenu(cfg)], origem: "roteiro", etapa: "conversando" };
  }

  // Pergunta livre: memória por sentido.
  const pergunta = String(e.texto || "").trim().slice(0, 500);
  const proximas = await d.parecidas(pergunta, Math.min(cfg.limiar, 0.75), 5);
  const melhor = proximas[0];
  if (melhor && (melhor.similaridade ?? 0) >= cfg.limiar) {
    return { saidas: [{ tipo: "botoes", texto: preencher(melhor.resposta, vars), botoes: BOTOES_FIM }], origem: "memoria",
      memoriaId: melhor.id, etapa: "conversando" };
  }

  // Pergunta nova: IA grátis, com as respostas próximas como base.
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

  // Sem resposta: oferece humano.
  return { saidas: [{ tipo: "botoes", texto: cfg.fora_do_menu, botoes: BOTOES_FIM }], origem: "sistema", etapa: "conversando" };
}
