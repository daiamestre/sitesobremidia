var __SMENV__={};
var SM = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/lib/studio/motor-navegador.ts
  var motor_navegador_exports = {};
  __export(motor_navegador_exports, {
    FUNDOS_DO_PALCO: () => FUNDOS_DO_PALCO,
    LOGOS_OFICIAIS: () => LOGOS_OFICIAIS,
    SONS: () => SONS,
    TAMANHO_DOC: () => TAMANHO_DOC,
    desenharDocumento: () => desenharDocumento,
    duracaoDoVideo: () => duracaoDoVideo,
    estadoNoTempo: () => estadoNoTempo,
    fundoDaImagem: () => fundoDaImagem,
    fundoDoPalcoPorId: () => fundoDoPalcoPorId,
    fundosDoSegmento: () => fundosDoSegmento,
    logoAtualizada: () => logoAtualizada,
    palcoDoProduto: () => palcoDoProduto,
    prepararDocumento: () => prepararDocumento,
    projetoDoCarrossel: () => projetoDoCarrossel,
    vinhetaDoPalco: () => vinhetaDoPalco
  });

  // src/lib/studio/fontes.ts
  var R = "'Arial Black',Impact,sans-serif";
  var FONTES_STUDIO = [
    { id: "anton", nome: "Anton", familia: `'Anton',${R}`, pesos: [400], google: "Anton", fator: 0.47 },
    { id: "bebas", nome: "Bebas Neue", familia: `'Bebas Neue',${R}`, pesos: [400], google: "Bebas+Neue", fator: 0.4 },
    { id: "oswald", nome: "Oswald", familia: `'Oswald',${R}`, pesos: [500, 700], google: "Oswald:wght@500;700", fator: 0.5 },
    { id: "archivo-black", nome: "Archivo Black", familia: `'Archivo Black',${R}`, pesos: [400], google: "Archivo+Black", fator: 0.72 },
    { id: "montserrat", nome: "Montserrat", familia: `'Montserrat',${R}`, pesos: [500, 700, 800, 900], google: "Montserrat:ital,wght@0,500;0,700;0,800;0,900;1,900", fator: 0.72 },
    { id: "poppins", nome: "Poppins", familia: `'Poppins',${R}`, pesos: [500, 600, 700, 800, 900], google: "Poppins:ital,wght@0,500;0,600;0,700;0,800;0,900;1,800", fator: 0.68 },
    { id: "fira-condensed", nome: "Fira Sans Condensed", familia: `'Fira Sans Condensed',${R}`, pesos: [600, 800, 900], google: "Fira+Sans+Condensed:wght@600;800;900", fator: 0.5 },
    { id: "roboto-condensed", nome: "Roboto Condensed", familia: `'Roboto Condensed',${R}`, pesos: [500, 700, 800], google: "Roboto+Condensed:wght@500;700;800", fator: 0.5 },
    { id: "russo", nome: "Russo One", familia: `'Russo One',${R}`, pesos: [400], google: "Russo+One", fator: 0.66 },
    { id: "bungee", nome: "Bungee", familia: `'Bungee',${R}`, pesos: [400], google: "Bungee", fator: 0.78 },
    { id: "playfair", nome: "Playfair Display", familia: `'Playfair Display',Georgia,serif`, pesos: [700, 900], google: "Playfair+Display:ital,wght@0,700;0,900;1,700", fator: 0.6 },
    { id: "righteous", nome: "Righteous", familia: `'Righteous',${R}`, pesos: [400], google: "Righteous", fator: 0.6 },
    { id: "baloo", nome: "Baloo 2", familia: `'Baloo 2',${R}`, pesos: [600, 800], google: "Baloo+2:wght@600;800", fator: 0.6 },
    { id: "lobster", nome: "Lobster", familia: `'Lobster',cursive`, pesos: [400], google: "Lobster", fator: 0.5 },
    { id: "pacifico", nome: "Pacifico", familia: `'Pacifico',cursive`, pesos: [400], google: "Pacifico", fator: 0.62 }
  ];
  var fonteDoStudio = (id) => FONTES_STUDIO.find((f) => f.id === id) ?? FONTES_STUDIO[0];
  function pesoDaFonte(id, peso) {
    const f = fonteDoStudio(id);
    const alvo = peso ?? Math.max(...f.pesos);
    return f.pesos.reduce((a, b2) => Math.abs(b2 - alvo) < Math.abs(a - alvo) ? b2 : a, f.pesos[0]);
  }
  var fonteCanvas = (id, tamanho, peso, italico = false) => `${italico ? "italic " : ""}${pesoDaFonte(id, peso)} ${Math.max(1, Math.round(tamanho))}px ${fonteDoStudio(id).familia}`;
  var pedidas = /* @__PURE__ */ new Map();
  function carregarFonteStudio(id) {
    if (typeof document === "undefined") return Promise.resolve();
    const f = fonteDoStudio(id);
    let p = pedidas.get(f.id);
    if (!p) {
      const href = `https://fonts.googleapis.com/css2?family=${f.google}&display=swap`;
      let l = document.querySelector(`link[href="${href}"]`);
      let folha = Promise.resolve();
      if (!l || !l.sheet) {
        if (!l) {
          l = document.createElement("link");
          l.rel = "stylesheet";
          l.href = href;
          document.head.appendChild(l);
        }
        const el = l;
        folha = new Promise((ok) => {
          el.addEventListener("load", () => ok());
          el.addEventListener("error", () => ok());
          setTimeout(ok, 5e3);
        });
      }
      p = folha.then(() => Promise.all(f.pesos.map((w) => document.fonts?.load(`${w} 40px ${f.familia}`).catch(() => []) ?? Promise.resolve([])))).then(() => void 0);
      pedidas.set(f.id, p);
    }
    return p;
  }

  // src/lib/studio/balao.ts
  function arranjoDoBalao(c, medir) {
    const formato = c.formato ?? "circulo";
    const r = Math.min(c.w, c.h) / 2;
    const estrela2 = formato === "estrela";
    const larguraUtil = formato === "circulo" ? 2 * r * 0.8 : c.w * (estrela2 ? 0.58 : formato === "oval" ? 0.74 : 0.86);
    const alturaUtil = c.h * (formato === "circulo" ? 0.8 : estrela2 ? 0.66 : formato === "oval" ? 0.72 : 0.84);
    const tTopo = formato === "circulo" ? r * (c.classico ? 0.2 : 0.17) : c.h * (estrela2 ? 0.13 : 0.16);
    const tBase = formato === "circulo" ? r * (c.classico ? 0.2 : 0.16) : c.h * 0.14;
    const folga = formato === "circulo" ? r * 0.085 : c.h * 0.035;
    const extra = (c.topo ? tTopo + folga : 0) + (c.base ? tBase + folga : 0);
    let tv = formato === "circulo" ? r * 0.95 : c.h * (estrela2 ? 0.4 : formato === "oval" ? 0.66 : 0.78);
    const medidas = () => {
      const tMoeda = tv * 0.32, tSufixo = tv * 0.44, vao = tv * 0.06, vaoSuf = tv * 0.02;
      const moeda3 = c.moeda ? medir(c.moeda, tMoeda, "valor") : null;
      const valor2 = medir(c.valor, tv, "valor");
      const sufixo2 = c.sufixo ? medir(c.sufixo, tSufixo, "valor") : null;
      const wm = moeda3 ? moeda3.largura + vao : 0, ws = sufixo2 ? sufixo2.largura + vaoSuf : 0;
      return { tMoeda, tSufixo, moeda: moeda3, valor: valor2, sufixo: sufixo2, wm, ws, total: wm + valor2.largura + ws, alto: valor2.sobe + valor2.desce };
    };
    let m = medidas();
    while ((m.total > larguraUtil || m.alto + extra > alturaUtil) && tv > r * 0.2) {
      tv *= 0.95;
      m = medidas();
    }
    const desloc = ((c.topo ? tTopo + folga : 0) - (c.base ? tBase + folga : 0)) / 2;
    const topoValor = -m.alto / 2 + desloc;
    const linhaBase = topoValor + m.valor.sobe;
    let x = -m.total / 2;
    const inicio = x;
    const moeda2 = m.moeda ? { texto: c.moeda, tamanho: m.tMoeda, x, y: topoValor + m.alto * 0.22 + m.moeda.sobe, w: m.moeda.largura } : null;
    x += m.wm;
    const valor = { texto: c.valor, tamanho: tv, x, y: linhaBase, w: m.valor.largura };
    x += m.valor.largura + (m.sufixo ? tv * 0.02 : 0);
    const sufixo = m.sufixo ? { texto: c.sufixo, tamanho: m.tSufixo, x, y: topoValor + m.sufixo.sobe, w: m.sufixo.largura } : null;
    const fim = sufixo ? x + sufixo.w : x;
    const linha = (texto2, tamanho, centro) => {
      const t2 = medir(texto2, tamanho, "detalhe");
      return { texto: texto2, tamanho, x: -t2.largura / 2, y: centro + (t2.sobe - t2.desce) / 2, w: t2.largura };
    };
    return {
      moeda: moeda2,
      valor,
      sufixo,
      topo: c.topo ? linha(c.topo, tTopo, topoValor - folga - tTopo / 2) : null,
      base: c.base ? linha(c.base, tBase, topoValor + m.alto + folga + tBase / 2) : null,
      centroDoConjunto: (inicio + fim) / 2
    };
  }

  // src/lib/studio/documento.ts
  var TAMANHO_DOC = {
    "16:9": { w: 1920, h: 1080 },
    "9:16": { w: 1080, h: 1920 },
    "1:1": { w: 1080, h: 1080 },
    "4:5": { w: 1080, h: 1350 },
    a4: { w: 1240, h: 1754 },
    "a4-h": { w: 1754, h: 1240 },
    a3: { w: 1754, h: 2480 }
  };
  var ctxMedida;
  function contexto() {
    if (ctxMedida === void 0) {
      try {
        ctxMedida = typeof document !== "undefined" ? document.createElement("canvas").getContext("2d") : null;
      } catch {
        ctxMedida = null;
      }
    }
    return ctxMedida;
  }
  function larguraDoTexto(t2, fonte, tamanho, peso, italico = false, espacamento = 0) {
    const ctx = contexto();
    if (ctx) {
      ctx.font = fonteCanvas(fonte, tamanho, peso, italico);
      return ctx.measureText(t2).width + espacamento * tamanho * Math.max(0, t2.length - 1);
    }
    return t2.length * tamanho * (fonteDoStudio(fonte).fator + espacamento);
  }
  function linhasDoTexto(c) {
    const largura = Math.max(10, c.w - 2 * (c.fundo?.margem ?? 0));
    const texto2 = c.maiusculas ? c.texto.toLocaleUpperCase("pt-BR") : c.texto;
    const saida2 = [];
    for (const paragrafo of texto2.split("\n")) {
      const palavras = paragrafo.split(/\s+/).filter(Boolean);
      if (!palavras.length) {
        saida2.push("");
        continue;
      }
      let linha = "";
      for (const p of palavras) {
        const tentativa = linha ? `${linha} ${p}` : p;
        if (linha && larguraDoTexto(tentativa, c.fonte, c.tamanho, c.peso, c.italico, c.espacamento) > largura) {
          saida2.push(linha);
          linha = p;
        } else linha = tentativa;
      }
      saida2.push(linha);
    }
    return saida2;
  }
  function alturaDoTexto(c) {
    if (c.letreiro) return c.h;
    return linhasDoTexto(c).length * c.tamanho * c.entrelinha + 2 * (c.fundo?.margem ?? 0) * (c.fundo ? 0.55 : 0);
  }
  var seq = 0;
  var novoId = (prefixo = "c") => `${prefixo}-${Date.now().toString(36)}-${(seq++).toString(36)}`;
  var base = (nome, x, y, w, h) => ({ id: novoId(), nome, x, y, w, h, rot: 0, opacidade: 1, visivel: true, bloqueada: false, sombra: null });
  function texto(nome, t2, x, y, w, o = {}) {
    const c = {
      ...base(nome, x, y, w, 0),
      tipo: "texto",
      texto: t2,
      fonte: "poppins",
      italico: false,
      tamanho: 48,
      cor: "#ffffff",
      alinhamento: "left",
      entrelinha: 1.15,
      espacamento: 0,
      maiusculas: false,
      ...o
    };
    c.h = Math.round(alturaDoTexto(c));
    return c;
  }
  var forma = (nome, x, y, w, h, o = {}) => ({ ...base(nome, x, y, w, h), tipo: "forma", forma: "retangulo", cor: "#ffffff", raio: 0, inclinacao: 0, ...o });
  var imagem = (nome, src, x, y, w, h, o = {}) => ({ ...base(nome, x, y, w, h), tipo: "imagem", src, zoom: 1, focoX: 50, focoY: 50, espelhar: false, brilho: 100, contraste: 100, saturacao: 100, desfoque: 0, raio: 0, ...o });
  var selo = (x, y, d, o = {}) => ({ ...base("Selo", x, y, d, d), tipo: "selo", topo: "", valor: "50", sufixo: "%", base: "OFF", fonte: "anton", cor: "#ffd21f", corTexto: "#e3262e", borda: "#ffffff", sombra: { cor: "rgba(0,0,0,.4)", desfoque: 30, dx: 0, dy: 12 }, ...o });
  var efeitoReal = (nome, efeito, x, y, w, h, o = {}) => ({ ...base(nome, x, y, w, h), tipo: "efeito", efeito, inicio: 0, repetir: false, mistura: "chave", ...o });
  var imagensDo = (d) => [...new Set(d.camadas.filter((c) => c.tipo === "imagem").map((c) => c.src))];
  var fontesDo = (d) => [...new Set(d.camadas.flatMap((c) => "fonte" in c ? [c.fonte] : []).concat("poppins"))];

  // src/lib/studio/animacao.ts
  var CONTINUAS = ["pulsar", "balancar", "piscar", "panoramica", "flutuar", "oscilar", "tremer", "respirar", "girar-sempre", "quicar-sempre", "brilhar", "fundo-respirar", "fundo-deslizar", "fundo-subir", "fundo-luz"];
  var DURACAO_PADRAO = 8;
  var duracaoDoVideo = (d) => Math.min(30, Math.max(3, d.video?.duracao ?? DURACAO_PADRAO));
  var PARADO = { alfa: 1, dx: 0, dy: 0, escala: 1, rot: 0, letras: null, zoom: 1, ex: 1 };
  var somar = (a, b2) => ({ alfa: a.alfa * b2.alfa, dx: a.dx + b2.dx, dy: a.dy + b2.dy, escala: a.escala * b2.escala, rot: a.rot + b2.rot, letras: a.letras ?? b2.letras, zoom: a.zoom * b2.zoom, ex: a.ex * b2.ex });
  var suave = (p) => 1 - Math.pow(1 - p, 3);
  var passaEVolta = (p) => 1 + 2.70158 * Math.pow(p - 1, 3) + 1.70158 * Math.pow(p - 1, 2);
  function mola(t2, w = 12, z = 0.6) {
    if (t2 <= 0) return 0;
    const wd = w * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w * t2) * (Math.cos(wd * t2) + z * w / wd * Math.sin(wd * t2));
  }
  function estadoNoTempo(c, t2, total = DURACAO_PADRAO) {
    const a = c.animacao;
    if (!a) return PARADO;
    let e2 = estadoDe(c, a, t2, total);
    const inicioDepois = CONTINUAS.includes(a.tipo) ? a.atraso : a.atraso + a.duracao;
    for (const dep of [CONTINUAS.includes(a.tipo) ? null : a.depois, a.depois2]) {
      if (dep && t2 >= inicioDepois) e2 = somar(e2, estadoDe(c, { tipo: dep, atraso: inicioDepois, duracao: 1 }, t2, total));
    }
    if (a.saida) {
      const ini = total - a.saida.duracao;
      if (t2 > ini) e2 = somar(e2, saidaDe(c, a.saida.tipo, Math.min(1, (t2 - ini) / Math.max(0.1, a.saida.duracao))));
    }
    return e2;
  }
  function saidaDe(c, tipo, p) {
    const e2 = p * p * (3 - 2 * p);
    switch (tipo) {
      case "sumir":
        return { ...PARADO, alfa: 1 - e2 };
      case "subir":
        return { ...PARADO, alfa: 1 - e2, dy: -e2 * Math.max(160, c.h * 0.8) };
      case "descer":
        return { ...PARADO, alfa: 1 - e2, dy: e2 * Math.max(160, c.h * 0.8) };
      case "esquerda":
        return { ...PARADO, alfa: 1 - e2, dx: -e2 * Math.max(300, c.w) };
      case "direita":
        return { ...PARADO, alfa: 1 - e2, dx: e2 * Math.max(300, c.w) };
      case "diminuir":
        return { ...PARADO, alfa: 1 - e2, escala: 1 - 0.7 * e2 };
      case "aumentar":
        return { ...PARADO, alfa: 1 - e2, escala: 1 + 0.6 * e2 };
      case "girar":
        return { ...PARADO, alfa: 1 - e2, rot: 200 * e2, escala: 1 - 0.5 * e2 };
    }
  }
  function estadoDe(c, a, t2, total) {
    const local = t2 - a.atraso;
    const p = Math.min(1, Math.max(0, local / Math.max(0.1, a.duracao)));
    const e2 = suave(p);
    switch (a.tipo) {
      case "surgir":
        return { ...PARADO, alfa: e2 };
      case "subir":
        return { ...PARADO, alfa: e2, dy: (1 - e2) * Math.max(120, c.h * 0.6) };
      case "descer":
        return { ...PARADO, alfa: e2, dy: -(1 - e2) * Math.max(120, c.h * 0.6) };
      case "esquerda":
        return { ...PARADO, alfa: e2, dx: -(1 - e2) * Math.max(240, c.w * 0.8) };
      case "direita":
        return { ...PARADO, alfa: e2, dx: (1 - e2) * Math.max(240, c.w * 0.8) };
      case "zoom":
        return { ...PARADO, alfa: e2, escala: 0.4 + 0.6 * e2 };
      case "girar":
        return { ...PARADO, alfa: e2, rot: (1 - e2) * -180, escala: 0.6 + 0.4 * e2 };
      // F-290: entradas novas
      case "quicar": {
        const altura = Math.max(200, c.h * 0.9);
        const q = p < 0.55 ? 1 - Math.pow(p / 0.55, 2) : p < 0.8 ? 0.22 * Math.sin((p - 0.55) / 0.25 * Math.PI) : 0.07 * Math.sin((p - 0.8) / 0.2 * Math.PI);
        return { ...PARADO, alfa: Math.min(1, p * 4), dy: -q * altura };
      }
      case "zoom-de-longe":
        return { ...PARADO, alfa: e2, escala: 2.2 - 1.2 * e2 };
      case "virar":
        return { ...PARADO, alfa: local < 0 ? 0 : 1, ex: Math.max(0.02, Math.abs(Math.cos((1 - e2) * Math.PI / 2 * 1))) };
      // P-34: o preço ESTOURA: cresce passando do ponto, leva um soco de 18% e assenta
      case "estourar": {
        if (local < 0) return { ...PARADO, alfa: 0, escala: 1e-3 };
        let k = Math.max(1e-3, passaEVolta(p));
        k *= 1 + 0.18 * Math.exp(-Math.pow(p - 0.6, 2) / 0.012);
        return { ...PARADO, escala: k };
      }
      // P-34: o produto entra de lado com MOLA (passa um pouco, volta e assenta) e cresce de 72% para 100%
      case "mola-esquerda":
      case "mola-direita": {
        if (local < 0) return { ...PARADO, alfa: 0 };
        const m = mola(local * (0.7 / Math.max(0.1, a.duracao)));
        const lado = a.tipo === "mola-esquerda" ? -1 : 1;
        return { ...PARADO, dx: lado * (1 - m) * Math.max(900, c.w * 2.2), escala: 0.72 + 0.28 * Math.min(1.05, m) };
      }
      // P-34: a logo/selo da abertura chega GIGANTE (220%) e assenta com mola
      case "chegar-gigante": {
        if (local < 0) return { ...PARADO, alfa: 0 };
        const m = mola(local * (0.8 / Math.max(0.1, a.duracao)), 11, 0.5);
        return { ...PARADO, alfa: Math.min(1, local / 0.18), escala: 2.2 - 1.2 * m };
      }
      // F-317: cai do alto, gigante e inclinada, acelerando (gravidade); bate, achata e assenta com mola
      case "cair-do-ceu": {
        if (local < 0) return { ...PARADO, alfa: 0 };
        if (p < 1) {
          const q = p * p;
          return { ...PARADO, alfa: Math.min(1, p * 6), dy: -(1 - q) * Math.max(1600, c.h * 3.2), escala: 1.75 - 0.75 * q, rot: -11 * (1 - q) };
        }
        const s = local - a.duracao;
        const amassa = Math.exp(-s * 8) * Math.cos(s * 26);
        const k = 1 - 0.09 * amassa;
        return { ...PARADO, escala: k, ex: (1 + 0.09 * amassa) / k };
      }
      // PEDIDO DO DONO: a logo SURGE GIGANTE cobrindo a tela inteira e ENCOLHE RETO (sem inclinar) até o centro,
      // na proporção que já tem, batendo como um MARTELO de cima pra baixo (o vidro quebra ATRÁS). Assenta com mola.
      case "martelo": {
        if (local < 0) return { ...PARADO, alfa: 0 };
        if (p < 1) {
          const q = p * p;
          return { ...PARADO, alfa: Math.min(1, p * 5), escala: 3.3 - 2.3 * q };
        }
        const s = local - a.duracao;
        const amassa = Math.exp(-s * 9) * Math.cos(s * 28);
        const k = 1 - 0.1 * amassa;
        return { ...PARADO, escala: k, ex: (1 + 0.1 * amassa) / k };
      }
      // F-364: os CACOS do vidro EXPLODEM para fora a partir da batida (arranque rápido, desacelera),
      // passam de TODAS as bordas (cima, baixo, lados) e SOMEM. Serve às filmagens de estilhaços.
      case "espalhar": {
        if (local < 0) return { ...PARADO, alfa: 0, escala: 1 };
        const q = 1 - Math.pow(1 - p, 2.2);
        const escala = 1 + 2.4 * q;
        const alfa = p < 0.4 ? 1 : Math.max(0, 1 - (p - 0.4) / 0.6);
        return { ...PARADO, alfa, escala };
      }
      case "surgir-lento": {
        const q = Math.min(1, Math.max(0, local / Math.max(0.1, a.duracao * 2)));
        return { ...PARADO, alfa: q * q * (3 - 2 * q) };
      }
      case "digitar": {
        const n2 = c.tipo === "texto" ? c.texto.length : 0;
        return { ...PARADO, alfa: local < 0 ? 0 : 1, letras: Math.floor(n2 * p) };
      }
      case "pulsar":
        return local < 0 ? PARADO : { ...PARADO, escala: 1 + 0.06 * Math.sin(local * 2 * Math.PI / 1.2) };
      case "balancar":
        return local < 0 ? PARADO : { ...PARADO, rot: 4 * Math.sin(local * 2 * Math.PI / 1.6) };
      case "piscar":
        return local < 0 ? PARADO : { ...PARADO, alfa: 0.55 + 0.45 * Math.cos(local * 2 * Math.PI / 1.1) };
      case "flutuar":
        return local < 0 ? PARADO : { ...PARADO, dy: -10 * Math.sin(local * 2 * Math.PI / 2.4) };
      // F-290: movimentos contínuos novos (todos por seno: lisos, sem salto)
      case "oscilar":
        return local < 0 ? PARADO : { ...PARADO, dx: Math.max(10, c.w * 0.04) * Math.sin(local * 2 * Math.PI / 2) };
      case "tremer":
        return local < 0 ? PARADO : { ...PARADO, rot: 2.2 * Math.sin(local * 2 * Math.PI * 4) * (0.5 + 0.5 * Math.sin(local * 2 * Math.PI * 0.5)) };
      case "respirar":
        return local < 0 ? PARADO : { ...PARADO, escala: 1 + 0.035 * Math.sin(local * 2 * Math.PI / 3) };
      case "girar-sempre":
        return local < 0 ? PARADO : { ...PARADO, rot: local * 360 / 6 };
      case "quicar-sempre":
        return local < 0 ? PARADO : { ...PARADO, dy: -Math.abs(Math.sin(local * Math.PI / 0.9)) * Math.max(12, c.h * 0.06) };
      case "brilhar":
        return local < 0 ? PARADO : { ...PARADO, alfa: 0.82 + 0.18 * (0.5 + 0.5 * Math.cos(local * 2 * Math.PI / 1.4)), escala: 1 + 0.02 * Math.sin(local * 2 * Math.PI / 1.4) };
      // F-308: movimentos do fundo (sempre maior que a tela: nunca mostra borda)
      case "fundo-respirar":
        return { ...PARADO, escala: 1.07 + 0.05 * Math.sin(Math.max(0, local) * 2 * Math.PI / 6) };
      case "fundo-deslizar":
        return { ...PARADO, escala: 1.12, dx: c.w * 0.045 * Math.sin(Math.max(0, local) * 2 * Math.PI / 8) };
      case "fundo-subir":
        return { ...PARADO, escala: 1.12, dy: c.h * 0.04 * Math.sin(Math.max(0, local) * 2 * Math.PI / 8) };
      case "fundo-luz":
        return { ...PARADO, escala: 1.03, alfa: 0.86 + 0.14 * (0.5 + 0.5 * Math.cos(Math.max(0, local) * 2 * Math.PI / 2.2)) };
      case "panoramica": {
        const q = Math.min(1, Math.max(0, local / Math.max(1, total - a.atraso)));
        return { ...PARADO, zoom: 1 + 0.15 * suave(q) };
      }
    }
  }

  // src/lib/studio/logo3d.ts
  var FONTES = {
    anton: "'Anton', 'Arial Black', sans-serif",
    baloo: "'Baloo 2', 'Arial Rounded MT Bold', 'Arial Black', sans-serif",
    archivo: "'Archivo Black', 'Arial Black', sans-serif",
    montserrat: "italic 900 {T} 'Montserrat', 'Arial Black', sans-serif",
    bebas: "'Bebas Neue', 'Arial Black', sans-serif"
  };
  var FONTES_DO_LOGO = [
    { id: "anton", nome: "Anton (condensada)", google: "Anton" },
    { id: "baloo", nome: "Baloo (arredondada)", google: "Baloo+2:wght@800" },
    { id: "archivo", nome: "Archivo Black (larga)", google: "Archivo+Black" },
    { id: "montserrat", nome: "Montserrat it\xE1lico", google: "Montserrat:ital,wght@1,900" },
    { id: "bebas", nome: "Bebas Neue", google: "Bebas+Neue" }
  ];
  var fonteCss = (id, px) => {
    const f = FONTES[id] ?? FONTES.anton;
    if (f.includes("{T}")) return f.replace("{T}", `${px}px`);
    return `${id === "baloo" ? 800 : 400} ${px}px ${f}`;
  };
  async function carregarFontesDoLogo() {
    if (typeof document === "undefined") return;
    const id = "sm-fontes-logo3d";
    if (!document.getElementById(id)) {
      const l = document.createElement("link");
      l.id = id;
      l.rel = "stylesheet";
      l.href = `https://fonts.googleapis.com/css2?${FONTES_DO_LOGO.map((f) => `family=${f.google}`).join("&")}&display=swap`;
      document.head.appendChild(l);
    }
    await Promise.all(FONTES_DO_LOGO.map((f) => document.fonts?.load(fonteCss(f.id, 64), "ABC").catch(() => void 0)));
  }
  var OURO = { face: ["#fff2a6", "#ffd21f", "#f5b000", "#d98200"], volume: ["#a8480a", "#4a1500"], contorno: "#ffffff", chanfro: "#fff1a8" };
  var OURO_VERMELHO = { face: ["#fff0a0", "#ffd000", "#ffb300", "#f08c00"], volume: ["#b3101f", "#4d0008"], contorno: "#ffffff", chanfro: "#fff3b0" };
  var VERMELHO = { face: ["#ff8a8a", "#ff3b3b", "#d90f1f", "#8f0a15"], volume: ["#5c0610", "#2a0206"], contorno: "#ffffff", chanfro: "#ffd0d0" };
  var VERMELHO_OURO = { face: ["#ff6b6b", "#e8122a", "#b30d20", "#7a0712"], volume: ["#f2a900", "#8a5200"], contorno: "#fff3c4", chanfro: "#ffe27a" };
  var PRATA = { face: ["#ffffff", "#eef1f6", "#b9c2d0", "#7b8798"], volume: ["#4a5568", "#1e2430"], contorno: "#7a0a14", chanfro: "#ffffff" };
  var BRANCO_VERMELHO = { face: ["#ffffff", "#fbfbfb", "#e6e6e6", "#cfcfcf"], volume: ["#c40f24", "#5a0610"], contorno: "#ffd21f", chanfro: "#ffffff" };
  var VERDE = { face: ["#e1ff9e", "#9be04a", "#3fae2a", "#1d6b14"], volume: ["#0f4a0b", "#062604"], contorno: "#ffffff", chanfro: "#f4ffd8" };
  var LARANJA = { face: ["#fff1b0", "#ffc02e", "#ff8a00", "#d95a00"], volume: ["#9e2a00", "#4a1200"], contorno: "#ffffff", chanfro: "#fff5c8" };
  var AZUL = { face: ["#e6f6ff", "#7cd0ff", "#1e8fe0", "#0b4f9e"], volume: ["#08306b", "#031533"], contorno: "#ffffff", chanfro: "#e6f6ff" };
  var L = (texto2, escala, pintura, pilula2) => ({ texto: texto2, escala, pintura, pilula: pilula2 ?? null });
  var ESTILOS_DE_LOGO = [
    { id: "aqui-tem-economia", nome: "Aqui Tem Economia (bal\xE3o vermelho)", config: { estilo: "aqui-tem-economia", fonte: "archivo", profundidade: 16, direcao: 90, inclinacao: -5, arco: 0.15, fundo: "balao", corFundo: ["#ef2b3c", "#9c0a1c"], enfeites: ["moedas", "brilhos"], linhas: [L("AQUI TEM", 0.62, BRANCO_VERMELHO), L("ECONOMIA", 1, OURO_VERMELHO)] } },
    { id: "ofertas-da-semana", nome: "Ofertas da Semana (ouro e prata)", config: { estilo: "ofertas-da-semana", fonte: "baloo", profundidade: 18, direcao: 90, inclinacao: -4, arco: 0.1, fundo: "nenhum", corFundo: ["#d90f1f", "#7a0712"], enfeites: ["moedas"], linhas: [L("OFERTA$", 1, OURO, null), L("SEMANA", 0.95, PRATA, { cor: "#d90f1f", texto: "DA" })] } },
    { id: "super-ofertas", nome: "Super Ofertas (cromado)", config: { estilo: "super-ofertas", fonte: "anton", profundidade: 14, direcao: 90, inclinacao: 0, arco: 0.22, fundo: "nenhum", corFundo: ["#d90f1f", "#7a0712"], enfeites: ["brilhos"], linhas: [L("SUPER", 0.8, OURO), L("OFERTAS", 1, PRATA)] } },
    { id: "show-de-ofertas", nome: "Show de Ofertas (vermelho e holofote)", config: { estilo: "show-de-ofertas", fonte: "archivo", profundidade: 14, direcao: 90, inclinacao: 0, arco: 0.18, fundo: "circulo", corFundo: ["#ffd21f", "#f29a00"], enfeites: ["raios", "brilhos"], linhas: [L("SHOW", 0.85, VERMELHO, null), L("OFERTA$", 1, VERMELHO, { cor: "#ffffff", texto: "DE" })] } },
    { id: "mega-oferta", nome: "Mega Oferta (ouro com volume vermelho)", config: { estilo: "mega-oferta", fonte: "archivo", profundidade: 18, direcao: 100, inclinacao: -7, arco: 0, fundo: "nenhum", corFundo: ["#1e3fd0", "#0b1f6b"], enfeites: ["moedas", "brilhos"], linhas: [L("MEGA", 0.9, OURO_VERMELHO), L("OFERTA", 1, OURO_VERMELHO)] } },
    { id: "alerta-de-oferta", nome: "Alerta de Oferta (sirene)", config: { estilo: "alerta-de-oferta", fonte: "anton", profundidade: 16, direcao: 90, inclinacao: -3, arco: 0, fundo: "nenhum", corFundo: ["#d90f1f", "#7a0712"], enfeites: ["sirene", "moedas"], linhas: [L("ALERTA", 1, OURO_VERMELHO), L("OFERTA", 0.9, OURO_VERMELHO, { cor: "#d90f1f", texto: "DE" })] } },
    { id: "hortifruti", nome: "Hortifruti (verde)", config: { estilo: "hortifruti", fonte: "baloo", profundidade: 14, direcao: 90, inclinacao: -4, arco: 0.12, fundo: "nenhum", corFundo: ["#2f9e2a", "#14532d"], enfeites: ["brilhos"], linhas: [L("HORTI", 1, VERDE), L("FRUTI", 1, OURO)] } },
    { id: "quinta-da-carne", nome: "Quinta da Carne (vermelho e branco)", config: { estilo: "quinta-da-carne", fonte: "montserrat", profundidade: 14, direcao: 90, inclinacao: -6, arco: 0, fundo: "nenhum", corFundo: ["#d90f1f", "#7a0712"], enfeites: [], linhas: [L("QUINTA", 0.85, BRANCO_VERMELHO), L("CARNE", 1, VERMELHO_OURO, { cor: "#ffd21f", texto: "DA" })] } },
    { id: "semana-do-frango", nome: "Semana do Frango (laranja)", config: { estilo: "semana-do-frango", fonte: "baloo", profundidade: 16, direcao: 90, inclinacao: -5, arco: 0.15, fundo: "nenhum", corFundo: ["#1e8fe0", "#0b4f9e"], enfeites: ["estrelas"], linhas: [L("SEMANA", 0.7, AZUL), L("FRANGO", 1, LARANJA, { cor: "#1e8fe0", texto: "DO" })] } },
    { id: "dia-de-economia", nome: "Dia de Economia (selo redondo)", config: { estilo: "dia-de-economia", fonte: "archivo", profundidade: 12, direcao: 90, inclinacao: 0, arco: 0.25, fundo: "circulo", corFundo: ["#b30d20", "#5c0610"], enfeites: ["estrelas", "moedas"], linhas: [L("DIA", 0.7, OURO, null), L("ECONOMIA", 1, VERMELHO_OURO, { cor: "#ffd21f", texto: "DE" })] } },
    { id: "explosao-de-ofertas", nome: "Explos\xE3o de Ofertas (raios)", config: { estilo: "explosao-de-ofertas", fonte: "anton", profundidade: 16, direcao: 90, inclinacao: 0, arco: 0, fundo: "faixa", corFundo: ["#d90f1f", "#7a0712"], enfeites: ["raios", "brilhos"], linhas: [L("EXPLOS\xC3O", 1, OURO), L("OFERTAS", 0.9, BRANCO_VERMELHO, { cor: "#ffd21f", texto: "DE" })] } },
    { id: "hora-de-economizar", nome: "Hora de Economizar (vermelho e azul)", config: { estilo: "hora-de-economizar", fonte: "archivo", profundidade: 16, direcao: 90, inclinacao: -4, arco: 0.1, fundo: "nenhum", corFundo: ["#1e3fd0", "#0b1f6b"], enfeites: ["moedas", "estrelas"], linhas: [L("HORA", 0.65, AZUL, { cor: "#ffd21f", texto: "DE" }), L("ECONOMIZAR", 1, VERMELHO)] } }
  ];
  function medirLinhas(ctx, cfg, base2) {
    return cfg.linhas.filter((l) => l.texto.trim()).map((linha) => {
      const px = base2 * linha.escala;
      ctx.font = fonteCss(cfg.fonte, px);
      const largura = ctx.measureText(linha.texto.toUpperCase()).width;
      const larguraPilula = linha.pilula ? px * 0.62 : 0;
      return { linha, px, largura, larguraPilula };
    });
  }
  function letras(ctx, texto2, cx, y, px, arco, acao) {
    const chars = [...texto2];
    const larguras = chars.map((c) => ctx.measureText(c).width);
    const total = larguras.reduce((a, b2) => a + b2, 0);
    if (!arco) {
      ctx.textAlign = "left";
      acao(texto2, cx - total / 2, y);
      return;
    }
    const raio = total * 1.6 / Math.max(0.05, arco);
    let x = -total / 2;
    chars.forEach((c, i) => {
      const meio = x + larguras[i] / 2;
      const ang = meio / raio;
      ctx.save();
      ctx.translate(cx + Math.sin(ang) * raio, y - (raio - Math.cos(ang) * raio) * 1);
      ctx.rotate(ang);
      ctx.textAlign = "center";
      acao(c, 0, 0);
      ctx.restore();
      x += larguras[i];
    });
    void px;
  }
  function degradeVertical(ctx, y, px, cores) {
    const g = ctx.createLinearGradient(0, y - px * 0.78, 0, y);
    const paradas = cores.length === 4 ? [0, 0.28, 0.62, 1] : cores.map((_, i) => i / Math.max(1, cores.length - 1));
    cores.forEach((c, i) => g.addColorStop(paradas[i], c));
    return g;
  }
  function misturar(a, b2, t2) {
    const h = (x) => {
      const s = x.replace("#", "");
      const n2 = parseInt(s.length === 3 ? s.split("").map((c) => c + c).join("") : s, 16);
      return [n2 >> 16 & 255, n2 >> 8 & 255, n2 & 255];
    };
    const [r1, g1, b1] = h(a), [r2, g2, b22] = h(b2);
    return `rgb(${Math.round(r1 + (r2 - r1) * t2)},${Math.round(g1 + (g2 - g1) * t2)},${Math.round(b1 + (b22 - b1) * t2)})`;
  }
  function linha3D(ctx, cfg, m, cx, y) {
    const { linha, px } = m;
    const t2 = linha.texto.toUpperCase();
    const p = linha.pintura;
    const prof = Math.max(2, Math.round(cfg.profundidade / 16 * px * 0.13));
    const dx = Math.cos(cfg.direcao * Math.PI / 180), dy = Math.sin(cfg.direcao * Math.PI / 180);
    const arco = cfg.arco * 0.6;
    const contorno = Math.max(4, px * 0.065);
    ctx.font = fonteCss(cfg.fonte, px);
    ctx.textBaseline = "alphabetic";
    ctx.lineJoin = "round";
    ctx.miterLimit = 2;
    ctx.strokeStyle = p.contorno;
    ctx.lineWidth = contorno * 2;
    for (let i = prof; i >= 0; i -= 1) letras(ctx, t2, cx + dx * i, y + dy * i, px, arco, (s, x, yy) => ctx.strokeText(s, x, yy));
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.45)";
    ctx.shadowBlur = px * 0.25;
    ctx.shadowOffsetY = px * 0.08;
    ctx.fillStyle = p.volume[1];
    letras(ctx, t2, cx + dx * prof, y + dy * prof, px, arco, (s, x, yy) => ctx.fillText(s, x, yy));
    ctx.restore();
    for (let i = prof; i >= 1; i--) {
      ctx.fillStyle = misturar(p.volume[0], p.volume[1], i / Math.max(1, prof));
      letras(ctx, t2, cx + dx * i, y + dy * i, px, arco, (s, x, yy) => ctx.fillText(s, x, yy));
    }
    ctx.strokeStyle = p.volume[1];
    ctx.lineWidth = Math.max(3, px * 0.05);
    letras(ctx, t2, cx, y, px, arco, (s, x, yy) => ctx.strokeText(s, x, yy));
    ctx.fillStyle = degradeVertical(ctx, y, px, p.face);
    letras(ctx, t2, cx, y, px, arco, (s, x, yy) => ctx.fillText(s, x, yy));
    ctx.strokeStyle = p.chanfro;
    ctx.lineWidth = Math.max(2, px * 0.025);
    letras(ctx, t2, cx, y, px, arco, (s, x, yy) => ctx.strokeText(s, x, yy));
    if (typeof document === "undefined" || !ctx.canvas.width || !ctx.canvas.height) return;
    const off = document.createElement("canvas");
    off.width = ctx.canvas.width;
    off.height = ctx.canvas.height;
    const o = off.getContext("2d");
    if (!o) return;
    o.setTransform(ctx.getTransform());
    o.font = ctx.font;
    o.textBaseline = "alphabetic";
    o.fillStyle = "#ffffff";
    letras(o, t2, cx, y, px, arco, (s, x, yy) => o.fillText(s, x, yy));
    o.globalCompositeOperation = "source-in";
    const g = o.createLinearGradient(0, y - px * 0.82, 0, y - px * 0.36);
    g.addColorStop(0, "rgba(255,255,255,.6)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    o.fillStyle = g;
    o.fillRect(cx - px * 20, y - px * 3, px * 40, px * 6);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(off, 0, 0);
    ctx.restore();
  }
  function pilula(ctx, cfg, texto2, cor, x, y, px) {
    const r = px * 0.31;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.4)";
    ctx.shadowBlur = r * 0.4;
    ctx.shadowOffsetY = r * 0.15;
    ctx.fillStyle = cor;
    ctx.beginPath();
    ctx.arc(x, y - px * 0.36, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = r * 0.14;
    ctx.strokeStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(x, y - px * 0.36, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = fonteCss(cfg.fonte, r * 0.95);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = cor.toLowerCase() === "#ffffff" ? "#d90f1f" : "#ffffff";
    ctx.fillText(texto2, x, y - px * 0.36 + r * 0.06);
    ctx.textBaseline = "alphabetic";
  }
  function moeda(ctx, x, y, r, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(1, 0.92);
    ctx.shadowColor = "rgba(0,0,0,.35)";
    ctx.shadowBlur = r * 0.4;
    ctx.shadowOffsetY = r * 0.15;
    ctx.fillStyle = "#a86a00";
    ctx.beginPath();
    ctx.ellipse(r * 0.14, r * 0.1, r, r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = "transparent";
    const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
    g.addColorStop(0, "#fff6b0");
    g.addColorStop(0.45, "#ffcc2e");
    g.addColorStop(1, "#d48a00");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = r * 0.1;
    ctx.strokeStyle = "#f2a900";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = `900 ${r * 1.15}px 'Archivo Black', 'Arial Black', sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#b36b00";
    ctx.fillText("$", r * 0.05, r * 0.08);
    ctx.fillStyle = "#fff2a0";
    ctx.fillText("$", 0, 0);
    ctx.restore();
  }
  function estrela(ctx, x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    const g = ctx.createLinearGradient(0, -r, 0, r);
    g.addColorStop(0, "#fff6b0");
    g.addColorStop(1, "#f2a900");
    ctx.fillStyle = g;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = r * 0.12;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5 - Math.PI / 2;
      const rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }
  function brilho(ctx, x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.3, "rgba(255,250,210,.7)");
    g.addColorStop(1, "rgba(255,250,210,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.quadraticCurveTo(0, 0, 0, r);
    ctx.quadraticCurveTo(0, 0, -r, 0);
    ctx.quadraticCurveTo(0, 0, 0, -r);
    ctx.fill();
    ctx.restore();
  }
  function sirene(ctx, x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    const halo = ctx.createRadialGradient(0, -r * 0.4, 0, 0, -r * 0.4, r * 2.6);
    halo.addColorStop(0, "rgba(255,90,60,.55)");
    halo.addColorStop(1, "rgba(255,90,60,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, -r * 0.4, r * 2.6, 0, Math.PI * 2);
    ctx.fill();
    const g = ctx.createLinearGradient(-r, 0, r, 0);
    g.addColorStop(0, "#9e0010");
    g.addColorStop(0.4, "#ff3b3b");
    g.addColorStop(0.55, "#ffb3b3");
    g.addColorStop(1, "#9e0010");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.lineTo(-r * 0.8, -r * 1.1);
    ctx.quadraticCurveTo(0, -r * 1.7, r * 0.8, -r * 1.1);
    ctx.lineTo(r, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#c7cdd6";
    ctx.fillRect(-r * 1.25, 0, r * 2.5, r * 0.35);
    ctx.fillStyle = "#7b8798";
    ctx.fillRect(-r * 1.25, r * 0.28, r * 2.5, r * 0.1);
    ctx.restore();
  }
  function raios(ctx, cx, cy, r) {
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 24; i++) {
      ctx.rotate(Math.PI * 2 / 24);
      const g = ctx.createLinearGradient(0, 0, r, 0);
      g.addColorStop(0, "rgba(255,240,170,.55)");
      g.addColorStop(1, "rgba(255,240,170,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r, -r * 0.06);
      ctx.lineTo(r, r * 0.06);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  function fundoAtras(ctx, cfg, cx, cy, w, h, alturaPrimeira) {
    const [c1, c2] = cfg.corFundo;
    const g = ctx.createLinearGradient(0, cy - h / 2, 0, cy + h / 2);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.4)";
    ctx.shadowBlur = h * 0.08;
    ctx.shadowOffsetY = h * 0.04;
    ctx.lineWidth = Math.max(6, h * 0.035);
    ctx.strokeStyle = "#ffd21f";
    ctx.fillStyle = g;
    if (cfg.fundo === "circulo") {
      const r = Math.max(w, h) * 0.56;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.stroke();
      ctx.lineWidth /= 2;
      ctx.strokeStyle = "rgba(255,255,255,.6)";
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.9, 0, Math.PI * 2);
      ctx.stroke();
    } else if (cfg.fundo === "balao") {
      const bw = w * 0.78, bh = alturaPrimeira * 1.25, bx = cx - bw / 2, by = cy - h / 2 - bh * 0.15;
      const r = bh * 0.3;
      ctx.beginPath();
      ctx.moveTo(bx + r, by);
      ctx.lineTo(bx + bw - r, by);
      ctx.quadraticCurveTo(bx + bw, by, bx + bw, by + r);
      ctx.lineTo(bx + bw, by + bh - r);
      ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw - r, by + bh);
      ctx.lineTo(bx + bw * 0.62, by + bh);
      ctx.lineTo(bx + bw * 0.55, by + bh * 1.35);
      ctx.lineTo(bx + bw * 0.5, by + bh);
      ctx.lineTo(bx + r, by + bh);
      ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - r);
      ctx.lineTo(bx, by + r);
      ctx.quadraticCurveTo(bx, by, bx + r, by);
      ctx.closePath();
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.stroke();
    } else if (cfg.fundo === "faixa") {
      const fh = h * 0.55, fy = cy - fh / 2 + h * 0.18;
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.6, fy);
      ctx.lineTo(cx + w * 0.62, fy - fh * 0.12);
      ctx.lineTo(cx + w * 0.6, fy + fh);
      ctx.lineTo(cx - w * 0.62, fy + fh * 1.08);
      ctx.closePath();
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.stroke();
    }
    ctx.restore();
  }
  function desenharLogo3D(ctx, W2, H2, cfg) {
    ctx.clearRect(0, 0, W2, H2);
    if (!cfg.linhas.some((l) => l.texto.trim())) return;
    ctx.font = fonteCss(cfg.fonte, 100);
    const medidas0 = medirLinhas(ctx, cfg, 100);
    const larg0 = Math.max(...medidas0.map((m) => m.largura + m.larguraPilula * 1.1));
    const alt0 = medidas0.reduce((a, m) => a + m.px * 0.92, 0);
    const base2 = Math.min(W2 * 0.74 / Math.max(1, larg0), H2 * 0.62 / Math.max(1, alt0)) * 100;
    const medidas = medirLinhas(ctx, cfg, base2);
    const alturaTotal = medidas.reduce((a, m) => a + m.px * 0.92, 0);
    const larguraTotal = Math.max(...medidas.map((m) => m.largura + m.larguraPilula * 1.1));
    const cx = W2 / 2, cy = H2 / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(cfg.inclinacao * Math.PI / 180);
    ctx.translate(-cx, -cy);
    if (cfg.enfeites.includes("raios")) raios(ctx, cx, cy, Math.max(W2, H2) * 0.6);
    if (cfg.fundo !== "nenhum") fundoAtras(ctx, cfg, cx, cy, larguraTotal, alturaTotal, medidas[0].px);
    if (cfg.enfeites.includes("sirene")) sirene(ctx, cx, cy - alturaTotal / 2 - base2 * 0.05, base2 * 0.38);
    let y = cy - alturaTotal / 2;
    for (const m of medidas) {
      y += m.px * 0.82;
      const desloc = m.larguraPilula ? m.larguraPilula * 0.55 : 0;
      linha3D(ctx, cfg, m, cx + desloc, y);
      if (m.linha.pilula) pilula(ctx, cfg, m.linha.pilula.texto, m.linha.pilula.cor, cx + desloc - m.largura / 2 - m.larguraPilula * 0.55, y, m.px);
      y += m.px * 0.1;
    }
    ctx.restore();
    if (cfg.enfeites.includes("moedas")) {
      moeda(ctx, cx - larguraTotal * 0.56, cy - alturaTotal * 0.25, base2 * 0.32, -0.4);
      moeda(ctx, cx + larguraTotal * 0.55, cy + alturaTotal * 0.2, base2 * 0.26, 0.5);
      moeda(ctx, cx + larguraTotal * 0.42, cy - alturaTotal * 0.55, base2 * 0.18, 0.2);
    }
    if (cfg.enfeites.includes("estrelas")) {
      estrela(ctx, cx - larguraTotal * 0.5, cy + alturaTotal * 0.45, base2 * 0.16);
      estrela(ctx, cx + larguraTotal * 0.5, cy - alturaTotal * 0.48, base2 * 0.13);
    }
    if (cfg.enfeites.includes("brilhos")) {
      brilho(ctx, cx - larguraTotal * 0.38, cy - alturaTotal * 0.45, base2 * 0.22);
      brilho(ctx, cx + larguraTotal * 0.3, cy + alturaTotal * 0.38, base2 * 0.16);
    }
  }
  async function logoParaPng(cfg, largura = 1800, altura = 1e3) {
    await carregarFontesDoLogo();
    const tela = document.createElement("canvas");
    tela.width = largura;
    tela.height = altura;
    const ctx = tela.getContext("2d");
    desenharLogo3D(ctx, largura, altura, cfg);
    const { data } = ctx.getImageData(0, 0, largura, altura);
    let x0 = largura, y0 = altura, x1 = 0, y1 = 0;
    for (let y = 0; y < altura; y += 2) for (let x = 0; x < largura; x += 2) if (data[(y * largura + x) * 4 + 3] > 8) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    const m = 12;
    x0 = Math.max(0, x0 - m);
    y0 = Math.max(0, y0 - m);
    x1 = Math.min(largura, x1 + m);
    y1 = Math.min(altura, y1 + m);
    const corte = document.createElement("canvas");
    corte.width = Math.max(1, x1 - x0);
    corte.height = Math.max(1, y1 - y0);
    corte.getContext("2d").drawImage(tela, x0, y0, corte.width, corte.height, 0, 0, corte.width, corte.height);
    return await new Promise((ok, falha) => corte.toBlob((b2) => b2 ? ok(b2) : falha(new Error("N\xE3o foi poss\xEDvel gerar o PNG do logo.")), "image/png"));
  }
  var OURO_FORTE = { face: ["#ffe45c", "#ffc400", "#f29900", "#b85c00"], volume: ["#b3101f", "#3d0006"], contorno: "#ffffff", chanfro: "#fff3b0" };
  var VERMELHO_FORTE = { face: ["#ff5a5a", "#e8122a", "#b30d20", "#6e0510"], volume: ["#f2a900", "#7a4600"], contorno: "#ffffff", chanfro: "#ffd0a0" };
  var PRETO_OURO = { face: ["#6b6b6b", "#2e2e2e", "#151515", "#000000"], volume: ["#f2a900", "#7a4600"], contorno: "#ffd21f", chanfro: "#d9d9d9" };
  var FOGO = { face: ["#ffe45c", "#ffb000", "#ff6a00", "#c41f00"], volume: ["#7a0d00", "#2e0400"], contorno: "#ffffff", chanfro: "#fff1a8" };
  var MESES = ["JANEIRO", "FEVEREIRO", "MAR\xC7O", "ABRIL", "MAIO", "JUNHO", "JULHO", "AGOSTO", "SETEMBRO", "OUTUBRO", "NOVEMBRO", "DEZEMBRO"];
  var mesAtual = (d = /* @__PURE__ */ new Date()) => MESES[d.getMonth()];
  var C = (estilo, linhas, extra = {}) => ({ estilo, fonte: "archivo", profundidade: 20, direcao: 95, inclinacao: -5, arco: 0.06, fundo: "nenhum", corFundo: ["#d90f1f", "#7a0712"], enfeites: ["moedas", "brilhos"], linhas, ...extra });
  var CAMPANHAS_DE_IMPACTO = [
    { id: "fecha-mes", nome: "Fecha M\xEAs", logo: (m) => C("fecha-mes", [L("FECHA", 0.82, OURO_FORTE), L("M\xCAS", 1.25, OURO_FORTE), L(m || mesAtual(), 0.42, VERMELHO_FORTE, { cor: "#d90f1f", texto: "DE" })]) },
    { id: "queima-de-estoque", nome: "Queima de Estoque", logo: (m) => C("queima-de-estoque", [L("QUEIMA", 1.1, FOGO), L("ESTOQUE", 0.82, VERMELHO_FORTE, { cor: "#ff7a00", texto: "DE" }), ...m ? [L(m, 0.38, OURO)] : []], { enfeites: ["brilhos"], fonte: "anton", inclinacao: -6 }) },
    { id: "black-friday", nome: "Black Friday", logo: (m) => C("black-friday", [L("BLACK", 1.1, PRETO_OURO), L("FRIDAY", 0.95, OURO_FORTE), ...m ? [L(m, 0.38, OURO)] : []], { enfeites: ["brilhos"] }) },
    { id: "esquenta-black", nome: "Esquenta Black Friday", logo: () => C("esquenta-black", [L("ESQUENTA", 0.5, FOGO), L("BLACK", 1.05, PRETO_OURO), L("FRIDAY", 0.9, OURO_FORTE)], { enfeites: ["brilhos"] }) },
    { id: "fim-de-semana", nome: "Fim de Semana da Economia", logo: () => C("fim-de-semana", [L("FIM DE SEMANA", 0.62, OURO), L("ECONOMIA", 1, OURO_FORTE, { cor: "#d90f1f", texto: "DA" })], { enfeites: ["moedas", "brilhos"] }) },
    { id: "mega-saldao", nome: "Mega Sald\xE3o", logo: (m) => C("mega-saldao", [L("MEGA", 0.75, VERMELHO_FORTE), L("SALD\xC3O", 1.15, OURO_FORTE), ...m ? [L(m, 0.38, OURO)] : []]) },
    { id: "dia-de-economizar", nome: "O Dia de Economizar Chegou", logo: () => C("dia-de-economizar", [L("O DIA DE", 0.45, PRATA), L("ECONOMIZAR", 1, OURO_FORTE), L("CHEGOU!", 0.55, VERMELHO_FORTE)], { inclinacao: -8 }) },
    { id: "aniversario", nome: "Anivers\xE1rio", logo: (m) => C("aniversario", [L("ANIVERS\xC1RIO", 1, OURO_FORTE), L(m || "OFERTAS", 0.6, VERMELHO_FORTE, m ? null : { cor: "#d90f1f", texto: "DE" })], { enfeites: ["estrelas", "brilhos"] }) },
    { id: "inauguracao", nome: "Inaugura\xE7\xE3o", logo: (m) => C("inauguracao", [L("INAUGURA\xC7\xC3O", 1, OURO_FORTE), ...m ? [L(m, 0.45, VERMELHO_FORTE)] : []], { enfeites: ["estrelas", "brilhos"] }) },
    { id: "so-hoje", nome: "S\xF3 Hoje", logo: (m) => C("so-hoje", [L("S\xD3", 0.7, OURO), L("HOJE!", 1.2, VERMELHO_FORTE), ...m ? [L(m, 0.38, OURO)] : []], { enfeites: ["sirene", "brilhos"], fonte: "anton" }) }
  ];
  var campanhaPorId = (id) => CAMPANHAS_DE_IMPACTO.find((c) => c.id === id) ?? null;
  var enderecoDoLogo3D = (cfg) => `logo3d:${encodeURIComponent(JSON.stringify(cfg))}`;
  async function logoParaImagem(cfg, largura = 1600, altura = 1e3) {
    try {
      const png = await logoParaPng(cfg, largura, altura);
      const url = URL.createObjectURL(png);
      return await new Promise((ok) => {
        const i = new Image();
        i.onload = () => ok(i);
        i.onerror = () => ok(null);
        i.src = url;
      });
    } catch {
      return null;
    }
  }
  function fraseEm3D(frase, fonte = "archivo") {
    const linhas = frase.toUpperCase().split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 4);
    const maior = Math.max(1, ...linhas.map((l) => l.length));
    return C("frase-3d", linhas.map((l, i) => L(l, Math.max(0.55, Math.min(1, l.length / maior * 1.05)), i === 0 ? OURO_FORTE : BRANCO_VERMELHO)), { fonte, profundidade: 16, direcao: 92, inclinacao: -3, arco: 0, enfeites: [] });
  }

  // src/lib/studio/regente.ts
  var cacheFraco = null;
  function aparelhoFraco() {
    if (cacheFraco != null) return cacheFraco;
    if (typeof navigator === "undefined") return cacheFraco = false;
    try {
      const q = new URLSearchParams(window.location.search).get("leve");
      if (q === "1" || q === "0") localStorage.setItem("sm-modo-leve", q);
      if (q === "auto") localStorage.removeItem("sm-modo-leve");
      const guardado = localStorage.getItem("sm-modo-leve");
      if (guardado === "1" || guardado === "0") return cacheFraco = guardado === "1";
    } catch {
    }
    const n2 = navigator;
    const memoria = n2.deviceMemory ?? 8;
    const nucleos = n2.hardwareConcurrency ?? 8;
    const reduzir = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    cacheFraco = memoria <= 3 || nucleos <= 4 || !!n2.connection?.saveData || reduzir;
    return cacheFraco;
  }
  var quadrosPorSegundo = () => aparelhoFraco() ? 15 : 30;
  var orcamentoPorQuadro = () => aparelhoFraco() ? 5 : 9;
  var animadores = /* @__PURE__ */ new Set();
  var raf = 0;
  var vez = 0;
  function laco(agora) {
    raf = 0;
    if (typeof document !== "undefined" && document.hidden) return;
    const lista = [...animadores].filter((a) => a.visivel);
    if (!lista.length) return;
    const intervalo = 1e3 / quadrosPorSegundo() - 2;
    const limite = orcamentoPorQuadro();
    const inicio = performance.now();
    for (let i = 0; i < lista.length; i++) {
      const a = lista[(vez + i) % lista.length];
      if (agora - a.ultimo < intervalo) continue;
      a.ultimo = agora;
      a.desenhar(agora);
      if (performance.now() - inicio > limite) {
        vez = (vez + i + 1) % lista.length;
        break;
      }
    }
    acordar();
  }
  function acordar() {
    if (raf || typeof requestAnimationFrame === "undefined") return;
    if ([...animadores].some((a) => a.visivel)) raf = requestAnimationFrame(laco);
  }
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => {
    if (!document.hidden) acordar();
  });
  var estadoDoRegente = () => ({ registradas: animadores.size, aVista: [...animadores].filter((a) => a.visivel).length, fraco: aparelhoFraco(), qps: quadrosPorSegundo() });
  if (typeof window !== "undefined") window.__regente = estadoDoRegente;

  // src/lib/studio/efeitosReais.ts
  var e = (id, nome, grupo, dur, laco2, autor, pixabay) => ({ id, nome, grupo, dur, laco: laco2, proporcao: 16 / 9, autor, pagina: `https://pixabay.com/videos/id-${pixabay}/` });
  var EFEITOS_REAIS = [
    e("explosao-fogo", "Explos\xE3o de fogo", "explosao", 4.5, false, "Nico_NCO", 16640),
    e("explosao-cogumelo", "Explos\xE3o gigante", "explosao", 4, false, "Nico_NCO", 16642),
    e("explosao-pequena", "Explos\xE3o r\xE1pida", "explosao", 3, false, "Nico_NCO", 16646),
    e("bola-de-fogo", "Bola de fogo (tela cheia)", "explosao", 3.2, false, "Jacques_Barrette", 9049),
    e("onda-de-energia", "Onda de energia", "explosao", 3.5, false, "olenchic", 212968),
    e("fogo-subindo", "Fogo subindo", "fogo", 5, true, "u_q72e381w5k", 127967),
    e("parede-de-fogo", "Parede de fogo", "fogo", 6, true, "Joe_hackney", 106366),
    e("linha-de-fogo", "Linha de fogo", "fogo", 5, true, "Joe_hackney", 385499),
    e("brasas", "Brasas subindo", "faiscas", 6, true, "osmo_create", 102550),
    e("fumaca-subindo", "Fuma\xE7a / poeira", "fumaca", 4.2, false, "Sety_SB_Films", 36098),
    e("raio", "Raio", "raio", 4, true, "uxcsani", 368086),
    e("vidro-rachando", "Vidro rachando", "vidro", 3, false, "iwsky", 273108),
    e("vidro-estilhacos", "Vidro estilha\xE7ando", "vidro", 2.2, false, "MrWashingt0n", 385648),
    e("estilhacos", "Cacos voando (batida)", "vidro", 1.8, false, "MrWashingt0n", 385648),
    e("confete", "Chuva de confete", "festa", 3.5, false, "hirken8", 121983)
  ];
  var efeitoPorId = (id) => EFEITOS_REAIS.find((x) => x.id === id) ?? null;
  var VERSAO = 3;
  var arquivoDoEfeito = (id) => `/studio/efeitos/${id}.mp4?v=${VERSAO}`;
  var posterDoEfeito = (id) => `/studio/efeitos/${id}.webp?v=${VERSAO}`;
  function instanteNoEfeito(c, t2, totalDaArte = Infinity) {
    const ef = efeitoPorId(c.efeito);
    if (!ef) return null;
    const v = Math.max(0.1, c.velocidade ?? 1);
    const s = t2 - (c.inicio ?? 0);
    if (s < 0) return null;
    if (c.repetir) {
      const fim = c.duracao && c.duracao > 0 ? c.duracao : Math.max(0, totalDaArte - (c.inicio ?? 0));
      if (s >= fim) return null;
      const alfa = Math.min(1, s / 0.3, (fim - s) / 0.3);
      return { local: s * v % ef.dur, alfa: Math.max(0, alfa) };
    }
    const local = s * v;
    if (local >= ef.dur - 0.02) return null;
    return { local, alfa: 1 };
  }
  var POR_TELA = /* @__PURE__ */ new WeakMap();
  var TODOS = /* @__PURE__ */ new Set();
  var LIMITE = 12;
  var dono = (ctx) => ctx?.canvas ?? TODOS;
  function soltar(item) {
    const { v } = item.t;
    v.pause();
    v.removeAttribute("src");
    try {
      v.load();
    } catch {
    }
    POR_TELA.get(item.dono)?.delete(item.chave);
    TODOS.delete(item);
  }
  function tocador(donoDaTela, c) {
    if (typeof document === "undefined") return null;
    let mapa = POR_TELA.get(donoDaTela);
    if (!mapa) {
      mapa = /* @__PURE__ */ new Map();
      POR_TELA.set(donoDaTela, mapa);
    }
    const chave = `${c.id}|${c.efeito}`;
    const achado = mapa.get(chave);
    if (achado) {
      achado.usado = performance.now();
      return achado;
    }
    const agora = performance.now();
    for (const it of [...TODOS]) if (agora - it.t.usado > 4e3) {
      soltar(it);
    }
    if (TODOS.size >= LIMITE) {
      const velho = [...TODOS].sort((a, b2) => a.t.usado - b2.t.usado)[0];
      if (velho) soltar(velho);
    }
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.loop = false;
    v.setAttribute("playsinline", "");
    v.setAttribute("muted", "");
    const pronto = new Promise((ok) => {
      const fim = () => {
        clearTimeout(limite);
        ok();
      };
      const limite = setTimeout(ok, 6e3);
      v.addEventListener("loadeddata", fim, { once: true });
      v.addEventListener("error", fim, { once: true });
    });
    v.addEventListener("loadeddata", () => avisar(), { once: true });
    v.src = arquivoDoEfeito(c.efeito);
    const t2 = { v, usado: agora, ultimo: null, pronto };
    mapa.set(chave, t2);
    TODOS.add({ dono: donoDaTela, chave, t: t2 });
    return t2;
  }
  var POSTERES = /* @__PURE__ */ new Map();
  function poster(id) {
    if (typeof Image === "undefined") return null;
    let i = POSTERES.get(id);
    if (!i) {
      i = new Image();
      i.src = posterDoEfeito(id);
      POSTERES.set(id, i);
    }
    return i.complete && i.naturalWidth ? i : null;
  }
  var OUVINTES = /* @__PURE__ */ new Set();
  var avisando = 0;
  var avisar = () => {
    if (avisando) return;
    avisando = requestAnimationFrame(() => {
      avisando = 0;
      OUVINTES.forEach((f) => f());
    });
  };
  var EXATO = false;
  var QUADROS = /* @__PURE__ */ new Map();
  var idDono = 0;
  var IDS = /* @__PURE__ */ new WeakMap();
  var chaveExata = (ctx, c) => {
    const d = dono(ctx);
    let n2 = IDS.get(d);
    if (n2 == null) {
      n2 = ++idDono;
      IDS.set(d, n2);
    }
    return `${n2}|${c.id}|${c.efeito}`;
  };
  function quadroDoEfeito(ctx, c, tempo, totalDaArte) {
    if (tempo === void 0) {
      const p2 = poster(c.efeito);
      return p2 ? { fonte: p2, w: p2.naturalWidth, h: p2.naturalHeight, alfa: 1 } : null;
    }
    const no = instanteNoEfeito(c, tempo, totalDaArte);
    if (EXATO && no) {
      const q = QUADROS.get(chaveExata(ctx, c));
      if (q) return { fonte: q, w: q.displayWidth, h: q.displayHeight, alfa: no.alfa };
    }
    const mapa = POR_TELA.get(dono(ctx));
    const existente = mapa?.get(`${c.id}|${c.efeito}`);
    if (!no) {
      if (existente && !existente.v.paused) existente.v.pause();
      return null;
    }
    const t2 = tocador(dono(ctx), c);
    if (!t2) return null;
    const v = t2.v;
    if (!EXATO) {
      const andando = t2.ultimo != null && no.local > t2.ultimo && no.local - t2.ultimo < 0.5;
      t2.ultimo = no.local;
      if (andando) {
        if (v.paused) {
          if (!v.seeking) v.currentTime = no.local;
          void v.play().catch(() => void 0);
        } else if (Math.abs(v.currentTime - no.local) > 0.25 && !v.seeking) v.currentTime = no.local;
      } else {
        if (!v.paused) v.pause();
        if (Math.abs(v.currentTime - no.local) > 0.04 && !v.seeking) {
          v.addEventListener("seeked", avisar, { once: true });
          v.currentTime = no.local;
        }
      }
    }
    if (v.readyState >= 2 && v.videoWidth) return { fonte: v, w: v.videoWidth, h: v.videoHeight, alfa: no.alfa };
    const p = poster(c.efeito);
    return p && !EXATO ? { fonte: p, w: p.naturalWidth, h: p.naturalHeight, alfa: no.alfa * 0.6 } : null;
  }
  var RECORTE;
  function criarRecorte() {
    try {
      const tela = document.createElement("canvas");
      const gl = tela.getContext("webgl", { premultipliedAlpha: true, preserveDrawingBuffer: true, alpha: true, antialias: false });
      if (!gl) return null;
      const sh = (tipo, src) => {
        const s = gl.createShader(tipo);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return s;
      };
      const prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, "attribute vec2 p; varying vec2 uv; void main(){ uv = (p + 1.0) * 0.5; uv.y = 1.0 - uv.y; gl_Position = vec4(p, 0.0, 1.0); }"));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, "precision mediump float; varying vec2 uv; uniform sampler2D v; uniform vec4 janela; uniform vec4 bordas; uniform float radial;float borda(float d, float w){ return w <= 0.0 ? 1.0 : smoothstep(0.0, w, d); }void main(){ vec3 c = texture2D(v, uv).rgb; float m = max(c.r, max(c.g, c.b)); float l = dot(c, vec3(0.299, 0.587, 0.114)); float a = smoothstep(0.04, 0.8, l) * smoothstep(0.03, 0.1, m); vec2 q = (uv - janela.xy) / max(janela.zw - janela.xy, vec2(0.0001)); a *= borda(q.x, bordas.x) * borda(1.0 - q.x, bordas.y) * borda(q.y, bordas.z) * borda(1.0 - q.y, bordas.w); if (radial > 0.0) a *= 1.0 - smoothstep(0.55, 1.0, length((q - 0.5) * 2.0)); vec3 cor = c / max(m, 0.001); gl_FragColor = vec4(cor * a, a); }"));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, "p");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const r = { tela, gl, janela: gl.getUniformLocation(prog, "janela"), bordas: gl.getUniformLocation(prog, "bordas"), radial: gl.getUniformLocation(prog, "radial") };
      return recorteTransparente(r) ? r : null;
    } catch {
      return null;
    }
  }
  function recorteTransparente(r) {
    try {
      const preto = document.createElement("canvas");
      preto.width = 4;
      preto.height = 4;
      const pp = preto.getContext("2d");
      if (!pp) return false;
      pp.fillStyle = "#000";
      pp.fillRect(0, 0, 4, 4);
      const { tela, gl } = r;
      tela.width = 4;
      tela.height = 4;
      gl.uniform4f(r.janela, 0, 0, 1, 1);
      gl.uniform4f(r.bordas, 0, 0, 0, 0);
      gl.uniform1f(r.radial, 0);
      gl.viewport(0, 0, 4, 4);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, preto);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      const prova = document.createElement("canvas");
      prova.width = 4;
      prova.height = 4;
      const pc = prova.getContext("2d", { willReadFrequently: true });
      if (!pc) return false;
      pc.fillStyle = "#ff0000";
      pc.fillRect(0, 0, 4, 4);
      pc.drawImage(tela, 0, 0, 4, 4);
      const [vr, vg, vb] = pc.getImageData(2, 2, 1, 1).data;
      return vr > 200 && vg < 60 && vb < 60;
    } catch {
      return false;
    }
  }
  var PONTE = null;
  function precisaDePonte(fonte) {
    return typeof HTMLVideoElement !== "undefined" && fonte instanceof HTMLVideoElement || typeof VideoFrame !== "undefined" && fonte instanceof VideoFrame;
  }
  function pelaPonte(fonte, w, h, limite) {
    if (typeof document === "undefined") return fonte;
    if (!PONTE) PONTE = document.createElement("canvas");
    const s = Math.min(1, Math.max(256, Math.min(1280, limite)) / w);
    const cw = Math.max(2, Math.round(w * s)), ch = Math.max(2, Math.round(h * s));
    if (PONTE.width !== cw || PONTE.height !== ch) {
      PONTE.width = cw;
      PONTE.height = ch;
    }
    const c = PONTE.getContext("2d");
    if (!c) return fonte;
    c.globalCompositeOperation = "copy";
    try {
      c.drawImage(fonte, 0, 0, cw, ch);
    } catch {
      return fonte;
    }
    return PONTE;
  }
  function recortarPreto(fonte, w, h, janela = [0, 0, 1, 1], bordas = [0, 0, 0, 0], radial = false, limite = 1280) {
    if (RECORTE === void 0) RECORTE = typeof document === "undefined" ? null : criarRecorte();
    if (!RECORTE) return null;
    const { tela, gl } = RECORTE;
    gl.uniform4f(RECORTE.janela, ...janela);
    gl.uniform4f(RECORTE.bordas, ...bordas);
    gl.uniform1f(RECORTE.radial, radial ? 1 : 0);
    const s = Math.min(1, Math.max(256, Math.min(1280, limite)) / w);
    const cw = Math.max(2, Math.round(w * s)), ch = Math.max(2, Math.round(h * s));
    if (tela.width !== cw || tela.height !== ch) {
      tela.width = cw;
      tela.height = ch;
    }
    try {
      gl.viewport(0, 0, cw, ch);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fonte);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return tela;
    } catch {
      return null;
    }
  }
  function desenharEfeito(ctx, c, tempo, totalDaArte) {
    const q = quadroDoEfeito(ctx, c, tempo, totalDaArte);
    if (!q || q.alfa <= 0) return;
    const r = Math.max(c.w / q.w, c.h / q.h);
    const dw = q.w * r, dh = q.h * r;
    const y0 = c.ancora === "baixo" ? c.h / 2 - dh : c.ancora === "cima" ? -c.h / 2 : -dh / 2;
    const modo = c.mistura ?? "chave";
    const u0 = (dw - c.w) / 2 / dw, v0 = (-c.h / 2 - y0) / dh;
    const janela = [u0, v0, 1 - u0, v0 + c.h / dh];
    const f = 0.14;
    const bordas = [f, f, c.ancora === "cima" ? f * 0.5 : f, f];
    const tamanhoNaTela = dw * Math.abs(ctx.getTransform().a) * (!EXATO && aparelhoFraco() ? 0.6 : 1);
    const recortado = modo === "chave" ? recortarPreto(q.fonte, q.w, q.h, janela, bordas, efeitoPorId(c.efeito)?.grupo === "explosao", tamanhoNaTela) : null;
    const fonte = recortado ?? (precisaDePonte(q.fonte) ? pelaPonte(q.fonte, q.w, q.h, tamanhoNaTela) : q.fonte);
    ctx.save();
    ctx.beginPath();
    ctx.rect(-c.w / 2, -c.h / 2, c.w, c.h);
    ctx.clip();
    ctx.globalCompositeOperation = recortado ? "source-over" : modo === "chave" ? "screen" : modo;
    ctx.globalAlpha *= q.alfa;
    if (c.espelhar) ctx.scale(-1, 1);
    ctx.drawImage(fonte, -dw / 2, y0, dw, dh);
    ctx.restore();
  }
  var efeitosDo = (d) => d.camadas.filter((c) => c.tipo === "efeito" && c.visivel);
  async function prepararEfeitos(d) {
    const ids = [...new Set(efeitosDo(d).map((c) => c.efeito))];
    await Promise.all(ids.map((id) => new Promise((ok) => {
      if (typeof Image === "undefined") return ok();
      const p = poster(id);
      if (p) return ok();
      const i = POSTERES.get(id);
      const fim = () => ok();
      i.addEventListener("load", fim, { once: true });
      i.addEventListener("error", fim, { once: true });
      setTimeout(fim, 4e3);
    })));
  }

  // src/lib/tabloide/qualidadeRecorte.ts
  var SEM_BORDA = 30;
  var LIMITES = { fracaoMin: 0.03, fracaoMax: 0.995, bordaColada: 0.3, rugosidade: 0.16, comido: 0.03 };
  var ILHA = 0.25;
  function cheios(recorte, w, h) {
    const m = new Uint8Array(w * h);
    for (let i = 0; i < m.length; i++) m[i] = recorte[i * 4 + 3] >= 128 ? 1 : 0;
    return m;
  }
  function partes(marca, w) {
    const n2 = marca.length;
    const rotulo = new Int32Array(n2);
    const pilha = new Int32Array(n2);
    const areas = [0];
    for (let i = 0; i < n2; i++) {
      if (!marca[i] || rotulo[i]) continue;
      const id = areas.length;
      let area = 0, topo = 0;
      pilha[topo++] = i;
      rotulo[i] = id;
      while (topo) {
        const p = pilha[--topo];
        area++;
        const x = p % w;
        if (x > 0 && marca[p - 1] && !rotulo[p - 1]) {
          rotulo[p - 1] = id;
          pilha[topo++] = p - 1;
        }
        if (x < w - 1 && marca[p + 1] && !rotulo[p + 1]) {
          rotulo[p + 1] = id;
          pilha[topo++] = p + 1;
        }
        if (p >= w && marca[p - w] && !rotulo[p - w]) {
          rotulo[p - w] = id;
          pilha[topo++] = p - w;
        }
        if (p < n2 - w && marca[p + w] && !rotulo[p + w]) {
          rotulo[p + w] = id;
          pilha[topo++] = p + w;
        }
      }
      areas.push(area);
    }
    return { rotulo, areas };
  }
  function casco(marca, w, h) {
    const pontos = [];
    for (let y = 0; y < h; y++) {
      let a = -1, b2 = -1;
      for (let x = 0; x < w; x++) if (marca[y * w + x]) {
        if (a < 0) a = x;
        b2 = x;
      }
      if (a >= 0) {
        pontos.push([a, y]);
        if (b2 !== a) pontos.push([b2, y]);
      }
    }
    const saida2 = new Uint8Array(w * h);
    if (pontos.length < 3) return saida2;
    pontos.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const giro = (o, a, b2) => (a[0] - o[0]) * (b2[1] - o[1]) - (a[1] - o[1]) * (b2[0] - o[0]);
    const meia = (lista) => {
      const c = [];
      for (const p of lista) {
        while (c.length >= 2 && giro(c[c.length - 2], c[c.length - 1], p) <= 0) c.pop();
        c.push(p);
      }
      c.pop();
      return c;
    };
    const poligono = [...meia(pontos), ...meia([...pontos].reverse())];
    const min = new Int32Array(h).fill(w), max = new Int32Array(h).fill(-1);
    for (let i = 0; i < poligono.length; i++) {
      const [x0, y0] = poligono[i], [x1, y1] = poligono[(i + 1) % poligono.length];
      const passos = Math.max(1, Math.abs(y1 - y0));
      for (let s = 0; s <= passos; s++) {
        const y = Math.round(y0 + (y1 - y0) * s / passos), x = x0 + (x1 - x0) * s / passos;
        if (Math.floor(x) < min[y]) min[y] = Math.floor(x);
        if (Math.ceil(x) > max[y]) max[y] = Math.ceil(x);
      }
    }
    for (let y = 0; y < h; y++) for (let x = Math.max(0, min[y]); x <= Math.min(w - 1, max[y]); x++) saida2[y * w + x] = 1;
    return saida2;
  }
  function repararMordidas(foto, recorte, w, h, passada = 1) {
    const marca = cheios(recorte, w, h);
    const { rotulo, areas } = partes(marca, w);
    const maior = areas.reduce((a, b2) => Math.max(a, b2), 0);
    if (!maior) return 0;
    for (let i = 0; i < marca.length; i++) {
      if (marca[i] && areas[rotulo[i]] < maior * ILHA) {
        marca[i] = 0;
        recorte[i * 4 + 3] = 0;
      }
    }
    const fecho = casco(marca, w, h);
    const falta = new Uint8Array(w * h);
    let areaDoFecho = 0;
    for (let i = 0; i < falta.length; i++) {
      areaDoFecho += fecho[i];
      falta[i] = fecho[i] && !marca[i] ? 1 : 0;
    }
    const buracos = partes(falta, w);
    const contorno = new Int32Array(buracos.areas.length), semBorda = new Int32Array(buracos.areas.length);
    const aberto = new Uint8Array(buracos.areas.length), soma = new Float64Array(buracos.areas.length * 3);
    const fundo = [0, 0, 0];
    let nFundo = 0;
    for (let p = 0; p < falta.length; p++) {
      if (!fecho[p]) {
        for (let c = 0; c < 3; c++) fundo[c] += foto[p * 4 + c];
        nFundo++;
      }
      const id = buracos.rotulo[p];
      if (!id) continue;
      for (let c = 0; c < 3; c++) soma[id * 3 + c] += foto[p * 4 + c];
      const x = p % w;
      if (x === 0 || x === w - 1 || p < w || p >= falta.length - w || !fecho[p - 1] || !fecho[p + 1] || !fecho[p - w] || !fecho[p + w]) aberto[id] = 1;
    }
    const passos = [1, -1, w, -w];
    for (let p = 0; p < falta.length; p++) {
      const id = buracos.rotulo[p];
      if (!id) continue;
      for (const d of passos) {
        const a = p + 3 * d, b2 = p - 2 * d;
        if (a < 0 || b2 < 0 || a >= falta.length || b2 >= falta.length) continue;
        if (Math.abs(d) === 1 && (Math.floor(a / w) !== Math.floor(p / w) || Math.floor(b2 / w) !== Math.floor(p / w))) continue;
        if (!marca[p + d] || !marca[a] || marca[b2]) continue;
        contorno[id]++;
        const dif = Math.abs(foto[a * 4] - foto[b2 * 4]) + Math.abs(foto[a * 4 + 1] - foto[b2 * 4 + 1]) + Math.abs(foto[a * 4 + 2] - foto[b2 * 4 + 2]);
        if (dif <= SEM_BORDA) semBorda[id]++;
      }
    }
    let reparadas = 0;
    const volta = new Uint8Array(buracos.areas.length);
    for (let id = 1; id < buracos.areas.length; id++) {
      const area = buracos.areas[id];
      if (!aberto[id] && nFundo && area >= areaDoFecho * 2e-3 && area <= areaDoFecho * 0.25) {
        let dif = 0;
        for (let c = 0; c < 3; c++) dif += Math.abs(soma[id * 3 + c] / area - fundo[c] / nFundo);
        if (dif > 60) {
          volta[id] = 1;
          reparadas++;
          continue;
        }
      }
      const fresta = area < areaDoFecho * 2e-3;
      if (contorno[id] < (fresta ? 3 : 12) || area > areaDoFecho * 0.12 || !fresta && area < areaDoFecho * 5e-4) continue;
      if (semBorda[id] / contorno[id] >= (fresta ? 0.5 : 0.75)) {
        volta[id] = 1;
        reparadas++;
      }
    }
    if (reparadas) {
      for (let p = 0; p < falta.length; p++) if (volta[buracos.rotulo[p]]) recorte[p * 4 + 3] = 255;
    }
    const total = reparadas + (reparadas && passada < 3 ? repararMordidas(foto, recorte, w, h, passada + 1) : 0);
    if (passada === 1 && total) {
      const v = new Float32Array(w * h);
      for (let i = 0; i < v.length; i++) v[i] = recorte[i * 4 + 3] >= 128 ? 1 : 0;
      const crescido = borrar(v, w, h, 1);
      for (let i = 0; i < v.length; i++) v[i] = crescido[i] > 1e-3 ? 1 : 0;
      const fechado = borrar(v, w, h, 1);
      for (let i = 0; i < v.length; i++) if (fechado[i] > 0.999) recorte[i * 4 + 3] = 255;
    }
    return total;
  }
  function borrar(v, w, h, r) {
    const a = new Float32Array(v), b2 = new Float32Array(v.length);
    const t2 = 2 * r + 1;
    for (let vez2 = 0; vez2 < 2; vez2++) {
      for (let y = 0; y < h; y++) {
        let s = 0;
        for (let x = -r; x <= r; x++) s += a[y * w + Math.min(w - 1, Math.max(0, x))];
        for (let x = 0; x < w; x++) {
          b2[y * w + x] = s / t2;
          s += a[y * w + Math.min(w - 1, x + r + 1)] - a[y * w + Math.max(0, x - r)];
        }
      }
      for (let x = 0; x < w; x++) {
        let s = 0;
        for (let y = -r; y <= r; y++) s += b2[Math.min(h - 1, Math.max(0, y)) * w + x];
        for (let y = 0; y < h; y++) {
          a[y * w + x] = s / t2;
          s += b2[Math.min(h - 1, y + r + 1) * w + x] - b2[Math.max(0, y - r) * w + x];
        }
      }
    }
    return a;
  }
  function acabamento(foto, recorte, w, h) {
    const n2 = w * h;
    const r = Math.max(1, Math.round(Math.max(w, h) / 1e3));
    const bruto = new Float32Array(n2);
    for (let i = 0; i < n2; i++) bruto[i] = recorte[i * 4 + 3];
    const liso = borrar(bruto, w, h, r);
    const alfa = new Uint8ClampedArray(n2);
    for (let i = 0; i < n2; i++) alfa[i] = (liso[i] - 140) / 90 * 255;
    let miolo = new Uint8Array(n2);
    for (let i = 0; i < n2; i++) miolo[i] = alfa[i] === 255 ? 1 : 0;
    const vizinhos = (i) => {
      const x = i % w, l = [];
      if (x > 0) l.push(i - 1);
      if (x < w - 1) l.push(i + 1);
      if (i >= w) l.push(i - w);
      if (i < n2 - w) l.push(i + w);
      return l;
    };
    for (let vez2 = 0; vez2 <= r; vez2++) {
      const prox = new Uint8Array(miolo);
      for (let i = 0; i < n2; i++) if (miolo[i] && vizinhos(i).some((j) => !miolo[j])) prox[i] = 0;
      miolo = prox;
    }
    for (let i = 0; i < n2; i++) {
      recorte[i * 4] = foto[i * 4];
      recorte[i * 4 + 1] = foto[i * 4 + 1];
      recorte[i * 4 + 2] = foto[i * 4 + 2];
      recorte[i * 4 + 3] = alfa[i];
    }
    for (let vez2 = 0; vez2 < r + 6; vez2++) {
      const proxima = [];
      for (let i = 0; i < n2; i++) {
        if (miolo[i] || !alfa[i]) continue;
        const v = vizinhos(i).filter((j) => miolo[j]);
        if (!v.length) continue;
        for (let c = 0; c < 3; c++) recorte[i * 4 + c] = v.reduce((s, j) => s + recorte[j * 4 + c], 0) / v.length;
        proxima.push(i);
      }
      if (!proxima.length) break;
      for (const i of proxima) miolo[i] = 1;
    }
    for (let i = 0; i < n2; i++) if (!alfa[i]) {
      recorte[i * 4] = 0;
      recorte[i * 4 + 1] = 0;
      recorte[i * 4 + 2] = 0;
    }
  }
  function realcar(rgba, w, h, forca) {
    const n2 = w * h;
    for (let c = 0; c < 3; c++) {
      const v = new Float32Array(n2);
      for (let i = 0; i < n2; i++) v[i] = rgba[i * 4 + c];
      const liso = borrar(v, w, h, 1);
      for (let i = 0; i < n2; i++) if (rgba[i * 4 + 3]) rgba[i * 4 + c] = Math.max(0, Math.min(255, Math.round(v[i] + (v[i] - liso[i]) * forca)));
    }
  }
  function pedacoComido(foto, marca, w, h) {
    const fecho = casco(marca, w, h);
    const canais = [[], [], []];
    let vistos = 0, area = 0;
    for (let i = 0; i < marca.length; i++) {
      area += fecho[i];
      if (!fecho[i] && vistos++ % 7 === 0) for (let c = 0; c < 3; c++) canais[c].push(foto[i * 4 + c]);
    }
    if (!area || !canais[0].length) return 0;
    const fundo = canais.map((v) => v.sort((a, b2) => a - b2)[Math.floor(v.length / 2)]);
    let comido = 0;
    for (let i = 0; i < marca.length; i++) {
      if (!fecho[i] || marca[i]) continue;
      if (Math.abs(foto[i * 4] - fundo[0]) + Math.abs(foto[i * 4 + 1] - fundo[1]) + Math.abs(foto[i * 4 + 2] - fundo[2]) >= 60) comido++;
    }
    return comido / area;
  }
  function inspecionar(recorte, w, h, foto) {
    const marca = cheios(recorte, w, h);
    let area = 0;
    for (let i = 0; i < marca.length; i++) area += marca[i];
    const fracao = area / (w * h);
    let cima = 0, baixo = 0, esq = 0, dir = 0;
    for (let x = 0; x < w; x++) {
      cima += marca[x];
      baixo += marca[(h - 1) * w + x];
    }
    for (let y = 0; y < h; y++) {
      esq += marca[y * w];
      dir += marca[y * w + w - 1];
    }
    const bordaColada = Math.max(cima / w, baixo / w, esq / h, dir / h);
    const r = Math.max(2, Math.round(Math.min(w, h) * 0.012));
    const f = new Float32Array(marca.length);
    for (let i = 0; i < marca.length; i++) f[i] = marca[i];
    const liso = borrar(f, w, h, r);
    let foge = 0, perimetro = 0;
    for (let i = 0; i < marca.length; i++) {
      if ((liso[i] >= 0.5 ? 1 : 0) !== marca[i]) foge++;
      if (marca[i] && (i % w === 0 || !marca[i - 1] || (i + 1) % w === 0 || !marca[i + 1] || i < w || !marca[i - w] || i >= marca.length - w || !marca[i + w])) perimetro++;
    }
    const rugosidade = perimetro ? foge / (perimetro * r) : 0;
    const comido = foto ? pedacoComido(foto, marca, w, h) : 0;
    const defeitos = [];
    if (comido >= LIMITES.comido) defeitos.push("produto-mordido");
    if (fracao < LIMITES.fracaoMin) defeitos.push("sobrou-pouco");
    if (fracao > LIMITES.fracaoMax) defeitos.push("nao-tirou-fundo");
    if (bordaColada >= LIMITES.bordaColada) defeitos.push("foto-cortada");
    if (rugosidade >= LIMITES.rugosidade) defeitos.push("contorno-irregular");
    return { aprovado: !defeitos.length, defeitos, medidas: { fracao, bordaColada, rugosidade, comido } };
  }

  // src/lib/tabloide/recorte.ts
  var dist = (d, i, r, g, b2) => Math.abs(d[i] - r) + Math.abs(d[i + 1] - g) + Math.abs(d[i + 2] - b2);
  function mediana(v) {
    const o = [...v].sort((a, b2) => a - b2);
    return o[Math.floor(o.length / 2)] ?? 0;
  }
  function analisarFundo(p) {
    const { data, width: w, height: h } = p;
    const idx = [];
    const passo = Math.max(1, Math.floor(Math.min(w, h) / 120));
    for (let x = 0; x < w; x += passo) {
      idx.push(x * 4, ((h - 1) * w + x) * 4);
    }
    for (let y = 0; y < h; y += passo) {
      idx.push(y * w * 4, (y * w + w - 1) * 4);
    }
    const cor = [mediana(idx.map((i) => data[i])), mediana(idx.map((i) => data[i + 1])), mediana(idx.map((i) => data[i + 2]))];
    const iguais = idx.filter((i) => dist(data, i, cor[0], cor[1], cor[2]) < 60).length;
    return { cor, uniformidade: idx.length ? iguais / idx.length : 0 };
  }
  function recortarFundo(p, tolerancia = 54) {
    const { data, width: w, height: h } = p;
    if (w < 8 || h < 8) return null;
    const { cor, uniformidade } = analisarFundo(p);
    if (uniformidade < 0.82) return null;
    const [r, g, b2] = cor;
    const visto = new Uint8Array(w * h);
    const fila = new Int32Array(w * h);
    let ini = 0;
    let fim = 0;
    const tentar = (pos) => {
      if (visto[pos]) return;
      if (dist(data, pos * 4, r, g, b2) < tolerancia) {
        visto[pos] = 1;
        fila[fim++] = pos;
      }
    };
    for (let x = 0; x < w; x++) {
      tentar(x);
      tentar((h - 1) * w + x);
    }
    for (let y = 0; y < h; y++) {
      tentar(y * w);
      tentar(y * w + w - 1);
    }
    while (ini < fim) {
      const pos = fila[ini++];
      const x = pos % w;
      if (x > 0) tentar(pos - 1);
      if (x < w - 1) tentar(pos + 1);
      if (pos >= w) tentar(pos - w);
      if (pos < w * (h - 1)) tentar(pos + w);
    }
    const removidos = fim;
    const total = w * h;
    if (removidos < total * 0.04 || removidos > total * 0.96) return null;
    let x0 = w;
    let y0 = h;
    let x1 = -1;
    let y1 = -1;
    const linhaMin = new Int32Array(h).fill(w);
    const linhaMax = new Int32Array(h).fill(-1);
    const colunaMin = new Int32Array(w).fill(h);
    const colunaMax = new Int32Array(w).fill(-1);
    for (let pos = 0; pos < total; pos++) {
      const i = pos * 4;
      if (visto[pos]) {
        data[i + 3] = 0;
        continue;
      }
      const x = pos % w;
      const y = (pos - x) / w;
      if (x < linhaMin[y]) linhaMin[y] = x;
      if (x > linhaMax[y]) linhaMax[y] = x;
      if (y < colunaMin[x]) colunaMin[x] = y;
      if (y > colunaMax[x]) colunaMax[x] = y;
      const vizinhoFundo = x > 0 && visto[pos - 1] || x < w - 1 && visto[pos + 1] || y > 0 && visto[pos - w] || y < h - 1 && visto[pos + w];
      if (vizinhoFundo) {
        const d = dist(data, i, r, g, b2);
        if (d < tolerancia * 2.2) data[i + 3] = Math.round(255 * Math.min(1, Math.max(0.25, d / (tolerancia * 2.2))));
      }
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    if (x1 < x0 || y1 < y0) return null;
    const caixa = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    const sobrou = total - removidos;
    if (sobrou < total * 0.02 || sobrou < caixa.w * caixa.h * 0.4) return null;
    let buracos = 0;
    for (let y = caixa.y; y < caixa.y + caixa.h; y++) {
      for (let x = caixa.x; x < caixa.x + caixa.w; x++) {
        if (visto[y * w + x] && x > linhaMin[y] && x < linhaMax[y] && y > colunaMin[x] && y < colunaMax[x]) buracos++;
      }
    }
    if (buracos > caixa.w * caixa.h * 0.06) return null;
    return caixa;
  }
  function carregar(url, repetiu = false) {
    return new Promise((ok, erro) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.referrerPolicy = "no-referrer";
      img.onload = () => ok(img);
      img.onerror = () => {
        if (repetiu || !/^https?:/.test(url)) {
          erro(new Error("imagem n\xE3o carregou"));
          return;
        }
        carregar(`${url}${url.includes("?") ? "&" : "?"}arte=1`, true).then(ok, erro);
      };
      img.src = url;
    });
  }
  function caixaOpaca(data, w, h, recortada = false) {
    const alfa = (x, y) => data[(y * w + x) * 4 + 3];
    let borda = 0, vazia = 0;
    const passo = Math.max(1, Math.round(Math.max(w, h) / 200));
    for (let x = 0; x < w; x += passo) for (const y of [0, h - 1]) {
      borda++;
      if (alfa(x, y) < 16) vazia++;
    }
    for (let y = 0; y < h; y += passo) for (const x of [0, w - 1]) {
      borda++;
      if (alfa(x, y) < 16) vazia++;
    }
    if (!recortada && (!borda || vazia / borda < 0.5)) return null;
    let x0 = w, y0 = h, x1 = -1, y1 = -1, cheios2 = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (alfa(x, y) >= 16) {
        cheios2++;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
    if (recortada && (cheios2 / (w * h) > 0.995 || cheios2 / (w * h) < 0.02)) return null;
    return x1 < x0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }
  var LADO_PADRAO = 1200;
  var pixelsDe = (img, w, h) => {
    const tela = document.createElement("canvas");
    tela.width = w;
    tela.height = h;
    const ctx = tela.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("sem canvas");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, w, h);
    return ctx.getImageData(0, 0, w, h);
  };
  async function finalizarRecorte(fotoUrl, recorte) {
    const local = URL.createObjectURL(recorte);
    try {
      const [rec, foto] = await Promise.all([carregar(local), carregar(fotoUrl)]);
      const w = rec.naturalWidth, h = rec.naturalHeight;
      const pixels = pixelsDe(rec, w, h), original = pixelsDe(foto, w, h).data;
      repararMordidas(original, pixels.data, w, h);
      const inspecao = inspecionar(pixels.data, w, h, original);
      if (!inspecao.aprovado) return { png: null, inspecao };
      acabamento(original, pixels.data, w, h);
      const caixa = caixaOpaca(pixels.data, w, h, true);
      if (!caixa) return { png: null, inspecao };
      const tela = document.createElement("canvas");
      tela.width = w;
      tela.height = h;
      tela.getContext("2d")?.putImageData(pixels, 0, 0);
      const escala = Math.max(1, Math.min(2.5, LADO_PADRAO / Math.max(caixa.w, caixa.h)));
      const saida2 = document.createElement("canvas");
      saida2.width = Math.round(caixa.w * escala);
      saida2.height = Math.round(caixa.h * escala);
      const ctx = saida2.getContext("2d", { willReadFrequently: true });
      if (!ctx) return { png: null, inspecao };
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(tela, caixa.x, caixa.y, caixa.w, caixa.h, 0, 0, saida2.width, saida2.height);
      const final = ctx.getImageData(0, 0, saida2.width, saida2.height);
      realcar(final.data, saida2.width, saida2.height, escala > 1 ? 0.8 : 0.4);
      ctx.putImageData(final, 0, 0);
      return { png: await new Promise((ok) => saida2.toBlob(ok, "image/png")), inspecao };
    } finally {
      URL.revokeObjectURL(local);
    }
  }
  async function semFundoNoNavegador(url, ladoMax = 1400, caixa) {
    try {
      const img = await carregar(url);
      const escala = Math.min(1, ladoMax / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * escala));
      const h = Math.max(1, Math.round(img.naturalHeight * escala));
      const tela = document.createElement("canvas");
      tela.width = w;
      tela.height = h;
      const ctx = tela.getContext("2d", { willReadFrequently: true });
      if (!ctx) return null;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, w, h);
      const pixels = ctx.getImageData(0, 0, w, h);
      if (!recortarFundo(pixels)) return null;
      apagarSelosSoltos(pixels.data, w, h);
      if (caixa) {
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          if (x < caixa.left || y < caixa.top || x >= caixa.left + caixa.width || y >= caixa.top + caixa.height) pixels.data[(y * w + x) * 4 + 3] = 0;
        }
      }
      ctx.putImageData(pixels, 0, 0);
      return await new Promise((ok) => tela.toBlob(ok, "image/png"));
    } catch {
      return null;
    }
  }
  function apagarSelosSoltos(rgba, w, h) {
    const rot = new Int32Array(w * h).fill(-1);
    const fila = new Int32Array(w * h);
    const partes2 = [];
    for (let p0 = 0; p0 < w * h; p0++) {
      if (rot[p0] >= 0 || rgba[p0 * 4 + 3] < 16) continue;
      const id = partes2.length;
      let ini = 0, fim = 0, area = 0, y0 = h, y1 = -1;
      rot[p0] = id;
      fila[fim++] = p0;
      while (ini < fim) {
        const p = fila[ini++];
        const x = p % w, y = (p - x) / w;
        area++;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
        const viz = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1];
        for (const q of viz) if (q >= 0 && rot[q] < 0 && rgba[q * 4 + 3] >= 16) {
          rot[q] = id;
          fila[fim++] = q;
        }
      }
      partes2.push({ area, y0, y1 });
    }
    if (partes2.length < 2) return 0;
    const principal = partes2.reduce((a, b2) => b2.area > a.area ? b2 : a);
    const sai = partes2.map((pt) => pt !== principal && (pt.y1 < principal.y0 || pt.y0 > principal.y1));
    if (!sai.some(Boolean)) return 0;
    for (let p = 0; p < w * h; p++) if (rot[p] >= 0 && sai[rot[p]]) rgba[p * 4 + 3] = 0;
    return sai.filter(Boolean).length;
  }

  // src/lib/tabloide/fotoPorLink.ts
  var PASSA_FOTO = "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto";
  function linkDaFoto(url, caixa, semFundo = false) {
    return `${PASSA_FOTO}?u=${encodeURIComponent(url)}${semFundo ? "&s=1" : ""}${caixa ? `&c=${caixa.left},${caixa.top},${caixa.width},${caixa.height}` : ""}`;
  }
  var ehFotoPorLink = (url) => url.startsWith(`${PASSA_FOTO}?`);
  function origemDaFoto(url) {
    if (!ehFotoPorLink(url)) return url;
    try {
      return new URL(url).searchParams.get("u") ?? url;
    } catch {
      return url;
    }
  }
  function pedeSemFundo(url) {
    if (!ehFotoPorLink(url)) return false;
    try {
      return new URL(url).searchParams.get("s") === "1";
    } catch {
      return false;
    }
  }
  var linkSemTransformacao = (url) => linkDaFoto(origemDaFoto(url));
  function caixaDoLink(url) {
    if (!ehFotoPorLink(url)) return null;
    try {
      const n2 = (new URL(url).searchParams.get("c") ?? "").split(",").map(Number);
      return n2.length === 4 && n2.every((v) => Number.isFinite(v) && v >= 0) && n2[2] > 0 && n2[3] > 0 ? { left: n2[0], top: n2[1], width: n2[2], height: n2[3] } : null;
    } catch {
      return null;
    }
  }

  // src/lib/studio/efeitosDeImpacto.ts
  var K = (x) => Math.max(0, Math.min(1, x));
  var saida = (p) => 1 - Math.pow(1 - p, 3);
  var sorte = (a, b2) => {
    const n2 = Math.sin(a * 127.1 + b2 * 311.7) * 43758.5453;
    return n2 - Math.floor(n2);
  };
  var LUZES = /* @__PURE__ */ new Map();
  function luz(cor) {
    const ja = LUZES.get(cor);
    if (ja) return ja;
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    if (!g) return null;
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "#ffffff");
    r.addColorStop(0.18, cor);
    r.addColorStop(0.5, `${cor}88`);
    r.addColorStop(1, `${cor}00`);
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    LUZES.set(cor, c);
    return c;
  }
  var CAMERA = { ax: 22, ay: 14, rot: 0.55, zoom: 0.012 };
  function cobrir(W2, H2, k) {
    const r = CAMERA.rot * Math.PI / 180;
    const a = W2 * Math.cos(r) + H2 * Math.sin(r) + 2 * CAMERA.ax * k, b2 = H2 * Math.cos(r) + W2 * Math.sin(r) + 2 * CAMERA.ay * k;
    return Math.max(a / W2, b2 / H2);
  }
  function aplicarCamera(ctx, t2, W2, H2) {
    const k = Math.min(W2, H2) / 1080;
    const dx = CAMERA.ax * k * (0.7 * Math.sin(t2 * 0.9) + 0.3 * Math.sin(t2 * 2.17 + 1.3));
    const dy = CAMERA.ay * k * (0.65 * Math.sin(t2 * 1.23 + 0.7) + 0.35 * Math.sin(t2 * 2.71));
    const rot = CAMERA.rot * (0.75 * Math.sin(t2 * 0.71 + 2.1) + 0.25 * Math.sin(t2 * 1.9)) * Math.PI / 180;
    const s = cobrir(W2, H2, k) + CAMERA.zoom * (0.5 + 0.5 * Math.sin(t2 * 0.43));
    ctx.translate(W2 / 2 + dx, H2 / 2 + dy);
    ctx.rotate(rot);
    ctx.scale(s, s);
    ctx.translate(-W2 / 2, -H2 / 2);
  }
  var CORES_DO_FOGO = ["#ffd166", "#ff9f1c", "#ff6b00", "#ffb703", "#ff3d00"];
  function desenharChamas(ctx, t2, W2, H2) {
    const k = Math.min(W2, H2) / 1080;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 6; i++) {
      const x = W2 * (i + 0.5) / 6 + Math.sin(t2 * 1.3 + i) * 30 * k;
      const r = (H2 * 0.16 + Math.sin(t2 * (2.1 + i * 0.37) + i * 2) * H2 * 0.03) * (0.8 + 0.4 * sorte(i, 9));
      const g = ctx.createRadialGradient(x, H2 + r * 0.25, 0, x, H2 + r * 0.25, r);
      const a = 0.34 + 0.12 * Math.sin(t2 * (3.1 + i * 0.5) + i);
      g.addColorStop(0, `rgba(255,150,30,${a.toFixed(3)})`);
      g.addColorStop(0.55, `rgba(255,70,0,${(a * 0.5).toFixed(3)})`);
      g.addColorStop(1, "rgba(255,40,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, H2 - r, 2 * r, r * 1.3);
    }
    const n2 = 44;
    for (let i = 0; i < n2; i++) {
      const vel = 70 + sorte(i, 1) * 120;
      const ciclo = (H2 + 160 * k) / (vel * k);
      const c = (t2 + sorte(i, 2) * ciclo) % ciclo / ciclo;
      const x = sorte(i, 3) * W2 + (30 + sorte(i, 4) * 40) * k * Math.sin(t2 * (0.6 + sorte(i, 5)) + i);
      const y = H2 + 80 * k - c * (H2 + 160 * k);
      const vida = Math.min(1, c / 0.12, (1 - c) / 0.25);
      const pisca = 0.75 + 0.25 * Math.sin(t2 * (5 + sorte(i, 6) * 4) + i * 2);
      const r = (6 + sorte(i, 7) * 12) * k * 2.4;
      const img = luz(CORES_DO_FOGO[i % CORES_DO_FOGO.length]);
      if (!img || vida <= 0) continue;
      ctx.globalAlpha = Math.max(0, 0.95 * vida * pisca);
      ctx.drawImage(img, x - r, y - r, 2 * r, 2 * r);
    }
    ctx.restore();
  }
  function estrela4(ctx, r) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 - Math.PI / 2;
      const rr = i % 2 === 0 ? r : r * 0.18;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
  }
  function desenharEstrelas(ctx, t2, W2, H2) {
    const k = Math.min(W2, H2) / 1080;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const n2 = 18;
    for (let i = 0; i < n2; i++) {
      const vel = 60 + sorte(i, 11) * 90;
      const caminho2 = W2 + H2 * 0.4 + 200 * k;
      const ciclo = caminho2 / (vel * k);
      const c = (t2 + sorte(i, 12) * ciclo) % ciclo / ciclo;
      const x = -100 * k + c * caminho2;
      const y = sorte(i, 13) * H2 * 1.1 - c * H2 * 0.4 + Math.sin(t2 * 0.8 + i) * 20 * k;
      const pisca = 0.5 + 0.5 * Math.sin(t2 * (3 + sorte(i, 14) * 3) + i * 1.7);
      const r = (16 + sorte(i, 15) * 30) * k * (0.6 + 0.6 * pisca);
      const vida = Math.min(1, c / 0.08, (1 - c) / 0.08);
      if (vida <= 0) continue;
      const cor = i % 3 === 0 ? "#ffe680" : "#ffffff";
      ctx.globalAlpha = Math.max(0, vida * (0.45 + 0.55 * pisca));
      const img = luz(cor);
      if (img) ctx.drawImage(img, x - r * 1.3, y - r * 1.3, r * 2.6, r * 2.6);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t2 * (0.6 + sorte(i, 16)) + i);
      estrela4(ctx, r);
      ctx.fillStyle = cor;
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  function noLugar(ctx, c, e2) {
    ctx.translate(c.x + c.w / 2 + e2.dx, c.y + c.h / 2 + e2.dy);
    const giro = c.rot + e2.rot;
    if (giro) ctx.rotate(giro * Math.PI / 180);
    ctx.scale(e2.escala * e2.ex, e2.escala);
  }
  function tempos(c) {
    const a = c.animacao;
    const ini = a ? a.atraso : 0, dur = a ? Math.max(0.1, a.duracao) : 0.5;
    return { ini, dur, pronto: ini + dur };
  }
  function desenharExplosaoAtras(ctx, c, t2, total, cor) {
    if (!c.visivel || c.opacidade <= 0) return;
    const e2 = estadoNoTempo(c, t2, total);
    if (e2.alfa <= 0) return;
    const { ini, dur } = tempos(c);
    const entra = K((t2 - ini - dur * 0.15) / (dur * 0.9));
    if (entra <= 0) return;
    const R2 = Math.min(c.w, c.h) / 2 * (c.tipo === "selo" && (c.formato ?? "circulo") === "circulo" ? 1.3 : 0.95) * (c.tipo === "selo" && c.formato !== "circulo" && c.formato ? Math.max(c.w, c.h) / Math.min(c.w, c.h) : 1);
    ctx.save();
    ctx.globalAlpha *= c.opacidade * e2.alfa * Math.min(1, entra * 1.5);
    noLugar(ctx, c, e2);
    ctx.rotate(t2 * 18 * Math.PI / 180);
    const s = 0.35 + 0.65 * saida(entra);
    ctx.scale(s, s);
    ctx.beginPath();
    for (let i = 0; i < 32; i++) {
      const a = i * Math.PI / 16;
      const rr = i % 2 === 0 ? R2 : R2 * 0.82;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fillStyle = cor;
    ctx.fill();
    ctx.lineJoin = "round";
    ctx.lineWidth = R2 * 0.05;
    ctx.strokeStyle = "#ffd400";
    ctx.stroke();
    ctx.restore();
  }
  function desenharExplosaoFrente(ctx, c, t2, total) {
    if (!c.visivel || c.opacidade <= 0) return;
    const e2 = estadoNoTempo(c, t2, total);
    if (e2.alfa <= 0) return;
    const { ini, dur, pronto } = tempos(c);
    const d = Math.min(c.w, c.h);
    const r = (t2 - (ini + dur * 0.55)) / 0.85;
    if (r > 0 && r < 1) {
      const cx = c.x + c.w / 2 + e2.dx, cy = c.y + c.h / 2 + e2.dy;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 16; i++) {
        const s = Math.sin(i * 12.9898) * 0.5;
        const ang = i / 16 * Math.PI * 2 + s * 0.4;
        const dist2 = d * (0.55 + 0.5 * (0.5 + s)) * saida(r);
        const rr = d / 300 * (11 * (1 - r) + 2) * 2.2;
        const img = luz(i % 2 ? "#ffd400" : "#ffffff");
        if (!img) continue;
        ctx.globalAlpha = 1 - r;
        ctx.drawImage(img, cx + Math.cos(ang) * dist2 - rr, cy + Math.sin(ang) * dist2 * 0.9 - rr, 2 * rr, 2 * rr);
      }
      ctx.restore();
    }
    const desde = t2 - (pronto + 0.15);
    if (desde > 0) {
      const n2 = desde % 3.2 / 0.75;
      if (n2 < 1) {
        ctx.save();
        ctx.globalAlpha *= c.opacidade * e2.alfa;
        noLugar(ctx, c, e2);
        ctx.beginPath();
        if (c.tipo === "selo" && c.formato === "oval") ctx.ellipse(0, 0, c.w / 2, c.h / 2, 0, 0, Math.PI * 2);
        else if (c.tipo === "selo" && c.formato === "placa") ctx.rect(-c.w / 2, -c.h / 2, c.w, c.h);
        else ctx.arc(0, 0, d / 2, 0, Math.PI * 2);
        ctx.clip();
        const x = -c.w * 0.9 + n2 * c.w * 1.8;
        const g = ctx.createLinearGradient(x - c.w * 0.18, -c.h / 2, x + c.w * 0.18, c.h / 2);
        g.addColorStop(0, "rgba(255,255,255,0)");
        g.addColorStop(0.5, "rgba(255,255,255,0.55)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = g;
        ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
        ctx.restore();
      }
    }
  }
  function indiceDoFundo(d) {
    return d.camadas.findIndex((c) => c.nome === "Fundo oficial" || c.nome === "Fundo");
  }
  function instanteDoImpacto(c) {
    const a = c.animacao;
    return a && (a.tipo === "cair-do-ceu" || a.tipo === "martelo") ? a.atraso + a.duracao : null;
  }
  function tremorDoImpacto(t2, ti, W2, H2) {
    const s = t2 - ti;
    if (s < 0 || s > 0.55) return null;
    const k = Math.min(W2, H2) / 1080 * 34 * Math.pow(1 - s / 0.55, 2);
    return { dx: k * Math.sin(s * 95), dy: k * Math.cos(s * 77) };
  }
  function rachaduras(ctx, cx, cy, R2, cresce) {
    const galho = (x, y, ang, compr, larg, semente, nivel) => {
      const passos = 6;
      const pts = [[x, y]];
      for (let i = 0; i < passos; i++) {
        ang += (sorte(semente, i) - 0.5) * 1.3;
        x += Math.cos(ang) * (compr / passos);
        y += Math.sin(ang) * (compr / passos);
        pts.push([x, y]);
      }
      const tracar = () => {
        ctx.beginPath();
        pts.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py));
        ctx.stroke();
      };
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = "rgba(255,110,20,0.6)";
      ctx.lineWidth = larg * 2.6;
      ctx.shadowColor = "#ff6a00";
      ctx.shadowBlur = larg * 4;
      tracar();
      ctx.restore();
      ctx.strokeStyle = "rgba(15,6,3,0.95)";
      ctx.lineWidth = larg;
      tracar();
      if (nivel < 1) for (let r = 0; r < 2; r++) {
        const k = 2 + r * 2;
        const [bx, by] = pts[k];
        galho(bx, by, ang + (r ? 0.9 : -0.9) * (0.6 + sorte(semente, 40 + r)), compr * 0.42, larg * 0.6, semente * 7 + r + 3, nivel + 1);
      }
    };
    ctx.save();
    ctx.lineJoin = "miter";
    ctx.lineCap = "round";
    for (let g = 0; g < 14; g++) {
      const ang = g / 14 * Math.PI * 2 + (sorte(g, 21) - 0.5) * 0.4;
      galho(cx + Math.cos(ang) * R2 * 0.08, cy + Math.sin(ang) * R2 * 0.05, ang, R2 * (0.45 + 0.4 * sorte(g, 23)) * cresce, Math.max(2, R2 * 0.014), g + 1, 0);
    }
    ctx.restore();
  }
  function desenharQuebraAtras(ctx, c, t2, W2, H2, fogo, real = false) {
    const ti = instanteDoImpacto(c);
    if (ti == null || t2 < ti || !c.visivel) return;
    if (real) {
      if (fogo) desenharFogoNaLogo(ctx, c, t2, Math.min(1, (t2 - ti) / 0.35));
      return;
    }
    const cx = c.x + c.w / 2, cy = c.y + c.h / 2;
    const vw = Math.min(c.w, c.h * 1.4);
    const R2 = Math.max(vw, vw / 1.4) * 0.62;
    const s = t2 - ti;
    ctx.save();
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R2);
    g.addColorStop(0, "rgba(0,0,0,0.55)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - R2, cy - R2, 2 * R2, 2 * R2);
    rachaduras(ctx, cx, cy, R2, Math.min(1, s / 0.2));
    ctx.restore();
    if (fogo) desenharFogoNaLogo(ctx, c, t2, Math.min(1, s / 0.35));
    blocos(ctx, c, s, W2, H2);
  }
  function desenharQuebraFrente(ctx, c, t2, W2, H2, real = false) {
    const ti = instanteDoImpacto(c);
    if (ti == null || !c.visivel) return;
    const s = t2 - ti;
    if (s < 0 || s > 1.6) return;
    const k = Math.min(W2, H2) / 1080;
    const cx = c.x + c.w / 2, cy = c.y + c.h * 0.6;
    ctx.save();
    if (s < 0.2) {
      ctx.fillStyle = `rgba(255,245,220,${(0.7 * (1 - s / 0.2)).toFixed(3)})`;
      ctx.fillRect(0, 0, W2, H2);
    }
    if (real) {
      ctx.restore();
      return;
    }
    for (let i = 0; i < 7; i++) {
      const ang = i / 7 * Math.PI * 2 + sorte(i, 41);
      const d = (120 + 260 * sorte(i, 42)) * k * saida(Math.min(1, s / 1.1));
      const r = (120 + 140 * sorte(i, 43)) * k * (0.6 + s);
      const x = cx + Math.cos(ang) * d * 1.4, y = cy + Math.sin(ang) * d * 0.6;
      const a = Math.max(0, 0.55 * (1 - s / 1.3));
      const p = ctx.createRadialGradient(x, y, 0, x, y, r);
      p.addColorStop(0, `rgba(170,160,150,${a.toFixed(3)})`);
      p.addColorStop(1, "rgba(170,160,150,0)");
      ctx.fillStyle = p;
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    ctx.restore();
  }
  function desenharFogoNaLogo(ctx, c, t2, forca = 1) {
    if (forca <= 0) return;
    const n2 = 16;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < n2; i++) {
      const base2 = c.x + c.w * (0.04 + 0.92 * (i / (n2 - 1)));
      const yb = c.y + c.h * (0.62 + 0.12 * Math.sin(i * 1.7));
      const tremula = 0.75 + 0.25 * Math.sin(t2 * (7 + sorte(i, 71) * 5) + i * 2.1) + 0.12 * Math.sin(t2 * 17 + i);
      const alto = c.h * (0.55 + 0.6 * sorte(i, 72)) * tremula * forca;
      const largo = c.w * (0.07 + 0.05 * sorte(i, 73));
      const balanco = Math.sin(t2 * 3.1 + i) * largo * 0.6;
      const g = ctx.createLinearGradient(base2, yb, base2, yb - alto);
      g.addColorStop(0, "rgba(255,240,170,0.9)");
      g.addColorStop(0.25, "rgba(255,170,30,0.8)");
      g.addColorStop(0.6, "rgba(255,70,0,0.55)");
      g.addColorStop(1, "rgba(180,10,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(base2 - largo, yb);
      ctx.quadraticCurveTo(base2 - largo * 0.9 + balanco * 0.3, yb - alto * 0.55, base2 + balanco, yb - alto);
      ctx.quadraticCurveTo(base2 + largo * 0.9 + balanco * 0.3, yb - alto * 0.55, base2 + largo, yb);
      ctx.closePath();
      ctx.fill();
    }
    for (let i = 0; i < 14; i++) {
      const ciclo = 1.2 + sorte(i, 81);
      const q = (t2 + sorte(i, 82) * ciclo) % ciclo / ciclo;
      const x = c.x + c.w * sorte(i, 83) + Math.sin(t2 * 2 + i) * 14;
      const y = c.y + c.h * 0.5 - q * c.h * 1.1;
      const img = luz(i % 2 ? "#ffb703" : "#ff6b00");
      const r = 10 + 10 * sorte(i, 84);
      if (img) {
        ctx.globalAlpha = forca * Math.min(1, (1 - q) * 1.5);
        ctx.drawImage(img, x - r, y - r, 2 * r, 2 * r);
      }
    }
    ctx.restore();
  }
  function blocos(ctx, c, s, W2, H2) {
    if (s < 0 || s > 1.6) return;
    const k = Math.min(W2, H2) / 1080;
    ctx.save();
    for (let i = 0; i < 26; i++) {
      const lado = i % 2 ? 1 : -1;
      const ang = lado > 0 ? -0.15 - 0.75 * sorte(i, 51) : Math.PI + 0.15 + 0.75 * sorte(i, 51);
      const vel = (700 + 1100 * sorte(i, 52)) * k;
      const x0 = c.x + c.w * (0.08 + 0.84 * sorte(i, 56)), y0 = c.y + c.h * 0.96;
      const x = x0 + Math.cos(ang) * vel * s;
      const y = y0 + Math.sin(ang) * vel * s + 0.5 * 2600 * k * s * s;
      const tam = (16 + 38 * sorte(i, 53)) * k;
      const vida = s > 1.2 ? Math.max(0, 1 - (s - 1.2) / 0.4) : 1;
      ctx.save();
      ctx.globalAlpha = vida;
      ctx.translate(x, y);
      ctx.rotate(s * (4 + 8 * sorte(i, 54)) * (i % 2 ? 1 : -1));
      ctx.beginPath();
      const lados = 5 + i % 3;
      for (let v = 0; v < lados; v++) {
        const a2 = v / lados * Math.PI * 2;
        const rr = tam * (0.6 + 0.5 * sorte(i, 60 + v));
        ctx.lineTo(Math.cos(a2) * rr, Math.sin(a2) * rr * 0.8);
      }
      ctx.closePath();
      const cinza = 120 + Math.floor(70 * sorte(i, 55));
      ctx.fillStyle = `rgb(${cinza},${cinza - 8},${cinza - 18})`;
      ctx.fill();
      ctx.lineWidth = 2 * k;
      ctx.strokeStyle = "rgba(40,30,25,0.7)";
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // src/lib/studio/desenhar.ts
  var FOGO_PROIBIDO = /* @__PURE__ */ new Set(["Brasas (efeito)", "Fogo no ch\xE3o (efeito)", "Explos\xE3o do pre\xE7o (efeito)"]);
  var GUARDA_SEM_FUNDO = "sm-produto-sem-fundo-v2";
  async function recorteGuardado(src) {
    try {
      const c = await caches.open(GUARDA_SEM_FUNDO);
      const r = await c.match(src);
      return r ? await r.blob() : null;
    } catch {
      return null;
    }
  }
  async function guardarRecorte(src, png) {
    try {
      const c = await caches.open(GUARDA_SEM_FUNDO);
      await c.put(src, new Response(png, { headers: { "Content-Type": "image/png" } }));
    } catch {
    }
  }
  var imagemDoBlob = (png) => new Promise((ok) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => ok(null);
    i.src = URL.createObjectURL(png);
  });
  function temFundo(img) {
    try {
      const lado = 64, k = lado / Math.max(img.naturalWidth, img.naturalHeight);
      const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const x = c.getContext("2d", { willReadFrequently: true });
      if (!x) return false;
      x.drawImage(img, 0, 0, w, h);
      const d = x.getImageData(0, 0, w, h).data;
      let opacos = 0, total = 0;
      const ver = (px, py) => {
        total++;
        if (d[(py * w + px) * 4 + 3] > 240) opacos++;
      };
      for (let px = 0; px < w; px++) {
        ver(px, 0);
        ver(px, h - 1);
      }
      for (let py = 0; py < h; py++) {
        ver(0, py);
        ver(w - 1, py);
      }
      return opacos / total > 0.6;
    } catch {
      return false;
    }
  }
  var filaDeRecortes = Promise.resolve();
  async function produtoSemFundo(src, img, forcar = false) {
    if (!(forcar || pedeSemFundo(src)) || !temFundo(img)) return img;
    const guardado = await recorteGuardado(src);
    if (guardado) return await imagemDoBlob(guardado) ?? img;
    const vez2 = filaDeRecortes.then(async () => {
      const original = linkSemTransformacao(src);
      const bruto = await semFundoNoNavegador(original, 1400, caixaDoLink(src));
      if (!bruto) return null;
      const { png: png2 } = await finalizarRecorte(original, bruto);
      return png2;
    }).catch(() => null);
    filaDeRecortes = vez2;
    const png = await vez2;
    if (!png) return img;
    void guardarRecorte(src, png);
    return await imagemDoBlob(png) ?? img;
  }
  var cache = /* @__PURE__ */ new Map();
  function carregarImagem(src) {
    let p = cache.get(src);
    if (p) return p;
    if (pedeSemFundo(src)) {
      p = carregarImagemSimples(src).then((i) => i ? produtoSemFundo(src, i) : null);
      cache.set(src, p);
      void p.then((i) => {
        if (!i) cache.delete(src);
      });
      return p;
    }
    return carregarImagemSimples(src);
  }
  var ehCamadaDeProduto = (nome) => /^Produto( \d+)?$/.test(nome);
  var cacheDoProduto = /* @__PURE__ */ new Map();
  function carregarImagemDoProduto(src) {
    let p = cacheDoProduto.get(src);
    if (p) return p;
    p = carregarImagem(src).then((i) => i ? produtoSemFundo(src, i, true) : null);
    cacheDoProduto.set(src, p);
    void p.then((i) => {
      if (!i) cacheDoProduto.delete(src);
    });
    return p;
  }
  var cacheSimples = /* @__PURE__ */ new Map();
  function carregarImagemSimples(src) {
    const cache2 = cacheSimples;
    let p = cache2.get(src);
    if (!p && src.startsWith("logo3d:")) {
      p = (async () => {
        try {
          const cfg = JSON.parse(decodeURIComponent(src.slice(7)));
          return await logoParaImagem(cfg);
        } catch {
          return null;
        }
      })();
      cache2.set(src, p);
      return p;
    }
    if (!p) {
      p = new Promise((ok) => {
        const externa = /^https?:/.test(src) && !src.startsWith(location.origin);
        const i = new Image();
        if (externa) i.crossOrigin = "anonymous";
        i.onload = () => ok(i);
        let tentou = false;
        i.onerror = () => {
          if (externa && !tentou) {
            tentou = true;
            i.src = `${src}${src.includes("?") ? "&" : "?"}arte=1`;
            return;
          }
          cache2.delete(src);
          ok(null);
        };
        i.src = src;
      });
      cache2.set(src, p);
    }
    return p;
  }
  async function prepararDocumento(d) {
    await Promise.all(fontesDo(d).map(carregarFonteStudio));
    const mapa = /* @__PURE__ */ new Map();
    const deProduto = new Set(d.camadas.filter((c) => c.tipo === "imagem" && ehCamadaDeProduto(c.nome)).map((c) => c.src));
    await Promise.all([...imagensDo(d).map(async (s) => {
      const i = await (deProduto.has(s) ? carregarImagemDoProduto(s) : carregarImagem(s));
      if (i) mapa.set(s, i);
    }), prepararEfeitos(d)]);
    nomeAcimaDoProduto(d, mapa);
    return mapa;
  }
  var faixaVisivel = /* @__PURE__ */ new WeakMap();
  function visivelDaFoto(img) {
    const g = faixaVisivel.get(img);
    if (g) return g;
    let r = [0, 1, 0, 1];
    try {
      const lado = 128, k = lado / Math.max(img.naturalWidth, img.naturalHeight);
      const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const x = c.getContext("2d", { willReadFrequently: true });
      if (x) {
        x.drawImage(img, 0, 0, w, h);
        const dd = x.getImageData(0, 0, w, h).data;
        const tem = (px, py) => dd[(py * w + px) * 4 + 3] > 40;
        const linhaTem = (py) => {
          for (let px = 0; px < w; px++) if (tem(px, py)) return true;
          return false;
        };
        const colunaTem = (px) => {
          for (let py = 0; py < h; py++) if (tem(px, py)) return true;
          return false;
        };
        let t2 = 0;
        while (t2 < h && !linhaTem(t2)) t2++;
        let b2 = h - 1;
        while (b2 > t2 && !linhaTem(b2)) b2--;
        let l = 0;
        while (l < w && !colunaTem(l)) l++;
        let d = w - 1;
        while (d > l && !colunaTem(d)) d--;
        if (t2 < h && l < w) r = [t2 / h, (b2 + 1) / h, l / w, (d + 1) / w];
      }
    } catch {
    }
    faixaVisivel.set(img, r);
    return r;
  }
  var AREA_PADRAO_DO_PRODUTO = 0.42;
  function geometriaDaImagem(c, img) {
    const nw = img.naturalWidth, nh = img.naturalHeight;
    if (c.ajuste === "conter" && ehCamadaDeProduto(c.nome)) {
      const [t2, b2, l, r] = visivelDaFoto(img);
      const vw = Math.max(1, (r - l) * nw), vh = Math.max(1, (b2 - t2) * nh);
      const s2 = Math.min(c.w / vw, c.h / vh, Math.sqrt(AREA_PADRAO_DO_PRODUTO * c.w * c.h / (vw * vh))) * Math.max(1, c.zoom);
      const x = c.x + (c.w - vw * s2) * (c.focoX / 100) - l * nw * s2;
      const y = c.y + (c.h - vh * s2) * (c.focoY / 100) - t2 * nh * s2;
      return [x, y, nw * s2, nh * s2];
    }
    const s = (c.ajuste === "conter" ? Math.min : Math.max)(c.w / nw, c.h / nh) * Math.max(1, c.zoom);
    return [c.x + (c.w - nw * s) * (c.focoX / 100), c.y + (c.h - nh * s) * (c.focoY / 100), nw * s, nh * s];
  }
  function limitesDaImagem(c, img) {
    const [, y0, , dh] = geometriaDaImagem(c, img);
    const [t2, b2] = visivelDaFoto(img);
    return [Math.max(c.ajuste === "conter" ? -Infinity : c.y, y0 + dh * t2), Math.min(c.ajuste === "conter" ? Infinity : c.y + c.h, y0 + dh * b2)];
  }
  var baseDoNome = /* @__PURE__ */ new WeakMap();
  function nomeAcimaDoProduto(d, mapa) {
    const nome = d.camadas.find((c) => c.tipo === "texto" && c.nome === "Nome do produto" && !!c.acimaDoProduto && c.visivel !== false);
    if (!nome) return;
    const produtos = d.camadas.filter((c) => c.tipo === "imagem" && ehCamadaDeProduto(c.nome) && c.visivel !== false && c.w > 0 && c.h > 0);
    const base2 = baseDoNome.get(nome) ?? { y: nome.y, h: nome.h, tamanho: nome.tamanho };
    baseDoNome.set(nome, base2);
    let topo = Infinity, fundo = -Infinity, esquerda = Infinity, direita = -Infinity;
    for (const p of produtos) {
      const img = mapa.get(p.src);
      if (!img?.naturalWidth || !img.naturalHeight) continue;
      const [t2, b2] = limitesDaImagem(p, img);
      topo = Math.min(topo, t2);
      fundo = Math.max(fundo, b2);
      esquerda = Math.min(esquerda, p.x);
      direita = Math.max(direita, p.x + p.w);
    }
    if (!Number.isFinite(topo)) return;
    const cruza = Math.min(nome.x + nome.w, direita) - Math.max(nome.x, esquerda);
    if (cruza < Math.min(nome.w, direita - esquerda) * 0.3 || base2.y + base2.h / 2 > (topo + fundo) / 2) return;
    let limite = 0;
    for (const l of d.camadas) {
      if (!/^Logo( |$)|^Sua logo$/.test(l.nome) || l.visivel === false) continue;
      if (l.y + l.h / 2 > base2.y + base2.h) continue;
      if (Math.min(nome.x + nome.w, l.x + l.w) - Math.max(nome.x, l.x) <= 0) continue;
      const img = l.tipo === "imagem" ? mapa.get(l.src) : void 0;
      limite = Math.max(limite, l.tipo === "imagem" && img?.naturalWidth ? limitesDaImagem(l, img)[1] : l.y + l.h);
    }
    limite += 8;
    const folga = Math.min(72, Math.max(30, base2.h * 0.4));
    let k = 1, y = topo - folga - base2.h;
    if (y < limite) {
      const cabe = (topo - folga - limite) / base2.h;
      k = cabe >= 0.6 ? cabe : 1;
      y = cabe >= 0.6 ? topo - folga - base2.h * k : limite;
    }
    for (const s of d.camadas) {
      if (s.tipo !== "selo" || s.visivel === false) continue;
      const lado = Math.min(nome.x + nome.w, s.x + s.w) - Math.max(nome.x, s.x);
      if (lado <= 0 || s.y < base2.y + base2.h) continue;
      y = Math.max(limite, Math.min(y, s.y - 8 - base2.h * k));
    }
    nome.tamanho = base2.tamanho * k;
    nome.h = base2.h * k;
    nome.y = y;
  }
  function preenchimento(ctx, cor, degrade, w, h) {
    if (!degrade) return cor;
    const a = degrade.angulo * Math.PI / 180;
    const r = (Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a))) / 2;
    const g = ctx.createLinearGradient(-Math.cos(a) * r, -Math.sin(a) * r, Math.cos(a) * r, Math.sin(a) * r);
    g.addColorStop(0, degrade.de);
    if (degrade.meio) g.addColorStop(0.5, degrade.meio);
    g.addColorStop(1, degrade.para);
    return g;
  }
  function sombra(ctx, c, escala) {
    if (!c.sombra) {
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      return;
    }
    ctx.shadowColor = c.sombra.cor;
    ctx.shadowBlur = c.sombra.desfoque * escala;
    ctx.shadowOffsetX = c.sombra.dx * escala;
    ctx.shadowOffsetY = c.sombra.dy * escala;
  }
  function caminho(ctx, x, y, w, h, r) {
    ctx.beginPath();
    const raio = Math.max(0, Math.min(r, w / 2, h / 2));
    if (raio && "roundRect" in ctx) ctx.roundRect(x, y, w, h, raio);
    else ctx.rect(x, y, w, h);
  }
  function desenharForma(ctx, c) {
    if (c.inclinacao) ctx.transform(1, 0, Math.tan(c.inclinacao * Math.PI / 180), 1, 0, 0);
    ctx.fillStyle = preenchimento(ctx, c.cor, c.degrade, c.w, c.h);
    if (c.forma === "elipse") {
      ctx.beginPath();
      ctx.ellipse(0, 0, c.w / 2, c.h / 2, 0, 0, Math.PI * 2);
    } else caminho(ctx, -c.w / 2, -c.h / 2, c.w, c.h, c.raio);
    ctx.fill();
    if (c.borda?.largura) {
      ctx.lineWidth = c.borda.largura;
      ctx.strokeStyle = c.borda.cor;
      ctx.stroke();
    }
  }
  function desenharImagem(ctx, c, img, e2) {
    const recorte = c.ajuste === "conter" && !!c.sombra && c.zoom <= 1;
    if (c.sombra && !recorte) {
      ctx.fillStyle = "#000";
      caminho(ctx, -c.w / 2, -c.h / 2, c.w, c.h, c.raio);
      ctx.fill();
    }
    if (!recorte) {
      ctx.shadowColor = "transparent";
      caminho(ctx, -c.w / 2, -c.h / 2, c.w, c.h, c.raio);
      ctx.clip();
    }
    if (!img) {
      ctx.shadowColor = "transparent";
      ctx.fillStyle = "rgba(255,255,255,.08)";
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      return;
    }
    const [gx, gy, dw, dh] = geometriaDaImagem(c, img);
    const dx = gx - c.x - c.w / 2;
    const dy = gy - c.y - c.h / 2;
    const filtros = [c.brilho !== 100 && `brightness(${c.brilho}%)`, c.contraste !== 100 && `contrast(${c.contraste}%)`, c.saturacao !== 100 && `saturate(${c.saturacao}%)`, !!c.matiz && `hue-rotate(${c.matiz}deg)`, c.desfoque > 0 && `blur(${c.desfoque * e2}px)`].filter(Boolean).join(" ");
    if (filtros) ctx.filter = filtros;
    if (c.espelhar) {
      ctx.scale(-1, 1);
      ctx.drawImage(img, -dx - dw, dy, dw, dh);
    } else ctx.drawImage(img, dx, dy, dw, dh);
    ctx.filter = "none";
  }
  function comEspacamento(ctx, px) {
    const c = ctx;
    if ("letterSpacing" in c) c.letterSpacing = `${px}px`;
  }
  function desenharTexto(ctx, c) {
    if (c.caber && c.w > 0) {
      ctx.font = fonteCanvas(c.fonte, c.tamanho, c.peso, c.italico);
      comEspacamento(ctx, c.espacamento * c.tamanho);
      const inteiras = (c.maiusculas ? c.texto.toLocaleUpperCase("pt-BR") : c.texto).split("\n");
      const maior = Math.max(1, ...inteiras.map((l) => ctx.measureText(l).width));
      if (maior > c.w * 0.98) c = { ...c, tamanho: Math.max(6, c.tamanho * c.w * 0.98 / maior) };
    }
    const linhas = linhasDoTexto(c);
    const lh = c.tamanho * c.entrelinha;
    ctx.font = fonteCanvas(c.fonte, c.tamanho, c.peso, c.italico);
    comEspacamento(ctx, c.espacamento * c.tamanho);
    ctx.textBaseline = "middle";
    ctx.textAlign = c.alinhamento;
    const larguras = linhas.map((l) => ctx.measureText(l).width);
    const m = c.fundo?.margem ?? 0;
    const topo = -c.h / 2;
    const xLinha = c.alinhamento === "left" ? -c.w / 2 + m : c.alinhamento === "right" ? c.w / 2 - m : 0;
    if (c.fundo) {
      const largura = c.fundo.cheio ? c.w : Math.min(c.w, Math.max(...larguras) + 2 * m);
      const x0 = c.fundo.cheio ? -c.w / 2 : c.alinhamento === "left" ? -c.w / 2 : c.alinhamento === "right" ? c.w / 2 - largura : -largura / 2;
      ctx.fillStyle = c.fundo.cor;
      caminho(ctx, x0, topo, largura, c.h, c.fundo.raio);
      ctx.fill();
      ctx.shadowColor = "transparent";
      if (c.fundo.borda?.largura) {
        ctx.lineWidth = c.fundo.borda.largura;
        ctx.strokeStyle = c.fundo.borda.cor;
        ctx.stroke();
      }
    }
    const y0 = topo + (c.fundo ? m * 0.55 : 0) + lh / 2;
    const fill = preenchimento(ctx, c.cor, c.degrade, c.w, c.h);
    const altoDaLetra = ctx.measureText("H").actualBoundingBoxAscent;
    if (altoDaLetra > 0) ctx.textBaseline = "alphabetic";
    const ajuste = altoDaLetra > 0 ? altoDaLetra / 2 + (c.fundo?.cheio ? altoDaLetra * 0.12 : 0) : 0;
    linhas.forEach((l, i) => {
      const y = y0 + i * lh + ajuste;
      if (c.contorno?.largura) {
        const s = ctx.shadowColor;
        ctx.shadowColor = "transparent";
        ctx.lineJoin = "round";
        ctx.lineWidth = c.contorno.largura * 2;
        ctx.strokeStyle = c.contorno.cor;
        ctx.strokeText(l, xLinha, y);
        ctx.shadowColor = s;
      }
      ctx.fillStyle = c.corUltimaLinha && i === linhas.length - 1 && linhas.length > 1 ? c.corUltimaLinha : fill;
      ctx.fillText(l, xLinha, y);
    });
    comEspacamento(ctx, 0);
  }
  function clarear(hex, f) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
    if (!m) return hex;
    const n2 = parseInt(m[1], 16);
    const canal = (v) => Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f));
    return `rgb(${canal(n2 >> 16)}, ${canal(n2 >> 8 & 255)}, ${canal(n2 & 255)})`;
  }
  function quente(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
    if (!m) return hex;
    const n2 = parseInt(m[1], 16);
    return `rgb(${Math.round((n2 >> 16) * 0.98)}, ${Math.round((n2 >> 8 & 255) * 0.8)}, ${Math.round((n2 & 255) * 0.35)})`;
  }
  function desenharSeloRealista(ctx, c) {
    const r = Math.min(c.w, c.h) / 2;
    const g = ctx.createRadialGradient(-r * 0.32, -r * 0.38, r * 0.05, 0, 0, r);
    g.addColorStop(0, clarear(c.cor, 0.45));
    g.addColorStop(0.55, c.cor);
    g.addColorStop(1, quente(c.cor));
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.shadowColor = "transparent";
    const aro = r * 0.06;
    ctx.lineWidth = aro;
    ctx.strokeStyle = c.borda;
    ctx.beginPath();
    ctx.arc(0, 0, r - aro / 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = r * 0.018;
    ctx.strokeStyle = clarear(c.cor, -0.4);
    ctx.beginPath();
    ctx.arc(0, 0, r - aro - r * 0.01, 0, Math.PI * 2);
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r - aro, 0, Math.PI * 2);
    ctx.clip();
    const b2 = ctx.createLinearGradient(0, -r, 0, -r * 0.1);
    b2.addColorStop(0, "rgba(255,255,255,.55)");
    b2.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = b2;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.52, r * 0.78, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    textosDoSelo(ctx, c, true);
  }
  function textosDoSelo(ctx, c, relevo) {
    const medir = (txt, tam, f) => {
      ctx.font = f === "valor" ? fonteCanvas(c.fonte, tam) : fonteCanvas("poppins", tam, 800);
      const m = ctx.measureText(txt);
      return { largura: m.width, sobe: m.actualBoundingBoxAscent || tam * 0.75, desce: m.actualBoundingBoxDescent || 0 };
    };
    const r = Math.min(c.w, c.h) / 2;
    const arr = arranjoDoBalao({ ...c, classico: !c.realista && (c.formato ?? "circulo") === "circulo" }, medir);
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    const corValor = c.corValor || c.corTexto;
    const contorno = c.contornoValor?.largura ? c.contornoValor : null;
    const valor = (p, cor) => {
      if (!p) return;
      ctx.font = fonteCanvas(c.fonte, p.tamanho);
      if (contorno) {
        ctx.lineJoin = "round";
        ctx.lineWidth = contorno.largura * (r / 100);
        ctx.strokeStyle = contorno.cor;
        ctx.strokeText(p.texto, p.x, p.y);
      }
      if (relevo && !contorno) {
        ctx.shadowColor = clarear(c.corTexto, -0.45);
        ctx.shadowOffsetY = r * 0.025;
      }
      ctx.fillStyle = cor;
      ctx.fillText(p.texto, p.x, p.y);
      ctx.shadowColor = "transparent";
      ctx.shadowOffsetY = 0;
    };
    valor(arr.moeda, c.corMoeda || corValor);
    valor(arr.valor, corValor);
    valor(arr.sufixo, corValor);
    const detalhe = (p, cor) => {
      if (!p) return;
      ctx.font = fonteCanvas("poppins", p.tamanho, 800);
      if (c.formato === "estrela") {
        ctx.lineJoin = "round";
        ctx.lineWidth = Math.max(3, p.tamanho * 0.22);
        ctx.strokeStyle = "#ffffff";
        ctx.strokeText(p.texto, p.x, p.y);
      }
      ctx.fillStyle = cor;
      ctx.fillText(p.texto, p.x, p.y);
    };
    detalhe(arr.topo, c.corTopo || c.corTexto);
    detalhe(arr.base, c.corTexto);
  }
  function desenharBalaoReto(ctx, c) {
    const oval = c.formato === "oval";
    const contorno = (w2, h2) => {
      ctx.beginPath();
      if (oval) ctx.ellipse(0, 0, w2 / 2, h2 / 2, 0, 0, Math.PI * 2);
      else caminho(ctx, -w2 / 2, -h2 / 2, w2, h2, h2 * 0.22);
    };
    const aro = c.aroFora ? Math.max(3, c.h * 0.04) : 0;
    if (c.aroFora) {
      contorno(c.w, c.h);
      ctx.fillStyle = c.aroFora;
      ctx.fill();
      ctx.shadowColor = "transparent";
    }
    const w = c.w - 2 * aro, h = c.h - 2 * aro;
    const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    g.addColorStop(0, c.cor);
    g.addColorStop(1, c.corFim || c.cor);
    contorno(w, h);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.lineWidth = Math.max(3, c.h * 0.05);
    ctx.strokeStyle = c.borda;
    contorno(w, h);
    ctx.stroke();
    textosDoSelo(ctx, c, false);
  }
  function desenharBalaoEstrela(ctx, c) {
    const rx = c.w / 2, ry = c.h / 2, pontas = 18;
    ctx.beginPath();
    for (let k = 0; k < pontas * 2; k++) {
      const a = k / (pontas * 2) * Math.PI * 2 - Math.PI / 2;
      const f = k % 2 ? 0.8 : 1;
      const x = Math.cos(a) * rx * f, y = Math.sin(a) * ry * f;
      if (k) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = c.aroFora || c.cor;
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(3, Math.min(c.w, c.h) * 0.03);
    ctx.strokeStyle = c.borda;
    ctx.stroke();
    const medir = (txt, tam, f) => {
      ctx.font = f === "valor" ? fonteCanvas(c.fonte, tam) : fonteCanvas("poppins", tam, 800);
      const m = ctx.measureText(txt);
      return { largura: m.width, sobe: m.actualBoundingBoxAscent || tam * 0.75, desce: m.actualBoundingBoxDescent || 0 };
    };
    const arr = arranjoDoBalao(c, medir);
    const cy = arr.valor.y - arr.valor.tamanho * 0.36;
    const ow = c.w * 0.74, oh = Math.min(c.h * 0.5, arr.valor.tamanho * 1.3);
    ctx.beginPath();
    ctx.ellipse(0, cy, ow / 2 + Math.max(3, c.h * 0.02), oh / 2 + Math.max(3, c.h * 0.02), 0, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    const g = ctx.createLinearGradient(0, cy - oh / 2, 0, cy + oh / 2);
    g.addColorStop(0, c.cor);
    g.addColorStop(1, c.corFim || c.cor);
    ctx.beginPath();
    ctx.ellipse(0, cy, ow / 2, oh / 2, 0, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = Math.max(4, c.h * 0.035);
    ctx.strokeStyle = c.borda;
    ctx.stroke();
    textosDoSelo(ctx, c, false);
  }
  function desenharSelo(ctx, c) {
    if (c.formato === "estrela") {
      desenharBalaoEstrela(ctx, c);
      return;
    }
    if (c.formato === "oval" || c.formato === "placa") {
      desenharBalaoReto(ctx, c);
      return;
    }
    if (c.realista) {
      desenharSeloRealista(ctx, c);
      return;
    }
    const r = Math.min(c.w, c.h) / 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = c.cor;
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.lineWidth = r * 0.055;
    ctx.strokeStyle = c.borda;
    ctx.beginPath();
    ctx.arc(0, 0, r - ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.stroke();
    textosDoSelo(ctx, c, false);
  }
  function desenharLetreiro(ctx, c, tempo) {
    const l = c.letreiro;
    ctx.fillStyle = l.fundo;
    ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
    ctx.shadowColor = "transparent";
    ctx.save();
    ctx.beginPath();
    ctx.rect(-c.w / 2, -c.h / 2, c.w, c.h);
    ctx.clip();
    ctx.font = fonteCanvas(c.fonte, c.tamanho, c.peso, c.italico);
    const txt = c.maiusculas ? c.texto.toUpperCase() : c.texto;
    const periodo = ctx.measureText(txt).width + c.tamanho * 2;
    const alto = ctx.measureText("H").actualBoundingBoxAscent || c.tamanho * 0.7;
    ctx.fillStyle = c.cor;
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    const passo = (tempo * l.velocidade % periodo + periodo) % periodo;
    const inicio = l.sentido === "direita" ? -c.w / 2 - periodo + passo : -c.w / 2 - passo;
    for (let x = inicio; x < c.w / 2; x += periodo) ctx.fillText(txt, x, alto / 2);
    ctx.restore();
  }
  function desenharItens(ctx, c) {
    const t2 = c.tamanho;
    ctx.font = fonteCanvas(c.fonte, t2, 700);
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    let x = -c.w / 2, y = -c.h / 2 + t2 * 0.725;
    for (const item of c.itens) {
      const r = t2 * 0.72;
      ctx.lineWidth = t2 * 0.13;
      ctx.strokeStyle = c.destaque;
      ctx.beginPath();
      ctx.arc(x + r, y, r - ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = t2 * 0.14;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(x + r * 0.55, y + r * 0.02);
      ctx.lineTo(x + r * 0.88, y + r * 0.34);
      ctx.lineTo(x + r * 1.46, y - r * 0.32);
      ctx.stroke();
      ctx.fillStyle = c.cor;
      ctx.fillText(item, x + r * 2 + t2 * 0.35, y);
      if (c.vertical) y += t2 * 1.75;
      else x += r * 2 + t2 * 0.35 + ctx.measureText(item).width + t2 * 1.1;
    }
  }
  function desenharVaga(ctx, c) {
    const r = Math.min(c.w, c.h) * 0.08, lw = Math.max(2, Math.min(c.w, c.h) * 0.014);
    ctx.save();
    caminho(ctx, -c.w / 2 + lw / 2, -c.h / 2 + lw / 2, c.w - lw, c.h - lw, r);
    ctx.fillStyle = "rgba(255,255,255,.08)";
    ctx.fill();
    ctx.setLineDash([lw * 4, lw * 3]);
    ctx.lineWidth = lw;
    ctx.strokeStyle = c.cor;
    ctx.stroke();
    ctx.restore();
    const linhas = c.texto.split(/s+/).filter(Boolean);
    const t2 = Math.min(c.h * 0.78 / Math.max(1, linhas.length), c.w * 0.8 / Math.max(...linhas.map((l) => l.length * 0.5), 1));
    ctx.font = fonteCanvas("anton", t2, 400);
    ctx.fillStyle = c.cor;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    linhas.forEach((l, i) => ctx.fillText(l, 0, (i - (linhas.length - 1) / 2) * t2 * 1.02));
  }
  function iconeDaRede(ctx, rede, t2, cor, destaque) {
    const h = t2 / 2;
    ctx.lineWidth = t2 * 0.1;
    ctx.strokeStyle = cor;
    ctx.fillStyle = cor;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (rede === "instagram") {
      caminho(ctx, -h, -h, t2, t2, t2 * 0.28);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, t2 * 0.22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(t2 * 0.27, -t2 * 0.27, t2 * 0.05, 0, Math.PI * 2);
      ctx.fill();
    } else if (rede === "facebook") {
      caminho(ctx, -h, -h, t2, t2, t2 * 0.18);
      ctx.fill();
      ctx.fillStyle = destaque;
      ctx.font = fonteCanvas("poppins", t2 * 0.85, 900);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("f", t2 * 0.08, t2 * 0.08);
    } else if (rede === "youtube") {
      caminho(ctx, -t2 * 0.65, -t2 * 0.4, t2 * 1.3, t2 * 0.8, t2 * 0.22);
      ctx.fill();
      ctx.fillStyle = destaque;
      ctx.beginPath();
      ctx.moveTo(-t2 * 0.14, -t2 * 0.2);
      ctx.lineTo(t2 * 0.22, 0);
      ctx.lineTo(-t2 * 0.14, t2 * 0.2);
      ctx.closePath();
      ctx.fill();
    } else if (rede === "loja") {
      ctx.beginPath();
      ctx.moveTo(-h, -h * 0.8);
      ctx.lineTo(-h * 0.62, -h * 0.8);
      ctx.lineTo(-h * 0.3, h * 0.35);
      ctx.lineTo(h * 0.75, h * 0.35);
      ctx.lineTo(h, -h * 0.45);
      ctx.lineTo(-h * 0.5, -h * 0.45);
      ctx.stroke();
      for (const x of [-h * 0.2, h * 0.6]) {
        ctx.beginPath();
        ctx.arc(x, h * 0.75, t2 * 0.08, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (rede === "tiktok") {
      ctx.lineWidth = t2 * 0.16;
      ctx.beginPath();
      ctx.moveTo(t2 * 0.05, -h);
      ctx.lineTo(t2 * 0.05, h * 0.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-t2 * 0.13, h * 0.45, t2 * 0.18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(t2 * 0.05, -h);
      ctx.quadraticCurveTo(t2 * 0.12, -h * 0.4, h, -h * 0.35);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, -t2 * 0.04, h * 0.88, Math.PI * 0.72, Math.PI * 2.62);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-h * 0.62, h * 0.55);
      ctx.lineTo(-h * 0.9, h * 0.95);
      ctx.lineTo(-h * 0.35, h * 0.8);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -t2 * 0.04, h * 0.38, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  function desenharRedes(ctx, c) {
    const n2 = c.redes.length;
    if (!n2) return;
    const comNome = c.redes.some((r) => r.nome.trim());
    const casa = c.w / n2;
    const t2 = Math.min(comNome ? c.h * 0.58 : c.h * 0.9, casa * 0.62);
    const tNome = Math.min(c.h * 0.24, casa * 0.17);
    const yIcone = comNome ? -c.h / 2 + t2 / 2 + c.h * 0.03 : 0;
    c.redes.forEach((r, i) => {
      const x = -c.w / 2 + casa * (i + 0.5);
      ctx.save();
      ctx.translate(x, yIcone);
      iconeDaRede(ctx, r.rede, t2, c.cor, c.destaque);
      ctx.restore();
      if (r.nome.trim()) {
        ctx.font = fonteCanvas(c.fonte, tNome, 800);
        ctx.fillStyle = c.cor;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        let nome = r.nome.trim();
        while (nome.length > 3 && ctx.measureText(nome).width > casa * 0.96) nome = `${nome.slice(0, -2)}\u2026`;
        ctx.fillText(nome, x, yIcone + t2 / 2 + c.h * 0.06);
      }
    });
  }
  function desenharConteudo(ctx, c, imgs, escala, a, tempo, total = 8) {
    if (c.tipo === "efeito") {
      desenharEfeito(ctx, c, tempo, total);
      return;
    }
    sombra(ctx, c, escala);
    if (c.tipo === "forma") desenharForma(ctx, c);
    else if (c.tipo === "imagem") desenharImagem(ctx, a && a.zoom !== 1 ? { ...c, zoom: Math.max(1, c.zoom) * a.zoom } : c, imgs.get(c.src), escala);
    else if (c.tipo === "texto" && c.letreiro) desenharLetreiro(ctx, c, tempo ?? 0);
    else if (c.tipo === "texto") desenharTexto(ctx, a?.letras != null ? { ...c, texto: c.texto.slice(0, a.letras) } : c);
    else if (c.tipo === "selo") desenharSelo(ctx, c);
    else if (c.tipo === "vaga") desenharVaga(ctx, c);
    else if (c.tipo === "redes") desenharRedes(ctx, c);
    else desenharItens(ctx, c);
  }
  var SPRITES = /* @__PURE__ */ new Map();
  function spriteDaCamada(c, imgs, escala) {
    const { animacao: _a, x: _x, y: _y, rot: _r, opacidade: _o, id: _i, ...forma2 } = c;
    const src = c.src;
    const chave = `${escala.toFixed(4)}|${src && imgs.get(src) ? 1 : 0}|${JSON.stringify(forma2)}`;
    const achado = SPRITES.get(chave);
    if (achado) {
      SPRITES.delete(chave);
      SPRITES.set(chave, achado);
      return achado;
    }
    const extraSombra = c.sombra ? c.sombra.desfoque * 2 + Math.abs(c.sombra.dx) + Math.abs(c.sombra.dy) : 0;
    const m = Math.ceil((c.tipo === "imagem" || c.tipo === "forma" ? 6 : Math.min(500, Math.max(c.w, c.h) * 0.45)) + extraSombra);
    const W2 = c.w + 2 * m, H2 = c.h + 2 * m;
    const lw = Math.ceil(W2 * escala), lh = Math.ceil(H2 * escala);
    if (lw < 1 || lh < 1 || lw * lh > 9e6) return null;
    const tela = document.createElement("canvas");
    tela.width = lw;
    tela.height = lh;
    const g = tela.getContext("2d");
    if (!g) return null;
    g.setTransform(escala, 0, 0, escala, 0, 0);
    g.translate(W2 / 2, H2 / 2);
    desenharConteudo(g, c, imgs, escala, null);
    const s = { tela, m };
    SPRITES.set(chave, s);
    if (SPRITES.size > 160) SPRITES.delete(SPRITES.keys().next().value);
    return s;
  }
  function desenharCamada(ctx, c, imgs, escala, tempo, total = 8, rapido = false) {
    if (!c.visivel || c.opacidade <= 0) return;
    const a = tempo === void 0 ? null : estadoNoTempo(c, tempo, total);
    if (a && a.alfa <= 0) return;
    ctx.save();
    ctx.globalAlpha *= c.opacidade * (a?.alfa ?? 1);
    ctx.translate(c.x + c.w / 2 + (a?.dx ?? 0), c.y + c.h / 2 + (a?.dy ?? 0));
    const giro = c.rot + (a?.rot ?? 0);
    if (giro) ctx.rotate(giro * Math.PI / 180);
    if (a && (a.escala !== 1 || a.ex !== 1)) ctx.scale(a.escala * a.ex, a.escala);
    const vivo = c.tipo === "efeito" || c.tipo === "texto" && (c.letreiro || a?.letras != null) || a != null && a.zoom !== 1;
    const sp = rapido && !vivo ? spriteDaCamada(c, imgs, escala) : null;
    if (sp) {
      ctx.shadowColor = "transparent";
      ctx.drawImage(sp.tela, -c.w / 2 - sp.m, -c.h / 2 - sp.m, c.w + 2 * sp.m, c.h + 2 * sp.m);
    } else desenharConteudo(ctx, c, imgs, escala, a, tempo, total);
    ctx.restore();
  }
  var CAMADAS_DE_DESTAQUE = /* @__PURE__ */ new Set(["Nome do produto", "Pre\xE7o", "Logo do in\xEDcio", "Logo da campanha", "Logo da loja", "Logo do palco", "Frase da abertura", "Frase do fechamento"]);
  var ehDestaque = (nome) => ehCamadaDeProduto(nome) || CAMADAS_DE_DESTAQUE.has(nome);
  function realceDoFundo(ctx, d, w, h, escala) {
    const alvo = d.camadas.filter((c) => c.visivel !== false && c.w > 0 && c.h > 0 && ehDestaque(c.nome));
    if (!alvo.length) return;
    const x0 = Math.min(...alvo.map((c) => c.x)), y0 = Math.min(...alvo.map((c) => c.y));
    const x1 = Math.max(...alvo.map((c) => c.x + c.w)), y1 = Math.max(...alvo.map((c) => c.y + c.h));
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const limpo = Math.hypot(x1 - x0, y1 - y0) / 2 * 1.08;
    const fora = Math.hypot(w, h) * 0.62;
    if (!(fora > limpo)) return;
    const raio = Math.max(2, Math.round(Math.hypot(w, h) * escala * 6e-3));
    const cw = ctx.canvas.width, chh = ctx.canvas.height;
    const borrado = document.createElement("canvas");
    borrado.width = cw;
    borrado.height = chh;
    const bx = borrado.getContext("2d");
    if (bx) {
      bx.filter = `blur(${raio}px)`;
      bx.drawImage(ctx.canvas, 0, 0);
      bx.filter = "none";
      const m = bx.createRadialGradient(cx * escala, cy * escala, limpo * escala, cx * escala, cy * escala, fora * escala);
      m.addColorStop(0, "rgba(0,0,0,1)");
      m.addColorStop(1, "rgba(0,0,0,0)");
      bx.globalCompositeOperation = "destination-out";
      bx.fillStyle = m;
      bx.fillRect(0, 0, cw, chh);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(borrado, 0, 0);
      ctx.restore();
    }
    const g = ctx.createRadialGradient(cx, cy, limpo, cx, cy, fora);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,0.28)");
    ctx.save();
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
  function desenharDocumento(ctx, d, imgs, escala = 1, ocultar, tempo, rapido = false) {
    const total = duracaoDoVideo(d);
    const { w, h } = TAMANHO_DOC[d.formato];
    ctx.save();
    ctx.setTransform(escala, 0, 0, escala, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = d.fundo;
    ctx.fillRect(0, 0, w, h);
    const fx = tempo !== void 0 && d.efeitos ? { ...d.efeitos, chamas: false, explosao: false } : null;
    const iFundo = fx ? indiceDoFundo(d) : -1;
    const particulas = () => {
      if (fx?.chamas) desenharChamas(ctx, tempo, w, h);
      if (fx?.estrelas) desenharEstrelas(ctx, tempo, w, h);
    };
    if (fx && iFundo < 0) particulas();
    if (fx?.quebra) for (const c of d.camadas) {
      const ti = instanteDoImpacto(c);
      const tr = ti != null ? tremorDoImpacto(tempo, ti, w, h) : null;
      if (tr) {
        ctx.translate(tr.dx, tr.dy);
        break;
      }
    }
    d.camadas.forEach((c, i) => {
      if (c.id === ocultar) return;
      if (c.tipo === "efeito" && FOGO_PROIBIDO.has(c.nome)) return;
      if (fx && (fx.quebra || fx.fogo) && instanteDoImpacto(c) != null) {
        const ti = instanteDoImpacto(c);
        if (fx.quebra) desenharQuebraAtras(ctx, c, tempo, w, h, !!fx.fogo, !!fx.quebraReal);
        else if (tempo >= ti) desenharFogoNaLogo(ctx, c, tempo, Math.min(1, (tempo - ti) / 0.35));
        desenharCamada(ctx, c, imgs, escala, tempo, total, rapido);
        if (fx.quebra) desenharQuebraFrente(ctx, c, tempo, w, h, !!fx.quebraReal);
        if (i === iFundo) particulas();
        return;
      }
      if (fx?.camera && i === iFundo) {
        ctx.save();
        aplicarCamera(ctx, tempo, w, h);
        desenharCamada(ctx, c, imgs, escala, tempo, total, rapido);
        ctx.restore();
      } else if (fx?.explosao && c.nome === "Pre\xE7o") {
        desenharExplosaoAtras(ctx, c, tempo, total, d.corTema ?? "#d40c0c");
        desenharCamada(ctx, c, imgs, escala, tempo, total, rapido);
        desenharExplosaoFrente(ctx, c, tempo, total);
      } else desenharCamada(ctx, c, imgs, escala, tempo, total, rapido);
      if (fx && i === iFundo) particulas();
      if (d.vinhetaProduto && c.nome === "Fundo oficial") realceDoFundo(ctx, d, w, h, escala);
    });
    ctx.restore();
  }

  // src/lib/studio/video/linha.ts
  var AJUSTES_NEUTROS = { brilho: 100, contraste: 100, saturacao: 100, matiz: 0, desfoque: 0, vinheta: 0 };
  var seq2 = 0;
  var idNovo = (p = "v") => `${p}-${Date.now().toString(36)}-${(seq2++).toString(36)}`;
  var projetoVazio = (formato = "16:9") => ({ versao: 1, tipo: "video", formato, fundo: "#000000", clipes: [], sobreposicoes: [], audios: [] });
  function novoClipe(tipo, src, nome, o = {}) {
    const duracaoArquivo = o.duracaoArquivo ?? 0;
    return {
      id: idNovo("c"),
      tipo,
      nome,
      src,
      documento: null,
      duracaoArquivo,
      inicio: 0,
      fim: tipo === "video" ? duracaoArquivo : 0,
      duracao: tipo === "video" ? 0 : 4,
      velocidade: 1,
      volume: 1,
      mudo: false,
      filtro: "nenhum",
      ajustes: { ...AJUSTES_NEUTROS },
      ajuste: "cobrir",
      zoomDe: 1,
      zoomPara: tipo === "imagem" ? 1.08 : 1,
      focoX: 50,
      focoY: 50,
      girar: 0,
      espelhar: false,
      transicao: { tipo: "dissolver", duracao: 0.5 },
      somEntra: 0,
      somSai: 0,
      ...o
    };
  }
  var duracaoDoClipe = (c) => c.tipo === "video" ? Math.max(0.1, (c.fim - c.inicio) / Math.max(0.1, c.velocidade)) : Math.max(0.1, c.duracao);
  function transicaoEntre(clipes, i) {
    const a = clipes[i], b2 = clipes[i + 1];
    if (!a || !b2 || a.transicao.tipo === "corte") return 0;
    return Math.max(0, Math.min(a.transicao.duracao, duracaoDoClipe(a) / 2, duracaoDoClipe(b2) / 2));
  }
  function inicios(clipes) {
    const out = [];
    let t2 = 0;
    clipes.forEach((c, i) => {
      out.push(t2);
      t2 += duracaoDoClipe(c) - transicaoEntre(clipes, i);
    });
    return out;
  }

  // stub:@/integrations/supabase/client
  var supabase = new Proxy({}, { get: () => () => {
  } });

  // src/lib/studio/segmentosDeOferta.ts
  var AVISO_DE_BEBIDA = "BEBA COM MODERA\xC7\xC3O. VENDA PROIBIDA PARA MENORES DE 18 ANOS. Imagens ilustrativas \xB7 Ofertas v\xE1lidas enquanto durarem os estoques.";
  var C2 = (l) => l.join("\n");
  var SEGMENTOS_DE_OFERTA = [
    {
      id: "padaria",
      nome: "Padaria",
      descricao: "Padarias, confeitarias e caf\xE9s \xB7 p\xE3es, bolos, frios e caf\xE9 da manh\xE3",
      segmentoDoCatalogo: "alimentacao",
      botoes: ["PADARIA", "OFERTAS", "FRESQUINHO"],
      corBotao: "#b8661a",
      corTelefone: "#7a3e0b",
      corEndereco: "#7d1428",
      corRedes: "#7d1428",
      cesta: C2(["P\xE3o de Forma Wickbold 500g 7,99", "Bolo de Coco Seven Boys 250g 9,49", "Bolo de Laranja Seven Boys 250g 9,49", "Wafer Chocolate 70g Bauducco 3,49", "Wafer Morango 70g Bauducco 3,49", "Hot Dog Wickbold 400g 6,99", "Hamburger Original Wickbold 360g 7,49", "Chantilly 1L Fleischmann 24,90", "Bolo Formigueiro Seven Boys 250g 9,49", "Panettone ZERO 400g Bauducco 29,90", "Wafer Brigadeiro 70g Bauducco 3,49", "Chantilly 500ml Fleischmann 14,90", "Wafer Lim\xE3o 70g Bauducco 3,49", "Bolo Marmore Seven Boys 250g 9,49", "Do Forno Brioche Wickbold 400g 12,90", "Chocottone Lata 750g Bauducco 49,90"])
    },
    {
      id: "adega",
      nome: "Adega",
      descricao: "Adegas, distribuidoras e conveni\xEAncias \xB7 cervejas, vinhos, destilados e gelo \xB7 a advert\xEAncia \u201Cbeba com modera\xE7\xE3o\u201D j\xE1 vem no encarte",
      segmentoDoCatalogo: "supermercados",
      botoes: ["ADEGA", "OFERTAS", "GELADA"],
      corBotao: "#6e0a26",
      corTelefone: "#6e0a26",
      corEndereco: "#16161c",
      corRedes: "#6e0a26",
      aviso: AVISO_DE_BEBIDA,
      cesta: C2(["Whisky Johnnie Walker Red Label 1L 99,90", "Whisky Johnnie Walker Black Label 1L 12 Anos 189,90", "Vodka Smirnoff 998ml 39,90", "Conhaque Dreher 900ml 19,90", "Cerveja Heineken Lata 350ml 4,99", "Whisky Escoc\xEAs Blended Red Label Johnnie Walker 750ml 89,90", "Whisky Johnnie Walker Blonde 750ml 99,90", "Whisky Johnnie Walker Double Black 1L 229,90"])
    },
    {
      id: "acougue",
      nome: "A\xE7ougue",
      descricao: "A\xE7ougues e casas de carne \xB7 carnes, aves, embutidos e churrasco",
      segmentoDoCatalogo: "supermercados",
      botoes: ["A\xC7OUGUE", "CHURRASCO", "OFERTAS"],
      corBotao: "#b3121f",
      corTelefone: "#b3121f",
      corEndereco: "#1f1f1f",
      corRedes: "#b3121f",
      cesta: C2(["Picanha Masterboi kg 69,90", "Alcatra Masterboi kg 42,90", "Patinho Masterboi kg 38,90", "Ac\xE9m Masterboi kg 29,90", "Fraldinha Masterboi kg 44,90", "Maminha Masterboi kg 46,90", "Cupim Masterboi kg 36,90", "M\xFAsculo Masterboi kg 27,90", "Cox\xE3o Duro Masterboi kg 34,90", "Lagarto Masterboi kg 39,90", "Coxa 1kg Seara 13,90", "Mortadela Seara kg 9,90", "Paio 370g Perdig\xE3o 12,90", "Kibe 500g Perdig\xE3o 14,90", "Charque Masterboi 500g 39,90", "Baby Beef Masterboi kg 54,90"])
    },
    {
      id: "suplementos",
      nome: "Suplementos",
      descricao: "Lojas de suplementos, academias e nutri\xE7\xE3o esportiva \xB7 whey, creatina, pr\xE9-treino e vitaminas",
      segmentoDoCatalogo: "fitness",
      botoes: ["SUPLEMENTOS", "OFERTAS", "TREINO"],
      corBotao: "#e85600",
      corTelefone: "#a33800",
      corEndereco: "#17171c",
      corRedes: "#e85600",
      cesta: C2(["Whey Pro 1kg \u2014 Max Titanium 129,90", "Creatina Power 300g 3VS Nutrition 89,90", "Whey Isolado 900g 3VS Nutrition 189,90", "Beef Protein 900g Integralm\xE9dica 119,90", "Glutamina 3VS Nutrition 300g 59,90", "BCAA HYDRO 300g 3VS Nutrition 69,90", "Horus 300g Amora Max Titanium 99,90", "2Hot 200G Uva Max Titanium 79,90", "Beta Alanina 200g 3VS Nutrition 79,90", "Cafe\xEDna 200mg 3VS Nutrition 34,90", "Vitamina C 1000mg 3VS Nutrition 29,90", "Horus 300g Citrus Max Titanium 99,90", "2Hot 200G Tangerina Max Titanium 79,90", "Femme Burn 90g Soldiers Nutrition 69,90", "MCT em P\xF3 200g 3VS Nutrition 59,90", "Palatinose 300g 3VS Nutrition 59,90"])
    },
    {
      id: "hortifruti",
      nome: "Quitanda e Hortifr\xFAti",
      descricao: "Quitandas, hortifr\xFAtis e sacol\xF5es \xB7 frutas, legumes, verduras, temperos e ovos",
      segmentoDoCatalogo: "supermercados",
      botoes: ["HORTIFR\xDATI", "FRESQUINHO", "OFERTAS"],
      corBotao: "#2c9a27",
      corTelefone: "#176412",
      corEndereco: "#b04f00",
      corRedes: "#2c9a27",
      cesta: C2(["Ma\xE7\xE3 Gala kg 9,99", "Laranja Pera kg 3,99", "Tomate kg 5,99", "Cebola kg 4,99", "Banana Prata kg 4,49", "Batata kg 3,99", "Cenoura kg 4,49", "Alface Crespa un 2,99", "Mam\xE3o Formosa kg 5,99", "Melancia kg 2,99", "Lim\xE3o Taiti kg 4,99", "Abacaxi P\xE9rola un 6,99", "Manga Palmer kg 6,99", "Uva Thompson kg 12,99", "Piment\xE3o Verde kg 7,99", "Chuchu kg 3,99"])
    },
    {
      id: "pet",
      nome: "Pet Shop",
      descricao: "Pet shops e agropecu\xE1rias \xB7 ra\xE7\xF5es, petiscos, higiene e acess\xF3rios",
      segmentoDoCatalogo: "pet",
      botoes: ["PET SHOP", "OFERTAS", "RA\xC7\xC3O"],
      corBotao: "#6a2fd6",
      corTelefone: "#0a5d75",
      corEndereco: "#3f1491",
      corRedes: "#6a2fd6",
      cesta: C2(["Cat Chow Castrados sabor frango Purina 1kg 39,90", "Pro Plan Hipoalerg\xEAnico Adulto Purina 2kg 189,90", "Fancy Feast Supremo Carne Purina 85g 4,99", "Friskies Purina 1kg 29,90", "Pate Adultos sabor Carne Special Dog 280g 3,99", "Carne Adultos Special Dog 15kg 99,90", "Dentalife Gatos Adultos Frango Purina 40g 14,90", "Fancy Feast Petit Filet Salm\xE3o Purina 85g 4,99", "Pate Filhotes sabor Carne Special Dog 280g 3,99", "Cat Chow Carne para gato adulto Purina 1kg 39,90", "Pro Plan Cuidado Urin\xE1rio Adulto Purina 2kg 199,90", "Fancy Feast Demi Glace Frango Purina 85g 4,99", "Super Premium Natural Special Dog 10kg 149,90", "Pate Adultos sabor Frango Special Dog 280g 3,99", "Fancy Feast Casserole Atum e Salm\xE3o Purina 85g 4,99", "Vegetales Adultos Special Dog 15kg 99,90"])
    },
    {
      id: "beleza",
      nome: "Beleza e Perfumaria",
      descricao: "Perfumarias, lojas de cosm\xE9ticos e sal\xF5es \xB7 perfumes, cabelos, pele e maquiagem",
      segmentoDoCatalogo: "beleza",
      botoes: ["BELEZA", "OFERTAS", "PERFUMARIA"],
      corBotao: "#e5257a",
      corTelefone: "#a00f52",
      corEndereco: "#6a1b9a",
      corRedes: "#e5257a",
      cesta: C2(["Empire Deo Col\xF4nia 100ml Hinode 159,90", "Grace Deo Col\xF4nia 100ml Hinode 149,90", "Dream Cream 450g Lola Cosmetics 69,90", "Purple Oil 50ml Lola Cosmetics 49,90", "Sabonete l\xEDquido Nivea 250ml 19,90", "Grand Deo Col\xF4nia 100ml Hinode 159,90", "Joyful Deo Col\xF4nia 100ml Hinode 139,90", "Venyx Deo Col\xF4nia 100ml Hinode 149,90", "S\xE9rum Grace la Rose 40g Hinode 89,90", "H Men Deo Col\xF4nia 75ml Hinode 119,90", "Rebelle Deo Col\xF4nia 75ml Hinode 119,90", "Kajal Retratil Hinode un 29,90", "Blossy Deo Col\xF4nia 75 ml Hinode 99,90", "Dazzle Deo Col\xF4nia 60ml Hinode 89,90", "Aerosol Nivea 150ml 16,90", "Gel Dental Pr\xF3 Basic 90g Hinode 12,90"])
    },
    {
      id: "eletronicos",
      nome: "Eletr\xF4nicos e Tecnologia",
      descricao: "Lojas de celulares, inform\xE1tica e eletr\xF4nicos \xB7 aparelhos, acess\xF3rios e assist\xEAncia",
      segmentoDoCatalogo: "tecnologia",
      botoes: ["TECNOLOGIA", "OFERTAS", "CELULARES"],
      corBotao: "#1450d4",
      corTelefone: "#0a2f8f",
      corEndereco: "#121628",
      corRedes: "#1450d4",
      cesta: C2(["Fone de Ouvido TWS WF510 Preto Pulse Multilaser un 129,90", "Caixa De Som Torre Double 12 Pol 2300w Bluetooth Pulse Multilaser un 899,90", "Fritadeira El\xE9trica Air Fryer 6L 1500W 127V Multi Multilaser un 349,90", "Controle Gamer Com Fio USB 2.0 Khron Warrior Multilaser un 79,90", "Mouse Classic Box \xD3ptico USB 1200dpi Preto Multilaser un 19,90", "Bateria General Purpose 9V 1 Unidade Panasonic un 14,90", "Pipoqueira El\xE9trica 127V 1200W Vermelha Multi Multilaser un 149,90", "PILHA ALC D C/2 Ourolux un 24,90"])
    },
    {
      id: "moda",
      nome: "Moda",
      descricao: "Lojas de roupas, cal\xE7ados e acess\xF3rios \xB7 cole\xE7\xE3o, liquida\xE7\xE3o e promo\xE7\xF5es",
      segmentoDoCatalogo: "moda",
      botoes: ["MODA", "LIQUIDA\xC7\xC3O", "OFERTAS"],
      corBotao: "#e3245a",
      corTelefone: "#9c0f3a",
      corEndereco: "#151515",
      corRedes: "#e3245a",
      cesta: C2(["Camiseta B\xE1sica Feminina Slim Em Algod\xE3o Branco Malwee un 49,90", "Blusa Feminina Box Larga Manga Curta Em Jeans Leve Azul Malwee un 129,90", "Regata B\xE1sica Feminina Detalhe Costura Frontal Em Malha Viscose Canelada Off White Malwee un 69,90", "Vestido Infantil Rodado Decote Reto Em Algod\xE3o Kids Azul Malwee un 89,90", "Bermuda Infantil Menino Em Moletom Sem Flanela Kids Azul Escuro Malwee un 59,90", "T\xEAnis Corre Max Preto Olympikus un 399,90", "T\xEAnis Corre 5 Branco Olympikus un 349,90", "T\xEAnis Neblina Feminino Roxo Olympikus un 249,90"])
    }
  ];
  var idDaArte = (s) => `${s}-em-oferta`;
  var pastaDoPalcoDe = (s) => `palco-de-ofertas-${s}`;
  var logoDoSegmento = (s) => `/studio/logos/ofertas-${s}.webp`;

  // src/lib/studio/logosDePromocao.ts
  var LOGOS_DE_PROMOCAO = [
    { id: "promocao-liquida-ano-novo-dourado", nome: "Liquida Ano Novo", url: "/studio/logos/promocao/liquida-ano-novo-dourado-2fb1df10.png", miniatura: "/studio/logos/promocao/liquida-ano-novo-dourado-2fb1df10-mini.webp", largura: 1469, altura: 1071, oficial: true, pasta: "fim-de-ano", espacos: { "textos": [{ "id": "placa", "rotulo": "Na placa marrom", "caixa": [470, 864, 540, 104], "alturaUtil": 104, "cor": "#ffffff", "degrade": ["#ffffff", "#ececec"], "sombra": { "cor": "rgba(40, 15, 0, 0.6)", "x": 0, "y": 4, "desfoque": 4 }, "fonte": "montserrat", "peso": 900, "maxTamanho": 78 }] } },
    { id: "promocao-black-friday-etiqueta-pendurada-vermelho", nome: "Black Friday (etiqueta pendurada)", url: "/studio/logos/promocao/black-friday-etiqueta-pendurada-vermelho-860086f1.png", miniatura: "/studio/logos/promocao/black-friday-etiqueta-pendurada-vermelho-860086f1-mini.webp", largura: 1024, altura: 1536, oficial: true, pasta: "black-friday" },
    { id: "promocao-black-friday-etiqueta-vermelho", nome: "Black Friday (etiqueta)", url: "/studio/logos/promocao/black-friday-etiqueta-vermelho-10a01f2f.png", miniatura: "/studio/logos/promocao/black-friday-etiqueta-vermelho-10a01f2f-mini.webp", largura: 1024, altura: 1536, oficial: true, pasta: "black-friday" },
    { id: "promocao-oferta-da-virada-50-off-vermelho", nome: "Oferta da Virada 50% OFF (vermelha)", url: "/studio/logos/promocao/oferta-da-virada-50-off-vermelho-57e033d9.png", miniatura: "/studio/logos/promocao/oferta-da-virada-50-off-vermelho-57e033d9-mini.webp", largura: 1702, altura: 924, oficial: true, pasta: "fim-de-ano" },
    { id: "promocao-oferta-da-virada-50-off", nome: "Oferta da Virada 50% OFF", url: "/studio/logos/promocao/oferta-da-virada-50-off-0a7435a4.png", miniatura: "/studio/logos/promocao/oferta-da-virada-50-off-0a7435a4-mini.webp", largura: 1708, altura: 921, oficial: true, pasta: "fim-de-ano" },
    { id: "promocao-ofertas-da-virada-relogio", nome: "Ofertas da Virada (rel\xF3gio)", url: "/studio/logos/promocao/ofertas-da-virada-relogio-dd1697d9.png", miniatura: "/studio/logos/promocao/ofertas-da-virada-relogio-dd1697d9-mini.webp", largura: 1313, altura: 1198, oficial: true, pasta: "fim-de-ano" },
    { id: "promocao-saldao-de-ano-novo-faixa", nome: "Sald\xE3o de Ano Novo (fita dourada)", url: "/studio/logos/promocao/saldao-de-ano-novo-faixa-09745aa3.png", miniatura: "/studio/logos/promocao/saldao-de-ano-novo-faixa-09745aa3-mini.webp", largura: 1536, altura: 1024, oficial: true, pasta: "fim-de-ano", espacos: { "textos": [{ "id": "fita", "rotulo": "Na fita dourada", "caixa": [340, 670, 620, 200], "arco": { "cx": 698, "cy": 2259, "r": 1509, "de": -102.3, "ate": -81.4 }, "cor": "#5a2a00", "degrade": ["#7a3c00", "#3a1a00"], "sombra": { "cor": "rgba(255, 240, 180, 0.55)", "x": 0, "y": 2, "desfoque": 2 }, "fonte": "montserrat", "peso": 900, "maxTamanho": 110, "alturaUtil": 124, "entreLinhas": 0.42 }] } },
    { id: "promocao-ano-novo-relogio-faixa", nome: "Ano Novo (rel\xF3gio e fita)", url: "/studio/logos/promocao/ano-novo-relogio-faixa-cbbb4b97.png", miniatura: "/studio/logos/promocao/ano-novo-relogio-faixa-cbbb4b97-mini.webp", largura: 1231, altura: 1277, oficial: true, pasta: "fim-de-ano", espacos: { "textos": [{ "id": "fita", "rotulo": "Na fita vermelha", "caixa": [430, 770, 600, 260], "arco": { "cx": 1022, "cy": 2209, "r": 1366, "de": -113.6, "ate": -91.8 }, "cor": "#ffe7a0", "degrade": ["#fff6d2", "#f0bd45"], "contorno": { "cor": "#6e0808", "largura": 3 }, "sombra": { "cor": "rgba(60, 0, 0, 0.5)", "x": 0, "y": 5, "desfoque": 4 }, "fonte": "montserrat", "peso": 900, "maxTamanho": 110, "alturaUtil": 100, "entreLinhas": 0.42 }] } },
    { id: "promocao-mes-das-maes", nome: "M\xEAs das M\xE3es", url: "/studio/logos/promocao/mes-das-maes-49edaf6b.png", miniatura: "/studio/logos/promocao/mes-das-maes-49edaf6b-mini.webp", largura: 1272, altura: 1237, oficial: true, pasta: "dia-das-maes" },
    { id: "promocao-ano-novo-de-ofertas-laranja", nome: "Ano Novo de Ofertas (laranja)", url: "/studio/logos/promocao/ano-novo-de-ofertas-laranja-818faedd.png", miniatura: "/studio/logos/promocao/ano-novo-de-ofertas-laranja-818faedd-mini.webp", largura: 1296, altura: 1213, oficial: true, pasta: "fim-de-ano" },
    { id: "promocao-ofertas-dia-das-maes", nome: "Ofertas Dia das M\xE3es", url: "/studio/logos/promocao/ofertas-dia-das-maes-e5c772f3.png", miniatura: "/studio/logos/promocao/ofertas-dia-das-maes-e5c772f3-mini.webp", largura: 1312, altura: 1199, oficial: true, pasta: "dia-das-maes" },
    { id: "promocao-carnaval-de-ofertas-dourado", nome: "Carnaval de Ofertas (dourado)", url: "/studio/logos/promocao/carnaval-de-ofertas-dourado-35893492.png", miniatura: "/studio/logos/promocao/carnaval-de-ofertas-dourado-35893492-mini.webp", largura: 1794, altura: 877, oficial: true, pasta: "carnaval" },
    { id: "promocao-carnaval-de-ofertas-colorido", nome: "Carnaval de Ofertas (colorido)", url: "/studio/logos/promocao/carnaval-de-ofertas-colorido-ee70f632.png", miniatura: "/studio/logos/promocao/carnaval-de-ofertas-colorido-ee70f632-mini.webp", largura: 1536, altura: 1024, oficial: true, pasta: "carnaval" },
    { id: "promocao-carnaval-de-ofertas-mascara", nome: "Carnaval de Ofertas (m\xE1scara)", url: "/studio/logos/promocao/carnaval-de-ofertas-mascara-0d6ef568.png", miniatura: "/studio/logos/promocao/carnaval-de-ofertas-mascara-0d6ef568-mini.webp", largura: 1536, altura: 1024, oficial: true, pasta: "carnaval" },
    { id: "promocao-carnaval-conectado", nome: "Carnaval Conectado", url: "/studio/logos/promocao/carnaval-conectado-fcf141e0.png", miniatura: "/studio/logos/promocao/carnaval-conectado-fcf141e0-mini.webp", largura: 1536, altura: 1024, oficial: true, pasta: "carnaval", espacos: { "textos": [{ "id": "placa", "rotulo": "Na placa dourada", "caixa": [596, 873, 378, 96], "cor": "#0b6e1f", "degrade": ["#18a33a", "#05561a"], "contorno": { "cor": "#033d10", "largura": 2 }, "sombra": { "cor": "rgba(90,50,0,0.35)", "x": 0, "y": 3, "desfoque": 3 }, "fonte": "oswald", "peso": 700, "espaco": 0.02, "maxTamanho": 80, "alturaUtil": 96 }] } },
    { id: "promocao-carnaval-de-ofertas-vermelho", nome: "Carnaval de Ofertas (vermelho)", url: "/studio/logos/promocao/carnaval-de-ofertas-vermelho-7fc9a6be.png", miniatura: "/studio/logos/promocao/carnaval-de-ofertas-vermelho-7fc9a6be-mini.webp", largura: 1536, altura: 1024, oficial: true, pasta: "carnaval" },
    { id: "promocao-carnaval-de-ofertas-verde", nome: "Carnaval de Ofertas (verde)", url: "/studio/logos/promocao/carnaval-de-ofertas-verde-8719794f.png", miniatura: "/studio/logos/promocao/carnaval-de-ofertas-verde-8719794f-mini.webp", largura: 1697, altura: 927, oficial: true, pasta: "carnaval" },
    { id: "promocao-ofertas-de-ano-novo-letreiro-vermelho", nome: "Ofertas de Ano Novo (letreiro vermelho)", url: "/studio/logos/promocao/ofertas-de-ano-novo-letreiro-vermelho-10d1cfeb.png", miniatura: "/studio/logos/promocao/ofertas-de-ano-novo-letreiro-vermelho-10d1cfeb-mini.webp", largura: 1666, altura: 944, oficial: true, pasta: "fim-de-ano" },
    { id: "promocao-ofertas-de-ano-novo-letreiro-preto", nome: "Ofertas de Ano Novo (letreiro preto)", url: "/studio/logos/promocao/ofertas-de-ano-novo-letreiro-preto-60665bd5.png", miniatura: "/studio/logos/promocao/ofertas-de-ano-novo-letreiro-preto-60665bd5-mini.webp", largura: 1685, altura: 933, oficial: true, pasta: "fim-de-ano" },
    { id: "promocao-carnaval-de-ofertas-azul", nome: "Carnaval de Ofertas (azul)", url: "/studio/logos/promocao/carnaval-de-ofertas-azul-17d37f23.png", miniatura: "/studio/logos/promocao/carnaval-de-ofertas-azul-17d37f23-mini.webp", largura: 1707, altura: 921, oficial: true, pasta: "carnaval" },
    { id: "promocao-carnaval-de-ofertas-pandeiro", nome: "Carnaval de Ofertas (pandeiro)", url: "/studio/logos/promocao/carnaval-de-ofertas-pandeiro-3adb68c7.png", miniatura: "/studio/logos/promocao/carnaval-de-ofertas-pandeiro-3adb68c7-mini.webp", largura: 1536, altura: 1024, oficial: true, pasta: "carnaval" },
    { id: "promocao-ofertas-fim-de-ano-baloes", nome: "Ofertas Fim de Ano (bal\xF5es)", url: "/studio/logos/promocao/ofertas-fim-de-ano-baloes-a1f4a4c5.png", miniatura: "/studio/logos/promocao/ofertas-fim-de-ano-baloes-a1f4a4c5-mini.webp", largura: 1273, altura: 1236, oficial: true, pasta: "fim-de-ano", espacos: { "textos": [], "logo": { "rotulo": "No c\xEDrculo de cima", "circulo": [1118, 161, 118], "alvo": [1041, 66, 154, 118] }, "vaga": "/studio/logos/promocao/ofertas-fim-de-ano-baloes-a1f4a4c5-vaga.png" } },
    { id: "promocao-dia-de-economizar-muito", nome: "Dia de Economizar Muito", url: "/studio/logos/promocao/dia-de-economizar-muito-12dfe269.png", miniatura: "/studio/logos/promocao/dia-de-economizar-muito-12dfe269-mini.webp", largura: 1296, altura: 1213, oficial: true, pasta: "mercado", cores: ["vermelho", "amarelo"] },
    { id: "promocao-saldao-de-verao", nome: "Sald\xE3o de Ver\xE3o", url: "/studio/logos/promocao/saldao-de-verao-40885154.png", miniatura: "/studio/logos/promocao/saldao-de-verao-40885154-mini.webp", largura: 1275, altura: 1233, oficial: true, pasta: "verao" },
    { id: "promocao-ofertas-de-verao", nome: "Ofertas de Ver\xE3o", url: "/studio/logos/promocao/ofertas-de-verao-fc94c29f.png", miniatura: "/studio/logos/promocao/ofertas-de-verao-fc94c29f-mini.webp", largura: 1282, altura: 1227, oficial: true, pasta: "verao", espacos: { "textos": [{ "id": "faixa", "rotulo": "Na faixa branca", "caixa": [440, 905, 470, 100], "giro": -7, "cor": "#111111", "degrade": ["#2a2a2a", "#000000"], "fonte": "montserrat", "peso": 900, "maxTamanho": 72 }] } },
    { id: "promocao-ofertas-de-ano-novo-feliz-2027", nome: "Ofertas de Ano Novo (Feliz 2027)", url: "/studio/logos/promocao/ofertas-de-ano-novo-feliz-2027-25842baf.png", miniatura: "/studio/logos/promocao/ofertas-de-ano-novo-feliz-2027-25842baf-mini.webp", largura: 1264, altura: 1244, oficial: true, pasta: "fim-de-ano" },
    { id: "promocao-ofertas-ano-novo-baloes", nome: "Ofertas Ano Novo (bal\xF5es)", url: "/studio/logos/promocao/ofertas-ano-novo-baloes-f6850800.png", miniatura: "/studio/logos/promocao/ofertas-ano-novo-baloes-f6850800-mini.webp", largura: 1199, altura: 1312, oficial: true, pasta: "fim-de-ano" },
    { id: "promocao-reveillon-de-ofertas-relogio", nome: "R\xE9veillon de Ofertas (rel\xF3gio)", url: "/studio/logos/promocao/reveillon-de-ofertas-relogio-f409d291.png", miniatura: "/studio/logos/promocao/reveillon-de-ofertas-relogio-f409d291-mini.webp", largura: 1284, altura: 1225, oficial: true, pasta: "fim-de-ano", espacos: { "textos": [], "logo": { "rotulo": "No rel\xF3gio", "circulo": [450, 360, 168], "alvo": [326, 240, 140, 112] }, "vaga": "/studio/logos/promocao/reveillon-de-ofertas-relogio-f409d291-vaga.png" } },
    { id: "promocao-reveillon-de-ofertas-garrafas", nome: "R\xE9veillon de Ofertas (garrafas)", url: "/studio/logos/promocao/reveillon-de-ofertas-garrafas-a08dfce3.png", miniatura: "/studio/logos/promocao/reveillon-de-ofertas-garrafas-a08dfce3-mini.webp", largura: 1281, altura: 1227, oficial: true, pasta: "fim-de-ano" },
    { id: "promocao-ofertas-de-ano-novo-verde", nome: "Ofertas de Ano Novo (verde)", url: "/studio/logos/promocao/ofertas-de-ano-novo-verde-88723908.png", miniatura: "/studio/logos/promocao/ofertas-de-ano-novo-verde-88723908-mini.webp", largura: 1536, altura: 1024, oficial: true, pasta: "fim-de-ano" },
    { id: "promocao-ano-novo-preco-novo-vermelho", nome: "Ano Novo Pre\xE7o Novo (vermelho)", url: "/studio/logos/promocao/ano-novo-preco-novo-vermelho-c0bca16f.png", miniatura: "/studio/logos/promocao/ano-novo-preco-novo-vermelho-c0bca16f-mini.webp", largura: 1232, altura: 1277, oficial: true, pasta: "fim-de-ano" },
    { id: "promocao-fecha-mes-de-dezembro", nome: "Fecha M\xEAs de Dezembro", url: "/studio/logos/promocao/fecha-mes-de-dezembro-2cd23cb0.png", miniatura: "/studio/logos/promocao/fecha-mes-de-dezembro-2cd23cb0-mini.webp", largura: 1382, altura: 1138, oficial: true, pasta: "fim-de-ano" },
    { id: "promocao-saldao-de-ano-novo", nome: "Sald\xE3o de Ano Novo", url: "/studio/logos/promocao/saldao-de-ano-novo-82318668.png", miniatura: "/studio/logos/promocao/saldao-de-ano-novo-82318668-mini.webp", largura: 1214, altura: 1295, oficial: true, pasta: "fim-de-ano" },
    { id: "promocao-feirao-do-paizao", nome: "Feir\xE3o do Paiz\xE3o", url: "/studio/logos/promocao/feirao-do-paizao-3c937c62.png", miniatura: "/studio/logos/promocao/feirao-do-paizao-3c937c62-mini.webp", largura: 1229, altura: 1280, oficial: true, pasta: "dia-dos-pais" },
    { id: "promocao-liquidacao-de-ano-novo-verde", nome: "Liquida\xE7\xE3o de Ano Novo (verde)", url: "/studio/logos/promocao/liquidacao-de-ano-novo-verde-e854a94b.png", miniatura: "/studio/logos/promocao/liquidacao-de-ano-novo-verde-e854a94b-mini.webp", largura: 1237, altura: 1271, oficial: true, pasta: "fim-de-ano", espacos: { "textos": [{ "id": "placa", "rotulo": "Na placa branca", "caixa": [365, 978, 550, 180], "cor": "#0b7a22", "degrade": ["#1cb53f", "#06601a"], "sombra": { "cor": "rgba(0, 60, 10, 0.35)", "x": 0, "y": 4, "desfoque": 3 }, "fonte": "montserrat", "peso": 900, "maxTamanho": 110 }] } },
    { id: "promocao-ano-novo-preco-novo-dourado", nome: "Ano Novo Pre\xE7o Novo (dourado)", url: "/studio/logos/promocao/ano-novo-preco-novo-dourado-3031874a.png", miniatura: "/studio/logos/promocao/ano-novo-preco-novo-dourado-3031874a-mini.webp", largura: 1238, altura: 1271, oficial: true, pasta: "fim-de-ano" },
    { id: "promocao-liquidacao-de-ano-novo-preta", nome: "Liquida\xE7\xE3o de Ano Novo (preta)", url: "/studio/logos/promocao/liquidacao-de-ano-novo-preta-d52589c8.png", miniatura: "/studio/logos/promocao/liquidacao-de-ano-novo-preta-d52589c8-mini.webp", largura: 1199, altura: 1312, oficial: true, pasta: "fim-de-ano", espacos: { "textos": [{ "id": "placa", "rotulo": "Na placa branca", "caixa": [335, 1005, 515, 185], "cor": "#111111", "degrade": ["#3a3a3a", "#050505"], "sombra": { "cor": "rgba(130, 95, 0, 0.4)", "x": 0, "y": 4, "desfoque": 3 }, "fonte": "montserrat", "peso": 900, "maxTamanho": 110 }] } },
    { id: "promocao-feliz-ano-novo-fita", nome: "Feliz Ano Novo (fita vermelha)", url: "/studio/logos/promocao/feliz-ano-novo-fita-659ad295.png", miniatura: "/studio/logos/promocao/feliz-ano-novo-fita-659ad295-mini.webp", largura: 1221, altura: 1288, oficial: true, pasta: "fim-de-ano", espacos: { "textos": [{ "id": "fita", "rotulo": "Na fita vermelha", "caixa": [270, 800, 660, 330], "arco": { "cx": -1784, "cy": 7807, "r": 7222, "de": -73.35, "ate": -68.05 }, "cor": "#ffe7a0", "degrade": ["#fff6d2", "#f0bd45"], "contorno": { "cor": "#6e0808", "largura": 3 }, "sombra": { "cor": "rgba(60, 0, 0, 0.5)", "x": 0, "y": 5, "desfoque": 4 }, "fonte": "montserrat", "peso": 900, "maxTamanho": 110, "alturaUtil": 132, "entreLinhas": 0.42 }] } },
    { id: "promocao-ano-novo-estrela", nome: "Ano Novo (estrela)", url: "/studio/logos/promocao/ano-novo-estrela-da54c8d4.png", miniatura: "/studio/logos/promocao/ano-novo-estrela-da54c8d4-mini.webp", largura: 1231, altura: 1277, oficial: true, pasta: "fim-de-ano", espacos: { "textos": [{ "id": "fita", "rotulo": "Na fita branca", "caixa": [230, 850, 620, 230], "arco": { "cx": 207, "cy": -869, "r": 1858, "de": 88.67, "ate": 70.4, "baixo": true }, "cor": "#c98a17", "degrade": ["#f7c843", "#b06f0e"], "sombra": { "cor": "rgba(120, 70, 0, 0.35)", "x": 0, "y": 4, "desfoque": 3 }, "fonte": "montserrat", "peso": 900, "maxTamanho": 110, "alturaUtil": 140, "entreLinhas": 0.42 }] } },
    { id: "promocao-inauguracao-nova-loja", nome: "Inaugura\xE7\xE3o Nova Loja", url: "/studio/logos/promocao/inauguracao-nova-loja-aa776352.png", miniatura: "/studio/logos/promocao/inauguracao-nova-loja-aa776352-mini.webp", largura: 1225, altura: 1284, oficial: true, pasta: "mercado", cores: ["azul"] },
    { id: "promocao-boas-festas", nome: "Boas Festas", url: "/studio/logos/promocao/boas-festas-914febcd.png", miniatura: "/studio/logos/promocao/boas-festas-914febcd-mini.webp", largura: 1221, altura: 1289, oficial: true, pasta: "natal" },
    { id: "promocao-dezembro-arrasador", nome: "Dezembro Arrasador", url: "/studio/logos/promocao/dezembro-arrasador-63e4a239.png", miniatura: "/studio/logos/promocao/dezembro-arrasador-63e4a239-mini.webp", largura: 1672, altura: 941, oficial: true, pasta: "fim-de-ano" },
    { id: "promocao-ano-novo-imbativel", nome: "Ano Novo Imbat\xEDvel", url: "/studio/logos/promocao/ano-novo-imbativel-1f6705a0.png", miniatura: "/studio/logos/promocao/ano-novo-imbativel-1f6705a0-mini.webp", largura: 1227, altura: 1281, oficial: true, pasta: "fim-de-ano" },
    { id: "promocao-ano-novo-de-ofertas", nome: "Ano Novo de Ofertas", url: "/studio/logos/promocao/ano-novo-de-ofertas-751c2369.png", miniatura: "/studio/logos/promocao/ano-novo-de-ofertas-751c2369-mini.webp", largura: 1230, altura: 1278, oficial: true, pasta: "fim-de-ano" },
    { id: "promocao-folia-de-ofertas", nome: "Folia de Ofertas", url: "/studio/logos/promocao/folia-de-ofertas-c10b4cb7.png", miniatura: "/studio/logos/promocao/folia-de-ofertas-c10b4cb7-mini.webp", largura: 1812, altura: 868, oficial: true, pasta: "carnaval" },
    { id: "promocao-ofertas-dia-dos-pais", nome: "Ofertas Dia dos Pais", url: "/studio/logos/promocao/ofertas-dia-dos-pais-6fd928c5.png", miniatura: "/studio/logos/promocao/ofertas-dia-dos-pais-6fd928c5-mini.webp", largura: 1231, altura: 1278, oficial: true, pasta: "dia-dos-pais" },
    { id: "promocao-preco-baixo-pet", nome: "Pre\xE7o Baixo \u2013 Tudo para seu Pet", url: "/studio/logos/promocao/preco-baixo-pet-f875896e.png", miniatura: "/studio/logos/promocao/preco-baixo-pet-f875896e-mini.webp", largura: 1536, altura: 1024, oficial: true, pasta: "pet" },
    { id: "promocao-melhor-preco-da-cidade", nome: "Melhor Pre\xE7o da Cidade", url: "/studio/logos/promocao/melhor-preco-da-cidade-53e5ded2.png", miniatura: "/studio/logos/promocao/melhor-preco-da-cidade-53e5ded2-mini.webp", largura: 1536, altura: 1024, oficial: true, pasta: "mercado", cores: ["vermelho", "amarelo", "laranja"] },
    { id: "promocao-feliz-ano-novo-dourado", nome: "Feliz Ano Novo (dourado)", url: "/studio/logos/promocao/feliz-ano-novo-dourado-3a518c91.png", miniatura: "/studio/logos/promocao/feliz-ano-novo-dourado-3a518c91-mini.webp", largura: 1536, altura: 1024, oficial: true, pasta: "fim-de-ano" },
    { id: "promocao-show-de-ofertas-luzes", nome: "Show de Ofertas (luzes)", url: "/studio/logos/promocao/show-de-ofertas-luzes-2804e5a1.png", miniatura: "/studio/logos/promocao/show-de-ofertas-luzes-2804e5a1-mini.webp", largura: 1536, altura: 1024, oficial: true, pasta: "mercado", cores: ["vermelho", "amarelo"] },
    { id: "promocao-ofertas-da-semana-verde", nome: "Ofertas da Semana (verde)", url: "/studio/logos/promocao/ofertas-da-semana-verde-ed9a6106.png", miniatura: "/studio/logos/promocao/ofertas-da-semana-verde-ed9a6106-mini.webp", largura: 1213, altura: 1296, oficial: true, pasta: "mercado", cores: ["amarelo", "verde", "laranja"] },
    { id: "promocao-folia-da-economia", nome: "Folia da Economia", url: "/studio/logos/promocao/folia-da-economia-404d20c3.png", miniatura: "/studio/logos/promocao/folia-da-economia-404d20c3-mini.webp", largura: 1436, altura: 1096, oficial: true, pasta: "carnaval" },
    { id: "promocao-ano-2027-dourado", nome: "2027 (dourado)", url: "/studio/logos/promocao/ano-2027-dourado-85510240.png", miniatura: "/studio/logos/promocao/ano-2027-dourado-85510240-mini.webp", largura: 1928, altura: 816, oficial: true, pasta: "fim-de-ano" },
    { id: "promocao-esquenta-ano-novo", nome: "Esquenta Ano Novo", url: "/studio/logos/promocao/esquenta-ano-novo-dec29f4b.png", miniatura: "/studio/logos/promocao/esquenta-ano-novo-dec29f4b-mini.webp", largura: 1265, altura: 1244, oficial: true, pasta: "fim-de-ano" },
    { id: "promocao-mega-oferta-azul", nome: "Mega Oferta (azul)", url: "/studio/logos/promocao/mega-oferta-azul-18e44190.png", miniatura: "/studio/logos/promocao/mega-oferta-azul-18e44190-mini.webp", largura: 1271, altura: 1237, oficial: true, pasta: "mercado", cores: ["laranja", "azul", "amarelo"], espacos: { "textos": [{ "id": "faixa", "rotulo": "Na faixa laranja", "caixa": [310, 988, 680, 135], "arco": { "cx": 647, "cy": -1079, "r": 2134, "de": 98.68, "ate": 81.16, "baixo": true }, "cor": "#ffffff", "degrade": ["#ffffff", "#e6e6ec"], "sombra": { "cor": "rgba(150, 60, 0, 0.6)", "x": 2, "y": 5, "desfoque": 2 }, "fonte": "montserrat", "peso": 900, "espaco": 0.01, "maxTamanho": 108, "alturaUtil": 111, "entreLinhas": 0.42, "baixar": 2 }] } },
    { id: "promocao-mega-oferta-verde", nome: "Mega Oferta (verde)", url: "/studio/logos/promocao/mega-oferta-verde-02cdfc26.png", miniatura: "/studio/logos/promocao/mega-oferta-verde-02cdfc26-mini.webp", largura: 1230, altura: 1278, oficial: true, pasta: "mercado", cores: ["laranja", "amarelo", "verde"], espacos: { "textos": [{ "id": "faixa", "rotulo": "Na faixa laranja", "caixa": [310, 966, 680, 128], "arco": { "cx": 631, "cy": -939, "r": 1969, "de": 98.94, "ate": 79.94, "baixo": true }, "cor": "#ffffff", "degrade": ["#ffffff", "#e6e6ec"], "sombra": { "cor": "rgba(150, 60, 0, 0.6)", "x": 2, "y": 5, "desfoque": 2 }, "fonte": "montserrat", "peso": 900, "espaco": 0.01, "maxTamanho": 108, "alturaUtil": 104, "entreLinhas": 0.42, "baixar": 2 }] } },
    { id: "promocao-mega-oferta-vermelha", nome: "Mega Oferta (vermelha)", url: "/studio/logos/promocao/mega-oferta-vermelha-0fd2baf7.png", miniatura: "/studio/logos/promocao/mega-oferta-vermelha-0fd2baf7-mini.webp", largura: 1284, altura: 1225, oficial: true, pasta: "mercado", cores: ["laranja", "vermelho"], espacos: { "textos": [{ "id": "faixa", "rotulo": "Na faixa laranja", "caixa": [310, 936, 680, 123], "arco": { "cx": 652, "cy": -909, "r": 1906, "de": 99.88, "ate": 80.24, "baixo": true }, "cor": "#ffffff", "degrade": ["#ffffff", "#e6e6ec"], "sombra": { "cor": "rgba(150, 60, 0, 0.6)", "x": 2, "y": 5, "desfoque": 2 }, "fonte": "montserrat", "peso": 900, "espaco": 0.01, "maxTamanho": 88, "alturaUtil": 99, "entreLinhas": 0.42, "baixar": 2 }] } },
    { id: "promocao-mega-oferta-roxa", nome: "Mega Oferta (roxa)", url: "/studio/logos/promocao/mega-oferta-roxa-09956610.png", miniatura: "/studio/logos/promocao/mega-oferta-roxa-09956610-mini.webp", largura: 1273, altura: 1236, oficial: true, pasta: "mercado", cores: ["laranja", "amarelo", "roxo"], espacos: { "textos": [{ "id": "faixa", "rotulo": "Na faixa laranja", "caixa": [310, 961, 680, 119], "arco": { "cx": 644, "cy": -886, "r": 1906, "de": 99.63, "ate": 80, "baixo": true }, "cor": "#ffffff", "degrade": ["#ffffff", "#e6e6ec"], "sombra": { "cor": "rgba(150, 60, 0, 0.6)", "x": 2, "y": 5, "desfoque": 2 }, "fonte": "montserrat", "peso": 900, "espaco": 0.01, "maxTamanho": 108, "alturaUtil": 95, "entreLinhas": 0.42, "baixar": 2 }] } },
    { id: "promocao-black-friday-dados", nome: "Black Friday (dados)", url: "/studio/logos/promocao/black-friday-dados-172307b9.png", miniatura: "/studio/logos/promocao/black-friday-dados-172307b9-mini.webp", largura: 1342, altura: 1172, oficial: true, pasta: "black-friday", espacos: { "textos": [{ "id": "placa", "rotulo": "Na placa preta", "caixa": [470, 835, 530, 175], "cor": "#ffffff", "degrade": ["#ffffff", "#ffd27a"], "contorno": { "cor": "#ff7a00", "largura": 3 }, "sombra": { "cor": "rgba(255,122,0,0.9)", "x": 0, "y": 0, "desfoque": 14 }, "fonte": "archivo-black", "peso": 400 }], "logo": { "rotulo": "No c\xEDrculo de cima", "circulo": [1067, 287, 199], "alvo": [985, 92, 255, 150] }, "vaga": "/studio/logos/promocao/black-friday-dados-172307b9-vaga.png" } },
    { id: "promocao-black-friday-megafone", nome: "Black Friday (megafone)", url: "/studio/logos/promocao/black-friday-megafone-0aaeefdf.png", miniatura: "/studio/logos/promocao/black-friday-megafone-0aaeefdf-mini.webp", largura: 1332, altura: 1181, oficial: true, pasta: "black-friday" },
    { id: "promocao-mes-da-black-friday", nome: "M\xEAs da Black Friday", url: "/studio/logos/promocao/mes-da-black-friday-a51ec4e0.png", miniatura: "/studio/logos/promocao/mes-da-black-friday-a51ec4e0-mini.webp", largura: 1244, altura: 1264, oficial: true, pasta: "black-friday" },
    { id: "promocao-black-friday-azul", nome: "Black Friday (azul)", url: "/studio/logos/promocao/black-friday-azul-0a603624.png", miniatura: "/studio/logos/promocao/black-friday-azul-0a603624-mini.webp", largura: 1536, altura: 1024, oficial: true, pasta: "black-friday" },
    { id: "promocao-fecha-mes", nome: "Fecha M\xEAs", url: "/studio/logos/promocao/fecha-mes-88ddc2b1.png", miniatura: "/studio/logos/promocao/fecha-mes-88ddc2b1-mini.webp", largura: 1506, altura: 1045, oficial: true, pasta: "mercado", cores: ["amarelo"] },
    { id: "promocao-esquenta-black-friday-laranja", nome: "Esquenta Black Friday (laranja)", url: "/studio/logos/promocao/esquenta-black-friday-laranja-7eb21698.png", miniatura: "/studio/logos/promocao/esquenta-black-friday-laranja-7eb21698-mini.webp", largura: 1229, altura: 1280, oficial: true, pasta: "black-friday", espacos: { "textos": [{ "id": "placa", "rotulo": "Na placa laranja", "caixa": [225, 920, 790, 145], "cor": "#ffffff", "degrade": ["#ffffff", "#dcdcdc"], "contorno": { "cor": "#1a0d00", "largura": 7 }, "sombra": { "cor": "rgba(0,0,0,0.45)", "x": 0, "y": 5, "desfoque": 4 }, "fonte": "archivo-black", "peso": 400 }] } },
    { id: "promocao-black-friday-calendario", nome: "Black Friday (calend\xE1rio)", url: "/studio/logos/promocao/black-friday-calendario-7e041114.png", miniatura: "/studio/logos/promocao/black-friday-calendario-7e041114-mini.webp", largura: 1513, altura: 1039, oficial: true, pasta: "black-friday" },
    { id: "promocao-esquenta-black-friday-vermelha", nome: "Esquenta Black Friday (vermelha)", url: "/studio/logos/promocao/esquenta-black-friday-vermelha-31967e42.png", miniatura: "/studio/logos/promocao/esquenta-black-friday-vermelha-31967e42-mini.webp", largura: 1287, altura: 1222, oficial: true, pasta: "black-friday" },
    { id: "promocao-semana-black-friday-prata", nome: "Semana Black Friday (prata)", url: "/studio/logos/promocao/semana-black-friday-prata-9cb6f96c.png", miniatura: "/studio/logos/promocao/semana-black-friday-prata-9cb6f96c-mini.webp", largura: 1316, altura: 1195, oficial: true, pasta: "black-friday" },
    { id: "promocao-black-das-black", nome: "Black das Black", url: "/studio/logos/promocao/black-das-black-cfdd2735.png", miniatura: "/studio/logos/promocao/black-das-black-cfdd2735-mini.webp", largura: 1327, altura: 1186, oficial: true, pasta: "black-friday" },
    { id: "promocao-black-friday-raios", nome: "Black Friday (raios)", url: "/studio/logos/promocao/black-friday-raios-2fe36bc9.png", miniatura: "/studio/logos/promocao/black-friday-raios-2fe36bc9-mini.webp", largura: 1321, altura: 1191, oficial: true, pasta: "black-friday" },
    { id: "promocao-semana-black-friday-amarela", nome: "Semana Black Friday (amarela)", url: "/studio/logos/promocao/semana-black-friday-amarela-5ccc748b.png", miniatura: "/studio/logos/promocao/semana-black-friday-amarela-5ccc748b-mini.webp", largura: 1518, altura: 1036, oficial: true, pasta: "black-friday" },
    { id: "promocao-esquenta-black-friday-preta", nome: "Esquenta Black Friday (preta)", url: "/studio/logos/promocao/esquenta-black-friday-preta-6cac377a.png", miniatura: "/studio/logos/promocao/esquenta-black-friday-preta-6cac377a-mini.webp", largura: 1536, altura: 1024, oficial: true, pasta: "black-friday" },
    { id: "promocao-black-friday-carrinho", nome: "Black Friday (carrinho)", url: "/studio/logos/promocao/black-friday-carrinho-25da3132.png", miniatura: "/studio/logos/promocao/black-friday-carrinho-25da3132-mini.webp", largura: 1296, altura: 1214, oficial: true, pasta: "black-friday" },
    { id: "promocao-black-friday-placa", nome: "Black Friday (placa)", url: "/studio/logos/promocao/black-friday-placa-ae273a89.png", miniatura: "/studio/logos/promocao/black-friday-placa-ae273a89-mini.webp", largura: 1536, altura: 1024, oficial: true, pasta: "black-friday" },
    { id: "promocao-black-friday-redonda", nome: "Black Friday (redonda)", url: "/studio/logos/promocao/black-friday-redonda-fa979046.png", miniatura: "/studio/logos/promocao/black-friday-redonda-fa979046-mini.webp", largura: 1254, altura: 1254, oficial: true, pasta: "black-friday" },
    { id: "promocao-natal-de-ofertas-coroa", nome: "Natal de Ofertas (coroa)", url: "/studio/logos/promocao/natal-de-ofertas-coroa-fb888db6.png", miniatura: "/studio/logos/promocao/natal-de-ofertas-coroa-fb888db6-mini.webp", largura: 1254, altura: 1254, oficial: true, pasta: "natal" },
    { id: "promocao-ofertas-de-natal-dourado", nome: "Ofertas de Natal (dourado)", url: "/studio/logos/promocao/ofertas-de-natal-dourado-1f70880b.png", miniatura: "/studio/logos/promocao/ofertas-de-natal-dourado-1f70880b-mini.webp", largura: 1305, altura: 1206, oficial: true, pasta: "natal" },
    { id: "promocao-ofertas-de-natal-azul", nome: "Ofertas de Natal (azul)", url: "/studio/logos/promocao/ofertas-de-natal-azul-9b71bcb2.png", miniatura: "/studio/logos/promocao/ofertas-de-natal-azul-9b71bcb2-mini.webp", largura: 1269, altura: 1240, oficial: true, pasta: "natal" },
    { id: "promocao-natal-de-ofertas-gorro", nome: "Natal de Ofertas (gorro)", url: "/studio/logos/promocao/natal-de-ofertas-gorro-7cc86db9.png", miniatura: "/studio/logos/promocao/natal-de-ofertas-gorro-7cc86db9-mini.webp", largura: 1232, altura: 1277, oficial: true, pasta: "natal", espacos: { "textos": [{ "id": "pano", "rotulo": "No pano branco", "caixa": [425, 985, 450, 115], "arco": { "cx": 639, "cy": 344, "r": 716, "de": 107, "ate": 71, "baixo": true }, "cor": "#e5261d", "fonte": "montserrat", "peso": 900, "maxTamanho": 96, "somePorLogo": true }], "logo": { "rotulo": "No pano branco", "caixa": [420, 975, 465, 130] } } },
    { id: "promocao-natal-de-ofertas-escudo", nome: "Natal de Ofertas (escudo)", url: "/studio/logos/promocao/natal-de-ofertas-escudo-45918acb.png", miniatura: "/studio/logos/promocao/natal-de-ofertas-escudo-45918acb-mini.webp", largura: 1379, altura: 1141, oficial: true, pasta: "natal" },
    { id: "promocao-mega-natal-de-ofertas-verde", nome: "Mega Natal de Ofertas (verde)", url: "/studio/logos/promocao/mega-natal-de-ofertas-verde-e27ff73d.png", miniatura: "/studio/logos/promocao/mega-natal-de-ofertas-verde-e27ff73d-mini.webp", largura: 1272, altura: 1236, oficial: true, pasta: "natal" },
    { id: "promocao-mega-natal-de-ofertas-vermelho", nome: "Mega Natal de Ofertas (vermelho)", url: "/studio/logos/promocao/mega-natal-de-ofertas-vermelho-4ca12ba3.png", miniatura: "/studio/logos/promocao/mega-natal-de-ofertas-vermelho-4ca12ba3-mini.webp", largura: 1270, altura: 1239, oficial: true, pasta: "natal" },
    { id: "promocao-ofertas-natalinas", nome: "Ofertas Natalinas", url: "/studio/logos/promocao/ofertas-natalinas-2eb36849.png", miniatura: "/studio/logos/promocao/ofertas-natalinas-2eb36849-mini.webp", largura: 1266, altura: 1243, oficial: true, pasta: "natal" },
    { id: "promocao-natal-de-premios", nome: "Natal de Pr\xEAmios", url: "/studio/logos/promocao/natal-de-premios-209efde6.png", miniatura: "/studio/logos/promocao/natal-de-premios-209efde6-mini.webp", largura: 1278, altura: 1231, oficial: true, pasta: "natal" },
    { id: "promocao-natal-de-ofertas-enfeite", nome: "Natal de Ofertas (enfeite)", url: "/studio/logos/promocao/natal-de-ofertas-enfeite-2a53daa0.png", miniatura: "/studio/logos/promocao/natal-de-ofertas-enfeite-2a53daa0-mini.webp", largura: 1230, altura: 1278, oficial: true, pasta: "natal" },
    { id: "promocao-ofertas-do-natal", nome: "Ofertas do Natal", url: "/studio/logos/promocao/ofertas-do-natal-a578d295.png", miniatura: "/studio/logos/promocao/ofertas-do-natal-a578d295-mini.webp", largura: 1275, altura: 1234, oficial: true, pasta: "natal" },
    { id: "promocao-natal-premiado-bolas", nome: "Natal Premiado (bolas)", url: "/studio/logos/promocao/natal-premiado-bolas-591a158c.png", miniatura: "/studio/logos/promocao/natal-premiado-bolas-591a158c-mini.webp", largura: 1245, altura: 1263, oficial: true, pasta: "natal" },
    { id: "promocao-natal-premiado-gorro", nome: "Natal Premiado (gorro)", url: "/studio/logos/promocao/natal-premiado-gorro-3c2e94a0.png", miniatura: "/studio/logos/promocao/natal-premiado-gorro-3c2e94a0-mini.webp", largura: 1225, altura: 1284, oficial: true, pasta: "natal" },
    { id: "promocao-ofertas-de-natal-faixa", nome: "Ofertas de Natal (faixa)", url: "/studio/logos/promocao/ofertas-de-natal-faixa-856f2e4c.png", miniatura: "/studio/logos/promocao/ofertas-de-natal-faixa-856f2e4c-mini.webp", largura: 1232, altura: 1277, oficial: true, pasta: "natal", espacos: { "textos": [{ "id": "faixa", "rotulo": "Na faixa vermelha", "caixa": [300, 800, 760, 160], "arco": { "cx": 767, "cy": 2343, "r": 1471, "de": -105, "ate": -80.5 }, "cor": "#ffffff", "degrade": ["#ffffff", "#e2e2e2"], "contorno": { "cor": "#7a0a0a", "largura": 5 }, "sombra": { "cor": "rgba(60,0,0,0.5)", "x": 0, "y": 5, "desfoque": 6 }, "fonte": "baloo", "peso": 800, "maxTamanho": 82 }] } },
    { id: "promocao-natal-de-ofertas-guirlanda", nome: "Natal de Ofertas (guirlanda)", url: "/studio/logos/promocao/natal-de-ofertas-guirlanda-8cf03fae.png", miniatura: "/studio/logos/promocao/natal-de-ofertas-guirlanda-8cf03fae-mini.webp", largura: 1239, altura: 1269, oficial: true, pasta: "natal" },
    { id: "promocao-feliz-natal-gorro", nome: "Feliz Natal (gorro)", url: "/studio/logos/promocao/feliz-natal-gorro-cb8cbac2.png", miniatura: "/studio/logos/promocao/feliz-natal-gorro-cb8cbac2-mini.webp", largura: 1236, altura: 1272, oficial: true, pasta: "natal" },
    { id: "promocao-feliz-natal-laco", nome: "Feliz Natal (la\xE7o)", url: "/studio/logos/promocao/feliz-natal-laco-66ff2ed4.png", miniatura: "/studio/logos/promocao/feliz-natal-laco-66ff2ed4-mini.webp", largura: 1237, altura: 1271, oficial: true, pasta: "natal" },
    { id: "promocao-presentes-de-natal", nome: "Presentes de Natal", url: "/studio/logos/promocao/presentes-de-natal-0e00a4be.png", miniatura: "/studio/logos/promocao/presentes-de-natal-0e00a4be-mini.webp", largura: 1247, altura: 1261, oficial: true, pasta: "natal" },
    { id: "promocao-natal-de-ofertas-dourado", nome: "Natal de Ofertas (dourado)", url: "/studio/logos/promocao/natal-de-ofertas-dourado-6dc7891c.png", miniatura: "/studio/logos/promocao/natal-de-ofertas-dourado-6dc7891c-mini.webp", largura: 1289, altura: 1220, oficial: true, pasta: "natal" },
    { id: "promocao-natal-de-ofertas-verde", nome: "Natal de Ofertas (verde)", url: "/studio/logos/promocao/natal-de-ofertas-verde-c1112e35.png", miniatura: "/studio/logos/promocao/natal-de-ofertas-verde-c1112e35-mini.webp", largura: 1346, altura: 1169, oficial: true, pasta: "natal" },
    { id: "promocao-natal-de-ofertas-vermelho", nome: "Natal de Ofertas (vermelho)", url: "/studio/logos/promocao/natal-de-ofertas-vermelho-2385274e.png", miniatura: "/studio/logos/promocao/natal-de-ofertas-vermelho-2385274e-mini.webp", largura: 1399, altura: 1124, oficial: true, pasta: "natal" },
    { id: "promocao-saldao-de-natal", nome: "Sald\xE3o de Natal", url: "/studio/logos/promocao/saldao-de-natal-2336ad7a.png", miniatura: "/studio/logos/promocao/saldao-de-natal-2336ad7a-mini.webp", largura: 1238, altura: 1271, oficial: true, pasta: "natal" },
    { id: "promocao-ofertao-da-carne", nome: "Ofert\xE3o da Carne", url: "/studio/logos/promocao/ofertao-da-carne-7f1c0a06.png", miniatura: "/studio/logos/promocao/ofertao-da-carne-7f1c0a06-mini.webp", largura: 1536, altura: 1024, oficial: true, pasta: "acougue" },
    { id: "promocao-sexta-da-carne-touro", nome: "Sexta da Carne (touro)", url: "/studio/logos/promocao/sexta-da-carne-touro-7c89ad12.png", miniatura: "/studio/logos/promocao/sexta-da-carne-touro-7c89ad12-mini.webp", largura: 1240, altura: 1269, oficial: true, pasta: "acougue" },
    { id: "promocao-sexta-da-carne-churrasqueira", nome: "Sexta da Carne (churrasqueira)", url: "/studio/logos/promocao/sexta-da-carne-churrasqueira-07961a76.png", miniatura: "/studio/logos/promocao/sexta-da-carne-churrasqueira-07961a76-mini.webp", largura: 1128, altura: 1394, oficial: true, pasta: "acougue" },
    { id: "promocao-semana-do-acougue", nome: "Semana do A\xE7ougue", url: "/studio/logos/promocao/semana-do-acougue-95669f99.png", miniatura: "/studio/logos/promocao/semana-do-acougue-95669f99-mini.webp", largura: 1233, altura: 1276, oficial: true, pasta: "acougue" },
    { id: "promocao-sexta-da-carne-brasa", nome: "Sexta da Carne (brasa)", url: "/studio/logos/promocao/sexta-da-carne-brasa-1e5d4a9a.png", miniatura: "/studio/logos/promocao/sexta-da-carne-brasa-1e5d4a9a-mini.webp", largura: 1228, altura: 1281, oficial: true, pasta: "acougue", espacos: { "textos": [{ "id": "placa", "rotulo": "Na placa de madeira", "caixa": [395, 950, 490, 190], "cor": "#d3141c", "degrade": ["#ee2a2f", "#a80d14"], "sombra": { "cor": "rgba(90,20,0,0.45)", "x": 0, "y": 4, "desfoque": 4 }, "fonte": "baloo", "peso": 800 }], "logo": { "rotulo": "No c\xEDrculo de cima", "circulo": [1046, 213, 140], "alvo": [1045, 62, 160, 145] }, "vaga": "/studio/logos/promocao/sexta-da-carne-brasa-1e5d4a9a-vaga.png" } },
    { id: "promocao-arraia-de-ofertas", nome: "Arrai\xE1 de Ofertas", url: "/studio/logos/promocao/arraia-de-ofertas-53b5a41e.png", miniatura: "/studio/logos/promocao/arraia-de-ofertas-53b5a41e-mini.webp", largura: 1696, altura: 927, oficial: true, pasta: "sao-joao" },
    { id: "promocao-venha-economizar-de-verdade", nome: "Venha Economizar de Verdade!", url: "/studio/logos/promocao/venha-economizar-de-verdade-9049d3d4.png", miniatura: "/studio/logos/promocao/venha-economizar-de-verdade-9049d3d4-mini.webp", largura: 1278, altura: 1230, oficial: true, pasta: "mercado", cores: ["verde", "amarelo"] },
    { id: "promocao-festival-acougue", nome: "Festival A\xE7ougue", url: "/studio/logos/promocao/festival-acougue-40230890.png", miniatura: "/studio/logos/promocao/festival-acougue-40230890-mini.webp", largura: 1536, altura: 1024, oficial: true, pasta: "acougue" },
    { id: "promocao-operacao-detona-preco", nome: "Opera\xE7\xE3o Detona Pre\xE7o", url: "/studio/logos/promocao/operacao-detona-preco-315e4507.png", miniatura: "/studio/logos/promocao/operacao-detona-preco-315e4507-mini.webp", largura: 1207, altura: 1303, oficial: true, pasta: "mercado", cores: ["vermelho", "laranja", "amarelo", "preto"] },
    { id: "promocao-quarta-das-carnes", nome: "Quarta das Carnes", url: "/studio/logos/promocao/quarta-das-carnes-c5b4ddfd.png", miniatura: "/studio/logos/promocao/quarta-das-carnes-c5b4ddfd-mini.webp", largura: 1236, altura: 1273, oficial: true, pasta: "acougue", espacos: { "textos": [{ "id": "alca", "rotulo": "Na al\xE7a de cima", "caixa": [440, 0, 360, 110], "arco": { "cx": 622, "cy": 220, "r": 192, "de": -146, "ate": -25 }, "cor": "#ffffff", "sombra": { "cor": "rgba(0,0,0,0.55)", "x": 0, "y": 2, "desfoque": 3 }, "fonte": "montserrat", "peso": 800, "espaco": 0.06, "maxTamanho": 30 }], "logo": { "rotulo": "No disco de madeira", "circulo": [671, 1102, 100], "alvo": [586, 1022, 170, 160] } } },
    { id: "promocao-semana-black-friday-vermelha", nome: "Semana Black Friday (vermelha)", url: "/studio/logos/promocao/semana-black-friday-vermelha-d8d95d9c.png", miniatura: "/studio/logos/promocao/semana-black-friday-vermelha-d8d95d9c-mini.webp", largura: 1278, altura: 1231, oficial: true, pasta: "black-friday" },
    { id: "promocao-fim-de-semana-de-ofertas", nome: "Fim de Semana de Ofertas", url: "/studio/logos/promocao/fim-de-semana-de-ofertas-8f6f6c55.png", miniatura: "/studio/logos/promocao/fim-de-semana-de-ofertas-8f6f6c55-mini.webp", largura: 1277, altura: 1231, oficial: true, pasta: "mercado", cores: ["vermelho", "amarelo"] },
    { id: "promocao-ofertas-do-acougue", nome: "Ofertas do A\xE7ougue", url: "/studio/logos/promocao/ofertas-do-acougue-241a4e22.png", miniatura: "/studio/logos/promocao/ofertas-do-acougue-241a4e22-mini.webp", largura: 1244, altura: 1264, oficial: true, pasta: "acougue" },
    { id: "promocao-semana-black-friday-laranja", nome: "Semana Black Friday (laranja)", url: "/studio/logos/promocao/semana-black-friday-laranja-787c83a3.png", miniatura: "/studio/logos/promocao/semana-black-friday-laranja-787c83a3-mini.webp", largura: 1408, altura: 1117, oficial: true, pasta: "black-friday" },
    { id: "promocao-sempre-o-menor-preco", nome: "Sempre o Menor Pre\xE7o", url: "/studio/logos/promocao/sempre-o-menor-preco-5bacc346.png", miniatura: "/studio/logos/promocao/sempre-o-menor-preco-5bacc346-mini.webp", largura: 1266, altura: 1242, oficial: true, pasta: "mercado", cores: ["vermelho", "amarelo"] },
    { id: "promocao-terca-de-ofertas", nome: "Ter\xE7a de Ofertas", url: "/studio/logos/promocao/terca-de-ofertas-91882d33.png", miniatura: "/studio/logos/promocao/terca-de-ofertas-91882d33-mini.webp", largura: 1283, altura: 1226, oficial: true, pasta: "mercado", cores: ["vermelho", "amarelo"] },
    { id: "promocao-saldao-de-ofertas", nome: "Sald\xE3o de Ofertas", url: "/studio/logos/promocao/saldao-de-ofertas-068df05f.png", miniatura: "/studio/logos/promocao/saldao-de-ofertas-068df05f-mini.webp", largura: 1269, altura: 1240, oficial: true, pasta: "mercado", cores: ["vermelho"] },
    { id: "promocao-ofertas-do-dia-carrinho", nome: "Ofertas do Dia (carrinho)", url: "/studio/logos/promocao/ofertas-do-dia-carrinho-40ce2adf.png", miniatura: "/studio/logos/promocao/ofertas-do-dia-carrinho-40ce2adf-mini.webp", largura: 1265, altura: 1244, oficial: true, pasta: "mercado", cores: ["vermelho", "amarelo"] },
    { id: "promocao-oferta-do-dia-azul", nome: "Oferta do Dia (azul)", url: "/studio/logos/promocao/oferta-do-dia-azul-53ffc094.png", miniatura: "/studio/logos/promocao/oferta-do-dia-azul-53ffc094-mini.webp", largura: 1229, altura: 1280, oficial: true, pasta: "mercado", cores: ["vermelho", "amarelo", "azul"] },
    { id: "promocao-show-de-ofertas", nome: "Show de Ofertas", url: "/studio/logos/promocao/show-de-ofertas-4af6fa6b.png", miniatura: "/studio/logos/promocao/show-de-ofertas-4af6fa6b-mini.webp", largura: 1462, altura: 1076, oficial: true, pasta: "mercado", cores: ["vermelho", "amarelo"] },
    { id: "promocao-super-ofertas", nome: "Super Ofertas", url: "/studio/logos/promocao/super-ofertas-4d2f5eae.png", miniatura: "/studio/logos/promocao/super-ofertas-4d2f5eae-mini.webp", largura: 1270, altura: 1239, oficial: true, pasta: "mercado", cores: ["vermelho", "amarelo"] },
    { id: "promocao-sabado-da-carne", nome: "S\xE1bado da Carne", url: "/studio/logos/promocao/sabado-da-carne-f83898b0.png", miniatura: "/studio/logos/promocao/sabado-da-carne-f83898b0-mini.webp", largura: 1268, altura: 1240, oficial: true, pasta: "acougue" },
    { id: "promocao-sexta-da-carne", nome: "Sexta da Carne", url: "/studio/logos/promocao/sexta-da-carne-7b618b5d.png", miniatura: "/studio/logos/promocao/sexta-da-carne-7b618b5d-mini.webp", largura: 1266, altura: 1243, oficial: true, pasta: "acougue" },
    { id: "promocao-preco-baixo-e-aqui", nome: "Pre\xE7o Baixo \xE9 Aqui!", url: "/studio/logos/promocao/preco-baixo-e-aqui-2fe7a303.png", miniatura: "/studio/logos/promocao/preco-baixo-e-aqui-2fe7a303-mini.webp", largura: 1265, altura: 1244, oficial: true, pasta: "mercado", cores: ["vermelho", "amarelo"] },
    { id: "promocao-domingo-da-carne", nome: "Domingo da Carne", url: "/studio/logos/promocao/domingo-da-carne-fd0ed994.png", miniatura: "/studio/logos/promocao/domingo-da-carne-fd0ed994-mini.webp", largura: 1273, altura: 1236, oficial: true, pasta: "acougue" },
    { id: "promocao-quinta-da-carne", nome: "Quinta da Carne", url: "/studio/logos/promocao/quinta-da-carne-4b3447b8.png", miniatura: "/studio/logos/promocao/quinta-da-carne-4b3447b8-mini.webp", largura: 1269, altura: 1240, oficial: true, pasta: "acougue" },
    { id: "promocao-ofertas-de-fim-de-ano", nome: "Ofertas de Fim de Ano", url: "/studio/logos/promocao/ofertas-de-fim-de-ano-16ae7f97.png", miniatura: "/studio/logos/promocao/ofertas-de-fim-de-ano-16ae7f97-mini.webp", largura: 1637, altura: 961, oficial: true, pasta: "fim-de-ano" },
    { id: "promocao-ofertas-do-dia-verde", nome: "Ofertas do Dia (verde)", url: "/studio/logos/promocao/ofertas-do-dia-verde-3feb6aae.png", miniatura: "/studio/logos/promocao/ofertas-do-dia-verde-3feb6aae-mini.webp", largura: 1536, altura: 1024, oficial: true, pasta: "mercado", cores: ["verde", "amarelo"] },
    { id: "promocao-semana-das-ofertas", nome: "Semana das Ofertas", url: "/studio/logos/promocao/semana-das-ofertas-fc0948f5.png", miniatura: "/studio/logos/promocao/semana-das-ofertas-fc0948f5-mini.webp", largura: 1536, altura: 1024, oficial: true, pasta: "mercado", cores: ["vermelho", "amarelo"] },
    { id: "promocao-oferta-do-dia", nome: "Oferta do Dia!", url: "/studio/logos/promocao/oferta-do-dia-c4332d5c.png", miniatura: "/studio/logos/promocao/oferta-do-dia-c4332d5c-mini.webp", largura: 1536, altura: 1024, oficial: true, pasta: "mercado", cores: ["amarelo", "vermelho"] }
  ];

  // src/lib/studio/logos.ts
  var LOGO_MEGA_OFERTA = {
    id: "oficial-mega-oferta",
    nome: "Mega Oferta",
    url: "/studio/logos/mega-oferta.webp",
    largura: 1531,
    altura: 1024,
    oficial: true,
    pasta: "mercado",
    cores: ["amarelo"]
    /* medido por cores-das-logos.mjs */
  };
  var LOGO_SEMANA_DO_FRANGO = { id: "oficial-semana-do-frango", nome: "Semana do Frango", url: "/studio/logos/semana-do-frango.webp", largura: 1460, altura: 1024, oficial: true, pasta: "acougue" };
  var LOGO_ALERTA_DE_OFERTA = {
    id: "oficial-alerta-de-oferta",
    nome: "Alerta de Oferta",
    url: "/studio/logos/alerta-de-oferta.webp",
    largura: 1530,
    altura: 1164,
    oficial: true,
    pasta: "mercado",
    cores: ["vermelho", "amarelo"]
    /* medido por cores-das-logos.mjs */
  };
  var LOGO_OFERTAS_DE_FARMACIA = { id: "oficial-ofertas-de-farmacia", nome: "Ofertas de Farm\xE1cia", url: "/studio/logos/ofertas-de-farmacia.webp", largura: 1500, altura: 1050, oficial: true, pasta: "farmacia" };
  var logoOficialDoSegmento = (s) => ({ id: `oficial-ofertas-${s}`, nome: `Ofertas \u2013 ${SEGMENTOS_DE_OFERTA.find((x) => x.id === s)?.nome ?? s}`, url: logoDoSegmento(s), largura: 1500, altura: 1050, oficial: true, pasta: s });
  var LOGOS_OFICIAIS = [...LOGOS_DE_PROMOCAO, LOGO_MEGA_OFERTA, LOGO_SEMANA_DO_FRANGO, LOGO_ALERTA_DE_OFERTA, LOGO_OFERTAS_DE_FARMACIA, ...SEGMENTOS_DE_OFERTA.map((x) => logoOficialDoSegmento(x.id))];
  function logoAtualizada(l) {
    const promo = /\/studio\/logos\/promocao\/([a-z0-9-]+?)(?:-[0-9a-f]{8})?(?:-mini)?\.[a-z]+$/.exec(l.url)?.[1];
    return LOGOS_OFICIAIS.find((o) => o.id === l.id || promo && o.id === `promocao-${promo}`) ?? l;
  }

  // src/lib/studio/composicoesDosSegmentos.ts
  var E = (x, y, w, h, balao, corNome) => ({ x, y, w, h, tom: "escuro", balao, ...corNome ? { corNome } : {} });
  var C3 = (x, y, w, h, balao, corNome) => ({ x, y, w, h, tom: "claro", balao, corNome });
  var b = (x, y, w, h) => ({ x, y, w, h });
  var COMPOSICOES_DOS_ENCARTES = {
    // FARMÁCIA — "vitrine clínica": cabeçalho verde com a logo no centro, UM cartão branco para os produtos, rodapé verde com a vaga à esquerda
    farmacia: {
      id: "saude-em-oferta-clinica",
      estilo: "clinica",
      corTema: "#0a9a50",
      corTelefone: "#ffffff",
      corEndereco: "#ffffff",
      sombraContato: true,
      corRedes: "#0a9a50",
      v: { titulo: b(260, 16, 560, 392), redes: b(340, 420, 400, 66), areas: [C3(70, 615, 940, 1e3, "placa-verde", "#0b4a2a")], logo: b(40, 1668, 250, 184), rodape: b(310, 1672, 740, 176), aviso: b(30, 1866, 1020, 48), faixa: [640, 1600], cartao: 1 },
      h: { titulo: b(20, 30, 520, 364), redes: b(80, 420, 400, 66), logo: b(140, 520, 280, 205), rodape: b(600, 940, 1290, 92), areas: [C3(615, 60, 1250, 840, "placa-verde", "#0b4a2a")], aviso: b(30, 1040, 1860, 34), faixa: [60, 900], cartao: 0.85 }
    },
    // PADARIA — "lousa de padaria": cabeçalho de madeira (vaga num quadro creme à esquerda, logo à direita), lousa com moldura de madeira, rodapé kraft
    padaria: {
      id: "padaria-em-oferta-lousa",
      estilo: "lousa",
      corTema: "#8a4a12",
      corTelefone: "#7a3e0b",
      corEndereco: "#4f2a0a",
      corRedes: "#8a4a12",
      v: { logo: b(40, 70, 330, 245), redes: b(40, 345, 330, 62), titulo: b(400, 20, 660, 462), areas: [E(70, 545, 940, 1110, "placa-caramelo")], rodape: b(40, 1725, 1e3, 180), faixa: [560, 1640], cartao: 1 },
      h: { logo: b(40, 40, 330, 250), redes: b(410, 130, 330, 62), titulo: b(1400, 6, 460, 322), areas: [E(70, 380, 870, 520, "placa-caramelo"), E(980, 380, 870, 520, "placa-caramelo")], rodape: b(40, 968, 1840, 104), faixa: [360, 930], cartao: 0.8 }
    },
    // ADEGA — "adega de luxo": logo no centro do alto, DUAS áreas empilhadas (vinho e grafite) com a vaga na fita dourada entre elas, aviso de bebida
    adega: {
      id: "adega-em-oferta-adega",
      estilo: "adega",
      corTema: "#7a0a2a",
      corTelefone: "#ffd76a",
      corEndereco: "#ffffff",
      sombraContato: true,
      corRedes: "#7a0a2a",
      v: { titulo: b(220, 10, 640, 448), areas: [E(40, 490, 1e3, 520, "placa-dourada"), E(40, 1210, 1e3, 450, "placa-dourada")], logo: b(390, 1030, 300, 160), rodape: b(40, 1688, 690, 165), redes: b(750, 1738, 290, 64), aviso: b(30, 1866, 1020, 48), faixa: [500, 1650], cartao: 1 },
      h: { titulo: b(670, 6, 580, 406), areas: [E(30, 430, 800, 510, "placa-dourada"), E(1090, 430, 800, 510, "placa-dourada")], logo: b(860, 520, 200, 150), redes: b(850, 720, 220, 50), rodape: b(40, 958, 1840, 76), aviso: b(30, 1044, 1860, 34), faixa: [440, 940], cartao: 0.8 }
    },
    // AÇOUGUE — "casa de carnes": faixa preta vertical à esquerda (vaga e redes), logo no bloco vermelho, produtos sobre o azulejo branco
    acougue: {
      id: "acougue-em-oferta-acougue",
      estilo: "acougue",
      corTema: "#b3121f",
      corTelefone: "#ffffff",
      corEndereco: "#ffffff",
      sombraContato: true,
      corRedes: "#b3121f",
      v: { logo: b(25, 50, 250, 190), redes: b(20, 270, 260, 58), titulo: b(320, 20, 740, 462), areas: [C3(330, 520, 720, 1150, "placa-vermelha", "#5c0710")], rodape: b(40, 1720, 1e3, 185), faixa: [540, 1650], cartao: 1 },
      h: { logo: b(60, 40, 320, 240), redes: b(60, 310, 320, 66), titulo: b(900, 4, 460, 322), areas: [C3(470, 350, 1420, 590, "placa-vermelha", "#5c0710")], rodape: b(40, 965, 1840, 105), faixa: [360, 940], cartao: 0.8 }
    },
    // SUPLEMENTOS — "pôster de treino": produtos em cima, a logo EMBAIXO sobre a faixa laranja inclinada, vaga e redes no alto
    suplementos: {
      id: "suplementos-em-oferta-energia",
      estilo: "energia",
      corTema: "#e85600",
      corTelefone: "#ffffff",
      corEndereco: "#ffffff",
      sombraContato: true,
      corRedes: "#e85600",
      v: { logo: b(30, 30, 300, 220), redes: b(700, 110, 350, 66), areas: [E(40, 290, 1e3, 990, "oval-laranja")], titulo: b(220, 1300, 640, 448), rodape: b(40, 1770, 1e3, 140), faixa: [320, 1250], cartao: 1 },
      h: { logo: b(40, 40, 300, 220), redes: b(360, 120, 310, 60), titulo: b(40, 330, 620, 434), areas: [E(700, 30, 1190, 900, "oval-laranja")], rodape: b(40, 955, 1840, 110), faixa: [60, 920], cartao: 0.85 }
    },
    // HORTIFRÚTI — "feira": céu e sol no alto, a logo no centro, DOIS caixotes de madeira lado a lado, gramado com a vaga à direita
    hortifruti: {
      id: "hortifruti-em-oferta-feira",
      estilo: "feira",
      corTema: "#2c9a27",
      corTelefone: "#ffffff",
      corEndereco: "#ffffff",
      sombraContato: true,
      corRedes: "#2c9a27",
      v: { titulo: b(240, 10, 600, 420), redes: b(340, 440, 400, 66), areas: [C3(40, 540, 490, 1100, "oval-verde", "#3b2205"), C3(550, 540, 490, 1100, "oval-verde", "#3b2205")], rodape: b(30, 1680, 750, 175), logo: b(800, 1668, 250, 190), faixa: [560, 1630], cartao: 0.95 },
      h: { logo: b(60, 40, 330, 250), titulo: b(720, 0, 480, 336), redes: b(1500, 130, 340, 62), areas: [C3(30, 350, 920, 590, "oval-verde", "#3b2205"), C3(970, 350, 920, 590, "oval-verde", "#3b2205")], rodape: b(40, 962, 1840, 108), faixa: [370, 930], cartao: 0.8 }
    },
    // PET SHOP — "balão de conversa": um balão branco grande com os produtos, a logo embaixo à esquerda e a vaga embaixo à direita
    pet: {
      id: "pet-em-oferta-bolhas",
      estilo: "bolhas",
      corTema: "#6a2fd6",
      corTelefone: "#ffffff",
      corEndereco: "#ffffff",
      sombraContato: true,
      corRedes: "#6a2fd6",
      v: { areas: [C3(60, 60, 960, 1110, "oval-roxo", "#2a0f5c")], titulo: b(20, 1230, 620, 434), logo: b(670, 1250, 370, 275), redes: b(670, 1560, 370, 66), rodape: b(40, 1700, 1e3, 190), faixa: [90, 1150], cartao: 1 },
      h: { titulo: b(20, 40, 600, 420), logo: b(150, 490, 340, 250), redes: b(140, 770, 360, 62), areas: [C3(670, 50, 1200, 870, "oval-roxo", "#2a0f5c")], rodape: b(40, 960, 1840, 105), faixa: [70, 900], cartao: 0.85 }
    },
    // BELEZA — "arco de perfumaria": um arco claro com a logo no topo e os produtos dentro, mármore rosa ao redor, rodapé ameixa
    beleza: {
      id: "beleza-em-oferta-arco",
      estilo: "arco",
      corTema: "#e5257a",
      corTelefone: "#ffffff",
      corEndereco: "#ffffff",
      sombraContato: true,
      corRedes: "#e5257a",
      v: { titulo: b(200, 60, 680, 476), areas: [C3(190, 560, 700, 1040, "placa-rosa", "#6e0a38")], redes: b(40, 1680, 330, 60), logo: b(800, 1668, 240, 180), rodape: b(40, 1748, 740, 160), faixa: [580, 1580], cartao: 0.95 },
      h: { titulo: b(10, 30, 440, 308), logo: b(60, 370, 340, 250), redes: b(60, 650, 340, 60), areas: [C3(540, 200, 1300, 710, "placa-rosa", "#6e0a38")], rodape: b(40, 955, 1840, 110), faixa: [220, 900], cartao: 0.85 }
    },
    // ELETRÔNICOS — "painel neon": vaga e redes nos cantos do alto, a logo no meio, duas áreas com moldura neon
    eletronicos: {
      id: "eletronicos-em-oferta-neon",
      estilo: "neon",
      corTema: "#1450d4",
      corTelefone: "#ffffff",
      corEndereco: "#7fd8ff",
      sombraContato: true,
      corRedes: "#1450d4",
      v: { logo: b(24, 40, 260, 195), titulo: b(300, 8, 480, 336), redes: b(790, 150, 270, 56), areas: [E(40, 370, 1e3, 600, "placa-neon"), E(40, 1e3, 1e3, 680, "placa-neon")], rodape: b(40, 1712, 1e3, 190), faixa: [390, 1660], cartao: 1 },
      h: { titulo: b(20, 10, 480, 336), logo: b(110, 380, 300, 220), redes: b(100, 640, 320, 58), areas: [E(540, 30, 665, 910, "placa-neon"), E(1225, 30, 665, 910, "placa-neon")], rodape: b(40, 960, 1840, 105), faixa: [50, 930], cartao: 0.8 }
    },
    // MODA — "editorial": fundo creme com o rasgo rosa, faixa preta vertical à DIREITA (vaga e redes), a logo no alto à esquerda
    moda: {
      id: "moda-em-oferta-editorial",
      estilo: "editorial",
      corTema: "#e3245a",
      corTelefone: "#ffffff",
      corEndereco: "#ffffff",
      sombraContato: true,
      corRedes: "#e3245a",
      v: { titulo: b(20, 20, 740, 518), logo: b(805, 60, 250, 190), redes: b(800, 280, 260, 58), areas: [C3(40, 560, 720, 1110, "oval-preto", "#1a1a1a")], rodape: b(40, 1720, 1e3, 185), faixa: [580, 1650], cartao: 1 },
      h: { titulo: b(30, 10, 500, 350), logo: b(1560, 60, 300, 220), redes: b(1550, 320, 320, 60), areas: [C3(40, 380, 1440, 550, "oval-preto", "#1a1a1a")], rodape: b(40, 958, 1840, 110), faixa: [60, 930], cartao: 0.85 }
    }
  };
  var n = (x, y, w, h, alinhamento = "center") => ({ x, y, w, h, alinhamento });
  var AVISO_V = { x: 0.04, y: 0.95, w: 0.92, h: 0.04 };
  var AVISO_H = { x: 0.04, y: 0.945, w: 0.92, h: 0.045 };
  var COMPOSICOES_DOS_PALCOS = {
    // vitrine de vidro à esquerda, preço à direita, botão embaixo à direita
    farmacia: {
      id: "saude-em-oferta-vitrine",
      estilo: "vitrine",
      corTema: "#0a9a50",
      selo: { cor: "#ffffff", corTexto: "#0a7a3e", corValor: "#0a9a50", contorno: "#ffffff", borda: "#0a9a50" },
      v: { titulo: b(0.04, 0.015, 0.64, 0.25), nome: n(0.06, 0.275, 0.88, 0.085), produto: b(0.08, 0.39, 0.56, 0.3), preco: { cx: 0.8, cy: 0.52, d: 0.25 }, botao: b(0.5, 0.79, 0.44, 0.065), aviso: AVISO_V },
      h: { titulo: b(0.02, 0.02, 0.4, 0.42), nome: n(0.03, 0.48, 0.38, 0.16, "left"), produto: b(0.47, 0.3, 0.22, 0.45), preco: { cx: 0.84, cy: 0.45, d: 0.3 }, botao: b(0.05, 0.72, 0.3, 0.1), aviso: AVISO_H }
    },
    // tábua de pão de madeira no centro, preço à esquerda
    padaria: {
      id: "padaria-em-oferta-tabua",
      estilo: "tabua",
      corTema: "#8a4a12",
      selo: { cor: "#f6c56a", corTexto: "#5a2c06", corValor: "#ffffff", contorno: "#8a4a12", borda: "#ffffff" },
      v: { titulo: b(0.1, 0.01, 0.8, 0.3), nome: n(0.06, 0.32, 0.88, 0.08), produto: b(0.22, 0.42, 0.56, 0.31), preco: { cx: 0.17, cy: 0.64, d: 0.24 }, botao: b(0.27, 0.86, 0.46, 0.065) },
      h: { titulo: b(0.6, 0.03, 0.38, 0.4), nome: n(0.6, 0.46, 0.38, 0.16), produto: b(0.2, 0.24, 0.26, 0.52), preco: { cx: 0.1, cy: 0.3, d: 0.28 }, botao: b(0.64, 0.74, 0.3, 0.1) }
    },
    // barril de carvalho à direita, preço à esquerda, botão embaixo à esquerda
    adega: {
      id: "adega-em-oferta-barril",
      estilo: "barril",
      corTema: "#7a0a2a",
      selo: { cor: "#e8c068", corTexto: "#4a0418", corValor: "#ffffff", contorno: "#7a0a2a", borda: "#2a0410" },
      v: { titulo: b(0.1, 0.01, 0.8, 0.28), nome: n(0.05, 0.3, 0.9, 0.08), produto: b(0.38, 0.4, 0.56, 0.32), preco: { cx: 0.22, cy: 0.56, d: 0.26 }, botao: b(0.08, 0.83, 0.46, 0.06), aviso: AVISO_V },
      h: { titulo: b(0.02, 0.03, 0.36, 0.4), nome: n(0.04, 0.5, 0.4, 0.18, "left"), produto: b(0.58, 0.25, 0.24, 0.5), preco: { cx: 0.45, cy: 0.62, d: 0.26 }, botao: b(0.06, 0.76, 0.26, 0.09), aviso: AVISO_H }
    },
    // tábua de corte com a lousa, preço no alto à direita
    acougue: {
      id: "acougue-em-oferta-cepo",
      estilo: "cepo",
      corTema: "#b3121f",
      selo: { cor: "#ffffff", corTexto: "#b3121f", corValor: "#b3121f", contorno: "#ffffff", borda: "#1a1a1a" },
      v: { titulo: b(0.02, 0.01, 0.6, 0.22), nome: n(0.05, 0.24, 0.9, 0.09), produto: b(0.18, 0.36, 0.64, 0.34), preco: { cx: 0.82, cy: 0.12, d: 0.26 }, botao: b(0.27, 0.85, 0.46, 0.065) },
      h: { titulo: b(0.01, 0.02, 0.34, 0.38), nome: n(0.36, 0.04, 0.4, 0.18), produto: b(0.38, 0.28, 0.24, 0.48), preco: { cx: 0.82, cy: 0.32, d: 0.3 }, botao: b(0.68, 0.78, 0.26, 0.1) }
    },
    // plataforma hexagonal no alto, logo embaixo
    suplementos: {
      id: "suplementos-em-oferta-hexagono",
      estilo: "hexagono",
      corTema: "#e85600",
      selo: { cor: "#111111", corTexto: "#ff8126", corValor: "#ffffff", contorno: "#e85600", borda: "#ff8126" },
      v: { nome: n(0.06, 0.02, 0.88, 0.1), produto: b(0.2, 0.14, 0.6, 0.36), preco: { cx: 0.8, cy: 0.44, d: 0.24 }, titulo: b(0.1, 0.63, 0.8, 0.24), botao: b(0.27, 0.9, 0.46, 0.06) },
      h: { nome: n(0.02, 0.05, 0.38, 0.2, "left"), titulo: b(0.02, 0.55, 0.36, 0.4), produto: b(0.5, 0.12, 0.26, 0.56), preco: { cx: 0.88, cy: 0.3, d: 0.28 }, botao: b(0.55, 0.82, 0.26, 0.1) }
    },
    // caixote de feira no centro, preço à esquerda, botão embaixo à direita
    hortifruti: {
      id: "hortifruti-em-oferta-caixote",
      estilo: "caixote",
      corTema: "#2c9a27",
      selo: { cor: "#ffd21f", corTexto: "#176412", corValor: "#ffffff", contorno: "#2c9a27", borda: "#ffffff" },
      v: { titulo: b(0.12, 0.01, 0.76, 0.27), nome: n(0.06, 0.29, 0.88, 0.08), produto: b(0.22, 0.39, 0.56, 0.3), preco: { cx: 0.2, cy: 0.6, d: 0.24 }, botao: b(0.48, 0.86, 0.46, 0.065) },
      h: { titulo: b(0.3, 0, 0.4, 0.34), nome: n(0.03, 0.36, 0.3, 0.2, "right"), produto: b(0.38, 0.38, 0.24, 0.38), preco: { cx: 0.8, cy: 0.55, d: 0.32 }, botao: b(0.04, 0.7, 0.28, 0.1) }
    },
    // almofada redonda, logo no alto à direita, botão embaixo à esquerda
    pet: {
      id: "pet-em-oferta-almofada",
      estilo: "almofada",
      corTema: "#6a2fd6",
      selo: { cor: "#2cc6e6", corTexto: "#3f1491", corValor: "#ffffff", contorno: "#3f1491", borda: "#ffffff" },
      v: { titulo: b(0.36, 0.01, 0.62, 0.22), nome: n(0.04, 0.25, 0.92, 0.08), produto: b(0.2, 0.35, 0.6, 0.34), preco: { cx: 0.82, cy: 0.6, d: 0.24 }, botao: b(0.06, 0.85, 0.46, 0.065) },
      h: { titulo: b(0.62, 0.02, 0.36, 0.4), nome: n(0.04, 0.06, 0.5, 0.16), produto: b(0.2, 0.26, 0.24, 0.48), preco: { cx: 0.53, cy: 0.5, d: 0.28 }, botao: b(0.66, 0.74, 0.28, 0.1) }
    },
    // coluna de mármore sob um arco, preço à direita
    beleza: {
      id: "beleza-em-oferta-coluna",
      estilo: "coluna",
      corTema: "#e5257a",
      selo: { cor: "#ffd1e4", corTexto: "#a00f52", corValor: "#e5257a", contorno: "#ffffff", borda: "#e5257a" },
      v: { titulo: b(0.08, 0.01, 0.84, 0.28), nome: n(0.06, 0.3, 0.88, 0.08), produto: b(0.25, 0.4, 0.5, 0.3), preco: { cx: 0.8, cy: 0.44, d: 0.22 }, botao: b(0.27, 0.87, 0.46, 0.065) },
      h: { titulo: b(0.02, 0.3, 0.34, 0.4), nome: n(0.38, 0.04, 0.3, 0.16), produto: b(0.42, 0.26, 0.22, 0.48), preco: { cx: 0.8, cy: 0.44, d: 0.3 }, botao: b(0.7, 0.76, 0.26, 0.1) }
    },
    // anel holográfico neon, preço embaixo à esquerda
    eletronicos: {
      id: "eletronicos-em-oferta-holograma",
      estilo: "holograma",
      corTema: "#1450d4",
      selo: { cor: "#0a1a4a", corTexto: "#7fd8ff", corValor: "#ffffff", contorno: "#1450d4", borda: "#36c8ff" },
      v: { titulo: b(0.02, 0.01, 0.56, 0.2), nome: n(0.04, 0.22, 0.92, 0.08), produto: b(0.2, 0.34, 0.6, 0.34), preco: { cx: 0.2, cy: 0.77, d: 0.22 }, botao: b(0.48, 0.84, 0.46, 0.065) },
      h: { titulo: b(0.01, 0.01, 0.32, 0.36), nome: n(0.62, 0.06, 0.36, 0.18), produto: b(0.36, 0.2, 0.26, 0.5), preco: { cx: 0.8, cy: 0.54, d: 0.28 }, botao: b(0.04, 0.78, 0.28, 0.1) }
    },
    // cubo preto de vitrine à esquerda, rasgo rosa, preço à direita
    moda: {
      id: "moda-em-oferta-cubo",
      estilo: "cubo",
      corTema: "#e3245a",
      selo: { cor: "#111111", corTexto: "#ff5a82", corValor: "#ffffff", contorno: "#e3245a", borda: "#ffffff" },
      v: { titulo: b(0.38, 0.01, 0.6, 0.21), nome: n(0.04, 0.24, 0.62, 0.12, "left"), produto: b(0.06, 0.38, 0.6, 0.34), preco: { cx: 0.8, cy: 0.5, d: 0.26 }, botao: b(0.5, 0.87, 0.44, 0.065) },
      h: { titulo: b(0.66, 0.02, 0.32, 0.36), nome: n(0.66, 0.42, 0.32, 0.18, "left"), produto: b(0.08, 0.18, 0.26, 0.56), preco: { cx: 0.45, cy: 0.4, d: 0.28 }, botao: b(0.66, 0.76, 0.28, 0.1) }
    }
  };

  // src/lib/studio/corDaArte.ts
  var hex2 = (n2) => Math.max(0, Math.min(255, Math.round(n2))).toString(16).padStart(2, "0");
  function rgb(cor) {
    const m = /^#?([0-9a-f]{6})$/i.exec(cor.trim()) ?? /^#?([0-9a-f]{3})$/i.exec(cor.trim());
    if (!m) return null;
    const h = m[1].length === 3 ? m[1].split("").map((c) => c + c).join("") : m[1];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  var paraHex = ([r, g, b2]) => `#${hex2(r)}${hex2(g)}${hex2(b2)}`;
  function girarMatiz(cor, graus) {
    const c = rgb(cor);
    if (!c || !graus) return c ? paraHex(c) : cor;
    const a = graus * Math.PI / 180, cos = Math.cos(a), sen = Math.sin(a);
    const m = [
      0.213 + cos * 0.787 - sen * 0.213,
      0.715 - cos * 0.715 - sen * 0.715,
      0.072 - cos * 0.072 + sen * 0.928,
      0.213 - cos * 0.213 + sen * 0.143,
      0.715 + cos * 0.285 + sen * 0.14,
      0.072 - cos * 0.072 - sen * 0.283,
      0.213 - cos * 0.213 - sen * 0.787,
      0.715 - cos * 0.715 + sen * 0.715,
      0.072 + cos * 0.928 + sen * 0.072
    ];
    const [r, g, b2] = c;
    return paraHex([m[0] * r + m[1] * g + m[2] * b2, m[3] * r + m[4] * g + m[5] * b2, m[6] * r + m[7] * g + m[8] * b2]);
  }
  function escurecer(cor, k) {
    const c = rgb(cor);
    return c ? paraHex(c.map((v) => v * (1 - k))) : cor;
  }
  function corDoDocumento(d) {
    if (!d) return "#ffffff";
    const base2 = d.corTema ?? (rgb(d.fundo) ? d.fundo : "#ffffff");
    const fundo = d.camadas.find((c) => c.nome === "Fundo oficial" || c.nome === "Fundo");
    return girarMatiz(base2, fundo?.matiz ?? 0);
  }

  // src/lib/tabloide/chave.ts
  var SEM_PESO = /* @__PURE__ */ new Set(["de", "da", "do", "das", "dos", "com", "sem", "e", "a", "o", "as", "os", "para", "tipo", "un", "und", "unid", "unidade", "unidades", "pct", "pacote"]);
  function chaveCanonica(nome) {
    let s = nome.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&/g, " e ").replace(/(\d),(\d)/g, "$1.$2");
    s = s.replace(/(\d+(?:\.\d+)?)\s*(?:litros?|lts?|l)\b/g, "$1l").replace(/(\d+(?:\.\d+)?)\s*(?:quilos?|kilos?|kgs?)\b/g, "$1kg").replace(/(\d+(?:\.\d+)?)\s*(?:gramas?|grs?|g)\b/g, "$1g").replace(/(\d+(?:\.\d+)?)\s*(?:mls?)\b/g, "$1ml");
    const tokens = s.replace(/[^a-z0-9.\s]/g, " ").replace(/(?<![0-9])\.|\.(?![0-9])/g, " ").split(/\s+/).filter((t2) => t2 && !SEM_PESO.has(t2));
    return [...new Set(tokens)].sort().join(" ");
  }

  // src/lib/studio/logoEditavel.ts
  var W = 1500;
  var H = 1050;
  var TEXTOS = {
    padaria: { fita: "DA PADARIA", frase: "FRESQUINHO TODO DIA", extrusao: "#5a2c06", fita2: "#4f0a18" },
    adega: { fita: "DA ADEGA", frase: "BEBIDAS GELADAS", extrusao: "#3c0414", fita2: "#050507" },
    acougue: { fita: "DO A\xC7OUGUE", frase: "CARNES SELECIONADAS", extrusao: "#4a050b", fita2: "#0a0a0a" },
    suplementos: { fita: "SUPLEMENTOS", frase: "MAIS FOR\xC7A NO TREINO", extrusao: "#5a1d00", fita2: "#050507" },
    hortifruti: { fita: "HORTIFR\xDATI", frase: "QUITANDA \xB7 FRUTAS E LEGUMES", extrusao: "#0f4a0c", fita2: "#b04f00" },
    pet: { fita: "PET SHOP", frase: "TUDO PARA O SEU PET", extrusao: "#073f50", fita2: "#3f1491" },
    beleza: { fita: "DE BELEZA", frase: "PERFUMARIA E CUIDADOS", extrusao: "#6e0a38", fita2: "#3d0a5c" },
    eletronicos: { fita: "TECNOLOGIA", frase: "CONECTADO COM VOC\xCA", extrusao: "#061c5e", fita2: "#04060f" },
    moda: { fita: "DE MODA", frase: "NOVA COLE\xC7\xC3O", extrusao: "#5c0824", fita2: "#000000" },
    farmacia: { fita: "DE FARM\xC1CIA", frase: "SA\xDADE COM DESCONTO", extrusao: "#055a2c", fita2: "#061c5e" }
  };
  var ehSegmentoComLogoEditavel = (s) => !!s && (s === "farmacia" || SEGMENTOS_DE_OFERTA.some((x) => x.id === s));
  function camadasDaLogoDoSegmento(seg, caixa, atraso = 0) {
    const t2 = TEXTOS[seg];
    const k = Math.min(caixa.w / W, caixa.h / H);
    const ox = caixa.x + (caixa.w - W * k) / 2, oy = caixa.y + (caixa.h - H * k) / 2;
    const X = (v) => ox + v * k, Y = (v) => oy + v * k, S = (v) => v * k;
    const linha = (nome, valor, cy, largura, tamanho, o) => {
      const c = texto(nome, valor, X(750 - largura / 2), 0, S(largura), { tamanho: S(tamanho), alinhamento: "center", entrelinha: 1, caber: true, ...o });
      return { ...c, y: Y(cy) - c.h / 2 };
    };
    const tamFita = Math.min(116, Math.round(900 / (t2.fita.length * 0.5 + 0.6)));
    const ani2 = (tipo, a) => ({ tipo, atraso: atraso + a, duracao: 0.6, depois: null });
    return [
      { ...imagem("Logo \u2013 base", `/studio/logos/ofertas-${seg}-base.webp`, X(0), Y(0), S(W), S(H), { ajuste: "conter" }), animacao: ani2("zoom", 0) },
      // F-288: os ícones soltos dos lados (comprimidos, trigo, taças…) são camadas próprias: movem, giram, trocam pela galeria
      { ...imagem("Logo \u2013 \xEDcone esquerdo", `/studio/logos/ofertas-${seg}-lado-a.webp`, X(70), Y(70), S(360), S(360), { ajuste: "conter" }), animacao: ani2("zoom", 0.05) },
      { ...imagem("Logo \u2013 \xEDcone direito", `/studio/logos/ofertas-${seg}-lado-b.webp`, X(1075), Y(60), S(360), S(360), { ajuste: "conter" }), animacao: ani2("zoom", 0.08) },
      { ...imagem("Logo no c\xEDrculo", `/studio/logos/ofertas-${seg}-emblema.webp`, X(655), Y(105), S(190), S(190), { ajuste: "conter" }), animacao: ani2("zoom", 0.1) },
      { ...linha("Logo \u2013 OFERTAS", "OFERTAS", 548, 1400, 390, { fonte: "anton", cor: "#ffffff", degrade: { de: "#ffffff", para: "#efe2c0", angulo: 90 }, contorno: { cor: t2.extrusao, largura: S(14) }, sombra: { cor: t2.extrusao, desfoque: 0, dx: 0, dy: S(22) }, espacamento: 0.015 }), animacao: ani2("zoom", 0.15) },
      { ...linha("Logo \u2013 faixa", t2.fita, 812, 960, tamFita, { fonte: "anton", cor: "#ffffff", contorno: { cor: t2.fita2, largura: S(5) }, espacamento: 0.07 }), animacao: ani2("subir", 0.25) },
      { ...linha("Logo \u2013 frase", t2.frase, 953, 1460, 62, { fonte: "poppins", peso: 800, cor: "#ffd21f", contorno: { cor: t2.extrusao, largura: S(8) }, espacamento: 0.13 }), animacao: ani2("subir", 0.35) }
    ];
  }

  // src/lib/tabloide/parseProdutos.ts
  function formatarPreco(valor) {
    const [i, c] = valor.toFixed(2).split(".");
    return { inteiro: i.replace(/\B(?=(\d{3})+(?!\d))/g, "."), centavos: c };
  }
  var NUM = String.raw`\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?`;
  var RE_DE_POR = new RegExp(String.raw`\bde\s+(?:r\$\s*)?(${NUM})\s+por\s+(?:r\$\s*)?(${NUM})`, "i");
  var RE_RS = new RegExp(String.raw`r\$\s*(${NUM})`, "gi");
  var RE_SOLTO = new RegExp(String.raw`(?<![\w,.])(${NUM})(?![\w,.])(?!\s*(?:kg|g|gr|ml|l|lt|un|und|mg)\b)`, "gi");

  // src/lib/studio/impacto.ts
  var t = (id, nome, estilo, dur, ate, segmentos) => ({ id, nome, estilo, src: `/studio/trilhas/${id}.mp3`, dur, ate, segmentos });
  var TRILHAS = [
    t("varejo-dinamico", "Varejo Din\xE2mico", "Varejo animado", 117.2, 115, ["mercado", "*"]),
    t("ukulele-feliz", "Ukulele Feliz", "Leve e alegre", 64.9, 62, ["farmacia", "beleza", "pet"]),
    t("festa-boa", "Festa Boa", "Festa / latino", 120, 119.5, ["padaria"]),
    t("sertanejo-fenix", "Sertanejo F\xEAnix", "Sertanejo", 120, 119.5, ["acougue"]),
    t("forro-alma-nordestina", "Alma Nordestina", "Forr\xF3 com sanfona", 120, 119.5, ["hortifruti"]),
    t("funk-joga-bonito", "Joga Bonito", "Funk", 71, 70, ["adega", "moda"]),
    t("black-friday", "Black Friday", "Urgente / Black Friday", 120, 119.5, ["eletronicos", "suplementos"]),
    t("mega-promocao", "Mega Promo\xE7\xE3o", "Promo\xE7\xE3o", 99.7, 96, []),
    t("grande-liquidacao", "Grande Liquida\xE7\xE3o", "Promo\xE7\xE3o", 103, 100, []),
    t("comercial-animado", "Comercial Animado", "Varejo animado", 86.5, 86, [])
  ];
  var trilhaPorId = (id) => TRILHAS.find((t2) => t2.id === id) ?? null;
  var trilhaDoSegmento = (s) => TRILHAS.find((t2) => s && t2.segmentos.includes(s)) ?? TRILHAS[0];
  var V = 2;
  var SONS = {
    whoosh: { nome: "Whoosh (troca de cena)", src: `/studio/sons/whoosh.mp3?v=${V}`, volume: 0.45 },
    impacto: { nome: "Logo batendo", src: `/studio/sons/impacto.mp3?v=${V}`, volume: 0.95 },
    concreto: { nome: "Parede de concreto (texto e pre\xE7o)", src: `/studio/sons/concreto.mp3?v=${V}`, volume: 0.85 },
    sirene: { nome: "Sirene (abertura)", src: `/studio/sons/sirene.mp3?v=${V}`, volume: 0.5 },
    subida: { nome: "Subida (logo caindo)", src: `/studio/sons/subida.mp3?v=${V}`, volume: 0.5 },
    brilho: { nome: "Brilho", src: "/studio/sons/brilho.mp3", volume: 1 },
    caixa: { nome: "Caixa registradora", src: "/studio/sons/caixa.mp3", volume: 0.6 }
  };
  var DURACAO_DA_SUBIDA = 1.6;
  function impactoResolvido(i, segmento, loja = "") {
    const ligado = !i?.desligado;
    const l = loja.trim().toUpperCase();
    return {
      ligado,
      // F-353 (ordem do dono, 20/11/2026): fogo no FUNDO (chamas, brasas, parede de fogo) e no PREÇO (explosão, bola de fogo) NÃO existem mais
      chamas: false,
      estrelas: ligado && i?.estrelas !== false,
      camera: ligado && i?.camera !== false,
      explosao: false,
      sons: ligado && i?.sons !== false,
      sirene: ligado && i?.sons !== false && i?.sirene !== false,
      trilha: !ligado || i?.trilha === null ? null : trilhaPorId(i?.trilha) ?? trilhaDoSegmento(segmento),
      volumeTrilha: Math.max(0, Math.min(1, i?.volumeTrilha ?? 0.7)),
      vinhetas: ligado && i?.vinhetas !== false,
      textoAbertura: (i?.textoAbertura ?? "").trim() || (l ? `${l}
OFERTAS IMPERD\xCDVEIS` : "OFERTAS\nIMPERD\xCDVEIS"),
      textoFechamento: (i?.textoFechamento ?? "").trim() || (l ? `APROVEITE!
${l}` : "APROVEITE!\nVENHA CONFERIR"),
      campanha: ligado && i?.vinhetas !== false && i?.campanha !== null ? campanhaPorId(i?.campanha ?? "fecha-mes") : null,
      complemento: (i?.complemento ?? "").trim().toUpperCase(),
      // F-353: TODA logo do início cai e bate no fundo (mesma batida e mesmo som); o fogo na logo fica desligado por padrão
      queda: ligado && i?.queda !== false,
      fogoNaLogo: ligado && i?.fogoNaLogo === true,
      inicio: i?.inicio ?? (i?.campanha ? "campanha" : "promocao"),
      fim: i?.fim ?? "ofertas",
      dinheiro: ligado && i?.sons !== false && i?.dinheiro !== false,
      reais: ligado && i?.reais !== false
    };
  }

  // src/lib/studio/palco.ts
  var chaveDaFala = (nomeDoProduto2) => `oferta:${nomeDoProduto2.trim().toLowerCase()}`;
  var faixaDaFala = (nome, f, em) => ({
    // id fixo por frase (o arquivo): o motor reaproveita o áudio já carregado a cada atualização do palco
    id: `loc-${f.url.split("/").pop()?.replace(/\W/g, "") ?? idNovo("loc")}`,
    nome,
    src: f.url,
    duracaoArquivo: f.dur,
    em: Math.max(0, em),
    inicio: 0,
    fim: f.dur,
    volume: 1,
    somEntra: 0,
    somSai: 0.05,
    repetir: false
  });
  function balaoEscolhido(p, cx, cy, d, estilo) {
    const cores = ESTILOS_DE_BALAO[estilo];
    const estrela2 = cores.formato === "estrela";
    const w = d * (estrela2 ? 1.22 : 1.3), h = d * (estrela2 ? 1 : 0.62);
    return etiquetaDePreco({ x: cx - w / 2, y: cy - h / 2, w, h }, p, cores)[0] ?? null;
  }
  var transicaoDoProduto = (m, nome) => m?.transicoes?.[chaveCanonica(nome)] ?? m?.transicao ?? (m?.impacto?.desligado ? "deslizar-esquerda" : "faixa");
  var impactoDoPalco = (o) => impactoResolvido(o.movimento?.impacto, o.fundo?.segmento ?? "mercado", o.loja ?? "");
  var chaveDoProdutoNoPalco = (nome) => `Produto|${chaveCanonica(nome)}`;
  function seloDoPreco(p, x, y, d, estilo) {
    if (p.preco == null) return null;
    const v = formatarPreco(p.preco);
    const de = p.precoDe != null && p.precoDe > p.preco ? formatarPreco(p.precoDe) : null;
    return {
      ...selo(x, y, d, {
        topo: de ? `DE ${de.inteiro},${de.centavos} POR` : "POR APENAS",
        corTopo: de ? "#d90f1f" : "#0a8a3a",
        moeda: "R$",
        valor: v.inteiro,
        sufixo: `,${v.centavos}`,
        base: p.unidade && p.unidade !== "UN" ? p.unidade : "",
        cor: estilo?.cor ?? "#FFC400",
        corTexto: estilo?.corTexto ?? "#b3001b",
        corValor: estilo?.corValor ?? "#ffffff",
        contornoValor: { cor: estilo?.contorno ?? "#c4001d", largura: 9 },
        borda: estilo?.borda ?? "#ffffff",
        realista: true,
        sombra: { cor: "rgba(0,0,0,.45)", desfoque: 34, dx: 0, dy: 16 }
      }),
      nome: "Pre\xE7o"
    };
  }
  function camadasDoProduto(p, b2, opcoes, animacao) {
    const fotos = [p.imagem?.url ?? "", ...(p.imagensExtras ?? []).map((i) => i?.url).filter((u) => !!u)].slice(0, 3);
    if (fotos.length < 2) return [{ ...imagem("Produto", fotos[0] ?? "", b2.x, b2.y, b2.w, b2.h, opcoes), animacao }];
    const n2 = fotos.length, sobrepoe = n2 === 2 ? 0.1 : 0.14;
    const w = b2.w / (n2 - (n2 - 1) * sobrepoe);
    return fotos.map((src, k) => ({ ...imagem(k ? `Produto ${k + 1}` : "Produto", src, b2.x + k * w * (1 - sobrepoe), b2.y, w, b2.h, opcoes), animacao: { ...animacao, atraso: animacao.atraso + k * 0.08 } }));
  }
  var AVISO_DE_REMEDIO = "A PERSISTIREM OS SINTOMAS, O M\xC9DICO DEVER\xC1 SER CONSULTADO. Imagens ilustrativas \xB7 Ofertas v\xE1lidas enquanto durarem os estoques.";
  var srcDoFundo = (f, formato) => f.arte ?? `/studio/palco/${f.id}-${formato === "9:16" ? "v" : "h"}.webp`;
  var srcSemLogo = (f, formato) => f.arte ?? `/studio/palco/${f.id}-${formato === "9:16" ? "v" : "h"}-st.webp`;
  function palcoDaComposicao(seg, nome, logoPadrao, corBotao, botoes, aviso) {
    const c = COMPOSICOES_DOS_PALCOS[seg];
    return {
      id: c.id,
      nome,
      segmento: seg,
      logoPadrao,
      corBotao,
      bordaBotao: "#ffd21f",
      botoes,
      selo: c.selo,
      corTema: c.corTema,
      titulo: { "9:16": c.v.titulo, "16:9": c.h.titulo },
      produto: { "9:16": c.v.produto, "16:9": c.h.produto },
      nome_: { "9:16": c.v.nome, "16:9": c.h.nome },
      preco: { "9:16": c.v.preco, "16:9": c.h.preco },
      botao: { "9:16": c.v.botao, "16:9": c.h.botao },
      ...aviso ? { aviso: { texto: aviso, caixa: { "9:16": c.v.aviso ?? { x: 0.04, y: 0.95, w: 0.92, h: 0.04 }, "16:9": c.h.aviso ?? { x: 0.04, y: 0.945, w: 0.92, h: 0.045 } } } } : {}
    };
  }
  var FUNDOS_DO_PALCO = [
    {
      id: "alerta-de-oferta",
      nome: "Alerta de Oferta (sirene)",
      // as 3 faixas (em cima, embaixo à esquerda e embaixo à direita), UMA em cada lugar, passando para a direita. F-320: as fitas
      // e o contorno do botão que vinham GRAVADOS na imagem saíram (com a câmera na mão eles apareciam dobrados).
      faixas: {
        texto: "ALERTA DE OFERTA",
        cor: "#fde615",
        corTexto: "#111111",
        linhas: {
          "9:16": [{ de: [-60, 80], ate: [560, -56], esp: 84 }, { de: [-60, 1645.5], ate: [340, 1940.5], esp: 96 }, { de: [1140, 1655.4], ate: [680, 1961.6], esp: 92 }],
          "16:9": [{ de: [-60, 147.4], ate: [680, -33.1], esp: 94 }, { de: [-60, 883.2], ate: [520, 1136.9], esp: 97 }, { de: [1980, 878.6], ate: [1460, 1093.8], esp: 92 }]
        }
      },
      titulo: { "9:16": { x: 0.05, y: 0.012, w: 0.9, h: 0.325 }, "16:9": { x: 0.235, y: 0.012, w: 0.53, h: 0.49 } },
      logoPadrao: LOGO_ALERTA_DE_OFERTA,
      produto: { "9:16": { x: 0.22, y: 0.445, w: 0.56, h: 0.3 }, "16:9": { x: 0.415, y: 0.475, w: 0.17, h: 0.27 } },
      nome_: { "9:16": { x: 0.07, y: 0.345, w: 0.86, h: 0.09, alinhamento: "center" }, "16:9": { x: 0.19, y: 0.5, w: 0.215, h: 0.2, alinhamento: "right" } },
      // F-240: balão amarelo de tamanho normal, proporcional ao produto; deitado: nome colado à esquerda do produto e balão à direita
      preco: { "9:16": { cx: 0.8, cy: 0.585, d: 0.24 }, "16:9": { cx: 0.66, cy: 0.6, d: 0.2 } },
      botao: { "9:16": { x: 0.272, y: 0.872, w: 0.468, h: 0.072 }, "16:9": { x: 0.366, y: 0.877, w: 0.266, h: 0.1 } },
      corBotao: "#d90f1f",
      bordaBotao: "#ffd21f",
      corTema: "#c40f24",
      botoes: ["OFERTAS", "ALERTAS"]
    },
    {
      // F-259: palco da FARMÁCIA — produto e balão nos mesmos lugares do Alerta de Oferta, pedestal branco e verde
      id: "saude-em-oferta",
      nome: "Ofertas de Farm\xE1cia (verde)",
      segmento: "farmacia",
      titulo: { "9:16": { x: 0.05, y: 0.012, w: 0.9, h: 0.325 }, "16:9": { x: 0.235, y: 0.012, w: 0.53, h: 0.49 } },
      logoPadrao: LOGO_OFERTAS_DE_FARMACIA,
      produto: { "9:16": { x: 0.22, y: 0.445, w: 0.56, h: 0.3 }, "16:9": { x: 0.415, y: 0.475, w: 0.17, h: 0.27 } },
      nome_: { "9:16": { x: 0.07, y: 0.345, w: 0.86, h: 0.09, alinhamento: "center" }, "16:9": { x: 0.19, y: 0.5, w: 0.215, h: 0.2, alinhamento: "right" } },
      preco: { "9:16": { cx: 0.8, cy: 0.585, d: 0.24 }, "16:9": { cx: 0.66, cy: 0.6, d: 0.2 } },
      botao: { "9:16": { x: 0.272, y: 0.862, w: 0.456, h: 0.068 }, "16:9": { x: 0.366, y: 0.84, w: 0.268, h: 0.09 } },
      corBotao: "#0a9a50",
      bordaBotao: "#ffd21f",
      corTema: "#0a9a50",
      botoes: ["FARM\xC1CIA", "OFERTAS", "SA\xDADE"],
      aviso: { texto: AVISO_DE_REMEDIO, caixa: { "9:16": { x: 0.04, y: 0.95, w: 0.92, h: 0.04 }, "16:9": { x: 0.04, y: 0.945, w: 0.92, h: 0.045 } } }
    },
    // F-277: um palco por segmento (padaria, adega, açougue...), com o pedestal e o balão nos mesmos lugares da farmácia
    ...SEGMENTOS_DE_OFERTA.map((sg) => ({
      id: idDaArte(sg.id),
      nome: `Ofertas \u2013 ${sg.nome}`,
      segmento: sg.id,
      titulo: { "9:16": { x: 0.05, y: 0.012, w: 0.9, h: 0.325 }, "16:9": { x: 0.235, y: 0.012, w: 0.53, h: 0.49 } },
      logoPadrao: logoOficialDoSegmento(sg.id),
      produto: { "9:16": { x: 0.22, y: 0.445, w: 0.56, h: 0.3 }, "16:9": { x: 0.415, y: 0.475, w: 0.17, h: 0.27 } },
      nome_: { "9:16": { x: 0.07, y: 0.345, w: 0.86, h: 0.09, alinhamento: "center" }, "16:9": { x: 0.19, y: 0.5, w: 0.215, h: 0.2, alinhamento: "right" } },
      preco: { "9:16": { cx: 0.8, cy: 0.585, d: 0.24 }, "16:9": { cx: 0.66, cy: 0.6, d: 0.2 } },
      botao: { "9:16": { x: 0.272, y: 0.862, w: 0.456, h: 0.068 }, "16:9": { x: 0.366, y: 0.84, w: 0.268, h: 0.09 } },
      corBotao: sg.corBotao,
      bordaBotao: "#ffd21f",
      corTema: sg.corBotao,
      botoes: sg.botoes,
      ...sg.aviso ? { aviso: { texto: sg.aviso, caixa: { "9:16": { x: 0.04, y: 0.95, w: 0.92, h: 0.04 }, "16:9": { x: 0.04, y: 0.945, w: 0.92, h: 0.045 } } } } : {}
    })),
    // F-296 (pedido do dono): PALCOS COMPLEMENTARES — mais um palco por segmento, com cenário e pedestal próprios (os de cima ficam como eram)
    palcoDaComposicao("farmacia", "Ofertas de Farm\xE1cia (vitrine)", LOGO_OFERTAS_DE_FARMACIA, "#0a9a50", ["FARM\xC1CIA", "OFERTAS", "SA\xDADE"], AVISO_DE_REMEDIO),
    ...SEGMENTOS_DE_OFERTA.map((sg) => palcoDaComposicao(sg.id, `Ofertas \u2013 ${sg.nome} (modelo 2)`, logoOficialDoSegmento(sg.id), sg.corBotao, sg.botoes, sg.aviso)),
    // F-357 (pedido do dono, 23/11/2026): FUNDOS DE BLACK FRIDAY enviados por ele (scripts/studio/fundo-do-dono-palco.mjs), na pasta
    // do mercado. Sem logo gravada (a logo é camada); caixas do Alerta de Oferta (produto, nome, balão e botão nos mesmos lugares).
    ...[["black-friday-fita", "Black Friday (fita amarela)"], ["black-friday-fita-selos", "Black Friday (fita e selos %)"]].map(([id, nome]) => ({
      id,
      nome,
      segmento: "mercado",
      semLogoNaArte: true,
      // F-360: a arte do dono não tem logo pintada; a camada da logo fica visível
      titulo: { "9:16": { x: 0.05, y: 0.04, w: 0.9, h: 0.3 }, "16:9": { x: 0.235, y: 0.012, w: 0.53, h: 0.49 } },
      logoPadrao: LOGOS_DE_PROMOCAO.find((l) => l.id === "promocao-semana-black-friday-amarela") ?? LOGO_ALERTA_DE_OFERTA,
      produto: { "9:16": { x: 0.22, y: 0.445, w: 0.56, h: 0.3 }, "16:9": { x: 0.415, y: 0.475, w: 0.17, h: 0.27 } },
      nome_: { "9:16": { x: 0.07, y: 0.345, w: 0.86, h: 0.09, alinhamento: "center" }, "16:9": { x: 0.19, y: 0.5, w: 0.215, h: 0.2, alinhamento: "right" } },
      preco: { "9:16": { cx: 0.8, cy: 0.585, d: 0.24 }, "16:9": { cx: 0.66, cy: 0.6, d: 0.2 } },
      botao: { "9:16": { x: 0.272, y: 0.792, w: 0.456, h: 0.068 }, "16:9": { x: 0.366, y: 0.8, w: 0.268, h: 0.09 } },
      corBotao: "#111111",
      bordaBotao: "#ffd21f",
      corTema: "#f5b400",
      botoes: ["OFERTAS", "IMPERD\xCDVEL", "BLACK FRIDAY"]
    })),
    // F-360 (pedido do dono, 24/11/2026): FUNDOS do dono SEM segmento → aparecem em TODOS os segmentos, separados por ESTILO.
    // Arte inteira (scripts/studio/fundo-do-dono-palco.mjs), a logo é camada; caixas padrão do Alerta de Oferta.
    {
      id: "natal-luzes-azul",
      nome: "Natal (luzes e rena)",
      estilo: "Natal",
      todosSegmentos: true,
      nitido: true,
      semLogoNaArte: true,
      titulo: { "9:16": { x: 0.04, y: 0.025, w: 0.92, h: 0.37 }, "16:9": { x: 0.235, y: 0.012, w: 0.53, h: 0.49 } },
      logoPadrao: LOGOS_DE_PROMOCAO.find((l) => l.id === "promocao-ofertas-de-natal-azul") ?? LOGO_ALERTA_DE_OFERTA,
      produto: { "9:16": { x: 0.26, y: 0.51, w: 0.48, h: 0.27 }, "16:9": { x: 0.415, y: 0.475, w: 0.17, h: 0.27 } },
      nome_: { "9:16": { x: 0.06, y: 0.405, w: 0.88, h: 0.09, alinhamento: "center" }, "16:9": { x: 0.19, y: 0.5, w: 0.215, h: 0.2, alinhamento: "right" } },
      preco: { "9:16": { cx: 0.8, cy: 0.585, d: 0.24 }, "16:9": { cx: 0.66, cy: 0.6, d: 0.2 } },
      botao: { "9:16": { x: 0.272, y: 0.8, w: 0.456, h: 0.068 }, "16:9": { x: 0.366, y: 0.8, w: 0.268, h: 0.09 } },
      corBotao: "#c81d2e",
      bordaBotao: "#ffd21f",
      corTema: "#0e2a56",
      botoes: ["OFERTAS", "NATAL", "FELIZ NATAL"]
    },
    {
      id: "ofertas-fogo-vermelho",
      nome: "Ofertas (fogo vermelho)",
      estilo: "Ofertas vermelho",
      todosSegmentos: true,
      nitido: true,
      semLogoNaArte: true,
      titulo: { "9:16": { x: 0.04, y: 0.025, w: 0.92, h: 0.37 }, "16:9": { x: 0.235, y: 0.012, w: 0.53, h: 0.49 } },
      logoPadrao: LOGOS_DE_PROMOCAO.find((l) => l.id === "promocao-mega-oferta-vermelha") ?? LOGO_ALERTA_DE_OFERTA,
      produto: { "9:16": { x: 0.26, y: 0.51, w: 0.48, h: 0.27 }, "16:9": { x: 0.415, y: 0.475, w: 0.17, h: 0.27 } },
      nome_: { "9:16": { x: 0.06, y: 0.405, w: 0.88, h: 0.09, alinhamento: "center" }, "16:9": { x: 0.19, y: 0.5, w: 0.215, h: 0.2, alinhamento: "right" } },
      preco: { "9:16": { cx: 0.8, cy: 0.585, d: 0.24 }, "16:9": { cx: 0.66, cy: 0.6, d: 0.2 } },
      botao: { "9:16": { x: 0.272, y: 0.8, w: 0.456, h: 0.068 }, "16:9": { x: 0.366, y: 0.8, w: 0.268, h: 0.09 } },
      corBotao: "#111111",
      bordaBotao: "#ffd21f",
      corTema: "#c40f24",
      botoes: ["OFERTAS", "IMPERD\xCDVEL", "DESCONTO"]
    },
    // F-360: fundos COM PEDESTAL (o produto senta no palco, a logo fica no topo aberto). Mesmo estilo agrupa (Natal, Ofertas vermelho).
    {
      id: "palco-neon-vermelho",
      nome: "Palco Neon (vermelho)",
      estilo: "Ofertas vermelho",
      todosSegmentos: true,
      nitido: true,
      semLogoNaArte: true,
      titulo: { "9:16": { x: 0.04, y: 0.02, w: 0.92, h: 0.37 }, "16:9": { x: 0.235, y: 0.012, w: 0.53, h: 0.49 } },
      logoPadrao: LOGOS_DE_PROMOCAO.find((l) => l.id === "promocao-mega-oferta-vermelha") ?? LOGO_ALERTA_DE_OFERTA,
      produto: { "9:16": { x: 0.29, y: 0.505, w: 0.42, h: 0.275 }, "16:9": { x: 0.415, y: 0.475, w: 0.17, h: 0.27 } },
      nome_: { "9:16": { x: 0.06, y: 0.405, w: 0.88, h: 0.09, alinhamento: "center" }, "16:9": { x: 0.19, y: 0.5, w: 0.215, h: 0.2, alinhamento: "right" } },
      preco: { "9:16": { cx: 0.8, cy: 0.64, d: 0.22 }, "16:9": { cx: 0.66, cy: 0.6, d: 0.2 } },
      botao: { "9:16": { x: 0.28, y: 0.91, w: 0.44, h: 0.06 }, "16:9": { x: 0.366, y: 0.8, w: 0.268, h: 0.09 } },
      corBotao: "#111111",
      bordaBotao: "#ff2a2a",
      corTema: "#c40f24",
      botoes: ["OFERTAS", "IMPERD\xCDVEL", "DESCONTO"]
    },
    {
      id: "natal-verde-dourado",
      nome: "Natal (verde e dourado)",
      estilo: "Natal",
      todosSegmentos: true,
      nitido: true,
      semLogoNaArte: true,
      titulo: { "9:16": { x: 0.04, y: 0.02, w: 0.92, h: 0.37 }, "16:9": { x: 0.235, y: 0.012, w: 0.53, h: 0.49 } },
      logoPadrao: LOGOS_DE_PROMOCAO.find((l) => l.id === "promocao-mega-natal-de-ofertas-verde") ?? LOGO_ALERTA_DE_OFERTA,
      produto: { "9:16": { x: 0.29, y: 0.505, w: 0.42, h: 0.275 }, "16:9": { x: 0.415, y: 0.475, w: 0.17, h: 0.27 } },
      nome_: { "9:16": { x: 0.06, y: 0.405, w: 0.88, h: 0.09, alinhamento: "center" }, "16:9": { x: 0.19, y: 0.5, w: 0.215, h: 0.2, alinhamento: "right" } },
      preco: { "9:16": { cx: 0.8, cy: 0.64, d: 0.22 }, "16:9": { cx: 0.66, cy: 0.6, d: 0.2 } },
      botao: { "9:16": { x: 0.28, y: 0.91, w: 0.44, h: 0.06 }, "16:9": { x: 0.366, y: 0.8, w: 0.268, h: 0.09 } },
      corBotao: "#0a7a33",
      bordaBotao: "#ffd21f",
      corTema: "#0d5a2a",
      botoes: ["OFERTAS", "NATAL", "FELIZ NATAL"]
    }
  ];
  var fundosDoSegmento = (s) => FUNDOS_DO_PALCO.filter((f) => f.todosSegmentos || (f.segmento ?? "mercado") === s);
  function avisoLegal(t2, b2) {
    const linhas = b2.h > 60 ? 2 : 1;
    let tam = Math.round(b2.h / (linhas * 1.25));
    while (larguraDoTexto(t2.toUpperCase(), "poppins", tam, 800) > b2.w * linhas * 0.96 && tam > 10) tam -= 1;
    const c = texto("Aviso de rem\xE9dio", t2, b2.x, b2.y, b2.w, { fonte: "poppins", peso: 800, tamanho: tam, maiusculas: true, alinhamento: "center", cor: "#ffffff", entrelinha: 1.1, sombra: { cor: "rgba(0,30,10,.8)", desfoque: 6, dx: 0, dy: 2 } });
    return { ...c, y: b2.y + (b2.h - c.h) / 2 };
  }
  var fundoDoPalcoPorId = (id) => FUNDOS_DO_PALCO.find((f) => f.id === id) ?? null;
  function fundoDaImagem(arte, o = {}) {
    const selo2 = o.selo ?? { cor: "#ffe45c", corTexto: "#c40f24", corValor: "#c40f24", contorno: "#ffffff", borda: "#ffffff" };
    return {
      id: o.id ?? "fundo-do-user",
      nome: o.nome ?? "Fundo enviado",
      arte,
      // F-365 (pedido do dono): foto enviada é fundo NÍTIDO → realce (leve desfoque + escurecer ao redor) para destacar produto/logo/textos
      todosSegmentos: true,
      segmento: o.segmento,
      semLogoNaArte: true,
      nitido: true,
      corTema: o.corTema ?? "#101010",
      selo: selo2,
      logoPadrao: LOGO_ALERTA_DE_OFERTA,
      corBotao: o.corBotao ?? "#d90f1f",
      bordaBotao: "#ffd21f",
      botoes: o.botoes ?? ["OFERTAS", "ALERTAS"],
      // layout centralizado que funciona sobre qualquer arte (logo no alto, nome, produto no centro, preço na lateral, botão embaixo)
      titulo: { "9:16": { x: 0.1, y: 0.02, w: 0.8, h: 0.2 }, "16:9": { x: 0.36, y: 0.02, w: 0.28, h: 0.28 } },
      nome_: { "9:16": { x: 0.06, y: 0.26, w: 0.88, h: 0.09, alinhamento: "center" }, "16:9": { x: 0.22, y: 0.32, w: 0.56, h: 0.13, alinhamento: "center" } },
      produto: { "9:16": { x: 0.2, y: 0.4, w: 0.6, h: 0.32 }, "16:9": { x: 0.4, y: 0.44, w: 0.2, h: 0.4 } },
      preco: { "9:16": { cx: 0.8, cy: 0.62, d: 0.24 }, "16:9": { cx: 0.78, cy: 0.52, d: 0.26 } },
      botao: { "9:16": { x: 0.27, y: 0.87, w: 0.46, h: 0.066 }, "16:9": { x: 0.37, y: 0.87, w: 0.26, h: 0.09 } }
    };
  }
  function nomeDoProduto(nome, b2) {
    let tam = Math.round(b2.h * 0.5);
    let t2 = texto("Nome do produto", nome, b2.x, b2.y, b2.w, { fonte: "poppins", peso: 800, tamanho: tam, maiusculas: true, alinhamento: b2.alinhamento, cor: "#ffffff", entrelinha: 1.05, sombra: { cor: "rgba(60,0,8,.65)", desfoque: 14, dx: 0, dy: 5 } });
    while ((t2.h > b2.h || Math.max(...nome.toUpperCase().split(/\s+/).map((p) => larguraDoTexto(p, "poppins", tam, 800)), 0) > b2.w) && tam > 18) {
      tam = Math.round(tam * 0.92);
      t2 = texto("Nome do produto", nome, b2.x, b2.y, b2.w, { fonte: "poppins", peso: 800, tamanho: tam, maiusculas: true, alinhamento: b2.alinhamento, cor: "#ffffff", entrelinha: 1.05, sombra: { cor: "rgba(60,0,8,.65)", desfoque: 14, dx: 0, dy: 5 } });
    }
    t2.y = b2.y + (b2.h - t2.h) / 2;
    return t2;
  }
  var ETIQUETA_VERMELHA = { de: "#ff2d40", para: "#a3001a", borda: "#ffd21f", valor: "#ffffff", moeda: "#ffd21f", detalhe: "#ffe9a8" };
  var ETIQUETA_AMARELA = { de: "#ffe45c", para: "#f2a900", borda: "#ffffff", valor: "#c40f24", moeda: "#c40f24", detalhe: "#7a0010" };
  var BALAO_OVAL_VERMELHO = { formato: "oval", de: "#ff3a2e", para: "#c40015", borda: "#ffd21f", aroFora: "#ffffff", valor: "#ffffff", moeda: "#ffd21f", detalhe: "#ffe9a8" };
  var ESTILOS_DE_BALAO = {
    "placa-vermelha": ETIQUETA_VERMELHA,
    // Mega Oferta, lado azul
    "placa-amarela": ETIQUETA_AMARELA,
    // Mega Oferta, lado vermelho
    "oval-vermelho": BALAO_OVAL_VERMELHO,
    // Semana do Frango
    // F-296: cada encarte de segmento com o SEU balão (composicoesDosSegmentos.ts)
    "placa-verde": { de: "#2fd17f", para: "#0a7a3e", borda: "#ffffff", valor: "#ffffff", moeda: "#ffe45c", detalhe: "#d9ffe9" },
    // farmácia
    "placa-caramelo": { de: "#f6c56a", para: "#c97a1e", borda: "#fff3d6", valor: "#5a2c06", moeda: "#7a3e0b", detalhe: "#5a2c06" },
    // padaria
    "placa-dourada": { de: "#fff0b0", para: "#c9962e", borda: "#5a0820", valor: "#5a0820", moeda: "#7a0a2a", detalhe: "#3a0414" },
    // adega
    "oval-laranja": { formato: "oval", de: "#ff9233", para: "#d14a00", borda: "#111111", aroFora: "#ffffff", valor: "#ffffff", moeda: "#111111", detalhe: "#fff1e0" },
    // suplementos
    "oval-verde": { formato: "oval", de: "#55c94a", para: "#1f7a1b", borda: "#ffd21f", aroFora: "#ffffff", valor: "#ffffff", moeda: "#ffd21f", detalhe: "#eaffd9" },
    // hortifrúti
    "oval-roxo": { formato: "oval", de: "#9255f2", para: "#4a17a8", borda: "#2cc6e6", aroFora: "#ffffff", valor: "#ffffff", moeda: "#7fe6f8", detalhe: "#efe6ff" },
    // pet
    "placa-rosa": { de: "#ff63a6", para: "#c0155f", borda: "#e8c068", valor: "#ffffff", moeda: "#ffe1ef", detalhe: "#fff0f6" },
    // beleza
    "placa-neon": { de: "#36c8ff", para: "#1450d4", borda: "#9ae6ff", valor: "#ffffff", moeda: "#e6fbff", detalhe: "#cdf3ff" },
    // eletrônicos
    "oval-preto": { formato: "oval", de: "#2a2a2a", para: "#000000", borda: "#e3245a", aroFora: "#ffffff", valor: "#ffffff", moeda: "#ff5a82", detalhe: "#ffd1de" },
    // moda
    // F-353: a estrela OFERTA!!! do vídeo de referência do dono (estrela amarela de borda vermelha, preço vermelho num oval amarelo)
    "estrela-oferta": { formato: "estrela", de: "#fff35a", para: "#ffc800", borda: "#d3101d", aroFora: "#ffe600", valor: "#d3101d", moeda: "#d3101d", detalhe: "#d3101d", chamada: "OFERTA!!!" },
    // F-353: variações da estrela da referência (o dono escolhe no passo a passo e troca na edição)
    "estrela-vermelha": { formato: "estrela", de: "#fff35a", para: "#ffc800", borda: "#a8000f", aroFora: "#e3141f", valor: "#c8000f", moeda: "#c8000f", detalhe: "#ffe600", chamada: "OFERTA!!!" },
    "estrela-black": { formato: "estrela", de: "#ffe14d", para: "#f5b400", borda: "#111111", aroFora: "#161616", valor: "#111111", moeda: "#111111", detalhe: "#ffd400", chamada: "S\xD3 HOJE!" },
    "estrela-azul": { formato: "estrela", de: "#fff35a", para: "#ffc800", borda: "#0b3aa8", aroFora: "#1d5be0", valor: "#0b3aa8", moeda: "#0b3aa8", detalhe: "#ffffff", chamada: "SUPER OFERTA" },
    "estrela-verde": { formato: "estrela", de: "#fff35a", para: "#ffc800", borda: "#0b6b2b", aroFora: "#19a64a", valor: "#0b6b2b", moeda: "#0b6b2b", detalhe: "#ffffff", chamada: "FRESQUINHO!" },
    "estrela-laranja": { formato: "estrela", de: "#ffffff", para: "#ffe9c2", borda: "#c2410c", aroFora: "#ff7a00", valor: "#c2410c", moeda: "#c2410c", detalhe: "#ffffff", chamada: "PROMO\xC7\xC3O" }
  };
  function etiquetaDePreco(b2, p, cores = ETIQUETA_VERMELHA) {
    if (p.preco == null) return [];
    const v = formatarPreco(p.preco);
    const de = p.precoDe != null && p.precoDe > p.preco ? formatarPreco(p.precoDe) : null;
    const un = p.unidade && p.unidade !== "UN" ? p.unidade : "";
    return [{
      ...selo(b2.x, b2.y, b2.h, {
        formato: cores.formato ?? "placa",
        topo: de ? `DE ${de.inteiro},${de.centavos}` : cores.chamada ?? "",
        moeda: "R$",
        valor: v.inteiro,
        sufixo: `,${v.centavos}`,
        base: un,
        cor: cores.de,
        corFim: cores.para,
        borda: cores.borda,
        aroFora: cores.aroFora ?? null,
        corTexto: cores.detalhe,
        corTopo: cores.detalhe,
        corValor: cores.valor,
        corMoeda: cores.moeda,
        sombra: { cor: "rgba(0,0,0,.35)", desfoque: 20, dx: 0, dy: 8 }
      }),
      w: b2.w,
      h: b2.h,
      nome: "Pre\xE7o",
      animacao: ani("zoom", 0.9, 0.5)
    }];
  }
  function palcoOficial(p, formato, f, o) {
    const { w: W2, h: H2 } = TAMANHO_DOC[formato];
    const px = (b2) => ({ ...b2, x: b2.x * W2, y: b2.y * H2, w: b2.w * W2, h: b2.h * H2 });
    const c = [];
    const logoEmCamadas = !o.logoDoPalco && ehSegmentoComLogoEditavel(f.segmento);
    const fundoTrocado = !!o.ajustes?.[formato]?.["Fundo oficial"]?.src || o.ajustes?.[formato]?.["Fundo oficial"]?.visivel === false;
    const logoDaArte = !logoEmCamadas && !o.logoDoPalco && !o.ajustes?.[formato]?.["Logo do palco"] && !fundoTrocado && f.semLogoNaArte !== true;
    c.push({ ...imagem("Fundo oficial", logoDaArte ? srcDoFundo(f, formato) : srcSemLogo(f, formato), 0, 0, W2, H2), bloqueada: true });
    (f.faixas?.linhas[formato] ?? []).forEach((l, i) => {
      const comp = Math.hypot(l.ate[0] - l.de[0], l.ate[1] - l.de[1]);
      const cx = (l.de[0] + l.ate[0]) / 2, cy = (l.de[1] + l.ate[1]) / 2;
      const giro = Math.atan2(l.ate[1] - l.de[1], l.ate[0] - l.de[0]) * 180 / Math.PI;
      const rot = giro > 90 ? giro - 180 : giro < -90 ? giro + 180 : giro;
      c.push({ ...texto(`Faixa ${i + 1}`, f.faixas.texto, cx - comp / 2, cy - l.esp / 2, comp, { fonte: "poppins", peso: 800, tamanho: Math.round(l.esp * 0.56), cor: f.faixas.corTexto, alinhamento: "left" }), h: l.esp, rot, letreiro: { velocidade: 110, fundo: f.faixas.cor, sentido: "direita" } });
    });
    const ti = px(f.titulo[formato]);
    if (logoEmCamadas) c.push(...camadasDaLogoDoSegmento(f.segmento, ti));
    else c.push({ ...imagem("Logo do palco", (o.logoDoPalco ?? f.logoPadrao).url, ti.x, ti.y, ti.w, ti.h, { ajuste: "conter", opacidade: logoDaArte ? 0 : 1 }), animacao: ani("surgir", 0, 0.4) });
    const logoLoja = logoDoEstabelecimento(o, W2, H2);
    if (logoLoja) c.push(logoLoja);
    const pr = px(f.produto[formato]);
    const mov = o.movimento ?? {};
    c.push(...camadasDoProduto(p, pr, { ajuste: "conter", focoX: 50, focoY: 100, sombra: null }, ani(mov.produto ?? "subir", 0.25, 0.7, "flutuar")));
    c.push({ ...nomeDoProduto(p.nome, px(f.nome_[formato])), animacao: ani(mov.nome ?? (formato === "9:16" ? "descer" : "esquerda"), 0.55, 0.55) });
    const s = f.preco[formato];
    const d = s.d * Math.min(W2, H2);
    const balao = o.movimento?.balao && ESTILOS_DE_BALAO[o.movimento.balao] ? balaoEscolhido(p, s.cx * W2, s.cy * H2, d, o.movimento.balao) : seloDoPreco(p, s.cx * W2 - d / 2, s.cy * H2 - d / 2, d, f.selo);
    if (balao) c.push({ ...balao, animacao: ani(mov.preco ?? "zoom", 0.9, 0.55, "pulsar") });
    const bb = px(f.botao[formato]);
    const tamanhoBotao = Math.round(bb.h * 0.62);
    c.push({ ...texto("Bot\xE3o", (o.textoBotao ?? f.botoes[0]).toUpperCase(), bb.x, bb.y, bb.w, { fonte: "anton", tamanho: tamanhoBotao, maiusculas: true, alinhamento: "center", cor: "#ffffff", entrelinha: 1, fundo: { cor: f.corBotao, raio: Math.round(bb.h * 0.32), margem: (bb.h - tamanhoBotao) / 1.1, cheio: true, borda: { cor: f.bordaBotao, largura: Math.max(6, Math.round(bb.h * 0.08)) } } }), animacao: ani("pulsar", 0, 1) });
    if (f.aviso) c.push({ ...avisoLegal(f.aviso.texto, px(f.aviso.caixa[formato])), animacao: ani("surgir", 0.2, 0.5) });
    return { versao: 2, formato, fundo: f.corTema, corTema: f.corTema, camadas: c, video: { duracao: o.segundos ?? SEGUNDOS_POR_PRODUTO }, vinhetaProduto: !!f.nitido };
  }
  var SEGUNDOS_POR_PRODUTO = 8;
  var PASTAS_PALCO_DOS_SEGMENTOS = Object.fromEntries(SEGMENTOS_DE_OFERTA.map((s) => [pastaDoPalcoDe(s.id), s.id]));
  var ani = (tipo, atraso, duracao = 0.6, depois = null) => ({ tipo, atraso, duracao, depois });
  function logoDoEstabelecimento(o, W2, H2, atraso = 0.45, url = o.logoDaLoja?.url) {
    if (!url) return null;
    const lw = W2 * 0.2, lh = H2 * 0.1;
    const x = W2 * 0.975 - lw, y = H2 * 0.02;
    return { ...imagem("Logo do estabelecimento", url, x, y, lw, lh, { ajuste: "conter" }), animacao: ani("zoom", atraso, 0.5) };
  }
  function comAjustes(d, formato, o, nomeDoProduto2) {
    const a = o.ajustes?.[formato] ?? {};
    const doProduto = nomeDoProduto2 ? a[chaveDoProdutoNoPalco(nomeDoProduto2)] : void 0;
    const nomes = new Set(d.camadas.map((c) => c.nome));
    const novas = Object.entries(a).filter(([n2, v]) => !nomes.has(n2) && v && typeof v.tipo === "string").map(([n2, v]) => ({ ...v, nome: n2, id: n2 }));
    return { ...d, camadas: [...d.camadas.map((c) => {
      const { topo, ...resto } = { ...a[c.nome] ?? {}, ...c.nome === "Produto" && doProduto ? doProduto : {} };
      const promo = c.tipo === "selo" && c.topo.startsWith("DE ");
      const nomeSolto = c.nome === "Nome do produto" && c.tipo === "texto" && !("y" in resto) && !("x" in resto);
      return { ...c, ...resto, ...topo != null && !promo ? { topo } : {}, ...nomeSolto ? { acimaDoProduto: true } : {}, id: c.nome };
    }), ...novas] };
  }
  function comImpacto(d, o) {
    const i = impactoDoPalco(o);
    if (!i.ligado) return d;
    const mov = o.movimento ?? {};
    const lado = (o.indice ?? 0) % 2 ? "mola-direita" : "mola-esquerda";
    return {
      // F-319: com os efeitos REAIS, as chamas e a explosão desenhadas saem e entram as filmagens (comEfeitosReais)
      ...d,
      efeitos: { chamas: i.chamas && !i.reais, estrelas: i.estrelas, camera: i.camera, explosao: i.explosao && !i.reais },
      camadas: d.camadas.map((c) => {
        if (/^Produto( [23])?$/.test(c.nome) && !mov.produto) return { ...c, animacao: ani(lado, 0.15 + (c.nome === "Produto" ? 0 : Number(c.nome.slice(-1)) * 0.08), 0.7, "flutuar") };
        if (c.nome === "Pre\xE7o" && !mov.preco) return { ...c, animacao: ani("estourar", 0.9, 0.5, "pulsar") };
        return c;
      })
    };
  }
  var EFEITOS_DO_PALCO = { brasas: "Brasas (efeito)", parede: "Fogo no ch\xE3o (efeito)", preco: "Explos\xE3o do pre\xE7o (efeito)", logo: "Explos\xE3o da logo (efeito)", fumaca: "Fuma\xE7a da batida (efeito)", fogoLogo: "Fogo na logo (efeito)", chamasLogo: "Chamas na frente da logo (efeito)", cacos: "Cacos da batida (efeito)", cacosVoando: "Cacos voando (efeito)" };
  var QUEDA_DA_LOGO = { atraso: 0.08, duracao: 1.52 };
  var BATIDA_DA_LOGO = QUEDA_DA_LOGO.atraso + QUEDA_DA_LOGO.duracao;
  var ATRASO_DA_FRASE = 0.5;
  var ENTRADA_DA_FRASE = 0.5;
  var NOME_VISIVEL = 3;
  var VINHETA_DE_ABERTURA = BATIDA_DA_LOGO + ATRASO_DA_FRASE + ENTRADA_DA_FRASE + NOME_VISIVEL + 0.3;
  var EF = EFEITOS_DO_PALCO;
  function comEfeitosReais(d, formato, o) {
    const i = impactoDoPalco(o);
    if (!i.ligado || !i.reais) return d;
    const { w: W2, h: H2 } = TAMANHO_DOC[formato];
    const em = formato === "9:16";
    const a = o.ajustes?.[formato] ?? {};
    const comAjuste = (c) => ({ ...c, ...a[c.nome] ?? {}, id: c.nome });
    const camadas = d.camadas.filter((c) => !Object.values(EF).includes(c.nome));
    const iFundo = camadas.findIndex((c) => c.nome === "Fundo oficial" || c.nome === "Fundo");
    if (i.chamas) {
      camadas.splice(iFundo + 1, 0, comAjuste(efeitoReal(EF.brasas, "brasas", 0, 0, W2, H2, { repetir: true, opacidade: 1, mistura: "lighter" })));
      const hf = em ? H2 * 0.11 : H2 * 0.17;
      camadas.push(comAjuste(efeitoReal(EF.parede, "parede-de-fogo", 0, H2 - hf, W2, hf * 1.15, { repetir: true, opacidade: 0.9, ancora: "baixo" })));
    }
    const preco = camadas.find((c) => c.nome === "Pre\xE7o" && c.visivel);
    if (i.explosao && preco) {
      const lado = Math.max(preco.w, preco.h) * 3.4, alto = lado * 9 / 16;
      const cx = preco.x + preco.w / 2, cy = preco.y + preco.h / 2;
      const ex = comAjuste(efeitoReal(EF.preco, "bola-de-fogo", cx - lado / 2, cy - alto * 0.5, lado, alto, { inicio: Math.max(0, (preco.animacao?.atraso ?? 0.9) - 0.1), velocidade: 1.5 }));
      camadas.splice(camadas.indexOf(preco), 0, ex);
    }
    return { ...d, camadas };
  }
  function palcoDoProduto(p, formato, o = {}) {
    if (o.fundo) return comEfeitosReais(comAjustes(comImpacto(palcoOficial(p, formato, o.fundo, o), o), formato, o, p.nome), formato, o);
    const { w: W2, h: H2 } = TAMANHO_DOC[formato];
    const em = formato === "9:16";
    const titulo = (o.titulo ?? "SUPER OFERTAS").toUpperCase();
    const preco = p.preco != null ? formatarPreco(p.preco) : null;
    const c = [];
    c.push({ ...forma("Fundo", 0, 0, W2, H2, { degrade: { de: "#ef1f35", meio: "#a00c1f", para: "#3a0209", angulo: 180 }, cor: "#a00c1f" }), bloqueada: true });
    const px = em ? W2 * 0.5 : W2 * 0.36;
    const halo = em ? W2 * 0.95 : H2 * 0.95;
    c.push({ ...forma("Brilho", px - halo / 2, (em ? H2 * 0.44 : H2 * 0.52) - halo / 2, halo, halo, { forma: "elipse", cor: "rgba(255,214,90,0.08)", degrade: { de: "rgba(255,230,140,0.22)", para: "rgba(255,214,90,0)", angulo: 90 } }), animacao: ani("surgir", 0, 0.8, "pulsar") });
    const tit = texto("T\xEDtulo", titulo, 0, 0, em ? W2 * 0.9 : W2 * 0.56, {
      fonte: "anton",
      tamanho: em ? 168 : 150,
      maiusculas: true,
      alinhamento: "center",
      cor: "#FFD21F",
      entrelinha: 0.95,
      contorno: { cor: "#6d0012", largura: 10 },
      sombra: { cor: "rgba(0,0,0,.45)", desfoque: 22, dx: 0, dy: 10 }
    });
    Object.assign(tit, em ? { x: (W2 - tit.w) / 2, y: 90 } : { x: W2 * 0.62 - tit.w * 0.08, y: 70 });
    if (o.logoTitulo) {
      const caixaW = em ? W2 * 0.9 : W2 * 0.56, caixaH = em ? H2 * 0.2 : H2 * 0.34;
      const r = Math.min(caixaW / o.logoTitulo.largura, caixaH / o.logoTitulo.altura);
      const lw = o.logoTitulo.largura * r, lh = o.logoTitulo.altura * r;
      const lx = em ? (W2 - lw) / 2 : W2 * 0.6 + (W2 * 0.38 - lw) / 2;
      c.push({ ...imagem("T\xEDtulo", o.logoTitulo.url, lx, em ? 60 : 50, lw, lh, { ajuste: "conter" }), animacao: ani("zoom", 0.15, 0.7, "flutuar") });
      tit.y = (em ? 60 : 50) + lh - tit.h;
    } else c.push({ ...tit, animacao: ani("descer", 0.15, 0.7) });
    const logoW = em ? W2 * 0.44 : W2 * 0.2, logoH = em ? 150 : 130;
    const logoX = em ? (W2 - logoW) / 2 : W2 - W2 * 0.04 - logoW, logoY = em ? tit.y + tit.h + 30 : H2 * 0.05;
    if (o.logoUrl) c.push({ ...imagem("Logo", o.logoUrl, logoX, logoY, logoW, logoH, { ajuste: "conter" }), animacao: ani("zoom", 0.35, 0.5) });
    else {
      c.push({ ...forma("Logo", logoX, logoY, logoW, logoH, { cor: "#ffffff", raio: 26, borda: { cor: "#FFD21F", largura: 6 } }), animacao: ani("zoom", 0.35, 0.5) });
      const sl = texto("Sua logo", "SUA LOGO AQUI", logoX, logoY, logoW, { fonte: "anton", tamanho: em ? 54 : 44, alinhamento: "center", cor: "#7a0010" });
      sl.y = logoY + (logoH - sl.h) / 2;
      c.push({ ...sl, animacao: ani("zoom", 0.35, 0.5) });
    }
    const pw = em ? W2 * 0.7 : W2 * 0.4, pAlt = em ? H2 * 0.11 : H2 * 0.17, py = em ? H2 * 0.69 : H2 * 0.72;
    const tampo = em ? H2 * 0.06 : H2 * 0.1;
    c.push({ ...forma("Palco \u2014 base", px - pw / 2, py + tampo / 2, pw, pAlt, { degrade: { de: "#d1142b", para: "#560513", angulo: 180 }, cor: "#a00c1f", raio: 18 }), animacao: ani("subir", 0.2, 0.6) });
    c.push({ ...forma("Palco \u2014 tampo", px - pw / 2, py, pw, tampo, { forma: "elipse", degrade: { de: "#fff1b0", meio: "#f5c53a", para: "#c48a00", angulo: 90 }, cor: "#f5c53a" }), animacao: ani("subir", 0.2, 0.6) });
    c.push({ ...forma("Palco \u2014 centro", px - pw * 0.42, py + tampo * 0.15, pw * 0.84, tampo * 0.7, { forma: "elipse", degrade: { de: "#ef1f35", para: "#8a0a1b", angulo: 90 }, cor: "#c40f24" }), animacao: ani("subir", 0.2, 0.6) });
    const prodW = em ? W2 * 0.62 : W2 * 0.32, prodH = em ? H2 * 0.34 : H2 * 0.5;
    const largo = (p.imagensExtras?.length ?? 0) > 0 ? Math.min(W2 * 0.92, prodW * 1.45) : prodW;
    c.push(...camadasDoProduto(p, { x: px - largo / 2, y: py - prodH + tampo * 0.35, w: largo, h: prodH }, { ajuste: "conter", sombra: null }, ani("zoom", 0.45, 0.7, "flutuar")));
    const nome = texto("Nome do produto", p.nome, 0, 0, em ? W2 * 0.86 : W2 * 0.4, {
      fonte: "poppins",
      peso: 800,
      tamanho: em ? 64 : 62,
      maiusculas: true,
      alinhamento: "center",
      cor: "#ffffff",
      entrelinha: 1.05,
      fundo: { cor: "rgba(60,0,10,.72)", raio: 22, margem: 18 }
    });
    Object.assign(nome, em ? { x: (W2 - nome.w) / 2, y: py + tampo + pAlt + 36 } : { x: W2 * 0.56, y: H2 * 0.42 });
    c.push({ ...nome, animacao: ani(em ? "subir" : "direita", 0.85, 0.6) });
    if (preco) {
      const d = em ? 330 : 300;
      const sx = em ? W2 - d - 40 : W2 * 0.56 + (W2 * 0.4 - d) / 2, sy = em ? py - d * 0.9 : nome.y + nome.h + 40;
      const balao = o.movimento?.balao && ESTILOS_DE_BALAO[o.movimento.balao] ? balaoEscolhido(p, sx + d / 2, sy + d / 2, d, o.movimento.balao) : seloDoPreco(p, sx, sy, d);
      if (balao) c.push({ ...balao, animacao: ani(o.movimento?.preco ?? "zoom", 1.15, 0.55, "pulsar") });
    }
    const aviso = texto("Aviso", "Ofertas v\xE1lidas enquanto durarem os estoques \xB7 Imagens ilustrativas", 0, 0, W2 * 0.9, { tamanho: em ? 26 : 22, alinhamento: "center", cor: "rgba(255,255,255,.75)" });
    Object.assign(aviso, { x: (W2 - aviso.w) / 2, y: H2 - aviso.h - 26 });
    c.push({ ...aviso, animacao: ani("surgir", 1.3, 0.5) });
    return comEfeitosReais(comAjustes(comImpacto({ versao: 2, formato, fundo: "#3a0209", corTema: "#c40f24", camadas: c, video: { duracao: o.segundos ?? SEGUNDOS_POR_PRODUTO } }, o), formato, o), formato, o);
  }
  var chaveDaCena = (nome, cena) => `${nome}|${cena}`;
  function fraseDeImpacto(nome, frase, b2, cor) {
    const linhas = frase.toUpperCase().split("\n").filter(Boolean);
    let tam = Math.round(Math.min(b2.h / (linhas.length * 1.05), b2.w * 0.2));
    while (tam > 30 && Math.max(...linhas.map((l) => larguraDoTexto(l, "anton", tam, 400))) > b2.w * 0.94) tam -= 4;
    const t2 = texto(nome, linhas.join("\n"), b2.x, b2.y, b2.w, { fonte: "anton", tamanho: tam, maiusculas: true, alinhamento: "center", cor: "#ffffff", entrelinha: 1.02, contorno: { cor: escurecer(cor, 0.1), largura: Math.max(6, Math.round(tam * 0.06)) }, sombra: { cor: "rgba(0,0,0,.55)", desfoque: 24, dx: 0, dy: 10 } });
    return { ...t2, y: b2.y + (b2.h - t2.h) / 2, caber: true };
  }
  function vinhetaDoPalco(tipo, base2, formato, o, segundos) {
    const i = impactoDoPalco(o);
    const d = palcoDoProduto(base2, formato, { ...o, segundos });
    const { w: W2, h: H2 } = TAMANHO_DOC[formato];
    const cor = d.corTema ?? "#c40f24";
    const f = o.fundo;
    const area = f ? (() => {
      const a2 = f.produto[formato], n2 = f.nome_[formato];
      const x = Math.min(a2.x, n2.x), y = Math.min(a2.y, n2.y);
      return { x: x * W2, y: y * H2, w: (Math.max(a2.x + a2.w, n2.x + n2.w) - x) * W2, h: (Math.max(a2.y + a2.h, n2.y + n2.h) - y) * H2 };
    })() : { x: W2 * 0.06, y: H2 * 0.3, w: W2 * 0.88, h: H2 * 0.42 };
    const fechar = tipo === "fechamento";
    const urlOfertas = (o.logoDoPalco ?? f?.logoPadrao)?.url ?? null;
    const urlLoja = o.logoDaLoja?.url ?? null;
    const logoDaLoja = fechar && urlLoja && i.fim === "loja" ? urlLoja : null;
    const logoDoCanto = fechar && urlLoja && urlOfertas ? i.fim === "loja" ? urlOfertas : urlLoja : null;
    const imagemDaLogo = i.inicio === "campanha" ? null : tipo === "abertura" && i.inicio === "loja" && o.logoDaLoja?.url ? o.logoDaLoja.url : (o.logoDoPalco ?? f?.logoPadrao)?.url ?? null;
    const logoDoInicio = logoDaLoja ? null : imagemDaLogo;
    const camp = logoDaLoja || i.inicio !== "campanha" ? null : i.campanha;
    const srcDaLogo = camp ? enderecoDoLogo3D(camp.logo(i.complemento)) : logoDoInicio;
    const largo = Math.min(W2 * 0.98, area.w * 1.22);
    const caixaLogo = { x: area.x + (area.w - largo) / 2, y: area.y - area.h * 0.06, w: largo, h: area.h * 0.7 };
    const fraseLarga = W2 * 0.92;
    const fraseTopo = area.y + area.h * 0.6;
    const fraseAlta = Math.max(area.h * 0.34, Math.min(area.h * 0.52, H2 - fraseTopo - H2 * 0.045));
    const caixaFrase = srcDaLogo || logoDaLoja ? { x: (W2 - fraseLarga) / 2, y: fraseTopo, w: fraseLarga, h: fraseAlta } : area;
    const nomeDaFrase = tipo === "abertura" ? "Frase da abertura" : "Frase do fechamento";
    const textoDaFrase = tipo === "abertura" ? i.textoAbertura : i.textoFechamento;
    const frase = o.movimento?.impacto?.frases3d === false ? fraseDeImpacto(nomeDaFrase, textoDaFrase, caixaFrase, cor) : imagem(nomeDaFrase, enderecoDoLogo3D(fraseEm3D(textoDaFrase)), caixaFrase.x, caixaFrase.y, caixaFrase.w, caixaFrase.h, { ajuste: "conter" });
    const fora = /* @__PURE__ */ new Set(["Produto", "Nome do produto", "Pre\xE7o", EF.preco, "Logo do estabelecimento", ...logoDoInicio || fechar ? ["Logo do palco"] : []]);
    const camadas = d.camadas.filter((c) => !fora.has(c.nome)).map((c) => {
      if (f && c.nome === "Fundo oficial" && c.tipo === "imagem" && c.src === srcDoFundo(f, formato)) return { ...c, src: srcSemLogo(f, formato) };
      if (c.nome === "Logo do palco") return { ...c, opacidade: 1, animacao: ani("chegar-gigante", 0.05, 0.8, "respirar") };
      return c;
    });
    if (srcDaLogo) {
      const logo = imagem(camp ? "Logo da campanha" : "Logo do in\xEDcio", srcDaLogo, caixaLogo.x, caixaLogo.y, caixaLogo.w, caixaLogo.h, { ajuste: "conter" });
      const bate = tipo === "abertura" && i.queda;
      const ti = tipo === "abertura" ? BATIDA_DA_LOGO : 0.35;
      const vw = Math.min(caixaLogo.w, caixaLogo.h * 1.4), vh = vw / 1.4;
      const L2 = { x: caixaLogo.x + (caixaLogo.w - vw) / 2, y: caixaLogo.y + (caixaLogo.h - vh) / 2, w: vw, h: vh }, cx = L2.x + L2.w / 2;
      if (i.reais && bate) {
        const lw = Math.max(L2.w, L2.h * 16 / 9) * 1.6, lh = lw * 9 / 16;
        camadas.push({ ...efeitoReal(EF.fumaca, "fumaca-subindo", cx - lw / 2, L2.y + L2.h * 1.05 - lh * 0.8, lw, lh, { inicio: ti, opacidade: 0.5, velocidade: 1.4 }), id: EF.fumaca });
      }
      if (i.reais && i.fogoNaLogo) {
        const fw = L2.w * 1.1, fh = L2.h * 1.5;
        camadas.push({ ...efeitoReal(EF.fogoLogo, "fogo-subindo", cx - fw / 2, L2.y + L2.h * 0.92 - fh, fw, fh, { inicio: ti + 0.1, repetir: true, ancora: "baixo" }), id: EF.fogoLogo });
      }
      camadas.push({ ...logo, id: logo.nome, animacao: tipo === "abertura" ? ani("martelo", QUEDA_DA_LOGO.atraso, QUEDA_DA_LOGO.duracao, "respirar") : ani("zoom", 0.1, 0.5, "respirar") });
      if (i.reais && bate) {
        const gw = Math.max(W2, L2.w * 2.2), gh = gw * 9 / 16;
        camadas.push({ ...efeitoReal(EF.cacos, "vidro-estilhacos", cx - gw / 2, L2.y + L2.h / 2 - gh / 2, gw, gh, { inicio: ti - 0.02, opacidade: 1, velocidade: 2, animacao: ani("espalhar", ti, 0.85) }), id: EF.cacos });
        const cw = gw * 1.6, ch = cw * 9 / 16;
        camadas.push({ ...efeitoReal(EF.cacosVoando, "estilhacos", cx - cw / 2, L2.y + L2.h / 2 - ch / 2, cw, ch, { inicio: ti - 0.02, opacidade: 1, velocidade: 2.2, animacao: ani("espalhar", ti, 1.05) }), id: EF.cacosVoando });
      }
      if (i.reais && i.fogoNaLogo) {
        const fw = L2.w * 1.02, fh = L2.h * 0.5;
        camadas.push({ ...efeitoReal(EF.chamasLogo, "parede-de-fogo", cx - fw / 2, L2.y + L2.h * 1.04 - fh, fw, fh, { inicio: ti + 0.2, repetir: true, opacidade: 0.85, ancora: "baixo" }), id: EF.chamasLogo });
      }
    }
    if (logoDaLoja) {
      const l = imagem("Logo da loja", logoDaLoja, caixaLogo.x + caixaLogo.w * 0.12, caixaLogo.y, caixaLogo.w * 0.76, caixaLogo.h * 0.92, { ajuste: "conter" });
      camadas.push({ ...l, id: l.nome, animacao: ani("zoom", 0.1, 0.55, "respirar") });
    }
    if (tipo === "abertura" && i.inicio !== "loja") {
      const le = logoDoEstabelecimento(o, W2, H2, BATIDA_DA_LOGO + 0.2);
      if (le) camadas.push({ ...le, id: le.nome });
    } else if (logoDoCanto) {
      const le = logoDoEstabelecimento(o, W2, H2, 0.3, logoDoCanto);
      if (le) camadas.push({ ...le, id: le.nome });
    }
    camadas.push({ ...frase, id: frase.nome, animacao: ani("estourar", tipo === "abertura" ? srcDaLogo ? BATIDA_DA_LOGO + ATRASO_DA_FRASE : 0.55 : srcDaLogo || logoDaLoja ? 0.7 : 0.35, ENTRADA_DA_FRASE, "pulsar") });
    const a = o.ajustes?.[formato] ?? {};
    const editadas = camadas.map((c) => {
      const p = a[chaveDaCena(c.nome, tipo)];
      return p ? { ...c, ...p, id: c.nome } : c;
    });
    return { ...d, camadas: editadas, efeitos: { ...d.efeitos ?? {}, quebra: i.queda, quebraReal: i.queda && i.reais, fogo: i.fogoNaLogo && !i.reais }, video: { duracao: segundos } };
  }
  function projetoDoCarrossel(produtos, formato, o = {}) {
    const seg = o.segundos ?? SEGUNDOS_POR_PRODUTO;
    const montado = comLocucao(produtos, formato, o, seg);
    const i = impactoDoPalco(o);
    const projeto = {
      ...projetoVazio(formato),
      // F-296: o fundo do vídeo (o que aparece por trás das trocas) é a cor DESTE palco, girada pelo tom escolhido — nunca o do mercado
      fundo: produtos[0] ? escurecer(corDoDocumento(palcoDoProduto(produtos[0], formato, o)), 0.45) : "#000000",
      ...montado
    };
    if (i.trilha) projeto.audios = [...projeto.audios, { id: `trilha-${i.trilha.id}`, nome: `Trilha \xB7 ${i.trilha.nome}`, src: i.trilha.src, duracaoArquivo: i.trilha.dur, em: 0, inicio: 0, fim: i.trilha.ate, volume: i.volumeTrilha, somEntra: 0.2, somSai: 1.2, repetir: true, abaixarComVoz: true }];
    if (i.sons) projeto.sons = sonsDoVideo(projeto, i);
    return projeto;
  }
  function sonsDoVideo(p, i) {
    const ini = inicios(p.clipes);
    const sons = [];
    p.clipes.forEach((c, k) => {
      const t0 = ini[k];
      if (k === 0 && i.sirene) sons.push({ som: "sirene", em: t0 + 0.05 });
      if (k > 0 && c.transicao) sons.push({ som: "whoosh", em: Math.max(0, t0 - 0.12) });
      if (i.dinheiro && c.nome !== "Abertura" && c.nome !== "Fechamento") sons.push({ som: "caixa", em: t0 + 0.25, volume: SONS.caixa.volume * 0.85 });
      const camadas = c.documento?.camadas ?? [];
      const cai = camadas.find((x) => (x.animacao?.tipo === "cair-do-ceu" || x.animacao?.tipo === "martelo") && x.visivel);
      if (cai?.animacao) {
        const bate = t0 + cai.animacao.atraso + cai.animacao.duracao;
        sons.push({ som: "subida", em: Math.max(t0, bate - DURACAO_DA_SUBIDA) });
        sons.push({ som: "impacto", em: Math.max(0, bate - 0.03), volume: SONS.impacto.volume * 1.15 });
      }
      const estoura = camadas.find((x) => (x.nome === "Pre\xE7o" || x.nome.startsWith("Frase d")) && x.animacao?.tipo === "estourar" && x.visivel);
      if (estoura?.animacao) {
        const pico = t0 + estoura.animacao.atraso + estoura.animacao.duracao * 0.55;
        const fim = c.nome === "Fechamento";
        sons.push({ som: fim ? "caixa" : "concreto", em: Math.max(0, pico - 0.06) });
        if (estoura.nome === "Pre\xE7o") sons.push({ som: "brilho", em: t0 + estoura.animacao.atraso + estoura.animacao.duracao + 0.15, volume: SONS.brilho.volume * 0.8 });
      }
    });
    return sons.sort((a, b2) => a.em - b2.em);
  }
  function comLocucao(produtos, formato, o, seg) {
    const l = o.locucao;
    const PAUSA = 0.35, FOLGA = 1.2;
    const vinhetas = impactoDoPalco(o).vinhetas && produtos.length > 0;
    const falas = produtos.map((p) => l?.ofertas[chaveDaFala(p.nome)] ?? null);
    const duracoes = produtos.map((_, i) => {
      if (!l) return seg;
      const antes = !vinhetas && i === 0 && l.abertura ? l.abertura.dur + PAUSA : 0;
      const depois = !vinhetas && i === produtos.length - 1 && l.fechamento ? PAUSA + l.fechamento.dur : 0;
      return Math.max(seg, antes + (falas[i]?.dur ?? 0) + depois + FOLGA);
    });
    const clipes = produtos.map((p, i) => novoClipe("arte", "", p.nome, {
      documento: palcoDoProduto(p, formato, { ...o, segundos: duracoes[i], indice: i }),
      duracao: duracoes[i],
      zoomDe: 1,
      zoomPara: 1,
      transicao: { tipo: transicaoDoProduto(o.movimento, p.nome), duracao: 0.5 }
    }));
    const VINHETA = 2.8;
    const durAbertura = Math.max(VINHETA_DE_ABERTURA, l?.abertura ? 0.5 + l.abertura.dur + 0.5 : 0);
    const durFechamento = Math.max(VINHETA + 0.6, l?.fechamento ? 0.4 + l.fechamento.dur + 0.9 : 0);
    if (vinhetas) {
      const troca = { tipo: transicaoDoProduto(o.movimento, ""), duracao: 0.5 };
      clipes.unshift(novoClipe("arte", "", "Abertura", { documento: vinhetaDoPalco("abertura", produtos[0], formato, o, durAbertura), duracao: durAbertura, zoomDe: 1, zoomPara: 1, transicao: troca }));
      clipes.push(novoClipe("arte", "", "Fechamento", { documento: vinhetaDoPalco("fechamento", produtos[0], formato, o, durFechamento), duracao: durFechamento, zoomDe: 1, zoomPara: 1, transicao: { tipo: "dissolver", duracao: 0.5 } }));
    }
    if (!l) return { clipes, audios: [] };
    const ini = inicios(clipes);
    const desloca = vinhetas ? 1 : 0;
    const audios = [];
    if (vinhetas && l.abertura) audios.push(faixaDaFala("Locu\xE7\xE3o \xB7 abertura", l.abertura, ini[0] + 0.5));
    produtos.forEach((p, i) => {
      let t2 = ini[i + desloca] + 0.3;
      if (!vinhetas && i === 0 && l.abertura) {
        audios.push(faixaDaFala("Locu\xE7\xE3o \xB7 abertura", l.abertura, t2));
        t2 += l.abertura.dur + PAUSA;
      }
      if (falas[i]) {
        audios.push(faixaDaFala(`Locu\xE7\xE3o \xB7 ${p.nome}`, falas[i], t2));
        t2 += falas[i].dur;
      }
      if (!vinhetas && i === produtos.length - 1 && l.fechamento) audios.push(faixaDaFala("Locu\xE7\xE3o \xB7 fechamento", l.fechamento, t2 + PAUSA));
    });
    if (vinhetas && l.fechamento) audios.push(faixaDaFala("Locu\xE7\xE3o \xB7 fechamento", l.fechamento, ini[clipes.length - 1] + 0.4));
    return { clipes, audios };
  }
  return __toCommonJS(motor_navegador_exports);
})();
