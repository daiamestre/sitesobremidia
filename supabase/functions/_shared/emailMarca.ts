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
/** Texto blindado: no Gmail, a mistura de cores desfaz a inversão e mantém o texto claro. */
const blindado = (html: string) => `<div class="gmail-blend-screen"><div class="gmail-blend-difference">${html}</div></div>`;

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
      if (/style="/i.test(attrs)) return `<a${attrs.replace(/style="/i, `style="color:${LINK};`)}>`;
      return `<a${attrs} style="color:${LINK}">`;
    });
}

export function emailMarca(conteudo: string, opts: { preheader?: string } = {}): string {
  if (conteudo.includes(MARCADOR)) return conteudo; // já embrulhado
  const miolo = coresParaEscuro(semDocumento(conteudo));
  const pre = opts.preheader
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${FUNDO}">${opts.preheader}</div>`
    : "";
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="only dark"><meta name="supported-color-schemes" content="dark"><title>SOBRE MÍDIA</title><style>:root{color-scheme:only dark}a{color:${LINK}}h1,h2,h3{color:#ffffff}u + .body .gmail-blend-screen{background:#000;mix-blend-mode:screen}u + .body .gmail-blend-difference{background:#000;mix-blend-mode:difference}</style></head>
<body class="body" style="margin:0;padding:0;background:${FUNDO};background-image:${fixo(FUNDO)}">${MARCADOR}${pre}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${FUNDO}" style="background:${FUNDO};background-image:${fixo(FUNDO)}"><tr><td align="center" style="padding:20px 10px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${CARTAO}" style="max-width:600px;background:${CARTAO};background-image:${fixo(CARTAO)};border-radius:16px;overflow:hidden;border:1px solid ${BORDA}">
<tr><td style="padding:0;line-height:0"><img src="${CABECALHO_EMAIL}" width="600" alt="SOBRE MÍDIA" style="display:block;width:100%;max-width:600px;height:auto;border:0"></td></tr>
<tr><td height="3" style="height:3px;line-height:3px;font-size:0;background:${COR_MARCA};background-image:${DEGRADE_MARCA}">&nbsp;</td></tr>
<tr><td style="padding:30px 30px 22px;font-family:${FONTE};font-size:15px;line-height:1.6;color:${TEXTO}">${blindado(miolo)}</td></tr>
<tr><td style="padding:18px 30px 22px;border-top:1px solid ${BORDA};font-family:${FONTE};font-size:12px;line-height:1.55;color:#7a7fa8">${blindado(`E-mail automático da plataforma SOBRE MÍDIA · <a href="https://sobremidias.com.br" style="color:${LINK};text-decoration:none">sobremidias.com.br</a><br>Se você não esperava esta mensagem, pode ignorá-la com segurança.`)}</td></tr>
</table></td></tr></table></body></html>`;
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
