// F-516/F-520 (pedido do dono): as perguntas do rascunho, ao sair da edição e ao criar outro vídeo
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';

const AMARELO = 'min-h-12 w-full rounded-xl bg-[#FFD400] px-4 py-3 text-sm font-black text-[#22004A]';
const BRANCO = 'min-h-12 w-full rounded-xl border border-white/20 px-4 py-3 text-sm font-bold text-white hover:bg-white/10';
const CAIXA = 'w-[calc(100vw-2rem)] max-w-sm rounded-2xl border-white/10 bg-[#0f0428] text-white';

export function JanelaDeSaida({ aberta, aoSalvar, aoSairSemSalvar, aoFicar }: { aberta: boolean; aoSalvar: () => void; aoSairSemSalvar: () => void; aoFicar: () => void }) {
  return (
    <Dialog open={aberta} onOpenChange={(a) => { if (!a) aoFicar(); }}>
      <DialogContent className={CAIXA}>
        <DialogTitle className="pr-6 text-lg font-black leading-snug">Se você sair, vai perder a edição que está fazendo.</DialogTitle>
        <DialogDescription className="text-sm text-slate-300">Quer salvar em rascunho?</DialogDescription>
        <div className="space-y-2">
          <button type="button" onClick={aoSalvar} className={AMARELO} data-testid="rascunho-salvar">Salvar em rascunho</button>
          <button type="button" onClick={aoSairSemSalvar} className={BRANCO} data-testid="rascunho-sair-sem-salvar">Sair sem salvar</button>
          <button type="button" onClick={aoFicar} className="min-h-11 w-full text-sm text-slate-300 hover:text-white" data-testid="rascunho-ficar">Ficar</button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function JanelaDeContinuar({ aberta, nome, tipo, aoContinuar, aoNovo, aoFechar }: { aberta: boolean; nome: string; tipo: 'video' | 'encarte'; aoContinuar: () => void; aoNovo: () => void; aoFechar: () => void }) {
  return (
    <Dialog open={aberta} onOpenChange={(a) => { if (!a) aoFechar(); }}>
      <DialogContent className={CAIXA}>
        <DialogTitle className="pr-6 text-lg font-black leading-snug">Você tem uma edição em rascunho</DialogTitle>
        <DialogDescription className="sr-only">Continuar a edição ou começar de novo</DialogDescription>
        <div className="space-y-2">
          <button type="button" onClick={aoContinuar} className={AMARELO} data-testid="rascunho-continuar">Continuar edição do modelo {nome}</button>
          <button type="button" onClick={aoNovo} className={BRANCO} data-testid="rascunho-novo">{tipo === 'encarte' ? 'Criar um novo encarte' : 'Criar um novo vídeo'}</button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
