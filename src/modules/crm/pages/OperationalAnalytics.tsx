import { Activity } from 'lucide-react';
import PainelIndicadoresBI from '../components/bi/PainelIndicadoresBI';
import { indicadoresOperacionais } from '../services/biIndicadores.service';

/** BI Operacional: exibições reais (playback_logs) e players (players). Sem número fixo. */
export default function OperationalAnalytics() {
  return (
    <PainelIndicadoresBI
      titulo="Analytics Operacional"
      subtitulo="Proof-of-play e status dos players, lidos do banco"
      Icone={Activity}
      corIcone="text-blue-400"
      carregar={indicadoresOperacionais}
    />
  );
}
