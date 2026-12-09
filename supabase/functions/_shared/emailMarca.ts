// Moldura padrão SOBRE MÍDIA para todos os e-mails (cobrança, avisos, relatórios, cadastro).
// Layout em tabelas com estilos inline (funciona no Gmail, Outlook e celular), fundo claro,
// nome da marca escrito (sem imagem, ajuda a entrega) e versão em texto simples (ajuda contra spam).

const MARCADOR = "<!--sobremidia-marca-->";
export const COR_MARCA = "#4A3FE4";

function semDocumento(html: string): string {
  // Se vier um documento inteiro (<html><body>), usa só o miolo do <body>.
  const m = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  return (m ? m[1] : html).replace(/<\/?(html|head|body)[^>]*>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "");
}

export function emailMarca(conteudo: string, opts: { preheader?: string } = {}): string {
  if (conteudo.includes(MARCADOR)) return conteudo; // já embrulhado
  const miolo = semDocumento(conteudo);
  const pre = opts.preheader
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#f4f5fb">${opts.preheader}</div>`
    : "";
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>SOBRE MÍDIA</title></head>
<body style="margin:0;padding:0;background:#f4f5fb">${MARCADOR}${pre}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f4f5fb"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e4e6f0">
<tr><td style="background:${COR_MARCA};padding:18px 28px;font-family:Arial,Helvetica,sans-serif;font-size:20px;font-weight:bold;letter-spacing:2px;color:#ffffff">SOBRE MÍDIA</td></tr>
<tr><td style="padding:28px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#22223a">${miolo}</td></tr>
<tr><td style="padding:16px 28px;border-top:1px solid #eceef5;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#7a7d94">E-mail automático da plataforma SOBRE MÍDIA · <a href="https://sobremidias.com.br" style="color:#7a7d94">sobremidias.com.br</a><br>Se você não esperava esta mensagem, pode ignorá-la com segurança.</td></tr>
</table></td></tr></table></body></html>`;
}

/** Botão no padrão da marca (para usar dentro do conteúdo). */
export function botaoMarca(texto: string, link: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0"><tr><td style="background:${COR_MARCA};border-radius:8px"><a href="${link}" style="display:inline-block;padding:12px 22px;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none">${texto}</a></td></tr></table>`;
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
