import type { InsercoesDoAnunciante, TipoDeLocalDeExibicao } from '../types/portal.types';

/** 7.4 — tempo no ar em texto curto: "45 s", "12 min", "3 h 05 min". */
export function formatarTempoNoAr(segundos: number | null | undefined): string {
  const s = Math.max(0, Math.round(Number(segundos) || 0));
  if (s < 60) return `${s} s`;
  const min = Math.floor(s / 60);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  return `${h} h ${String(min % 60).padStart(2, '0')} min`;
}

const ROTULO: Record<TipoDeLocalDeExibicao, string> = { PARCEIRO: 'Ponto parceiro', PROPRIA: 'Tela própria', REDE: 'Tela da rede' };
const n = (v: number | null | undefined) => (Number(v) || 0).toLocaleString('pt-BR');
const dataBr = (iso: string) => {
  const [a, m, d] = iso.slice(0, 10).split('-');
  return d && m && a ? `${d}/${m}/${a}` : iso;
};

/** 7.4 — PDF do relatório de exibições (mesmos números da tela). */
export async function baixarRelatorioInsercoesPdf(dados: InsercoesDoAnunciante, nomeAnunciante?: string | null): Promise<void> {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF();
  doc.setFillColor(30, 41, 59);
  doc.rect(0, 0, 210, 40, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text('Relatório de exibições', 15, 17);
  doc.setFontSize(10);
  if (nomeAnunciante) doc.text(nomeAnunciante, 15, 25);
  doc.text(`Últimos ${dados.periodo_dias} dias · gerado em ${new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}`, 15, 32);

  autoTable(doc, {
    startY: 48,
    theme: 'grid',
    headStyles: { fillColor: [30, 41, 59] },
    head: [['Exibições', 'Tempo no ar', 'Telas', 'Locais', 'Hoje', 'Últimos 7 dias']],
    body: [[n(dados.total), formatarTempoNoAr(dados.segundos), n(dados.telas), n(dados.locais), n(dados.hoje), n(dados.ultimos_7_dias)]],
  });

  const proximo = () => ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 60) + 10;

  if (dados.por_anuncio.length) {
    autoTable(doc, {
      startY: proximo(), theme: 'striped', headStyles: { fillColor: [30, 41, 59] }, styles: { fontSize: 8 },
      head: [['Anúncio', 'Exibições', 'Tempo no ar', 'Telas']],
      body: dados.por_anuncio.map(a => [a.nome, n(a.total), formatarTempoNoAr(a.segundos), n(a.telas)]),
    });
  }
  if (dados.por_local.length) {
    autoTable(doc, {
      startY: proximo(), theme: 'striped', headStyles: { fillColor: [30, 41, 59] }, styles: { fontSize: 8 },
      head: [['Local', 'Tipo', 'Cidade', 'Exibições', 'Tempo no ar']],
      body: dados.por_local.map(l => [l.nome, ROTULO[l.tipo] ?? l.tipo, l.cidade ?? '', n(l.total), formatarTempoNoAr(l.segundos)]),
    });
  }
  if (dados.por_dia.length) {
    autoTable(doc, {
      startY: proximo(), theme: 'striped', headStyles: { fillColor: [30, 41, 59] }, styles: { fontSize: 8 },
      head: [['Data', 'Exibições', 'Tempo no ar', 'Anúncios']],
      body: [...dados.por_dia].reverse().map(d => [dataBr(d.data), n(d.quantidade), formatarTempoNoAr(d.segundos), d.midias.map(m => m.nome).join(', ')]),
    });
  }

  const base = (nomeAnunciante || 'anunciante').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w-]+/g, '_');
  doc.save(`exibicoes_${base}_${new Date().toISOString().slice(0, 10)}.pdf`);
}
