/**
 * F-471 (pedido do dono, 26/12/2026): "Explorar modelos" e "Editor de vídeo" levam ao MESMO caminho: a pessoa escolhe
 * o que quer criar (encarte ou promoção), depois o tamanho (em pé ou TV deitada) e segue o passo a passo.
 */
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Clapperboard, FileText } from 'lucide-react';
import { CapaDosEncartes } from '@/components/studio/EncartesDoStudio';
import { CapaDaPastaPalco } from '@/components/studio/PalcoDeOfertas';
import { Subpasta } from '@/components/studio/PastaDeOfertas';
import { EscolhaDoTamanho } from '@/components/studio/EscolhaDoTamanho';
import { infoDaPasta, nomeDoSegmentoDeOfertas, SEGMENTOS_COM_OFERTAS } from '@/lib/studio/pastasDoSegmento';
import type { SegmentoDoStudio } from '@/lib/studio/palco';

export default function CriarPage() {
  const navegar = useNavigate();
  const [params] = useSearchParams();
  const [segmento, setSegmento] = useState<SegmentoDoStudio>(() => {
    const pedido = params.get('segmento') as SegmentoDoStudio | null;
    return pedido && SEGMENTOS_COM_OFERTAS.includes(pedido) ? pedido : 'mercado';
  });
  const nome = nomeDoSegmentoDeOfertas(segmento);
  const info = infoDaPasta(segmento);

  if (params.get('tipo') === 'encarte') {
    return (
      <EscolhaDoTamanho titulo={`Encarte ${nome}`} voltar={`/studio/criar?segmento=${segmento}`} atual="9:16"
        aoEscolher={(f) => navegar(`/studio/pasta/${info.pastaEncartes}?tamanho=${f === '16:9' ? 'deitado' : 'em-pe'}`)} />
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5 p-4" data-testid="studio-criar">
      <Link to="/studio" className="inline-flex h-11 items-center gap-2 text-sm font-semibold text-white/80 hover:text-white"><ArrowLeft className="h-4 w-4" />Voltar</Link>
      <div>
        <h1 className="text-2xl font-bold text-white">O que você quer criar?</h1>
        <p className="mt-1 text-sm text-white/70">Escolha o seu segmento e o modelo. Em seguida você escolhe o tamanho e segue o passo a passo.</p>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap" role="group" aria-label="Segmento">
        {SEGMENTOS_COM_OFERTAS.map((s) => (
          <button key={s} type="button" onClick={() => setSegmento(s)} aria-pressed={s === segmento}
            className={`h-10 shrink-0 rounded-full border px-4 text-sm font-semibold ${s === segmento ? 'border-[#FFD400] bg-[#FFD400] text-[#22004A]' : 'border-white/20 text-white hover:border-white/50'}`}>
            {nomeDoSegmentoDeOfertas(s)}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
        <Subpasta key={`e-${segmento}`} para={`/studio/criar?tipo=encarte&segmento=${segmento}`} titulo="Encarte" texto="Vários produtos com preço na mesma arte."
          selo={<><FileText className="h-3 w-3" />Encarte</>} capa={<CapaDosEncartes segmento={segmento} />} testid="criar-encarte" />
        <Subpasta key={`p-${segmento}`} para={`/studio/pasta/${info.pastaPalco}`} titulo="Promoção em vídeo" texto="Produtos passando, com preço, logo e efeitos."
          selo={<><Clapperboard className="h-3 w-3" />Vídeo</>} capa={<CapaDaPastaPalco segmento={segmento} atraso={1500} />} testid="criar-promocao" />
      </div>
    </div>
  );
}
