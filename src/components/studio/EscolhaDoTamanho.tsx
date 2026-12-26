import { Link } from 'react-router-dom';
import { ArrowLeft, Monitor, Smartphone } from 'lucide-react';
import type { FormatoDoc } from '@/lib/studio/documento';

/** F-467 (pedido do dono): a primeira tela do passo a passo só pergunta o tamanho; o resto é montado nele. */
const TAMANHOS = [
  { id: '9:16' as FormatoDoc, nome: '9x16 Em pé', onde: 'Stories, Reels, Totem', Icone: Smartphone, moldura: 'aspect-[9/16] h-40 sm:h-56' },
  { id: '16:9' as FormatoDoc, nome: 'TV Deitada 16x9', onde: 'Televisão na horizontal', Icone: Monitor, moldura: 'aspect-[16/9] w-52 sm:w-80' },
];

export function EscolhaDoTamanho({ titulo, voltar, atual, aoEscolher }: { titulo: string; voltar: string; atual: FormatoDoc; aoEscolher: (f: FormatoDoc) => void }) {
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4" data-testid="escolha-do-tamanho">
      <Link to={voltar} className="inline-flex h-11 items-center gap-2 text-sm font-semibold text-white/80 hover:text-white"><ArrowLeft className="h-4 w-4" />Voltar</Link>
      <div>
        <h1 className="text-2xl font-bold text-white">Qual é o tamanho do vídeo?</h1>
        <p className="mt-1 text-sm text-white/70">{titulo}: tudo será montado no tamanho que você escolher.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {TAMANHOS.map(({ id, nome, onde, Icone, moldura }) => (
          <button key={id} type="button" onClick={() => aoEscolher(id)} data-testid={`tamanho-${id === '16:9' ? 'deitado' : 'em-pe'}`}
            className={`flex flex-col items-center gap-4 rounded-2xl border-2 bg-white/5 p-5 text-center hover:border-[#5D1BFF] ${atual === id ? 'border-white/30' : 'border-white/10'}`}>
            <span className="flex h-44 items-center justify-center sm:h-60">
              <span className={`flex items-center justify-center rounded-xl border-2 border-white/40 bg-gradient-to-br from-[#5D1BFF] to-[#2A0A7A] ${moldura}`}><Icone className="h-10 w-10 text-white" /></span>
            </span>
            <span><span className="block text-lg font-bold text-white">{nome}</span><span className="block text-sm text-white/70">{onde}</span></span>
          </button>
        ))}
      </div>
    </div>
  );
}
