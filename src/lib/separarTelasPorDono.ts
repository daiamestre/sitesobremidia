// F-396: na conta do dono, as telas ficam separadas por quem cadastrou.
// "Minhas telas" = criadas com o login do dono (inclui as cópias de teste);
// depois um grupo por cliente (gestor/anunciante) que criou as próprias telas.
// Só organiza o que o banco já deixou ver; a regra de acesso continua no banco (RLS).

export interface DonoDaTela { nome?: string | null; perfil?: string | null }

export interface SecaoDeTelas<T> {
  chave: string;
  titulo: string | null;
  subtitulo?: string;
  telas: T[];
}

export function separarTelasPorDono<T extends { user_id?: string | null }>(
  telas: T[],
  meuId: string | null | undefined,
  donos: Record<string, DonoDaTela> = {},
): SecaoDeTelas<T>[] {
  const minhas: T[] = [];
  const porCliente = new Map<string, T[]>();
  for (const t of telas) {
    const dono = t.user_id ?? '';
    if (!dono || dono === meuId) { minhas.push(t); continue; }
    const lista = porCliente.get(dono) ?? [];
    lista.push(t);
    porCliente.set(dono, lista);
  }
  if (porCliente.size === 0) return [{ chave: 'todas', titulo: null, telas: minhas }];

  const secoes: SecaoDeTelas<T>[] = [];
  if (minhas.length) {
    secoes.push({ chave: 'minhas', titulo: 'Minhas telas', subtitulo: 'Criadas com a sua conta de dono (inclui as de teste)', telas: minhas });
  }
  const clientes = [...porCliente.entries()].map(([id, lista]) => {
    const d = donos[id] ?? {};
    const nome = (d.nome || '').trim() || 'Cliente sem nome';
    const papel = d.perfil ? rotuloDoPerfil(d.perfil) : 'Cliente';
    return { id, nome, papel, lista };
  }).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  for (const c of clientes) {
    secoes.push({ chave: `cliente-${c.id}`, titulo: `Telas de ${c.nome}`, subtitulo: `${c.papel} · criadas na conta do cliente, só ele e você veem`, telas: c.lista });
  }
  return secoes;
}

export function rotuloDoPerfil(perfil: string): string {
  const p = perfil.toUpperCase();
  if (p === 'GESTOR') return 'Gestor de mídia';
  if (p === 'ANUNCIANTE' || p === 'CLIENTE') return 'Anunciante';
  if (p === 'REPRESENTANTE') return 'Representante';
  if (p === 'PARCEIRO') return 'Parceiro';
  if (p === 'OWNER' || p === 'ADMIN') return 'Equipe Sobre Mídia';
  return perfil;
}
