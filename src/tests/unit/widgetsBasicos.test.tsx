import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const invoke = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke: (...a: unknown[]) => invoke(...a) }, rpc: async () => ({ data: null, error: { message: 'offline' } }) } }));
const buscarClima = vi.fn();
vi.mock('@/lib/weatherData', async () => ({ ...(await vi.importActual<object>('@/lib/weatherData')), buscarClima: (...a: unknown[]) => buscarClima(...a), nomeDoLocal: async () => 'Cidade Teste' }));

import { render, screen, act } from '@testing-library/react';
import { WeatherFuturista } from '@/components/player/WeatherFuturista';
import { ClockFuturista } from '@/components/player/ClockFuturista';
import { RssWidget } from '@/components/player/RssWidget';

const CLIMA = { temp: 25, sensacao: 26, max: 30, min: 18, code: 0, isDay: true, dias: [] };
const estado = () => screen.getByTestId('weather-futurista').getAttribute('data-estado');
const esvaziar = async () => { await act(async () => { await Promise.resolve(); await Promise.resolve(); }); };

describe('Widgets básicos (polidos)', () => {
  beforeEach(() => { vi.useFakeTimers(); buscarClima.mockReset(); invoke.mockReset(); });
  afterEach(() => { vi.useRealTimers(); });

  it('clima: com dados fica READY e mostra a temperatura', async () => {
    buscarClima.mockResolvedValue(CLIMA);
    render(<WeatherFuturista latitude={-10} longitude={-40} />);
    await esvaziar();
    expect(estado()).toBe('READY');
    expect(screen.getByText('25°C')).toBeTruthy();
    expect(screen.getByText('CIDADE TESTE')).toBeTruthy();
  });

  it('clima: sem dados fica UNAVAILABLE e tenta de novo em 5 min', async () => {
    buscarClima.mockResolvedValue(null);
    render(<WeatherFuturista />);
    await esvaziar();
    expect(estado()).toBe('UNAVAILABLE');
    buscarClima.mockResolvedValue(CLIMA);
    await act(async () => { vi.advanceTimersByTime(5 * 60_000); });
    await esvaziar();
    expect(estado()).toBe('READY');
    expect(buscarClima).toHaveBeenCalledTimes(2);
  });

  it('clima: depois de ter dados, uma falha mantém o último clima na tela', async () => {
    buscarClima.mockResolvedValue(CLIMA);
    render(<WeatherFuturista />);
    await esvaziar();
    buscarClima.mockRejectedValue(new Error('rede'));
    await act(async () => { vi.advanceTimersByTime(30 * 60_000); });
    await esvaziar();
    expect(buscarClima).toHaveBeenCalledTimes(2);
    expect(estado()).toBe('READY');
    expect(screen.getByText('25°C')).toBeTruthy();
  });

  it('relógio: mostra a hora', () => {
    vi.setSystemTime(new Date('2026-12-03T15:04:00Z')); // 12:04 em Brasília
    const { container } = render(<ClockFuturista />);
    expect(container.textContent).toMatch(/12\s*:\s*04/);
  });

  it('RSS: sem endereço não busca nada', async () => {
    render(<RssWidget feedUrl="" />);
    await act(async () => { vi.advanceTimersByTime(1000); });
    expect(invoke).not.toHaveBeenCalled();
    expect(screen.getByTestId('sports-news-vazio').textContent).toMatch(/Informe a URL/);
  });

  it('RSS: relê o feed em 30 min e, se falhar, mantém as notícias', async () => {
    invoke.mockResolvedValue({ data: { items: [{ title: 'Manchete A', description: '', imageUrl: 'https://exemplo.com/a.jpg' }] }, error: null });
    render(<RssWidget feedUrl="https://exemplo.com/rss" />);
    await act(async () => { vi.advanceTimersByTime(400); });
    await esvaziar();
    expect(screen.getAllByText(/Manchete A/).length).toBeGreaterThan(0);
    invoke.mockResolvedValue({ data: null, error: { message: 'fora' } });
    await act(async () => { vi.advanceTimersByTime(30 * 60_000); });
    await esvaziar();
    expect(invoke).toHaveBeenCalledTimes(2);
    expect(screen.getAllByText(/Manchete A/).length).toBeGreaterThan(0);
  });
});
