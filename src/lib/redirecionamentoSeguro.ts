// Blindagem (F-420): o ?redirect= do login só aceita caminho interno do próprio site ("/algo").
// Bloqueia "//site", "/\site", "/javascript:" e caracteres de controle, que levariam o usuário
// já logado para uma página falsa (falha de redirecionamento aberto do react-router, GHSA-wrjc-x8rr-h8h6).
export function redirecionamentoSeguro(valor: string | null | undefined): string | null {
  if (!valor) return null;
  const v = valor.trim();
  if (!v.startsWith('/')) return null;
  if (v.startsWith('//')) return null;
  if (v.includes('\\')) return null;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(v)) return null;
  if (/^\/+[a-z][a-z0-9+.-]*:/i.test(v)) return null;
  return v;
}
