#!/usr/bin/env node
// F-435 — Aprende com as NOSSAS postagens aprovadas.
// Todo dia: mede cada postagem publicada (alcance, visualizações, curtidas, comentários, salvos, compartilhamentos
// no Instagram e no Facebook), estuda o estilo da peça (cortes, gancho, estrutura, assunto) e guarda tudo na própria
// linha (redes_postagens.receita.desempenho e .estilo). A fábrica diária lê isso para repetir o que deu certo.
// Só LÊ a Meta; não publica nada.
//
// Uso:  node scripts/ops/desempenho-postagens.mjs [--analisar 2]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { BASE, chaveServico, rest, graph, iaTexto } from './redes-comum.mjs';
import { analisarVideo } from './analisar-video.mjs';

const soma = (o) => Number(o?.summary?.total_count || 0);

async function doInstagram(id) {
  const out = {};
  const b = await graph(id, { fields: 'like_count,comments_count,permalink' });
  out.curtidas = b.like_count || 0; out.comentarios = b.comments_count || 0; out.link = b.permalink;
  // Story só informa números enquanto está no ar (24 h): se não houver, fica só o básico.
  for (const metric of ['reach,views,saved,shares,total_interactions', 'reach,views,shares', 'reach']) {
    try {
      const m = Object.fromEntries((await graph(`${id}/insights`, { metric })).data.map((d) => [d.name, d.values?.[0]?.value || 0]));
      Object.assign(out, { alcance: m.reach || 0, visualizacoes: m.views || 0, salvos: m.saved || 0, compartilhamentos: m.shares || 0 });
      break;
    } catch { /* tenta com menos métricas */ }
  }
  return out;
}

async function doFacebook(id, token, video) {
  const base = 'likes.summary(true),comments.summary(true)';
  const j = await graph(id, { fields: video ? `views,${base}` : base, access_token: token });
  return { curtidas: soma(j.likes), comentarios: soma(j.comments), visualizacoes: Number(j.views || 0) };
}

// Uma nota só para comparar peças: quem salva, compartilha ou comenta vale mais do que quem só curte.
export function pontos(d) {
  const i = d.instagram || {}; const f = d.facebook || {};
  const n = (k) => Number(i[k] || 0) + Number(f[k] || 0);
  return Math.round((n('visualizacoes') * 0.05 + n('alcance') * 0.05 + n('curtidas') + n('comentarios') * 3 + n('salvos') * 4 + n('compartilhamentos') * 5) * 10) / 10;
}

async function baixarDaNuvem(url, destino) {
  const m = url.match(/\/storage\/v1\/object\/(?:public|sign)\/([^?]+)/);
  const k = await chaveServico();
  const r = await fetch(m ? `${BASE}/storage/v1/object/authenticated/${m[1]}` : url, { headers: m ? { apikey: k, Authorization: `Bearer ${k}` } : {}, signal: AbortSignal.timeout(90_000) });
  if (!r.ok) throw new Error(`download ${r.status}`);
  fs.writeFileSync(destino, Buffer.from(await r.arrayBuffer()));
}

async function estiloDaPeca(p) {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'aprovada-'));
  try {
    if (p.video_url) {
      const arq = path.join(pasta, 'v.mp4');
      await baixarDaNuvem(p.video_url, arq);
      const a = await analisarVideo(arq, { contexto: `Este vídeo é NOSSO e foi aprovado pelo dono. Legenda: ${(p.legenda || '').slice(0, 600)}` });
      if (a.erro_ia) throw new Error(a.erro_ia);
      return { assunto: a.resumo, gancho: a.gancho, por_que: a.por_que, estrutura: a.estrutura, textos: a.textos, tipo_video: a.tipo_video, chamada_final: a.chamada_final, quadros: a.quadros };
    }
    return await iaTexto(`Uma postagem (imagem) da SOBRE MÍDIA, sistema de mídia indoor, foi aprovada pelo dono. Responda só em JSON {"assunto":"do que se trata em 1 frase","gancho":"como começa","pontos":["pontos abordados"],"chamada_final":"ação pedida"}.\nLegenda: ${(p.legenda || '').slice(0, 1200)}\nPeça: ${JSON.stringify(p.receita?.peca || {}).slice(0, 800)}`, { json: true });
  } finally { fs.rmSync(pasta, { recursive: true, force: true }); }
}

export async function medirNossas({ analisar = 0 } = {}) {
  const desde = new Date(Date.now() - 60 * 864e5).toISOString();
  const lista = await rest(`redes_postagens?status=eq.publicado&publicado_em=gte.${desde}&order=publicado_em.desc&limit=120&select=id,legenda,imagem_url,video_url,formato,fb_post_id,ig_media_id,publicado_em,receita`);
  if (!lista.length) return ['Nenhuma postagem aprovada ainda: nada para medir.'];
  const pagina = (await graph('me/accounts', { fields: 'id,access_token,instagram_business_account' })).data?.find((x) => x.instagram_business_account);
  const resumo = []; let estudadas = 0;
  for (const p of lista) {
    const receita = { ...(p.receita || {}) };
    const antes = receita.desempenho || {};
    const d = { ...antes };
    const erros = [];
    if (p.ig_media_id) try { d.instagram = { ...antes.instagram, ...(await doInstagram(p.ig_media_id)) }; } catch (e) { erros.push(`Instagram: ${e.message.slice(0, 80)}`); }
    if (p.fb_post_id && pagina) try { d.facebook = { ...antes.facebook, ...(await doFacebook(p.fb_post_id, pagina.access_token, !!p.video_url)) }; } catch (e) { erros.push(`Facebook: ${e.message.slice(0, 80)}`); }
    d.pontos = pontos(d); d.medido_em = new Date().toISOString();
    receita.desempenho = d;
    if (!receita.estilo && estudadas < analisar) {
      estudadas += 1;
      try { receita.estilo = await estiloDaPeca(p); } catch (e) { erros.push(`estilo: ${e.message.slice(0, 80)}`); }
    }
    await rest(`redes_postagens?id=eq.${p.id}`, { method: 'PATCH', body: { receita } });
    resumo.push(`${p.formato} ${p.video_url ? 'vídeo' : 'imagem'} ${p.publicado_em.slice(0, 10)}: ${d.pontos} pontos${receita.estilo ? ` — ${String(receita.estilo.assunto || '').slice(0, 90)}` : ''}${erros.length ? ` (${erros.join('; ')})` : ''}`);
  }
  return resumo;
}

// O que a fábrica precisa saber: o que já foi aprovado (do melhor para o pior) e o que o dono recusou e por quê.
export async function licoes() {
  const [ok, nao] = await Promise.all([
    rest('redes_postagens?status=eq.publicado&order=publicado_em.desc&limit=60&select=id,legenda,formato,video_url,receita'),
    rest('redes_postagens?status=eq.recusado&order=recusado_em.desc&limit=15&select=legenda,motivo_recusa,formato'),
  ]);
  const melhores = ok.sort((a, b) => (b.receita?.desempenho?.pontos || 0) - (a.receita?.desempenho?.pontos || 0)).slice(0, 5);
  return { melhores, recusadas: nao.filter((r) => r.motivo_recusa) };
}

if (process.argv[1]?.endsWith('desempenho-postagens.mjs')) {
  const i = process.argv.indexOf('--analisar');
  console.log((await medirNossas({ analisar: i > 0 ? Number(process.argv[i + 1]) : 2 })).join('\n'));
}
