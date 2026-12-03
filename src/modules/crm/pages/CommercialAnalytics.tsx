import { Users } from 'lucide-react';
import PainelIndicadoresBI from '../components/bi/PainelIndicadoresBI';
import { indicadoresComerciais } from '../services/biIndicadores.service';

/** BI Comercial: clientes, contratos ativos e ticket médio real. Sem número fixo. */
export default function CommercialAnalytics() {
  return (
    <PainelIndicadoresBI
      titulo="Analytics Comercial"
      subtitulo="Clientes, contratos ativos e ticket médio, lidos do banco"
      Icone={Users}
      corIcone="text-purple-400"
      carregar={indicadoresComerciais}
    />
  );
}
