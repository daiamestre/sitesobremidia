import type { CampoDeTexto } from '@/lib/studio/video/textosDoVideo';

/** F-483 (pedido do dono): um campo para cada texto que o modelo de vídeo escolhido tem. Em branco = o texto do modelo. */
export default function TextosDoVideo({ campos, textos, aoMudar }: {
  campos: CampoDeTexto[];
  textos: Record<string, string>;
  aoMudar: (chave: string, valor: string) => void;
}) {
  if (!campos.length) return null;
  return (
    <div className="space-y-2 rounded-xl border border-white/10 bg-black/20 p-2.5" data-testid="textos-do-video">
      <p className="text-sm font-semibold text-white">Textos do vídeo</p>
      <p className="text-[11px] text-slate-400">Escreva o que quiser. Em branco, fica o texto do modelo. Texto grande quebra a linha e continua no centro.</p>
      {campos.map((c) => (
        <label key={c.chave} className="block text-sm text-slate-200">{c.rotulo}
          <input value={textos[c.chave] ?? ''} onChange={(e) => aoMudar(c.chave, e.target.value.slice(0, c.limite))} placeholder={c.padrao}
            data-testid={`texto-do-video-${c.chave}`}
            className="mt-1 h-12 w-full rounded-xl border border-white/10 bg-black/30 px-3 text-base text-white focus:border-[#B04DFF] focus:outline-none" />
        </label>
      ))}
    </div>
  );
}
