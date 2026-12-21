// Capas do dia: os modelos que aparecem dentro das TVs dos posts diários.
// Regra do dono (20/12/2026): só fundos e logos 3D que ELE enviou. Nunca as logos feitas
// pelo sistema ("ofertas padaria", "ofertas farmácia", "ofertas açougue").
// ORDEM DO DONO (20/12/2026): as capas são SÓ os palcos e encartes que já existem no Studio, nunca layout desenhado aqui.
// Nome em cima do produto e balão de preço na lateral já vêm do sistema.
// Produtos: só recortes sem fundo do catálogo.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { chromium } from 'playwright';

const RECORTES = 'https://pub-560b3bffe687403695c61035c8c8f7a7.r2.dev/catalogo/recortes';
const MOTOR = 'public/studio/motor/capas-do-robo.js';

// chave: [nome, recorte, preço de exemplo]
export const PRODUTOS = {
  arroz: ["Arroz Camil 5kg", `${RECORTES}/cfeca14f55fb0c38.png`, '26,90'],
  feijao: ["Feijão Camil 1kg", `${RECORTES}/5360430757cacd79.png`, '7,49'],
  coca: ["Coca-Cola 2L", `${RECORTES}/0cdf10ada779710c.png`, '9,99'],
  oleo: ["Óleo Liza 900ml", `${RECORTES}/459c582b6ab04cc2.png`, '7,99'],
  cafe: ["Café Pilão 500g", `${RECORTES}/58af14e60cb00e9b.png`, '24,90'],
  acucar: ["Açúcar União 1kg", `${RECORTES}/c7de109d972283f3.png`, '4,79'],
  macarrao: ["Espaguete Renata 500g", `${RECORTES}/c7ccfdc672b8edde.png`, '4,49'],
  nescau: ["Nescau 400g", `${RECORTES}/f226a832d772f292.png`, '9,49'],
  leite: ["Leite Italac 1L", `${RECORTES}/53f5281bfd526eac.png`, '5,49'],
  requeijao: ["Requeijão Itambé 200g", `${RECORTES}/f2f12d0223405e80.png`, '7,99'],
  margarina: ["Margarina Qualy 500g", `${RECORTES}/25a947b1e4c6fd8a.png`, '8,99'],
  biscoito: ["Biscoito Maria 400g", `${RECORTES}/82bf2506d58ab820.png`, '5,99'],
  heineken: ["Cerveja Heineken", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fcovabra.vteximg.com.br%2Farquivos%2Fids%2F550472%2F61041.jpg&s=1&c=276,3,228,774", '6,49'],
  brahma: ["Cerveja Brahma", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fcovabra.vteximg.com.br%2Farquivos%2Fids%2F556430%2F88510.jpg&s=1&c=274,1,231,778", '3,99'],
  vinho: ["Vinho Casillero 750ml", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fsavegnagoio.vteximg.com.br%2Farquivos%2Fids%2F415387%2FVinhoChilenoCasilleroDDiabloCarn1.jpg&s=1&c=419,0,361,1200", '49,90'],
  whisky: ["Whisky Black & White", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fsavegnagoio.vteximg.com.br%2Farquivos%2Fids%2F388919%2FWhiskyBlackWhite1l1.jpg&s=1&c=414,0,372,1200", '79,90'],
  whisky2: ["Whisky Johnnie Walker Black", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fsavegnagoio.vteximg.com.br%2Farquivos%2Fids%2F388764%2FWhiskyJohnnieWalkerBlackLabel1l1.jpg&s=1&c=444,19,331,1134", '159,90'],
  fralda2: ["Fralda Babysec Premium", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fdrogariaspacheco.vteximg.com.br%2Farquivos%2Fids%2F1260003%2F3.png&s=1&c=40,161,911,705", '39,90'],
  vitc: ["Vitamina C Sundown", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fdrogariaspacheco.vteximg.com.br%2Farquivos%2Fids%2F1400225%2F72290---sundown-vitamina-c-pure-500mg-divina-100-tabletes-1.jpg.jpg&s=1&c=302,27,598,1144", '29,90'],
  solar2: ["Protetor Cenoura & Bronze", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fpaguemenos.vteximg.com.br%2Farquivos%2Fids%2F1057330%2Fprotetor-solar-cenoura-bronze-locao-ativos-da-cenoura-e-vitamina-fps30-200ml-principal.png&s=1&c=391,99,419,997", '34,90'],
  dental: ["Creme Dental Colgate Total", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fpaguemenos.vteximg.com.br%2Farquivos%2Fids%2F1237463%2F6ae105c03f323b7ce2eb3f04_1.jpg&s=1&c=194,509,1012,382", '8,99'],
  dental2: ["Creme Dental Sensodyne", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fdrogariaspacheco.vteximg.com.br%2Farquivos%2Fids%2F214989%2F222488.jpg&s=1&c=8,307,992,345", '16,90'],
  shampoo: ["Shampoo Fructis", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fdrogariaspacheco.vteximg.com.br%2Farquivos%2Fids%2F653547%2F429155---shampoo-fructis-reidratacao-72-horas-400ml.jpg&s=1&c=306,22,382,956", '17,90'],
  shampoo2: ["Shampoo Coala", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fdrogariaspacheco.vteximg.com.br%2Farquivos%2Fids%2F763660%2F770639---Shampoo-Coala-Beauty-Natural-Hidratante-300ml-1.jpg&s=1&c=370,23,258,953", '12,90'],
  perfume: ["Perfume Platinum", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fflora.com.br%2Fstorage%2F2019%2F12%2FPlatinum-frasco-caixa.png", '89,90'],
  perfume2: ["Perfume Luna Amore", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fflora.com.br%2Fstorage%2F2020%2F01%2FLuna-Amore-frasco-caixa.png", '99,90'],
  batom: ["Batom Maybelline Matte", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fpaguemenos.vteximg.com.br%2Farquivos%2Fids%2F1125661%2F0041554496918_1.png&s=1&c=299,45,403,910", '44,90'],
  batom2: ["Batom Vizzela", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fcdn.shopify.com%2Fs%2Ffiles%2F1%2F0744%2F9201%2F8941%2Ffiles%2FLipstick_Delicada_caixa_1378ff96-1830-4f4e-bac7-fbc68f1bf5c4.jpg&s=1&c=491,358,220,521", '32,90'],
  hidrat: ["Hidratante Flor de Ypê", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fmuffatosupermercados.vteximg.com.br%2Farquivos%2Fids%2F424705%2F7896098908211--1-.jpg&s=1&c=295,5,410,989", '14,90'],
  esmalte: ["Esmalte Risqué", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fpaguemenos.vteximg.com.br%2Farquivos%2Fids%2F786437%2F7891182030915_1.jpg&s=1&c=334,19,332,963", '5,99'],
  pedigree: ["Ração Marrobone", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fdrogariaspacheco.vteximg.com.br%2Farquivos%2Fids%2F752161%2F9046499---pedigree-marrobone.jpg&s=1", '89,90'],
  racao2: ["Ração Golden", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fdrogariasp.vteximg.com.br%2Farquivos%2Fids%2F2211619%2FRacao-Premier-Golden-Formula-Mini-Bits-para-Caes-Adultos-Frango-e-Arroz-15kg.png&s=1&c=216,13,569,980", '149,90'],
  whiskas: ["Ração Whiskas 1kg", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fcovabra.vteximg.com.br%2Farquivos%2Fids%2F561333%2F9300.jpg&s=1&c=159,3,461,775", '24,90'],
  whiskas2: ["Whiskas", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fsavegnagoio.vteximg.com.br%2Farquivos%2Fids%2F353491%2FAlimentoGatosCastradosWhiskasPeixe1.jpg&s=1&c=191,0,617,1000", '3,49'],
  picanha2: ["Picanha Masterboi Fatiada", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fwww.masterboi.com.br%2Fmedia%2Fuploads%2F2025%2F04%2Fpicanha-fatiada-.webp&c=102,28,298,456", '69,90'],
  linguica2: ["Linguiça Pif Paf", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fwww.pifpaf.com.br%2Fwp-content%2Fuploads%2F2024%2F11%2F00-043.841-LINGUICA-TIPO-CALABRESA-500G.png&c=213,28,766,1132", '21,90'],
  // hortifrúti
  banana: ["Banana Nanica", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fhortifrutibr.vteximg.com.br%2Farquivos%2Fids%2F166634%2FBanana-Nanica-Extra-Unidade.jpg&s=1&c=26,258,948,719", '5,99'],
  tomate: ["Tomate", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fmuffatosupermercados.vteximg.com.br%2Farquivos%2Fids%2F370722%2F4510-1.jpg&s=1&c=0,195,1000,637", '6,99'],
  batata: ["Batata", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fhortifrutibr.vteximg.com.br%2Farquivos%2Fids%2F173576%2FBatata-Inglesa-unidade.jpg.jpg&s=1", '4,99'],
  cebola: ["Cebola", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fhortifrutibr.vteximg.com.br%2Farquivos%2Fids%2F173518%2FCebola-Nacional-Unidade.jpg&s=1", '3,99'],
  cenoura: ["Cenoura", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fhortifrutibr.vteximg.com.br%2Farquivos%2Fids%2F173583%2FCenoura-unidade.jpg.jpg&s=1", '4,49'],
  laranja: ["Laranja Pera", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fhortifrutibr.vteximg.com.br%2Farquivos%2Fids%2F173617%2FLaranja-Pera-unidade.jpg.jpg&s=1", '3,99'],
  melancia: ["Melancia", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fsupernossoio.vteximg.com.br%2Farquivos%2Fids%2F1526614%2F112005_0.png&s=1", '2,49'],
  manga: ["Manga Palmer", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fmambodelivery.vteximg.com.br%2Farquivos%2Fids%2F224575%2F_--15-.jpg&s=1", '5,99'],
  macaverde: ["Maçã Verde", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fgiassi.vteximg.com.br%2Farquivos%2Fids%2F14793463%2FMaca-Verde-Importada-Kg.png&s=1", '9,99'],
  abacate: ["Abacate", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fgiassi.vteximg.com.br%2Farquivos%2Fids%2F14793355%2FAbacate-Kg.png&s=1", '7,99'],
  limao: ["Limão Taiti", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fgiassi.vteximg.com.br%2Farquivos%2Fids%2F14793808%2FLimao-Taiti-Kg.png&s=1&c=18,176,1164,846", '4,99'],
  abacaxi: ["Abacaxi Pérola", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fgiassi.vteximg.com.br%2Farquivos%2Fids%2F14793571%2FAbacaxi-Perola-Unidade.jpg&s=1&c=332,8,320,992", '6,99'],
  alface: ["Alface Crespa", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fsupernossoio.vteximg.com.br%2Farquivos%2Fids%2F1571312%2F214753_0.png&s=1&c=178,191,659,586", '2,99'],
  pimentao: ["Pimentão Vermelho", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fgiassi.vteximg.com.br%2Farquivos%2Fids%2F1167332%2FPimentao-Vermelho-Kg.png&s=1", '8,99'],
  beterraba: ["Beterraba", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fgiassi.vteximg.com.br%2Farquivos%2Fids%2F16291630%2FBeterraba-Kg.png&s=1&c=43,169,1114,862", '4,99'],
  repolho: ["Repolho Verde", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fsupernossoio.vteximg.com.br%2Farquivos%2Fids%2F175205%2FRepolho-Verde-500g.jpg&s=1", '3,49'],
  // açougue
  picanha: ['Picanha', '/studio/recortes/picanha.webp', '59,90'],
  costela: ['Costela Bovina', '/studio/recortes/costela.webp', '29,90'],
  alcatra: ['Alcatra', '/studio/recortes/alcatra.webp', '44,90'],
  linguica: ['Linguiça Toscana', '/studio/recortes/linguica.webp', '19,90'],
  frango: ['Frango', '/studio/recortes/frango.webp', '14,90'],
  patinho: ["Patinho", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fmambodelivery.vteximg.com.br%2Farquivos%2Fids%2F175549%2Fpatinho-bovino-resfriado-tradicional-em-bife-bandeja.jpg&s=1", '39,90'],
  bisteca: ["Bisteca Suína", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fsupernossoio.vteximg.com.br%2Farquivos%2Fids%2F489565%2F91019_0.png&s=1&c=118,58,746,882", '18,90'],
  passarinho: ["Frango a Passarinho", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fsavegnagoio.vteximg.com.br%2Farquivos%2Fids%2F443876%2FFrangoPassarinhoSadia1kg1.jpg&s=1", '15,90'],
  frangointeiro: ["Frango Inteiro", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fsavegnagoio.vteximg.com.br%2Farquivos%2Fids%2F496155%2FFRANGOSEARAKG1.jpg&s=1&c=204,41,592,916", '12,90'],
  linguicafrango: ["Linguiça de Frango", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fsavegnagoio.vteximg.com.br%2Farquivos%2Fids%2F491045%2FLINGUICADEFRANGOSEARA600G1.jpg&s=1", '17,90'],
  // suplementos, moda e eletrônicos (catálogo do sistema, 20/12/2026)
  whey: ["Whey Chocolate 900 g", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Flojamaxtitanium.vteximg.com.br%2Farquivos%2Fids%2F161966%2F100--Whey---Chocolate---Frente.png&s=1&c=322,33,771,1328", '119,90'],
  creatina300: ["Creatina 300 g", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fcdn.shopify.com%2Fs%2Ffiles%2F1%2F0920%2F1768%2F8874%2Ffiles%2FCARD_PRODUTO_ATLAS_CREATINA_300G_01_BG_BRANCO.jpg&s=1&c=142,90,722,817", '79,90'],
  pretreino: ["Pré-treino 150 g", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fcdn.shopify.com%2Fs%2Ffiles%2F1%2F0920%2F1768%2F8874%2Ffiles%2FCARD_PRODUTO_FULL_TILT_PINK_LEMONADE_01_BG_BRANCO.jpg&s=1&c=169,137,662,755", '89,90'],
  glutamina: ["Glutamina 300 g", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fvitafor.vteximg.com.br%2Farquivos%2Fids%2F610574%2FGM300-01.jpg&s=1&c=244,107,585,890", '99,90'],
  bcaa: ["BCAA 300 g", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fcdn.shopify.com%2Fs%2Ffiles%2F1%2F0740%2F9280%2F6312%2Ffiles%2F001921_bcaa-hydro-300g_c24362ea-be05-45bd-9761-9e13ed35663c.jpg&s=1&c=303,153,848,1012", '69,90'],
  hiper: ["Hipercalórico 3 kg", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fcdn.shopify.com%2Fs%2Ffiles%2F1%2F0742%2F9632%2F8446%2Ffiles%2Fcreamass-hipercalorico-integralmedica-3kg-3684304.png%3Fv%3D1771964655", '109,90'],
  massa: ["Hipercalórico Army 3 kg", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fcdn.shopify.com%2Fs%2Ffiles%2F1%2F0787%2F8397%2F1577%2Ffiles%2FDesign_sem_nome_-_2026-02-23T165746.178.png", '99,90'],
  blusa: ["Blusa Jeans", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fmalwee.vteximg.com.br%2Farquivos%2Fids%2F1302194%2F1000138398_AN68A_1.jpg&s=1&c=296,0,495,1350", '79,90'],
  tenisbranco: ["Tênis Branco", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fvulcabras.vteximg.com.br%2Farquivos%2Fids%2F384216%2F43206446_BCOVDM.jpg&s=1&c=0,333,1400,731", '299,90'],
  tenispreto: ["Tênis Preto", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fvulcabras.vteximg.com.br%2Farquivos%2Fids%2F328913%2F43758365_3-513-01.jpg&s=1&c=0,327,1400,753", '349,90'],
  tenisroxo: ["Tênis Feminino", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fvulcabras.vteximg.com.br%2Farquivos%2Fids%2F270868%2F43779235_2-033-01.jpg&s=1&c=0,225,1000,543", '199,90'],
  caixasom: ["Caixa de Som Torre", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Flojamultilaser.vteximg.com.br%2Farquivos%2Fids%2F1498731%2F14476_00.jpg&s=1&c=254,22,430,963", '899,90'],
  fone: ["Fone Bluetooth", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Flojamultilaser.vteximg.com.br%2Farquivos%2Fids%2F1558406%2F21715_00.jpg&s=1", '99,90'],
  carregador: ["Carregador USB", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Flojamultilaser.vteximg.com.br%2Farquivos%2Fids%2F1551743%2F15774_00.jpg&s=1&c=285,23,433,950", '29,90'],
  mouse: ["Mouse USB", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Flojamultilaser.vteximg.com.br%2Farquivos%2Fids%2F1511441%2F6219_00.jpg&s=1&c=239,0,509,991", '24,90'],
  airfryer: ["Air Fryer 6 L", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Flojamultilaser.vteximg.com.br%2Farquivos%2Fids%2F1551906%2F20906_10.jpg&s=1", '349,90'],
  barbeador: ["Barbeador Elétrico", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fdrogariaspacheco.vteximg.com.br%2Farquivos%2Fids%2F747046%2F722251---aparelho-barbeador-oneblade-philips-qp262010-2-pentes.jpg&s=1&c=374,26,251,952", '199,90'],
  bolo: ['Bolo', '/studio/recortes/bolo.webp', '24,90'],
  bolochocolate: ['Bolo de Chocolate', '/studio/recortes/bolo-chocolate.webp', '29,90'],
  pao: ['Pão', '/studio/recortes/pao.webp', '9,99'],
  panetone: ['Panetone', '/studio/recortes/panetone.webp', '19,90'],
};

// ORDEM DO DONO (20/12/2026): ênfase nos encartes de hortifrúti, mercado e açougue, que o sistema já tem. Os três aparecem todo dia.
export const ENFASE = ['hortifruti', 'mercado', 'acougue'];
export const SEGMENTOS = [
  { nome: 'donos de hortifrúti', studio: 'hortifruti', produtos: ['banana', 'tomate', 'batata', 'cebola', 'cenoura', 'laranja', 'melancia', 'manga', 'macaverde', 'abacate', 'limao', 'abacaxi', 'alface', 'pimentao', 'beterraba', 'repolho'] },
  { nome: 'donos de mercado', studio: 'mercado', produtos: ['arroz', 'feijao', 'coca', 'oleo', 'cafe', 'acucar', 'macarrao', 'nescau', 'leite', 'margarina', 'biscoito', 'requeijao'] },
  { nome: 'donos de açougue', studio: 'acougue', produtos: ['picanha', 'costela', 'alcatra', 'linguica', 'frango', 'patinho', 'bisteca', 'passarinho', 'frangointeiro', 'linguicafrango', 'picanha2', 'linguica2'] },
  { nome: 'donos de farmácia', studio: 'farmacia', produtos: ['vitc', 'solar2', 'dental', 'fralda2', 'shampoo', 'dental2', 'hidrat', 'shampoo2'] },
  { nome: 'donos de adega', studio: 'adega', produtos: ['vinho', 'heineken', 'whisky2', 'brahma', 'whisky', 'coca'] },
  { nome: 'donos de padaria', studio: 'padaria', produtos: ['pao', 'bolo', 'cafe', 'panetone', 'bolochocolate', 'leite', 'requeijao', 'margarina'] },
  { nome: 'donos de pet shop', studio: 'pet', produtos: ['racao2', 'pedigree', 'whiskas', 'whiskas2'] },
  { nome: 'donos de loja de beleza e perfumaria', studio: 'beleza', produtos: ['perfume', 'batom', 'esmalte', 'perfume2', 'hidrat', 'batom2', 'shampoo'] },
  { nome: 'donos de loja de suplementos', studio: 'suplementos', produtos: ['whey', 'creatina300', 'pretreino', 'glutamina', 'bcaa', 'hiper', 'massa'] },
  { nome: 'donos de loja de eletrônicos', studio: 'eletronicos', produtos: ['caixasom', 'fone', 'airfryer', 'carregador', 'mouse', 'barbeador'] },
  { nome: 'donos de loja de roupas e calçados', studio: 'moda', produtos: ['tenisbranco', 'blusa', 'tenispreto', 'tenisroxo'] },
  { nome: 'donos de qualquer comércio', studio: 'servicos', produtos: ['cafe', 'leite', 'nescau', 'margarina', 'coca', 'biscoito', 'macarrao', 'requeijao'] },
];
/** três dias seguidos nos segmentos de ênfase e o quarto dia passando pelos outros */
export function segmentoDoDia(dia) {
  const outros = SEGMENTOS.filter((s) => !ENFASE.includes(s.studio));
  return dia % 4 < 3 ? SEGMENTOS.find((s) => s.studio === ENFASE[dia % 4]) : outros[Math.floor(dia / 4) % outros.length];
}

// o assunto de cada dia: só 'palco' ou 'encarte', que são os modelos que o sistema tem
export const ASSUNTOS = [
  { tipo: 'encarte', texto: 'o mesmo encarte de ofertas em todos os tamanhos: TV, story, feed e folha para imprimir, sem precisar de designer' },
  { tipo: 'palco', texto: 'criar o vídeo de ofertas da TV em poucos toques, passo a passo' },
  { tipo: 'encarte', texto: 'montar o encarte de ofertas com vários produtos e preços em poucos toques' },
  { tipo: 'palco', texto: 'palco de ofertas: o produto entra no palco com a logo, o nome e o preço, para qualquer segmento' },
  { tipo: 'encarte', texto: 'encartes prontos para cada tipo de loja, como hortifrúti, mercado e açougue, é só trocar os produtos e os preços' },
  { tipo: 'palco', texto: 'a foto do produto entra sozinha, já sem fundo, é só escrever o nome' },
  { tipo: 'encarte', texto: 'trocar as ofertas da loja pelo celular e atualizar todas as TVs' },
  { tipo: 'palco', texto: 'o vídeo já sai com locutor e música' },
  { tipo: 'encarte', texto: 'o mesmo produto vira encarte e vídeo, tudo no mesmo sistema' },
];

const girar = (l, n) => l.map((_, i) => l[(i + n) % l.length]);

// ORDEM DO DONO (20/12/2026): os vídeos mostram TODAS as opções do sistema: todos os encartes, em todos os tamanhos, de todos os segmentos.
const TAMANHOS = ['a4', '16:9', '1:1', 'a4-h', '4:5', '9:16', 'a3'];
/** cada encarte em cada tamanho que ele tem; os tamanhos vão alternando */
const opcoes = (seg, modelos) => TAMANHOS.flatMap((formato) => modelos.filter((m) => m.formatos.includes(formato)).map((modelo) => ({ seg, modelo, formato })));
/**
 * As folhas de encarte do dia: duas de hortifrúti, mercado e açougue e três dos outros segmentos.
 * Cada dia anda na fila de opções; a fila dá a volta e nenhuma opção fica de fora.
 */
export function folhasDoDia(porSegmento, dia) {
  const filas = Object.entries(porSegmento).map(([seg, modelos]) => [seg, opcoes(seg, modelos)]).filter(([, l]) => l.length);
  const enfase = filas.filter(([seg]) => ENFASE.includes(seg)).flatMap(([, l], i) => {
    const metade = Math.ceil(l.length / 2);
    return [...new Set([0, metade].map((salto) => l[(dia + i * 3 + salto) % l.length]))];
  });
  const outras = filas.filter(([seg]) => !ENFASE.includes(seg)).map(([, l]) => l);
  const fila = Array.from({ length: Math.max(0, ...outras.map((l) => l.length)) }, (_, k) => outras.map((l) => l[k]).filter(Boolean)).flat();
  return [...enfase, ...[0, 1, 2].map((j) => fila[(dia * 3 + j) % fila.length]).filter(Boolean)];
}
const TIPOS = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.json': 'application/json', '.js': 'text/javascript' };
const ORIGEM = 'http://capas.local';
const QPS = 30;

const tentar = async (fn, vezes = 3) => { for (let i = 1; ; i++) { try { return await fn(); } catch (e) { if (i >= vezes) throw e; await new Promise((r) => setTimeout(r, 1500 * i)); } } };
async function baixarRecorte(url) {
  // recorte que já mora no site: vem da própria pasta public/
  if (url.startsWith('/')) return fs.existsSync(`public${url}`) ? `data:${TIPOS[path.extname(url)]};base64,${fs.readFileSync(`public${url}`).toString('base64')}` : null;
  try {
    return await tentar(async () => {
      const r = await fetch(url, { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return `data:${(r.headers.get('content-type') || 'image/png').split(';')[0]};base64,${Buffer.from(await r.arrayBuffer()).toString('base64')}`;
    });
  } catch (e) { console.warn('Recorte fora do ar:', url.slice(0, 90), e.message); return null; }
}

/** A pasta public/ servida para o motor do Studio, sem subir servidor (e sem sair da pasta). */
async function servirPasta(pg) {
  const raiz = path.resolve('public');
  await pg.route(`${ORIGEM}/**`, (rota) => {
    const nome = decodeURIComponent(new URL(rota.request().url()).pathname);
    if (nome === '/') return rota.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><title>capas</title>' });
    const f = path.join(raiz, nome);
    if (!f.startsWith(raiz) || !fs.existsSync(f)) { console.warn('Arquivo do Studio não existe:', nome); return rota.fulfill({ status: 404, body: '' }); }
    return rota.fulfill({ contentType: TIPOS[path.extname(f).toLowerCase()] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
}

/**
 * As capas do dia: PALCOS e ENCARTES que já existem no Studio para o segmento (nome em cima, balão na lateral, logo do dono).
 * Grava capa-N.mp4 (6 s, 720x1280) e capa-N.jpg (a capa completa) e devolve os caminhos sem extensão em `capas`.
 * Em `folhas` vão os encartes do dia (folhasDoDia), nos tamanhos de TV, rede social e impressão:
 * { base, razao (altura/largura), papel (tamanho de impressão), seg, formato, nome }.
 */
export async function criarCapas(seg, { DIA = 0, PASTA, tipo = 'palco', quantas = 8 }) {
  if (!fs.existsSync(MOTOR)) throw new Error(`Falta ${MOTOR}: rode node scripts/studio/gerar-motor-das-capas.mjs`);
  const recortes = new Map();
  const baixar = (chaves) => Promise.all([...new Set(chaves)].filter((k) => !recortes.has(k)).map(async (k) => { const d = await baixarRecorte(PRODUTOS[k][1]); if (d) recortes.set(k, d); }));
  await baixar(seg.produtos);
  const chaves = seg.produtos.filter((k) => recortes.has(k));
  if (!chaves.length) throw new Error('Nenhum recorte de produto abriu.');

  const montarProduto = (k) => ({ nome: PRODUTOS[k][0], preco: Number(PRODUTOS[k][2].replace(',', '.')), precoDe: null, unidade: null, imagem: { url: recortes.get(k), fonte: 'MARCA', recortada: true } });
  const nav = await chromium.launch(); const capas = []; const folhas = [];
  try {
    const pg = await nav.newPage(); pg.on('pageerror', (e) => console.warn('Motor das capas:', e.message));
    await servirPasta(pg); await pg.goto(`${ORIGEM}/`); await pg.addScriptTag({ path: MOTOR });
    const todos = await pg.evaluate((s) => window.CAPAS.modelos(s), seg.studio);
    // o segmento volta a cada 4 dias ou mais: a volta anda pelos palcos que ainda não apareceram
    const volta = Math.floor(DIA / 4); const encartes = girar(todos.filter((m) => m.tipo === 'encarte'), volta);
    const palcos = girar(todos.filter((m) => m.tipo === 'palco'), volta * quantas);
    if (!palcos.length) throw new Error(`O segmento ${seg.studio} não tem palco no Studio.`);
    const usados = { palco: 0, encarte: 0 };
    for (let n = 0; n < quantas; n++) {
      const t = tipo === 'encarte' && encartes.length && n % 3 !== 2 ? 'encarte' : 'palco'; // assunto de encarte: dois encartes, um palco
      const lista = t === 'encarte' ? encartes : palcos; const modelo = lista[usados[t]++ % lista.length];
      const produtos = girar(chaves, n * (t === 'palco' ? 2 : 1) + DIA).map(montarProduto);
      const { segundos } = await pg.evaluate(([s, id, p]) => window.CAPAS.montar(s, id, p), [seg.studio, modelo.id, produtos]);
      const base = path.join(PASTA, `capa-${n + 1}`);
      const bytes = async (tempo, pronto) => Buffer.from((await pg.evaluate(([a, b]) => window.CAPAS.quadro(a, b), [tempo, pronto])).split(',')[1], 'base64');
      fs.writeFileSync(`${base}.jpg`, await bytes(0, true));
      const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(QPS), '-i', '-', '-vf', 'format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-r', String(QPS), `${base}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
      const fim = new Promise((ok, erro) => { ff.on('error', erro); ff.stdin.on('error', erro); ff.on('close', (c) => (c ? erro(new Error(`ffmpeg saiu com ${c}`)) : ok())); });
      fim.catch(() => {});
      for (let q = 0; q < segundos * QPS; q++) if (!ff.stdin.write(await bytes(q / QPS, false))) await Promise.race([once(ff.stdin, 'drain'), fim]);
      ff.stdin.end(); await fim;
      console.log(`Capa ${n + 1}: ${modelo.nome} (${modelo.tipo})`);
      capas.push(path.resolve(base).replace(/\\/g, '/'));
    }
    const porSegmento = {};
    for (const s of SEGMENTOS.filter((x) => x.studio !== 'servicos')) porSegmento[s.studio] = (await pg.evaluate((x) => window.CAPAS.modelos(x), s.studio)).filter((m) => m.tipo === 'encarte');
    const doDia = folhasDoDia(porSegmento, DIA); const produtosDe = (id) => SEGMENTOS.find((s) => s.studio === id).produtos;
    await baixar(doDia.flatMap((o) => produtosDe(o.seg)));
    for (const [i, o] of doDia.entries()) {
      const meus = produtosDe(o.seg).filter((k) => recortes.has(k)); if (!meus.length) continue;
      const { largura, altura } = await pg.evaluate(([x, id, p, f]) => window.CAPAS.montar(x, id, p, f, 1000), [o.seg, o.modelo.id, girar(meus, DIA + i).map(montarProduto), o.formato]);
      const base = path.resolve(PASTA, `folha-${i + 1}-${o.seg}-${o.formato.replace(':', 'x')}`).replace(/\\/g, '/');
      fs.writeFileSync(`${base}.jpg`, Buffer.from((await pg.evaluate(() => window.CAPAS.quadro(0, true))).split(',')[1], 'base64'));
      folhas.push({ base, razao: altura / largura, papel: o.formato.startsWith('a'), seg: o.seg, formato: o.formato, nome: o.modelo.nome });
      console.log(`Folha ${o.seg} ${o.formato}: ${o.modelo.nome}`);
    }
  } finally { await nav.close(); }
  return { capas, folhas };
}
