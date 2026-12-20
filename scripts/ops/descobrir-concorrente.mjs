#!/usr/bin/env node
// F-437 — O dono manda SÓ um link (Instagram, Facebook, TikTok, YouTube, site) ou o nome do concorrente.
// Aqui o sistema descobre qual é a conta do Instagram, confirma que ela existe pela API oficial, cadastra,
// coleta as postagens e estuda os melhores vídeos quadro a quadro.
// Só LÊ páginas públicas. Conta pessoal (que não é comercial/criador) a API do Instagram não deixa ler: o sistema avisa.
//
// Uso:  node scripts/ops/descobrir-concorrente.mjs "https://www.facebook.com/empresa" [--segmento indoor] [--analisar 3] [--so-descobrir]
//       node scripts/ops/descobrir-concorrente.mjs --pendentes        (pedidos feitos na tela Aprovar Postagens)
import { rest, graph, nossoInstagram, iaComBusca, iaTexto, lerJson } from './redes-comum.mjs';
import { coletar, analisarMelhores } from './analisar-concorrentes.mjs';

const USUARIO = /^[a-z0-9._]{1,30}$/;
const NAO_E_PERFIL = new Set(['p', 'reel', 'reels', 'stories', 'explore', 'tv', 'accounts', 'share', 'direct', 'about', 'legal', 'developer']);
const semAcento = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Lê o usuário de um endereço do Instagram (ou de "@usuario"). Devolve null para link de postagem e outros sites.
export function usuarioDoTexto(texto) {
  const t = String(texto || '').trim();
  const arroba = t.match(/^@([a-z0-9._]{1,30})$/i); if (arroba) return arroba[1].toLowerCase();
  const m = t.match(/(?:instagram\.com|instagr\.am)\/(?:stories\/)?([a-z0-9._]{1,30})/i);
  return m && !NAO_E_PERFIL.has(m[1].toLowerCase()) ? m[1].toLowerCase().replace(/\.+$/, '') : null;
}

export const ehLink = (t) => /^(https?:\/\/|www\.)\S+$|^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(String(t).trim()) && !String(t).trim().startsWith('@');

// Nomes de conta que uma empresa costuma usar, a partir do nome falado.
export function variacoes(nome) {
  const p = semAcento(nome).replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean);
  if (!p.length) return [];
  const j = p.join('');
  return [...new Set([j, p.join('.'), p.join('_'), `${j}oficial`, `${j}br`, `${j}brasil`])].filter((u) => USUARIO.test(u));
}

// Quanto o nome achado parece com o que o dono falou (0 a 1), para não cadastrar a empresa errada.
export function parecido(pedido, conta) {
  const palavras = semAcento(pedido).replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter((w) => w.length > 2);
  const alvo = semAcento(`${conta.username} ${conta.name || ''}`).replace(/[^a-z0-9]+/g, '');
  return palavras.length ? palavras.filter((w) => alvo.includes(w)).length / palavras.length : 0;
}

async function paginaPublica(url) {
  const u = new URL(/^https?:/i.test(url) ? url : `https://${url}`);
  // Nada de endereço interno: só site público.
  if (/^(localhost|\d+\.\d+\.\d+\.\d+|\[)/i.test(u.hostname) || !u.hostname.includes('.')) throw new Error('Endereço inválido');
  const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; leitor-de-pagina)' }, redirect: 'follow', signal: AbortSignal.timeout(20_000) });
  if (!r.ok) throw new Error(`Página fechada (${r.status})`);
  return (await r.text()).slice(0, 1_500_000);
}

async function confirmar(ig, usuario) {
  try {
    const j = await graph(ig, { fields: `business_discovery.username(${usuario}){username,name,biography,followers_count,media_count,website}` });
    return j.business_discovery || null;
  } catch { return null; }
}

async function perguntarNaBusca(texto) {
  const pedido = `Qual é o perfil oficial no Instagram desta empresa ou pessoa: "${String(texto).slice(0, 200)}"? Ela é do Brasil, provavelmente de marketing, vídeos de ofertas, TV para lojas (mídia indoor) ou sinalização digital. O nome pode ter vindo com letra errada ou faltando: procure também grafias parecidas (letra dobrada, junto, separado). Responda SÓ com JSON: {"usuarios": ["até 5 nomes de usuário do Instagram, do mais provável para o menos"], "empresa": "nome"}. Não invente: se não achar, lista vazia.`;
  for (const tentar of [() => iaComBusca(pedido), () => iaTexto(pedido, { json: true })]) {
    try { const r = await tentar(); const l = (typeof r === 'string' ? lerJson(r) : r).usuarios || []; if (l.length) return l; } catch (e) { if (process.env.DEBUG_BUSCA) console.error('busca:', e.message); }
  }
  return [];
}

// "Helielton" → "hellielton": uma consoante dobrada a mais ou a menos é o erro de grafia mais comum em nome de empresa.
export function grafiasParecidas(nome) {
  const u = variacoes(nome)[0] || '';
  const saida = new Set();
  for (let i = 0; i < u.length; i += 1) {
    if (u[i] === u[i + 1]) saida.add(u.slice(0, i) + u.slice(i + 1));
    else if (/[lnstrcfpm]/.test(u[i]) && u[i] !== u[i - 1]) saida.add(u.slice(0, i) + u[i] + u.slice(i));
  }
  return [...saida].filter((x) => USUARIO.test(x)).slice(0, 14);
}

export async function descobrir(texto) {
  const ig = await nossoInstagram();
  const entrada = String(texto).trim();
  const direto = usuarioDoTexto(entrada);
  if (direto) {
    const c = await confirmar(ig, direto);
    return c ? { conta: c, como: 'link do Instagram' } : { erro: `@${direto} não existe ou é conta pessoal. O Instagram só deixa ler conta comercial ou de criador: mande o vídeo em mp4.` };
  }
  const candidatos = []; let nome = entrada; let achadoNaPagina = false;
  if (ehLink(entrada)) {
    if (/instagram\.com/i.test(entrada)) return { erro: 'Esse link é de uma postagem. Mande o link do perfil ou o nome da empresa.' };
    try {
      const html = await paginaPublica(entrada);
      const vezes = {};
      for (const m of html.replaceAll('\\/', '/').matchAll(/instagram\.com\/([a-z0-9._]{2,30})/gi)) { const u = usuarioDoTexto(`instagram.com/${m[1]}`); if (u) vezes[u] = (vezes[u] || 0) + 1; }
      candidatos.push(...Object.entries(vezes).sort((a, b) => b[1] - a[1]).map(([u]) => u));
      achadoNaPagina = candidatos.length > 0;
      nome = (html.match(/property="og:title" content="([^"]+)"/i) || html.match(/<title>([^<]+)/i))?.[1]?.split(/[|\-–•(]/)[0].trim() || nome;
    } catch { /* página fechada: segue pelo nome que está no endereço */ }
    // facebook.com/empresa, tiktok.com/@empresa, youtube.com/@empresa: quase sempre o mesmo nome no Instagram.
    const pedaco = entrada.replace(/^https?:\/\//i, '').split(/[?#]/)[0].split('/').filter(Boolean);
    const final = (pedaco[1] || pedaco[0].replace(/^www\./, '').split('.')[0]).replace(/^@/, '').toLowerCase();
    if (USUARIO.test(final)) candidatos.push(final);
    if (nome === entrada || /^(facebook|tiktok|youtube|log|entrar)/i.test(nome)) nome = final;
  }
  const testados = new Set();
  const testar = async (lista, minimo) => {
    for (const bruto of lista) {
      const u = String(bruto).replace(/^@/, '').toLowerCase().trim();
      if (!USUARIO.test(u) || testados.has(u)) continue;
      testados.add(u);
      const c = await confirmar(ig, u);
      if (c && parecido(nome, c) >= minimo) return c;
    }
    return null;
  };
  // Link que a própria página da empresa mostra vale por si; palpite pelo nome precisa bater com o que foi pedido.
  let conta = await testar(candidatos, achadoNaPagina ? 0 : 0.5);
  if (conta) return { conta, como: achadoNaPagina ? 'link que está na página da empresa' : 'mesmo nome da outra rede' };
  conta = await testar(await perguntarNaBusca(ehLink(entrada) ? `${nome} (${entrada})` : entrada), 0.5);
  if (conta) return { conta, como: 'busca na internet' };
  conta = await testar(variacoes(nome), 0.99);
  if (conta) return { conta, como: 'nome da empresa' };
  conta = await testar(grafiasParecidas(nome), 0);
  if (conta) return { conta, como: 'nome com grafia parecida: confira se é a empresa certa' };
  return { erro: `Não achei o Instagram de "${entrada}" (ou é conta pessoal, que o Instagram não deixa ler). Mande o link do perfil ou o vídeo em mp4.`, testados: [...testados] };
}

export async function cadastrarEEstudar(texto, { segmento = 'indoor', tipo = 'concorrente', analisar = 3, log = console.log } = {}) {
  const d = await descobrir(texto);
  if (d.erro) { log(`✗ ${d.erro}`); return d; }
  const c = d.conta; const usuario = c.username.toLowerCase();
  log(`✓ ${c.name || usuario} (@${usuario}), ${c.followers_count} seguidores, achado por: ${d.como}`);
  // Já cadastrado? Mantém o que o dono escolheu (tipo e segmento) e só reativa.
  const [ja] = await rest(`redes_concorrentes?usuario=eq.${usuario}&select=id`);
  if (ja) await rest(`redes_concorrentes?id=eq.${ja.id}`, { method: 'PATCH', body: { ativo: true } });
  else await rest('redes_concorrentes', { method: 'POST', body: { usuario, nome: c.name || usuario, tipo, segmento } });
  log((await coletar(usuario)).join('\n'));
  const analises = analisar > 0 ? await analisarMelhores(analisar, usuario) : [];
  if (analisar > 0 && !analises?.length) log('⚠ O Instagram não liberou o arquivo de nenhum vídeo desta conta (música protegida). Mande o mp4 e rode: node scripts/ops/analisar-video.mjs <arquivo.mp4>');
  return { usuario, nome: c.name, como: d.como, analises };
}

// Pedidos que o dono fez na tela (link ou nome). Um por vez; o resultado volta para a tela.
export async function atenderPendentes(analisar = 2) {
  const pedidos = await rest('redes_concorrentes_pedidos?situacao=eq.pendente&order=criado_em&limit=10&select=id,texto,tipo,segmento');
  for (const p of pedidos) {
    let r;
    try { r = await cadastrarEEstudar(p.texto, { tipo: p.tipo, segmento: p.segmento, analisar }); } catch (e) { r = { falha: e.message.slice(0, 200) }; }
    if (r.falha) { console.log(`pedido "${p.texto}" fica para a próxima rodada: ${r.falha}`); continue; }
    await rest(`redes_concorrentes_pedidos?id=eq.${p.id}`, { method: 'PATCH', body: { situacao: r.erro ? 'nao_achado' : 'achado', usuario: r.usuario || null, resposta: r.erro || `Achei @${r.usuario} (${r.como}).${r.analises?.length ? ` Vídeos estudados: ${r.analises.length}.` : ' O Instagram não liberou os vídeos desta conta: mande o arquivo do vídeo para eu estudar.'}`, atendido_em: new Date().toISOString() } });
  }
  return pedidos.length;
}

if (process.argv[1]?.endsWith('descobrir-concorrente.mjs')) {
  const args = process.argv.slice(2);
  const arg = (n) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
  if (args.includes('--quantos')) console.log((await rest('redes_concorrentes_pedidos?situacao=eq.pendente&select=id&limit=10')).length);
  else if (args.includes('--pendentes')) console.log(`${await atenderPendentes()} pedido(s) atendido(s)`);
  else if (!args[0] || args[0].startsWith('--')) { console.error('Diga o link ou o nome do concorrente.'); process.exit(1); } else if (args.includes('--so-descobrir')) console.log(JSON.stringify(await descobrir(args[0])));
  else await cadastrarEEstudar(args[0], { segmento: arg('segmento'), tipo: arg('tipo'), analisar: Number(arg('analisar') ?? 3) });
}
