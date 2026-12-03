/*
 * SOBRE MÍDIA — Player leve para TVs (Samsung Tizen 3+, LG webOS 4+, navegador de TV, PC de LED).
 * ES5 puro, sem React e sem módulos: roda em motores Chromium 47+.
 * Mesmo protocolo do Player web: pareamento por código, get_player_playlist_for_screen e prova de exibição v2.
 * Não muda nada no servidor nem no Player Android.
 */
(function () {
  'use strict';

  var CFG = window.SM_TV_CONFIG || {};
  var BASE = String(CFG.url || '').replace(/\/$/, '');
  var CHAVE = String(CFG.key || '');
  var VERSAO = 'tv-1.0.0';

  var K = { id: 'sm_tv_id', tela: 'sm_tv_tela', lista: 'sm_tv_lista', fila: 'sm_tv_fila', girar: 'sm_tv_girar' };
  var ATUALIZAR_MS = 60000;   // playlist (também marca presença do aparelho)
  var ENVIAR_MS = 60000;      // prova de exibição
  var PAREAR_MS = 5000;       // consulta do pareamento
  var LOTE = 200;
  var FILA_MAX = 3000;
  var SETE_DIAS = 7 * 24 * 3600 * 1000;

  // ---------- utilidades ----------
  function ler(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function gravar(k, v) { try { if (v === null) window.localStorage.removeItem(k); else window.localStorage.setItem(k, v); } catch (e) { /* cheio */ } }
  function lerJson(k, padrao) { try { var t = ler(k); return t ? JSON.parse(t) : padrao; } catch (e) { return padrao; } }
  function $(id) { return document.getElementById(id); }

  function uuid() {
    var b = [], i;
    var c = window.crypto || window.msCrypto;
    if (c && c.getRandomValues) { var a = new Uint8Array(16); c.getRandomValues(a); for (i = 0; i < 16; i++) b.push(a[i]); }
    else for (i = 0; i < 16; i++) b.push(Math.floor(Math.random() * 256));
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = '';
    for (i = 0; i < 16; i++) { h += (b[i] < 16 ? '0' : '') + b[i].toString(16); if (i === 3 || i === 5 || i === 7 || i === 9) h += '-'; }
    return h;
  }

  function param(nome) {
    var m = new RegExp('[?&]' + nome + '=([^&#]*)').exec(window.location.search || '');
    return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : null;
  }

  function rpc(nome, corpo, pronto) {
    var x = new XMLHttpRequest();
    x.open('POST', BASE + '/rest/v1/rpc/' + nome, true);
    x.setRequestHeader('apikey', CHAVE);
    x.setRequestHeader('Authorization', 'Bearer ' + CHAVE);
    x.setRequestHeader('Content-Type', 'application/json');
    x.timeout = 20000;
    var feito = false;
    function fim(status, dados) { if (feito) return; feito = true; pronto(status, dados); }
    x.onload = function () { var d = null; try { d = JSON.parse(x.responseText); } catch (e) { d = x.responseText; } fim(x.status, d); };
    x.onerror = function () { fim(0, null); };
    x.ontimeout = function () { fim(0, null); };
    x.send(JSON.stringify(corpo));
  }

  function hex(buf) { var a = new Uint8Array(buf), s = '', i; for (i = 0; i < a.length; i++) s += (a[i] < 16 ? '0' : '') + a[i].toString(16); return s; }
  function sha256(texto, pronto) {
    try {
      var sub = window.crypto && window.crypto.subtle;
      if (!sub || !window.TextEncoder) return pronto(null); // sem contexto seguro: vai sem hash (a v2 aceita)
      sub.digest('SHA-256', new TextEncoder().encode(texto)).then(function (d) { pronto(hex(d)); }, function () { pronto(null); });
    } catch (e) { pronto(null); }
  }

  // ---------- identidade e tela ----------
  var aparelho = ler(K.id);
  if (!aparelho || aparelho.length < 16) { aparelho = 'tv-' + uuid(); gravar(K.id, aparelho); }

  var telaDaUrl = param('tela') || param('screen_id');
  if (telaDaUrl) gravar(K.tela, telaDaUrl);
  var tela = telaDaUrl || ler(K.tela);

  var girarDaUrl = param('girar');
  if (girarDaUrl !== null) gravar(K.girar, girarDaUrl);

  function modelo() {
    var ua = navigator.userAgent || '';
    if (/Tizen/i.test(ua)) return 'Samsung Tizen (' + VERSAO + ')';
    if (/Web0S|webOS/i.test(ua)) return 'LG webOS (' + VERSAO + ')';
    return 'Navegador TV (' + VERSAO + ')';
  }

  // ---------- telas de aviso ----------
  function aviso(titulo, texto) {
    $('aviso').style.display = 'block';
    $('aviso-titulo').textContent = titulo || '';
    $('aviso-texto').textContent = texto || '';
  }
  function semAviso() { $('aviso').style.display = 'none'; }
  function status(t) { $('status').textContent = t || ''; }

  var MENSAGENS = {
    SCREEN_NOT_FOUND: 'Tela não encontrada. Confira o código da tela no painel.',
    SCREEN_SUSPENDED: 'Esta tela está suspensa. Fale com o administrador.',
    NO_PLAYLIST_ASSIGNED: 'Nenhuma programação ligada a esta tela.',
    PLAYLIST_EMPTY: 'A programação desta tela está vazia.',
    DEVICE_ALREADY_BOUND: 'Esta tela já está ligada a outro aparelho. Libere no painel para usar esta TV.',
    DEVICE_REVOKED: 'Este aparelho foi desligado da tela no painel. Pareie de novo.',
    DEVICE_ACCESS_DENIED: 'Acesso negado para este aparelho.'
  };

  // ---------- pareamento ----------
  var pareando = null;
  function parear() {
    clearTimeout(pareando);
    if (!BASE || !CHAVE) { aviso('Configuração ausente', 'O player não recebeu o endereço do servidor.'); return; }
    aviso('Conectando…', '');
    rpc('fn_request_pairing_code', { p_identity_hash: aparelho, p_device_model: modelo() }, function (st, d) {
      if (st !== 200 || !d || !d.ok || !d.pairing_code) {
        aviso('Sem conexão', 'Tentando de novo em instantes…');
        pareando = setTimeout(parear, 15000);
        return;
      }
      $('aviso').style.display = 'block';
      $('aviso-titulo').textContent = 'Código de pareamento';
      $('aviso-texto').innerHTML = '';
      var cod = document.createElement('div'); cod.className = 'codigo'; cod.textContent = d.pairing_code;
      var dica = document.createElement('div'); dica.className = 'dica';
      dica.textContent = 'No painel SOBRE MÍDIA, abra Telas, escolha a tela, clique em Parear e digite este código.';
      $('aviso-texto').appendChild(cod); $('aviso-texto').appendChild(dica);
      conferirPareamento();
    });
  }
  function conferirPareamento() {
    pareando = setTimeout(function () {
      rpc('fn_check_pairing_status', { p_identity_hash: aparelho }, function (st, d) {
        if (st === 200 && d && d.status === 'paired' && d.screen_id) {
          tela = String(d.screen_id); gravar(K.tela, tela);
          semAviso(); iniciar();
        } else if (st === 200 && d && (d.status === 'expired' || d.ok === false)) {
          parear();
        } else {
          conferirPareamento();
        }
      });
    }, PAREAR_MS);
  }

  // ---------- playlist ----------
  var estado = { lista: null, assinatura: '', pendente: null, indice: -1, idTela: null, idPlaylist: null, audio: false, retrato: false };

  function midiaUrl(u) {
    if (!u) return null;
    if (/^https?:\/\//i.test(u)) return u;
    return BASE + '/storage/v1/object/public/media/' + String(u).replace(/^\//, '');
  }

  function mapear(p) {
    if (typeof p === 'string') { try { p = JSON.parse(p); } catch (e) { return { erro: 'PAYLOAD_INVALIDO' }; } }
    var s = String((p && p.status) || '').toUpperCase();
    if (s !== 'SUCCESS') return { erro: s || 'ERRO' };
    var d = p.data || {};
    if (!d.id) return { erro: 'SCREEN_NOT_FOUND' };
    if (d.is_active === false) return { erro: 'SCREEN_SUSPENDED' };
    var pl = d.playlists;
    if (!pl || !pl.id) return { erro: 'NO_PLAYLIST_ASSIGNED' };
    var brutos = pl.playlist_items || [], itens = [], i;
    for (i = 0; i < brutos.length; i++) {
      var it = brutos[i] || {}, m = it.media || {};
      var url = midiaUrl(m.file_url);
      if (!m.id || !url) continue; // item só-widget: o player web também ignora
      var t = String(m.file_type || 'image').toLowerCase();
      itens.push({ id: it.id || (m.id + ':' + i), media: m.id, url: url,
        tipo: t === 'video' ? 'video' : (t === 'web' ? 'web' : 'image'),
        dur: Number(it.duration) > 0 ? Number(it.duration) : 10 });
    }
    if (!itens.length) return { erro: 'PLAYLIST_EMPTY' };
    var res = String(pl.playlist_resolution || pl.resolution || '').toLowerCase();
    var mm = /^(\d+)\s*x\s*(\d+)$/.exec(res);
    var retrato = String(d.orientation || '').toLowerCase() === 'portrait' || (mm ? Number(mm[2]) > Number(mm[1]) : res.indexOf('9x16') >= 0);
    return { idTela: d.id, idPlaylist: pl.id, audio: pl.audio_enabled === true, retrato: retrato, itens: itens };
  }

  function aplicar(r) {
    var ass = JSON.stringify(r);
    if (ass === estado.assinatura) return;
    estado.assinatura = ass;
    if (!estado.lista) { trocar(r); tocarProximo(); }
    else estado.pendente = r; // troca na próxima passagem, sem cortar o item atual
  }
  function trocar(r) {
    estado.lista = r.itens; estado.idTela = r.idTela; estado.idPlaylist = r.idPlaylist;
    estado.audio = r.audio; estado.retrato = r.retrato; estado.indice = -1;
    orientar();
  }

  function buscar() {
    rpc('get_player_playlist_for_screen', { p_identifier: tela, p_device_id: aparelho }, function (st, d) {
      if (st !== 200) {
        if (!estado.lista) {
          var cache = lerJson(K.lista, null);
          if (cache && cache.itens) { status('sem internet: tocando a última programação'); aplicar(cache); }
          else aviso('Sem conexão', 'Tentando de novo em 1 minuto…');
        }
        return;
      }
      var r = mapear(d);
      if (r.erro) {
        if (r.erro === 'DEVICE_REVOKED' || r.erro === 'SCREEN_NOT_FOUND') {
          gravar(K.tela, null); gravar(K.lista, null); tela = null; parar(); parear(); return;
        }
        parar(); estado.lista = null; estado.assinatura = '';
        aviso('SOBRE MÍDIA', MENSAGENS[r.erro] || ('Erro: ' + r.erro));
        return;
      }
      status('');
      semAviso();
      gravar(K.lista, JSON.stringify(r));
      aplicar(r);
    });
  }

  // ---------- orientação (retrato em TV deitada, LED girado) ----------
  function orientar() {
    var palco = $('palco');
    var g = Number(ler(K.girar));
    if (!(g === 90 || g === 180 || g === 270)) {
      g = (estado.retrato && window.innerWidth > window.innerHeight) ? 90 : 0;
    }
    var w = window.innerWidth, h = window.innerHeight;
    var deitado = g === 90 || g === 270;
    palco.style.width = (deitado ? h : w) + 'px';
    palco.style.height = (deitado ? w : h) + 'px';
    palco.style.left = ((w - (deitado ? h : w)) / 2) + 'px';
    palco.style.top = ((h - (deitado ? w : h)) / 2) + 'px';
    var tr = 'rotate(' + g + 'deg)';
    palco.style.webkitTransform = tr; palco.style.transform = tr;
  }
  window.addEventListener('resize', orientar);

  // ---------- exibição ----------
  var atual = null, temporizador = null, guarda = null;

  function parar() {
    clearTimeout(temporizador); clearTimeout(guarda);
    if (atual) { fecharItem(atual, 'INTERROMPIDA'); }
    atual = null;
    var palco = $('palco'); while (palco.firstChild) palco.removeChild(palco.firstChild);
  }

  function tocarProximo() {
    clearTimeout(temporizador); clearTimeout(guarda);
    if (estado.pendente) { trocar(estado.pendente); estado.pendente = null; }
    var lista = estado.lista;
    if (!lista || !lista.length) return;
    estado.indice = (estado.indice + 1) % lista.length;
    var item = lista[estado.indice];
    mostrar(item);
    preCarregar(lista[(estado.indice + 1) % lista.length]);
  }

  function preCarregar(item) {
    if (item && item.tipo === 'image') { var i = new Image(); i.src = item.url; }
  }

  function mostrar(item) {
    var palco = $('palco');
    var el, aberto = { item: item, inicio: Date.now(), iso: new Date().toISOString(), el: null, fechado: false };
    var anterior = atual;
    atual = aberto;

    function entrar() {
      if (aberto.fechado || atual !== aberto || aberto.visto) return;
      aberto.visto = true;
      // a prova conta do momento em que a mídia aparece (não do carregamento)
      aberto.inicio = Date.now(); aberto.iso = new Date(aberto.inicio).toISOString();
      el.className = 'midia visivel';
      // o item anterior sai só quando o novo já está na tela (sem piscar preto)
      var filhos = palco.childNodes, i;
      for (i = filhos.length - 1; i >= 0; i--) if (filhos[i] !== el) palco.removeChild(filhos[i]);
    }
    function falhou() {
      if (aberto.fechado) return;
      fecharItem(aberto, 'FALHA');
      if (atual === aberto) temporizador = setTimeout(tocarProximo, 1000);
    }
    function terminou() {
      if (aberto.fechado) return;
      fecharItem(aberto, 'OK');
      if (atual === aberto) tocarProximo();
    }

    if (anterior && !anterior.fechado) fecharItem(anterior, 'OK');

    if (item.tipo === 'video') {
      el = document.createElement('video');
      el.muted = !estado.audio;
      el.setAttribute('playsinline', '');
      el.setAttribute('preload', 'auto');
      el.onplaying = entrar;
      el.onended = terminou;
      el.onerror = falhou;
      el.src = item.url;
      // guarda: vídeo travado não segura a tela (duração cadastrada + 30 s, no mínimo 2 min)
      guarda = setTimeout(function () { if (!aberto.fechado) { if (el.currentTime > 0) terminou(); else falhou(); } }, Math.max(120, item.dur + 30) * 1000);
    } else if (item.tipo === 'web') {
      el = document.createElement('iframe');
      el.setAttribute('frameborder', '0');
      el.setAttribute('scrolling', 'no');
      el.onload = entrar;
      el.src = item.url;
      setTimeout(entrar, 3000); // página que não avisa o carregamento
      temporizador = setTimeout(terminou, item.dur * 1000);
    } else {
      el = document.createElement('img');
      el.onload = function () { entrar(); temporizador = setTimeout(terminou, item.dur * 1000); };
      el.onerror = falhou;
      el.src = item.url;
    }
    el.className = 'midia';
    aberto.el = el;
    palco.appendChild(el);
    if (item.tipo === 'video') {
      try { var p = el.play(); if (p && p.then) p.then(null, function () { el.muted = true; el.play(); }); } catch (e) { /* motor antigo */ }
    }
  }

  // ---------- prova de exibição v2 ----------
  function fecharItem(a, resultado) {
    if (a.fechado) return;
    a.fechado = true;
    if (a.el && a.el.tagName === 'VIDEO') { try { a.el.onplaying = a.el.onended = a.el.onerror = null; } catch (e) { /* */ } }
    if (!estado.idTela) return;
    var dur = Math.max(0, Date.now() - a.inicio);
    var ev = {
      event_id: uuid(), device_id: aparelho, screen_id: estado.idTela, media_id: a.item.media,
      playlist_id: estado.idPlaylist, zona_id: null, campanha_id: null,
      started_at: a.iso, ended_at: new Date(a.inicio + dur).toISOString(),
      duracao_real_ms: dur, resultado: resultado, hash: null
    };
    var fila = lerJson(K.fila, []);
    fila.push(ev);
    if (fila.length > FILA_MAX) fila = fila.slice(fila.length - FILA_MAX);
    gravar(K.fila, JSON.stringify(fila));
  }

  var enviando = false;
  function enviarProvas() {
    if (enviando) return;
    var limite = Date.now() - SETE_DIAS + 3600000;
    var fila = lerJson(K.fila, []).filter(function (e) { return Date.parse(e.started_at) > limite; });
    if (!fila.length) { gravar(K.fila, '[]'); return; }
    enviando = true;
    var lote = fila.slice(0, LOTE), faltam = lote.length;
    function quandoProntos() {
      rpc('fn_player_registrar_exibicoes_v2', { p_eventos: lote }, function (st) {
        enviando = false;
        if (st !== 200) return; // fica na fila para a próxima vez
        var enviados = {}, i;
        for (i = 0; i < lote.length; i++) enviados[lote[i].event_id] = true;
        var resto = lerJson(K.fila, []).filter(function (e) { return !enviados[e.event_id]; });
        gravar(K.fila, JSON.stringify(resto));
        if (resto.length >= LOTE) setTimeout(enviarProvas, 2000);
      });
    }
    lote.forEach(function (e) {
      if (e.hash) { if (--faltam === 0) quandoProntos(); return; }
      var txt = [aparelho, e.event_id, e.screen_id, e.media_id, e.started_at, e.ended_at || '', String(e.duracao_real_ms || 0), e.resultado || ''].join('|');
      sha256(txt, function (h) { e.hash = h; if (--faltam === 0) quandoProntos(); });
    });
  }

  // ---------- manter a TV acordada ----------
  function manterAcordada() {
    try { if (window.tizen && tizen.power) tizen.power.request('SCREEN', 'SCREEN_NORMAL'); } catch (e) { /* */ }
    try { if (window.webapis && webapis.appcommon && webapis.appcommon.setScreenSaver) webapis.appcommon.setScreenSaver(webapis.appcommon.AppCommonScreenSaverState.SCREEN_SAVER_OFF); } catch (e2) { /* */ }
    // Samsung só entrega o botão vermelho ao app se ele for registrado
    try { if (window.tizen && tizen.tvinputdevice) tizen.tvinputdevice.registerKey('ColorF0Red'); } catch (e3) { /* */ }
  }

  // ---------- início ----------
  var ciclos = false;
  function iniciar() {
    manterAcordada();
    orientar();
    buscar();
    if (!ciclos) {
      ciclos = true;
      setInterval(function () { if (tela) buscar(); }, ATUALIZAR_MS);
      setInterval(enviarProvas, ENVIAR_MS);
    }
  }

  window.SM_TV = { versao: VERSAO, aparelho: aparelho, mapear: mapear, esquecer: function () { gravar(K.tela, null); gravar(K.lista, null); window.location.reload(); } };

  document.addEventListener('keydown', function (ev) {
    // Botão vermelho do controle (403) ou F9: esquecer a tela e parear de novo
    if (ev.keyCode === 403 || ev.keyCode === 120) window.SM_TV.esquecer();
  });

  if (tela) iniciar(); else parear();
})();
