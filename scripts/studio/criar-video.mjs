/**
 * SOBRE MÍDIA Studio — Motor de VÍDEO LIVRE (grátis, nível profissional, com GSAP).
 *
 * Técnica dos vídeos poderosos (mesma do HyperFrames, 100% grátis):
 *   Playwright abre uma cena HTML + GSAP no Chromium → uma timeline GSAP determinística é "seekada" quadro a quadro
 *   (window.quadro) → o FFmpeg grava → MP4 H.264 High 4.1 / yuv420p / 30 fps / faststart (MESMO perfil do Player).
 *   Nada de Remotion. GSAP fica offline em public/studio/motor/gsap.min.js.
 *
 * Serve aos 3 planos — muda só o roteiro:
 *   Plano A = conteúdo do player/Biblioteca (16:9) · Plano B = reel de venda (9:16) · Plano C = editor do Claude.
 *
 * Uso:  node scripts/studio/criar-video.mjs <roteiro.json> [--saida <pasta>] [--sem-video] [--formatos 9:16,4:5,16:9]
 *   --formatos: grava o mesmo roteiro em vários formatos de uma vez (uma subpasta por formato: 9x16, 4x5, 16x9, 1x1)
 *
 * ROTEIRO (JSON):
 * {
 *   "titulo": "...", "formato": "16:9"|"9:16"|"1:1", "fps": 30, "trilha": "public/studio/trilhas/x.mp3",
 *   "cenas": [{
 *     "duracao_s": 5,
 *     "camera": "zoom-in"|"zoom-out"|"pan-esq"|"pan-dir"|"parado",
 *     "fundo": "public/studio/palco/x.webp",   // ou "cor": "#0b1020"
 *     "veu": true,                               // escurece o fundo p/ legibilidade (padrão true quando há fundo)
 *     "marca": "SOBRE MÍDIA" | false,
 *     "efeito": "brilho" | "none",              // varredura de luz
 *     "html": "<div class='titulo'>...</div>",  // modo simples (1 camada, compat)
 *     "camadas": [                               // modo poderoso (recomendado)
 *       { "tipo":"texto", "classe":"titulo", "texto":"MEGA <b>OFERTA</b>",
 *         "x":"50%","y":"40%", "anim":"sobe-forte", "inicio":0.2, "palavras":true,
 *         "enfase":"pulsa", "saida":"some" },
 *       { "tipo":"imagem", "src":"public/studio/fotos/acougue-costela.webp",
 *         "x":"50%","y":"66%","w":"42%", "anim":"pop", "inicio":0.5, "raio":"18px" },
 *       { "tipo":"pilula","texto":"CONFIRA","x":"50%","y":"86%","anim":"girar","inicio":1.1,"enfase":"flutua" }
 *     ]
 *   }]
 * }
 * anim(entrada): aparece sobe sobe-forte desce esq dir pop zoom girar
 * saida: some cai encolhe        enfase(loop): pulsa flutua
 * texto: "w" (largura, ex. "90%") e "tam" (fonte, ex. "118px") opcionais — evitam texto
 *   sobreposto/cortado no 9:16 quando a classe padrão fica grande demais (F-414).
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import url from 'node:url';
import { chromium } from 'playwright';

const RAIZ = path.resolve(url.fileURLToPath(import.meta.url), '../../..');
const FFMPEG = process.env.FFMPEG
  || (process.env.LOCALAPPDATA && fs.existsSync(`${process.env.LOCALAPPDATA}/Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-9.1-full_build/bin/ffmpeg.exe`)
    ? `${process.env.LOCALAPPDATA}/Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-9.1-full_build/bin/ffmpeg.exe`
    : 'ffmpeg');

const FPS_PADRAO = 30;
const TRANSICAO = 0.5;
const RESOLUCAO = { '16:9': { w: 1920, h: 1080 }, '9:16': { w: 1080, h: 1920 }, '1:1': { w: 1080, h: 1080 }, '4:5': { w: 1080, h: 1350 } };
const GSAP = fs.readFileSync(path.join(RAIZ, 'public/studio/motor/gsap.min.js'), 'utf8');

function rodar(bin, args, entrada) {
  return new Promise((ok, falha) => {
    const p = spawn(bin, args, { stdio: [entrada ? 'pipe' : 'ignore', 'pipe', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => { err += d; if (err.length > 200_000) err = err.slice(-100_000); });
    p.on('error', falha);
    p.on('close', (c) => (c === 0 ? ok(err) : falha(new Error(`${path.basename(bin)} saiu com ${c}: ${err.slice(-800)}`))));
    if (entrada) entrada(p.stdin);
  });
}

function arquivoParaUrl(p) {
  if (!p) return null;
  if (/^(https?:|data:)/.test(p)) return p;
  const abs = path.isAbsolute(p) ? p : path.join(RAIZ, p);
  if (!fs.existsSync(abs)) throw new Error(`arquivo não encontrado: ${p}`);
  return url.pathToFileURL(abs).href;
}

function fundoComoCss(cor) {
  // #palco só com a cor-base; imagem/vídeo entram como ELEMENTO (#fundo), que carrega de verdade
  // antes do screenshot — por isso o fundo não sai mais preto.
  return `background:${cor || '#0b1020'};`;
}

function htmlDoFundo(cena) {
  const vid = arquivoParaUrl(cena.fundoVideo);
  if (vid) return `<video id="fundovid" class="fundo" src="${vid}" muted playsinline preload="auto"></video>`;
  const img = arquivoParaUrl(cena.fundo);
  if (img) return `<img id="fundoimg" class="fundo" src="${img}">`;
  return '';
}

function htmlDoEfeito(cena) {
  const vid = arquivoParaUrl(cena.efeitoVideo);
  if (!vid) return '';
  const blend = cena.efeitoBlend || 'screen';
  const op = cena.efeitoOpacidade != null ? cena.efeitoOpacidade : 1;
  return `<video id="efxvid" src="${vid}" muted playsinline preload="auto" style="mix-blend-mode:${blend};opacity:${op}"></video>`;
}

function htmlDaCamada(L, i) {
  const x = L.x || '50%';
  const y = L.y || '50%';
  const estiloPos = `position:absolute;left:${x};top:${y};transform:translate(-50%,-50%);`;
  if (L.tipo === 'imagem') {
    const u = arquivoParaUrl(L.src);
    const w = L.w || '40%';
    return `<img id="cam${i}" class="camada" src="${u}" style="${estiloPos}width:${w};height:auto;border-radius:${L.raio || '0'};${L.sombra === false ? '' : 'filter:drop-shadow(0 18px 40px rgba(0,0,0,.45));'}">`;
  }
  const classe = L.classe || (L.tipo === 'pilula' ? 'pilula' : L.tipo === 'fita' ? 'fita' : 'texto');
  // conteúdo fica CRU (ex.: <span class='destaque'>...</span>); o fatiamento em palavras,
  // quando pedido, é feito no navegador (envolverPalavras) sem quebrar as tags embutidas.
  const conteudo = L.texto || '';
  const extra = (L.cor ? `color:${L.cor};` : '') + (L.w ? `width:${L.w};` : '') + (L.tam ? `font-size:${L.tam};` : '');
  return `<div id="cam${i}" class="camada ${classe}" style="${estiloPos}${extra}">${conteudo}</div>`;
}

function htmlDaCena(cena, { w, h }) {
  const fonteBase = Math.round(h * 0.052);
  const temVeu = cena.veu !== false && (!!cena.fundo || !!cena.fundoVideo);
  const camadas = cena.camadas || (cena.html ? [{ tipo: 'html', html: cena.html, x: '50%', y: '50%', anim: cena.anim || 'sobe', inicio: 0 }] : []);
  const htmlCamadas = camadas.map((L, i) => (L.tipo === 'html'
    ? `<div id="cam${i}" class="camada conteudo-simples">${L.html}</div>`
    : htmlDaCamada(L, i))).join('\n');

  return `<!doctype html><html><head><meta charset="utf-8"><style>
  *{margin:0;padding:0;box-sizing:border-box}
  html,body{width:${w}px;height:${h}px;overflow:hidden;background:#000}
  #palco{position:relative;width:${w}px;height:${h}px;${fundoComoCss(cena.cor)}
    font-family:'Segoe UI',Arial,sans-serif;color:#fff;will-change:transform}
  .fundo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0}
  #efxvid{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:6;pointer-events:none}
  #veu{position:absolute;inset:0;z-index:1;${temVeu ? 'background:linear-gradient(180deg,rgba(0,0,0,.42),rgba(0,0,0,.12) 42%,rgba(0,0,0,.6));' : ''}pointer-events:none}
  #brilho{position:absolute;top:-20%;left:0;width:28%;height:140%;z-index:4;pointer-events:none;opacity:0;
    background:linear-gradient(105deg,rgba(255,255,255,0),rgba(255,255,255,.55),rgba(255,255,255,0));transform:skewX(-12deg)}
  .camada{z-index:2;text-align:center;text-shadow:0 4px 22px rgba(0,0,0,.55);line-height:1.12;max-width:92%;will-change:transform,opacity}
  .conteudo-simples{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.35em;font-size:${fonteBase}px}
  .texto{font-size:${fonteBase}px;font-weight:600}
  .titulo{font-size:${Math.round(fonteBase * 1.9)}px;font-weight:800;letter-spacing:-.02em}
  .mega{font-size:${Math.round(fonteBase * 2.5)}px;font-weight:900;letter-spacing:-.03em}
  .sub{font-size:${Math.round(fonteBase * 1.05)}px;font-weight:500;opacity:.96}
  .destaque{color:#ffd34d}
  .pilula{display:inline-block;background:#ff2d55;color:#fff;font-weight:800;border-radius:999px;
    padding:.35em .95em;font-size:${Math.round(fonteBase * 1.1)}px;box-shadow:0 12px 34px rgba(255,45,85,.45);white-space:nowrap}
  .lista{text-align:left}
  .lista ul{list-style:none}
  .lista li{margin:.4em 0;font-size:${Math.round(fonteBase * 1.08)}px;font-weight:600}
  .lista li::before{content:'✔ ';color:#39d98a;font-weight:900}
  .pal{display:inline-block}
  .marca{position:absolute;left:0;right:0;bottom:${Math.round(h * 0.045)}px;z-index:5;text-align:center;font-weight:800;
    font-size:${Math.round(fonteBase * 0.8)}px;opacity:.9;letter-spacing:.06em}
  .fita{display:inline-block;background:#ffd21e;color:#111;font-weight:900;text-transform:uppercase;
    padding:.3em 1.1em;font-size:${Math.round(fonteBase * 1.15)}px;letter-spacing:.02em;transform:rotate(-2.5deg);
    box-shadow:0 14px 40px rgba(0,0,0,.5);position:relative}
  .fita::before,.fita::after{content:'';position:absolute;left:0;right:0;height:.22em;
    background:repeating-linear-gradient(45deg,#111 0 10px,#ffd21e 10px 20px)}
  .fita::before{top:-.22em}.fita::after{bottom:-.22em}
  #holofote{position:absolute;inset:-25%;z-index:1;pointer-events:none;mix-blend-mode:screen;
    background:radial-gradient(circle at 50% 42%,rgba(255,60,60,.55),rgba(255,0,0,.12) 38%,rgba(0,0,0,0) 65%)}
  #particulas{position:absolute;inset:0;z-index:3;pointer-events:none}
  #flash{position:absolute;inset:0;z-index:7;background:#fff;opacity:0;pointer-events:none;mix-blend-mode:screen}
  </style></head><body>
  <div id="palco">${htmlDoFundo(cena)}${cena.holofote ? '<div id="holofote"></div>' : ''}<div id="veu"></div>${htmlCamadas}
    ${cena.particulas ? `<canvas id="particulas" width="${w}" height="${h}"></canvas>` : ''}
    ${htmlDoEfeito(cena)}
    ${cena.efeito === 'brilho' ? '<div id="brilho"></div>' : ''}
    ${cena.flash ? '<div id="flash"></div>' : ''}
    ${cena.marca === false ? '' : `<div class="marca">${cena.marca || 'SOBRE MÍDIA'}</div>`}</div>
  <script>${GSAP}</script>
  <script>
  (function(){
    var DUR = ${JSON.stringify(cena.duracao_s || 4)};
    var camadas = ${JSON.stringify(camadas)};
    var ENTRADA = {
      aparece:{opacity:0,duration:.5,ease:'power1.out'},
      sobe:{opacity:0,y:70,duration:.6,ease:'power3.out'},
      'sobe-forte':{opacity:0,y:130,scale:.82,duration:.75,ease:'power4.out'},
      desce:{opacity:0,y:-70,duration:.6,ease:'power3.out'},
      esq:{opacity:0,x:-140,duration:.6,ease:'power3.out'},
      dir:{opacity:0,x:140,duration:.6,ease:'power3.out'},
      pop:{opacity:0,scale:0,duration:.65,ease:'back.out(1.7)'},
      zoom:{opacity:0,scale:1.45,duration:.7,ease:'power2.out'},
      girar:{opacity:0,rotation:-12,scale:.8,duration:.65,ease:'back.out(1.6)'}
    };
    var SAIDA = { some:{opacity:0,duration:.4,ease:'power1.in'}, cai:{opacity:0,y:70,duration:.45,ease:'power2.in'}, encolhe:{opacity:0,scale:.8,duration:.4,ease:'power2.in'} };
    var ENFASE = { pulsa:{scale:1.06,dur:.7}, flutua:{y:-16,dur:1.2} };
    function envolverPalavras(el){
      var walker=document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
      var nos=[], n; while((n=walker.nextNode())) nos.push(n);
      nos.forEach(function(tn){
        if(!tn.nodeValue || !tn.nodeValue.trim()) return;
        var frag=document.createDocumentFragment();
        tn.nodeValue.split(/(\\s+)/).forEach(function(p){
          if(p==='') return;
          if(p.trim()){ var s=document.createElement('span'); s.className='pal'; s.style.display='inline-block'; s.textContent=p; frag.appendChild(s); }
          else frag.appendChild(document.createTextNode(p));
        });
        if(tn.parentNode) tn.parentNode.replaceChild(frag,tn);
      });
    }
    var tl = gsap.timeline({paused:true});
    camadas.forEach(function(L,i){
      var el = document.getElementById('cam'+i);
      if(!el) return;
      if(L.palavras){ envolverPalavras(el); }
      var inicio = (L.inicio==null?0:L.inicio);
      var pre = ENTRADA[L.anim||'sobe'] || ENTRADA.sobe;
      var alvos = el;
      if(L.palavras){ var pals = el.querySelectorAll('.pal'); if(pals.length) alvos = pals; }
      var vars = Object.assign({}, pre);
      if(L.palavras && alvos!==el) vars.stagger = 0.07;
      tl.from(alvos, vars, inicio);
      var fimEntrada = inicio + (pre.duration||.6);
      if(L.enfase && ENFASE[L.enfase]){
        var e = ENFASE[L.enfase];
        var ciclo = e.dur*2, reps = Math.max(1, Math.ceil((DUR-fimEntrada)/ciclo));
        var ev = {duration:e.dur, ease:'sine.inOut', repeat:reps, yoyo:true};
        if(e.scale!=null) ev.scale=e.scale;
        if(e.y!=null) ev.y=e.y;
        tl.to(el, ev, fimEntrada);
      }
      if(L.saida && SAIDA[L.saida]){
        var s = SAIDA[L.saida];
        tl.to(el, s, Math.max(fimEntrada, DUR-(s.duration||.4)));
      }
    });
    if(document.getElementById('brilho')){
      tl.fromTo('#brilho',{xPercent:-250,opacity:0},{xPercent:520,opacity:1,duration:1.1,ease:'power2.inOut'}, Math.min(0.6, DUR*0.3));
    }
    if(document.getElementById('flash')){
      tl.fromTo('#flash',{opacity:1},{opacity:0,duration:.5,ease:'power2.out'},0);
    }
    if(document.getElementById('holofote')){
      tl.fromTo('#holofote',{rotation:-9,scale:1},{rotation:9,scale:1.14,duration:DUR,ease:'sine.inOut'},0);
    }
    var PART = ${JSON.stringify(cena.particulas || null)};
    var _parts = [];
    if(PART){
      var _seed = 20260101;
      var _rng = function(){ _seed = (_seed*1664525+1013904223)>>>0; return _seed/4294967296; };
      var N = PART==='fumaca' ? 26 : PART==='estilhacos' ? 70 : 88;
      for(var pi=0; pi<N; pi++) _parts.push({x:_rng(),y:_rng(),r:_rng(),a:_rng(),v:_rng()});
    }
    var _cv = document.getElementById('particulas');
    var _cx = _cv ? _cv.getContext('2d') : null;
    function desenhaParticulas(t){
      if(!_cx||!PART) return;
      var W=_cv.width, H=_cv.height; _cx.clearRect(0,0,W,H);
      if(PART==='fumaca'){
        for(var i=0;i<_parts.length;i++){ var p=_parts[i];
          var prog=((p.y - t*0.06*(0.5+p.v))%1+1)%1;
          var yy=H*(1-prog), xx=W*(0.12+0.76*p.x)+Math.sin(t*1.2+p.a*6.28)*40*p.r;
          var rad=W*(0.05+0.11*p.r)*(0.6+prog);
          var g=_cx.createRadialGradient(xx,yy,0,xx,yy,rad);
          var al=0.18*(1-prog);
          g.addColorStop(0,'rgba(220,220,230,'+al+')'); g.addColorStop(1,'rgba(220,220,230,0)');
          _cx.fillStyle=g; _cx.beginPath(); _cx.arc(xx,yy,rad,0,6.2832); _cx.fill();
        }
      } else if(PART==='estilhacos'){
        var VIDA=1.4, prog=t/VIDA, alpha=1-prog;   // cacos vivem ~1.4s, somem e NUNCA congelam
        if(alpha>0){
          var cx=W*0.5, cy=H*0.46;
          for(var i=0;i<_parts.length;i++){ var p=_parts[i];
            var ang=p.a*6.2832, dist=prog*(W*0.18+W*0.9*p.r);   // seguem se afastando
            var xx=cx+Math.cos(ang)*dist, yy=cy+Math.sin(ang)*dist+prog*prog*H*0.6*p.v; // gravidade
            var sz=W*(0.006+0.016*p.r), rot=t*(2+p.v*5)+p.x*6.28;
            _cx.save(); _cx.translate(xx,yy); _cx.rotate(rot);
            _cx.fillStyle='rgba('+(200+Math.round(55*p.x))+','+(40+Math.round(60*p.r))+',40,'+(0.9*alpha)+')';
            _cx.fillRect(-sz,-sz,sz*2,sz*2); _cx.restore();
          }
        }
      } else {
        for(var i=0;i<_parts.length;i++){ var p=_parts[i];
          var prog=((p.y - t*0.08*(0.5+p.v))%1+1)%1;
          var yy=H*(1-prog), xx=W*p.x+Math.sin(t*1.6+p.a*6.28)*30*p.r;
          var rad=W*(0.0015+0.004*p.r);
          _cx.beginPath(); _cx.fillStyle='rgba(255,'+(150+Math.round(90*p.r))+',40,'+(0.85*(1-prog*0.7))+')';
          _cx.shadowColor='rgba(255,140,30,.9)'; _cx.shadowBlur=18*p.r;
          _cx.arc(xx,yy,rad,0,6.2832); _cx.fill();
        }
        _cx.shadowBlur=0;
      }
    }
    window.__tl = tl;
    var _bgv = document.getElementById('fundovid');
    var _efx = document.getElementById('efxvid');
    var _efxOp = _efx ? (parseFloat(_efx.style.opacity) || 1) : 1;   // opacidade base da cena
    function _irPara(v, alvo){
      if(Math.abs(v.currentTime - alvo) < 0.001) return Promise.resolve();
      return new Promise(function(ok){
        var done=false; var fim=function(){ if(done) return; done=true; v.removeEventListener('seeked',fim); ok(); };
        v.addEventListener('seeked', fim);
        try { v.currentTime = alvo; } catch(e){ fim(); }
        setTimeout(fim, 400);
      });
    }
    // Fundo/palco: faz loop (ambiente contínuo).
    function _seek(v, t){
      if(!v || !v.duration || !isFinite(v.duration)) return Promise.resolve();
      return _irPara(v, t % v.duration);
    }
    // Efeito de quebrar: toca UMA vez, some no fim e NÃO repete (nunca congela).
    function _seekEfx(v, t){
      if(!v || !v.duration || !isFinite(v.duration)) return Promise.resolve();
      var dur = v.duration, fade = 0.4;
      if(t >= dur){ v.style.opacity = 0; return Promise.resolve(); }   // acabou: some e fica oculto
      v.style.opacity = (t > dur - fade) ? _efxOp * Math.max(0, (dur - t) / fade) : _efxOp;
      return _irPara(v, t);   // sem wrap: segue o quadro, uma vez só
    }
    window.quadro = async function(t, dur, camera){
      if(window.__tl) window.__tl.seek(Math.max(0, Math.min(t, DUR)));
      var p = Math.min(1, Math.max(0, t/dur));
      var tx=0, s=1;
      if(camera==='zoom-in') s = 1.00 + 0.09*p;
      else if(camera==='zoom-out') s = 1.09 - 0.09*p;
      else if(camera==='pan-esq'){ s=1.09; tx=(0.045-0.09*p)*${w}; }
      else if(camera==='pan-dir'){ s=1.09; tx=(-0.045+0.09*p)*${w}; }
      var pal = document.getElementById('palco');
      pal.style.transform = 'translate('+tx+'px,0) scale('+s+')';
      desenhaParticulas(Math.max(0, Math.min(t, DUR)));
      await Promise.all([_seek(_bgv, t), _seekEfx(_efx, t)]);
    };
    window.quadro(0, DUR, 'parado');
  })();
  </script></body></html>`;
}

export async function criarVideo(roteiro, { saida, gerarVideo = true, log = console.log } = {}) {
  const fmt = roteiro.formato || '16:9';
  const { w, h } = RESOLUCAO[fmt] || RESOLUCAO['16:9'];
  const fps = roteiro.fps || FPS_PADRAO;
  fs.mkdirSync(saida, { recursive: true });

  const navegador = await chromium.launch();
  const pagina = await navegador.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const cenasPng = [];
  const clipes = [];
  try {
    for (const [i, cena] of roteiro.cenas.entries()) {
      const n = i + 1;
      // IMPORTANTE: servir de uma URL file:// real. setContent() deixa a página com
      // origem about:blank e o Chromium BLOQUEIA sub-recursos file:// (imagens/vídeos
      // ficam pretos/quebrados). Gravar o HTML num arquivo e navegar nele resolve.
      const htmlCena = path.join(saida, `cena-${n}.html`);
      fs.writeFileSync(htmlCena, htmlDaCena(cena, { w, h }));
      await pagina.goto(url.pathToFileURL(htmlCena).href, { waitUntil: 'networkidle', timeout: 60_000 });
      await pagina.evaluate(async () => {
        await document.fonts.ready;
        const imgs = Array.from(document.images);
        await Promise.all(imgs.map((im) => (im.complete && im.naturalWidth > 0)
          ? Promise.resolve()
          : new Promise((ok) => { im.addEventListener('load', ok); im.addEventListener('error', ok); setTimeout(ok, 8000); })));
        const vids = Array.from(document.querySelectorAll('video'));
        await Promise.all(vids.map((v) => new Promise((ok) => {
          if (v.readyState >= 2) return ok();
          const fim = () => { v.removeEventListener('loadeddata', fim); ok(); };
          v.addEventListener('loadeddata', fim);
          setTimeout(fim, 8000);
        })));
      });
      const dur = cena.duracao_s || 4;
      await pagina.evaluate((d) => window.quadro(d * 0.6, d, 'parado'), dur);
      const png = path.join(saida, `cena-${n}.png`);
      await pagina.screenshot({ path: png, type: 'png' });
      cenasPng.push(png);
      if (!gerarVideo) continue;

      const durClipe = dur + (i < roteiro.cenas.length - 1 ? TRANSICAO : 0);
      const total = Math.round(durClipe * fps);
      const clipe = path.join(saida, `clipe-${n}.mp4`);
      log(`[criar-video] cena ${n}/${roteiro.cenas.length}: ${total} quadros (${durClipe}s, câmera ${cena.camera || 'parado'}, ${(cena.camadas || [cena.html]).length} camadas)`);
      await rodar(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
        '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', String(fps), clipe], async (stdin) => {
        try {
          for (let q = 0; q < total; q++) {
            await pagina.evaluate(([t, d, cam]) => window.quadro(t, d, cam), [q / fps, dur, cena.camera || 'parado']);
            const buf = await pagina.screenshot({ type: 'jpeg', quality: 93 });
            if (!stdin.write(buf)) await new Promise((r) => stdin.once('drain', r));
          }
        } finally { stdin.end(); }
      });
      clipes.push({ arquivo: clipe, duracao: dur });
    }
  } finally { await navegador.close(); }

  if (!gerarVideo) return { video: null, cenasPng, info: null };

  const video = path.join(saida, 'final.mp4');
  const totalPedido = clipes.reduce((s, k) => s + k.duracao, 0);
  const args = ['-hide_banner', '-loglevel', 'error', '-y'];
  clipes.forEach((k) => args.push('-i', k.arquivo));
  const resolverAudio = (p) => {
    const abs = path.isAbsolute(p) ? p : path.join(RAIZ, p);
    if (fs.existsSync(abs)) return abs;
    log(`[criar-video] aviso: áudio não encontrado (${p}), ignorado`);
    return null;
  };
  const temLoc = roteiro.locucao != null;
  const audios = [];
  if (roteiro.trilha) {
    const abs = resolverAudio(roteiro.trilha);
    if (abs) audios.push({ arquivo: abs, inicio: 0, vol: roteiro.volumeTrilha ?? (temLoc ? 0.3 : 0.85), loop: true });
  }
  const locs = roteiro.locucao == null ? [] : (Array.isArray(roteiro.locucao) ? roteiro.locucao : [{ src: roteiro.locucao, inicio: 0 }]);
  for (const l of locs) { const abs = resolverAudio(typeof l === 'string' ? l : l.src); if (abs) audios.push({ arquivo: abs, inicio: (typeof l === 'object' && l.inicio) || 0, vol: (typeof l === 'object' && l.vol) || 1 }); }
  for (const s of roteiro.sons || []) { const abs = resolverAudio(typeof s === 'string' ? s : s.src); if (abs) audios.push({ arquivo: abs, inicio: (typeof s === 'object' && s.inicio) || 0, vol: (typeof s === 'object' && s.vol) || 0.8 }); }
  const idxAudioBase = clipes.length;
  if (!audios.length) args.push('-f', 'lavfi', '-t', String(totalPedido), '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000');
  else audios.forEach((a) => { if (a.loop) args.push('-stream_loop', '-1'); args.push('-i', a.arquivo); });

  let filtro = `color=c=black:s=${w}x${h}:r=${fps}:d=${totalPedido}[base];`;
  let atual = `[base]`;
  let acumulado = 0;
  for (let i = 0; i < clipes.length; i++) {
    const fade = i === 0 ? '' : `,fade=t=in:st=0:d=${TRANSICAO}:alpha=1`;
    filtro += `[${i}:v]format=yuva420p${fade},setpts=PTS-STARTPTS+${acumulado.toFixed(3)}/TB[c${i}];`;
    filtro += `${atual}[c${i}]overlay=eof_action=pass:format=auto[b${i}];`;
    atual = `[b${i}]`;
    acumulado += clipes[i].duracao;
  }
  filtro += `${atual}scale=out_range=tv,format=yuv420p,trim=duration=${totalPedido},setpts=PTS-STARTPTS[v]`;
  let mapAudio;
  if (!audios.length) {
    mapAudio = `${idxAudioBase}:a`;
  } else {
    const rotulos = [];
    audios.forEach((a, k) => {
      const idx = idxAudioBase + k;
      const d = Math.max(0, Math.round((a.inicio || 0) * 1000));
      filtro += `;[${idx}:a]aresample=48000,adelay=${d}|${d},volume=${a.vol}[sa${k}]`;
      rotulos.push(`[sa${k}]`);
    });
    if (rotulos.length > 1) filtro += `;${rotulos.join('')}amix=inputs=${rotulos.length}:normalize=0:dropout_transition=0[mx];[mx]alimiter=limit=0.95[a]`;
    else filtro += `;${rotulos[0]}alimiter=limit=0.95[a]`;
    mapAudio = '[a]';
  }
  args.push('-filter_complex', filtro, '-map', '[v]', '-map', mapAudio,
    '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-level:v', '4.1', '-pix_fmt', 'yuv420p', '-crf', '19', '-maxrate', '8000k', '-bufsize', '16000k',
    '-g', '60', '-keyint_min', '60', '-r', String(fps), '-c:a', 'aac', '-b:a', '128k', '-shortest', '-movflags', '+faststart', video);
  await rodar(FFMPEG, args);
  for (const k of clipes) fs.rmSync(k.arquivo, { force: true });

  const tam = fs.statSync(video).size;
  log(`[criar-video] PRONTO: ${video} (${(tam / 1e6).toFixed(1)} MB, ${w}x${h}, ${totalPedido}s)`);
  return { video, cenasPng, info: { w, h, duracao: totalPedido, tamanho: tam } };
}

if (import.meta.url === url.pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const roteiroArq = args.find((a) => !a.startsWith('--'));
  if (!roteiroArq) { console.error('uso: node scripts/studio/criar-video.mjs <roteiro.json> [--saida <pasta>] [--sem-video]'); process.exit(2); }
  const saidaFlag = args.indexOf('--saida');
  const saida = saidaFlag >= 0 ? args[saidaFlag + 1] : path.join(os.tmpdir(), `criar-video-${Date.now()}`);
  const gerarVideo = !args.includes('--sem-video');
  const roteiro = JSON.parse(fs.readFileSync(path.isAbsolute(roteiroArq) ? roteiroArq : path.join(process.cwd(), roteiroArq), 'utf8'));
  const fmtFlag = args.indexOf('--formatos');
  const formatos = fmtFlag >= 0 ? String(args[fmtFlag + 1] || '').split(',').map((x) => x.trim()).filter(Boolean) : [];
  const ruins = formatos.filter((x) => !RESOLUCAO[x]);
  if (ruins.length) { console.error('formato desconhecido:', ruins.join(', '), '(use', Object.keys(RESOLUCAO).join(' | '), ')'); process.exit(2); }
  (async () => {
    if (!formatos.length) { const r = await criarVideo(roteiro, { saida, gerarVideo }); console.log('OK', JSON.stringify(r.info)); return; }
    for (const fmt of formatos) {
      const r = await criarVideo({ ...roteiro, formato: fmt }, { saida: path.join(saida, fmt.replace(':', 'x')), gerarVideo });
      console.log('OK', fmt, JSON.stringify(r.info));
    }
  })().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
}
