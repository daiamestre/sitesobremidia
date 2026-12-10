// Moldura padrão SOBRE MÍDIA para todos os e-mails (cobrança, avisos, relatórios, cadastro).
// Modelo "Onda de Luz" (aprovado pelo dono, F-405): fundo escuro, cabeçalho em imagem com a logo,
// faixa em degradê e botão em degradê. Layout em tabelas com estilos inline (Gmail, Outlook, celular)
// e versão em texto simples (ajuda contra spam).
// O conteúdo antigo foi escrito para fundo claro: `coresParaEscuro` clareia textos escuros e escurece
// fundos claros, para nenhum e-mail ficar ilegível sem precisar reescrever cada um.

const MARCADOR = "<!--sobremidia-marca-->";
export const COR_MARCA = "#8b3dff";
export const DEGRADE_MARCA = "linear-gradient(90deg,#3b82f6,#8b5cf6,#d946ef)";
export const CABECALHO_EMAIL = "https://sobremidias.com.br/email/cabecalho-onda.png";
const FUNDO = "#05060f";
const CARTAO = "#0b0f24";
const PAINEL = "#121735";
const BORDA = "#3a2463";
const LINK = "#f0abfc";
const TEXTO = "#c9cce6";
const FONTE = "'Segoe UI',Arial,Helvetica,sans-serif";
const CORES_BOTAO_ANTIGO = ["#4a3fe4"];

function semDocumento(html: string): string {
  // Se vier um documento inteiro (<html><body>), usa só o miolo do <body>.
  const m = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  return (m ? m[1] : html).replace(/<\/?(html|head|body)[^>]*>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "");
}

type RGB = [number, number, number];
function rgb(cor: string): RGB {
  let h = cor.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
const luz = ([r, g, b]: RGB) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
const croma = ([r, g, b]: RGB) => (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
const hex = (c: RGB) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

/** Cor de texto pensada para fundo claro → equivalente legível no fundo escuro. */
function textoEscuro(cor: string): string {
  const c = rgb(cor);
  const l = luz(c);
  if (l >= 0.55) return cor; // já é clara
  if (croma(c) > 0.25) return hex(c.map((v) => v + (255 - v) * 0.6) as RGB); // mantém o tom (verde, vermelho, roxo)
  return l < 0.2 ? "#eef0fb" : "#a9aed3"; // texto forte · texto secundário
}
/** Fundo claro → painel escuro; botão antigo → cor da marca. */
function fundoEscuro(cor: string): string {
  if (CORES_BOTAO_ANTIGO.includes(cor.toLowerCase())) return COR_MARCA;
  return luz(rgb(cor)) > 0.82 ? PAINEL : cor;
}

/** Cor "travada": fundo desenhado como imagem, que o Gmail do iPhone não inverte no modo escuro. */
const fixo = (cor: string) => `linear-gradient(${cor},${cor})`;

// Blindagem dos TEXTOS no Gmail (só lá vale `u + .body`; os outros leitores ignoram).
// O Gmail do iPhone no modo escuro troca a cor de todo texto. Cada trecho de texto é embrulhado:
// - cinza puro: par "screen + difference", que desfaz a troca;
// - cor (rosa, lavanda, verde...): a cor vira um fundo-imagem (que o Gmail não troca) recortado pelo
//   formato das letras brancas. Assim o texto sai na cor combinada no claro e no escuro.
// Fundos e botões ficam FORA da mistura, para o degradê não inverter.
const VAZIOS = new Set(["br", "img", "hr", "meta", "input", "link", "col", "wbr", "source", "area", "base"]);
const corDoTag = (tag: string, attrs: string): string | null => {
  const st = attrs.match(/style="([^"]*)"/i)?.[1] ?? "";
  const m = st.match(/(?:^|[^-])color\s*:\s*(#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b)/i)
    ?? attrs.match(/\bcolor="(#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3})"/i);
  if (m) return m[1].toLowerCase();
  if (/^h[1-3]$/.test(tag)) return "#ffffff";
  if (tag === "a") return LINK;
  return null;
};

function blindarTextos(html: string, corBase: string, cores: Map<string, string>): string {
  const pilha: { tag: string; cor: string }[] = [];
  let cor = corBase;
  let pular = 0;
  return html.split(/(<!--[\s\S]*?-->|<[^>]+>)/).map((p) => {
    if (!p) return p;
    if (p.startsWith("<!--")) return p;
    if (p.startsWith("<")) {
      const fecha = p.match(/^<\/\s*([a-zA-Z0-9]+)/);
      if (fecha) {
        const t = fecha[1].toLowerCase();
        if (["style", "script", "title"].includes(t)) pular = Math.max(0, pular - 1);
        const i = pilha.map((x) => x.tag).lastIndexOf(t);
        if (i >= 0) { pilha.length = i; cor = pilha.length ? pilha[pilha.length - 1].cor : corBase; }
        return p;
      }
      const abre = p.match(/^<\s*([a-zA-Z0-9]+)([\s\S]*?)\/?>$/);
      if (!abre) return p;
      const t = abre[1].toLowerCase();
      if (["style", "script", "title"].includes(t)) pular++;
      if (VAZIOS.has(t) || p.endsWith("/>")) return p;
      cor = corDoTag(t, abre[2]) ?? cor;
      pilha.push({ tag: t, cor });
      return p;
    }
    if (pular || !/\S/.test(p) || /^(&nbsp;|\s)+$/.test(p)) return p;
    const c = rgb(cor);
    if (croma(c) < 0.03) return `<span class="gmail-blend-screen"><span class="gmail-blend-difference">${p}</span></span>`;
    if (!cores.has(cor)) cores.set(cor, `sm-c${cores.size}`);
    return `<span class="${cores.get(cor)}"><span class="sm-mult"><span class="gmail-blend-screen"><span class="gmail-blend-difference sm-br">${p}</span></span></span></span>`;
  }).join("");
}
const estiloGmail = (cores: Map<string, string>) =>
  `u + .body .gmail-blend-screen{background:#000;mix-blend-mode:screen}u + .body .gmail-blend-difference{background:#000;mix-blend-mode:difference}u + .body .sm-mult{mix-blend-mode:multiply}u + .body .sm-br{color:#ffffff}` +
  [...cores].map(([c, k]) => `u + .body .${k}{background-image:${fixo(c)};mix-blend-mode:screen}`).join("");

export function coresParaEscuro(html: string): string {
  const HEX = "#[0-9a-fA-F]{6}\\b|#[0-9a-fA-F]{3}\\b";
  return html
    // botão antigo ganha o degradê da marca
    .replace(new RegExp(`background(-color)?\\s*:\\s*(${CORES_BOTAO_ANTIGO.join("|")})\\b`, "gi"),
      `background:${COR_MARCA};background-image:${DEGRADE_MARCA}`)
    .replace(new RegExp(`(^|[^-])color\\s*:\\s*(${HEX})`, "g"), (_, a, c) => `${a}color:${textoEscuro(c)}`)
    // fundo também vira imagem (o Gmail do iPhone não inverte imagem); o degradê do botão fica intacto
    .replace(new RegExp(`background(-color)?\\s*:\\s*(${HEX})(?!\\s*;\\s*background-image)`, "g"), (_, b, c) => {
      const f = fundoEscuro(c);
      return `background${b ?? ""}:${f};background-image:${fixo(f)}`;
    })
    .replace(new RegExp(`bgcolor="(${HEX})"`, "gi"), (_, c) => `bgcolor="${fundoEscuro(c)}"`)
    .replace(new RegExp(`(border(-[a-z]+)?\\s*:[^;"]*?)(${HEX})`, "g"), (_, a, _b, c) => `${a}${luz(rgb(c)) > 0.75 ? BORDA : c}`)
    // links sem cor própria ficam no rosa da marca
    .replace(/<a\b([^>]*)>/gi, (tag, attrs: string) => {
      if (/style="([^"]*[^-])?color\s*:/i.test(attrs)) return tag;
      if (/style="/i.test(attrs)) return `<a${attrs.replace(/style="/i, `style="color:${LINK};text-decoration:none;`)}>`;
      return `<a${attrs} style="color:${LINK};text-decoration:none">`;
    });
}

export function emailMarca(conteudo: string, opts: { preheader?: string } = {}): string {
  if (conteudo.includes(MARCADOR)) return conteudo; // já embrulhado
  const cores = new Map<string, string>();
  const miolo = blindarTextos(coresParaEscuro(semDocumento(conteudo)), TEXTO, cores);
  const rodape = blindarTextos(`E-mail automático da plataforma SOBRE MÍDIA · <a href="https://sobremidias.com.br" style="color:${LINK};text-decoration:none">sobremidias.com.br</a><br>Se você não esperava esta mensagem, pode ignorá-la com segurança.`, "#7a7fa8", cores);
  const pre = opts.preheader
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${FUNDO}">${opts.preheader}</div>`
    : "";
  // Bordas desenhadas como fundo-imagem (o Gmail do iPhone não troca), em vez de "border".
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="only dark"><meta name="supported-color-schemes" content="dark"><title>SOBRE MÍDIA</title><style>:root{color-scheme:only dark}a{color:${LINK}}h1,h2,h3{color:#ffffff}${estiloGmail(cores)}</style></head>
<body class="body" style="margin:0;padding:0;background:${FUNDO};background-image:${fixo(FUNDO)}">${MARCADOR}${pre}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${FUNDO}" style="background:${FUNDO};background-image:${fixo(FUNDO)}"><tr><td align="center" style="padding:20px 10px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${BORDA}" style="max-width:602px;background:${BORDA};background-image:${fixo(BORDA)};border-radius:17px"><tr><td style="padding:1px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${CARTAO}" style="background:${CARTAO};background-image:${fixo(CARTAO)};border-radius:16px;overflow:hidden">
<tr><td style="padding:0;line-height:0"><img src="${CABECALHO_EMAIL}" width="600" alt="SOBRE MÍDIA" style="display:block;width:100%;max-width:600px;height:auto;border:0;border-radius:16px 16px 0 0"></td></tr>
<tr><td height="3" style="height:3px;line-height:3px;font-size:0;background:${COR_MARCA};background-image:${DEGRADE_MARCA}">&nbsp;</td></tr>
<tr><td style="padding:30px 30px 22px;font-family:${FONTE};font-size:15px;line-height:1.6;color:${TEXTO}">${miolo}</td></tr>
<tr><td height="1" style="height:1px;line-height:1px;font-size:0;background:${BORDA};background-image:${fixo(BORDA)}">&nbsp;</td></tr>
<tr><td style="padding:18px 30px 22px;font-family:${FONTE};font-size:12px;line-height:1.55;color:#7a7fa8">${rodape}</td></tr>
</table></td></tr></table></td></tr></table></body></html>`;
}

/** Botão no padrão da marca (para usar dentro do conteúdo). */
export function botaoMarca(texto: string, link: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0"><tr><td bgcolor="${COR_MARCA}" style="background:${COR_MARCA};background-image:${DEGRADE_MARCA};border-radius:10px"><a href="${link}" style="display:inline-block;padding:14px 26px;font-family:${FONTE};font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;letter-spacing:.3px">${texto}</a></td></tr></table>`;
}

/** Versão em texto do e-mail (o Resend manda junto com o HTML). */
export function textoSimples(html: string): string {
  return semDocumento(html)
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<div style="display:none[\s\S]*?<\/div>/i, "")
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (_, href, txt) => {
      const t = txt.replace(/<[^>]+>/g, "").trim();
      return t && t !== href ? `${t}: ${href}` : href;
    })
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|tr|h[1-6]|li|table)>/gi, "\n")
    .replace(/<\/t[dh]>/gi, "  ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .split("\n").map((l) => l.replace(/[ \t]+/g, " ").trim()).join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** HTML com a marca + texto simples, prontos para o corpo do Resend. */
export function corpoResend(html: string, preheader?: string): { html: string; text: string } {
  const final = emailMarca(html, { preheader });
  return { html: final, text: textoSimples(final) };
}
