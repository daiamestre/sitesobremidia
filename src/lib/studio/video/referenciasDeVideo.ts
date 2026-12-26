// GERADO por scripts/studio/juntar-referencias.mjs (não editar à mão): o que o motor de criação sabe de cada vídeo estudado.
import type { TipoDeAnimacao } from '../animacao';
import type { EstiloDeBalao } from '../palco';
import type { TrocaDeImpacto } from './modelosDeVideo';

export interface ReferenciaDeVideo {
  id: string; temas: string[]; segmentos: string[]; duracao: number; segundosPorCena: number; clarao: boolean;
  troca: TrocaDeImpacto; balao: EstiloDeBalao; entrada: TipoDeAnimacao; falta: string;
}
export const REFERENCIAS_DE_VIDEO: ReferenciaDeVideo[] = [
  {"id":"r03","temas":["natal"],"segmentos":["mercado"],"duracao":22,"segundosPorCena":2.8,"clarao":true,"troca":"natal","balao":"placa-vermelha","entrada":"martelo","falta":""},
  {"id":"r05","temas":["natal"],"segmentos":["eletronicos"],"duracao":40.1,"segundosPorCena":4.5,"clarao":true,"troca":"energia","balao":"placa-vermelha","entrada":"cair-do-ceu","falta":"cenas do Papai Noel feitas por IA paga"},
  {"id":"r07","temas":["fecha-mes"],"segmentos":["mercado"],"duracao":31.8,"segundosPorCena":4,"clarao":true,"troca":"fogo","balao":"placa-amarela","entrada":"martelo","falta":"portas de aço abrindo"},
  {"id":"r08","temas":["blackfriday"],"segmentos":["mercado"],"duracao":23.6,"segundosPorCena":4.7,"clarao":false,"troca":"explosao","balao":"placa-amarela","entrada":"chegar-gigante","falta":"passada diagonal vermelha"},
  {"id":"r18","temas":["ano-novo","natal"],"segmentos":["pet"],"duracao":68.3,"segundosPorCena":68.3,"clarao":true,"troca":"energia","balao":"placa-vermelha","entrada":"subir","falta":""},
  {"id":"r19","temas":["inauguracao"],"segmentos":["geral"],"duracao":41.2,"segundosPorCena":6.9,"clarao":false,"troca":"energia","balao":"placa-amarela","entrada":"cair-do-ceu","falta":"feixes de luz"},
  {"id":"r20","temas":["natal"],"segmentos":["moda"],"duracao":24.6,"segundosPorCena":3.5,"clarao":true,"troca":"natal","balao":"placa-amarela","entrada":"martelo","falta":"faixa de texto correndo"},
  {"id":"r21","temas":["natal"],"segmentos":["moveis"],"duracao":66,"segundosPorCena":9.4,"clarao":true,"troca":"natal","balao":"placa-vermelha","entrada":"martelo","falta":""},
  {"id":"r22","temas":["natal"],"segmentos":["mercado"],"duracao":36,"segundosPorCena":3.3,"clarao":true,"troca":"natal","balao":"oval-vermelho","entrada":"subir","falta":"pano vermelho passando"},
  {"id":"r24","temas":["natal"],"segmentos":["eletronicos"],"duracao":50,"segundosPorCena":5.6,"clarao":true,"troca":"natal","balao":"placa-vermelha","entrada":"chegar-gigante","falta":""},
  {"id":"r25","temas":["natal","fim-de-ano"],"segmentos":["mercado"],"duracao":31.5,"segundosPorCena":3.5,"clarao":true,"troca":"natal","balao":"placa-vermelha","entrada":"chegar-gigante","falta":""},
  {"id":"r26","temas":["blackfriday"],"segmentos":["eletronicos"],"duracao":65.8,"segundosPorCena":9.4,"clarao":true,"troca":"energia","balao":"oval-preto","entrada":"cair-do-ceu","falta":""},
  {"id":"r27","temas":["blackfriday"],"segmentos":["acougue"],"duracao":25.7,"segundosPorCena":3.7,"clarao":true,"troca":"cinema","balao":"placa-amarela","entrada":"cair-do-ceu","falta":"logo pendurada em correntes"},
  {"id":"r28","temas":["geral"],"segmentos":["mercado"],"duracao":29.6,"segundosPorCena":3.7,"clarao":true,"troca":"explosao","balao":"placa-vermelha","entrada":"chegar-gigante","falta":"emoji atravessando a tela"},
  {"id":"r29","temas":["blackfriday"],"segmentos":["geral"],"duracao":77.1,"segundosPorCena":7,"clarao":true,"troca":"cacos","balao":"placa-amarela","entrada":"chegar-gigante","falta":""},
  {"id":"r31","temas":["blackfriday"],"segmentos":["construcao"],"duracao":50.9,"segundosPorCena":5.7,"clarao":true,"troca":"fogo","balao":"placa-amarela","entrada":"martelo","falta":"preço \"de / por\""},
  {"id":"r32","temas":["blackfriday"],"segmentos":["geral"],"duracao":41.5,"segundosPorCena":8.3,"clarao":true,"troca":"energia","balao":"placa-amarela","entrada":"cair-do-ceu","falta":"estouro de gelo"},
  {"id":"r33","temas":["blackfriday"],"segmentos":["geral"],"duracao":34.3,"segundosPorCena":2.6,"clarao":true,"troca":"cinema","balao":"placa-amarela","entrada":"martelo","falta":""},
  {"id":"r34","temas":["inauguracao"],"segmentos":["mercado"],"duracao":26.5,"segundosPorCena":3.3,"clarao":true,"troca":"energia","balao":"placa-vermelha","entrada":"cair-do-ceu","falta":"imagem aérea da loja"},
  {"id":"r35","temas":["geral"],"segmentos":["hortifruti","mercado"],"duracao":32.4,"segundosPorCena":4.1,"clarao":true,"troca":"cacos","balao":"oval-preto","entrada":"martelo","falta":""},
  {"id":"r36","temas":["blackfriday"],"segmentos":["moveis"],"duracao":60.3,"segundosPorCena":5.5,"clarao":true,"troca":"energia","balao":"placa-vermelha","entrada":"cair-do-ceu","falta":"coluna de texto repetido"},
  {"id":"r37","temas":["geral"],"segmentos":["mercado","lanches"],"duracao":31.5,"segundosPorCena":3.5,"clarao":true,"troca":"explosao","balao":"placa-vermelha","entrada":"chegar-gigante","falta":"estouro de tinta"},
  {"id":"r38","temas":["fecha-mes"],"segmentos":["mercado"],"duracao":44.6,"segundosPorCena":3.7,"clarao":true,"troca":"cacos","balao":"oval-preto","entrada":"martelo","falta":""},
];
