// F-403: corpo das mensagens da Cloud API (puro, sem Deno: testado no vitest).

export type Botao = { id: string; titulo: string };
export type LinhaLista = { id: string; titulo: string; descricao?: string };
export type Saida =
  | { tipo: "texto"; texto: string }
  | { tipo: "botoes"; texto: string; botoes: Botao[] }
  | { tipo: "lista"; texto: string; botao: string; linhas: LinhaLista[] }
  | { tipo: "link"; texto: string; rotulo: string; url: string };

const corta = (t: string, n: number) => String(t ?? "").trim().slice(0, n);

/** Monta o corpo da Cloud API para uma saída (exportado para teste). */
export function corpoSaida(para: string, s: Saida): Record<string, unknown> {
  const base = { messaging_product: "whatsapp", recipient_type: "individual", to: para };
  if (s.tipo === "texto") return { ...base, type: "text", text: { body: corta(s.texto, 4096), preview_url: false } };
  if (s.tipo === "botoes") {
    return { ...base, type: "interactive", interactive: { type: "button", body: { text: corta(s.texto, 1024) },
      action: { buttons: s.botoes.slice(0, 3).map((b) => ({ type: "reply", reply: { id: corta(b.id, 256), title: corta(b.titulo, 20) } })) } } };
  }
  if (s.tipo === "lista") {
    return { ...base, type: "interactive", interactive: { type: "list", body: { text: corta(s.texto, 4096) },
      action: { button: corta(s.botao, 20), sections: [{ title: "Opções", rows: s.linhas.slice(0, 10).map((l) => ({
        id: corta(l.id, 200), title: corta(l.titulo, 24), ...(l.descricao ? { description: corta(l.descricao, 72) } : {}) })) }] } } };
  }
  return { ...base, type: "interactive", interactive: { type: "cta_url", body: { text: corta(s.texto, 1024) },
    action: { name: "cta_url", parameters: { display_text: corta(s.rotulo, 20), url: s.url } } } };
}
