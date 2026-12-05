import { describe, it, expect } from 'vitest';
import { separarTelasPorDono } from '@/lib/separarTelasPorDono';

const DONO = 'dono-1';
const HOTEL = 'gestor-hotel';

describe('F-396 separar telas do dono e dos clientes', () => {
  it('sem tela de cliente, mostra uma lista só, sem título', () => {
    const s = separarTelasPorDono([{ user_id: DONO }, { user_id: DONO }], DONO);
    expect(s).toHaveLength(1);
    expect(s[0].titulo).toBeNull();
  });

  it('cópias de teste do dono ficam separadas das telas do gestor do hotel', () => {
    const telas = [
      { id: 'a', user_id: DONO }, { id: 'b', user_id: HOTEL },
      { id: 'c', user_id: HOTEL }, { id: 'd', user_id: HOTEL }, { id: 'e', user_id: null },
    ];
    const s = separarTelasPorDono(telas, DONO, { [HOTEL]: { nome: 'Hotel Maxsuel', perfil: 'GESTOR' } });
    expect(s.map((x) => x.chave)).toEqual(['minhas', `cliente-${HOTEL}`]);
    expect(s[0].telas.map((t) => t.id)).toEqual(['a', 'e']);
    expect(s[1].telas.map((t) => t.id)).toEqual(['b', 'c', 'd']);
    expect(s[1].titulo).toBe('Telas de Hotel Maxsuel');
    expect(s[1].subtitulo).toContain('Gestor de mídia');
  });

  it('cada cliente ganha o seu grupo, em ordem alfabética', () => {
    const s = separarTelasPorDono(
      [{ user_id: 'z' }, { user_id: 'a' }],
      DONO,
      { z: { nome: 'Zeca', perfil: 'ANUNCIANTE' }, a: { nome: 'Ana', perfil: 'GESTOR' } },
    );
    expect(s.map((x) => x.titulo)).toEqual(['Telas de Ana', 'Telas de Zeca']);
  });
});
