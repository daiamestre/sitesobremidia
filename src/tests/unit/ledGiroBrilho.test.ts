import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { lerPaineis, escreverPaineis, lerBrilho, escreverBrilho, brilhoNaHora, caixaDoPlayer } from '@/pages/LedPage';

describe('LED — rotação por painel e brilho por horário', () => {
  it('lê e escreve o giro (só 90/180/270 aparecem; giro inválido vira 0)', () => {
    const ps = lerPaineis('A@0,0,448,256,90;B@448,0,448,256,0;C@0,256,448,256,45;D@0,0,64,64,270');
    expect(ps).toEqual([
      { tela: 'A', x: 0, y: 0, w: 448, h: 256, r: 90 },
      { tela: 'B', x: 448, y: 0, w: 448, h: 256 },
      { tela: 'C', x: 0, y: 256, w: 448, h: 256 },
      { tela: 'D', x: 0, y: 0, w: 64, h: 64, r: 270 },
    ]);
    expect(escreverPaineis(ps)).toBe('A@0,0,448,256,90;B@448,0,448,256;C@0,256,448,256;D@0,0,64,64,270');
  });

  it('player deitado troca largura e altura e gira no centro', () => {
    expect(caixaDoPlayer({ tela: 'A', x: 0, y: 0, w: 448, h: 256, r: 90 })).toEqual({ width: 256, height: 448, transform: 'translate(-50%, -50%) rotate(90deg)' });
    expect(caixaDoPlayer({ tela: 'A', x: 0, y: 0, w: 448, h: 256, r: 180 })).toEqual({ width: 448, height: 256, transform: 'translate(-50%, -50%) rotate(180deg)' });
    expect(caixaDoPlayer({ tela: 'A', x: 0, y: 0, w: 448, h: 256 }).transform).toContain('rotate(0deg)');
  });

  it('brilho por horário, inclusive faixa que passa da meia-noite', () => {
    const fs1 = lerBrilho('06-18=100, 18-23=70,23-06=40,ruim,10-10=50,01-02=2');
    expect(fs1).toEqual([{ de: 6, ate: 18, pct: 100 }, { de: 18, ate: 23, pct: 70 }, { de: 23, ate: 6, pct: 40 }]);
    expect(escreverBrilho(fs1)).toBe('06-18=100,18-23=70,23-06=40');
    expect(brilhoNaHora(fs1, 12)).toBe(100);
    expect(brilhoNaHora(fs1, 18)).toBe(70);
    expect(brilhoNaHora(fs1, 23)).toBe(40);
    expect(brilhoNaHora(fs1, 3)).toBe(40);
    expect(brilhoNaHora(fs1, 6)).toBe(100);
    expect(brilhoNaHora([], 3)).toBe(100);
  });

  it('cadastro da tela tem o interruptor Telão de LED gravando telao_led', () => {
    const src = fs.readFileSync('src/components/screens/ScreenDialog.tsx', 'utf8');
    expect(src).toContain('Telão de LED');
    expect(src.match(/telao_led: telaoLed/g)?.length).toBe(2);
    expect(fs.readFileSync('supabase/migrations/20261386_telao_led.sql', 'utf8')).toMatch(/ADD COLUMN IF NOT EXISTS telao_led boolean NOT NULL DEFAULT false/);
  });
});
