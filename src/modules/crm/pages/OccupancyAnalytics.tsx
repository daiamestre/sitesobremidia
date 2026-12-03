import { Tv } from 'lucide-react';
import PainelIndicadoresBI from '../components/bi/PainelIndicadoresBI';
import { indicadoresOcupacao } from '../services/biIndicadores.service';

/** BI de Ocupação: telas, telas exibindo e campanhas em vigor. Sem número fixo. */
export default function OccupancyAnalytics() {
  return (
    <PainelIndicadoresBI
      titulo="Analytics de Ocupação da Rede"
      subtitulo="Telas cadastradas, telas exibindo e campanhas em vigor, lidos do banco"
      Icone={Tv}
      corIcone="text-amber-400"
      carregar={indicadoresOcupacao}
    />
  );
}
