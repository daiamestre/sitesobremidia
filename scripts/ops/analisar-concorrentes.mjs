#!/usr/bin/env node
// F-410 — Coleta as postagens dos concorrentes e das empresas de referência (cadastradas em /workspace/postagens)
// pela API OFICIAL do Instagram (business_discovery), calcula o engajamento de cada uma e, com --analisar,
// passa os vídeos mais fortes pelo analisador quadro a quadro (analisar-video.mjs).
// Só LÊ dados públicos. Os vídeos dos concorrentes são baixados só para estudo (pasta temporária) e apagados:
// nunca são reaproveitados nas nossas postagens.
//
// Uso:  node scripts/ops/analisar-concorrentes.mjs [--analisar 3] [--so eletromidia]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { rest, graph, nossoInstagram, enviarArquivo } from './redes-comum.mjs';
import { analisarVideo } from './analisar-video.mjs';

const args = process.argv.slice(2);
const arg = (n) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
const quantosAnalisar = Number(arg('analisar') || 0);

const CAMPOS = 'username,name,followers_count,media_count,media.limit(40){id,media_type,media_product_type,like_count,comments_count,timestamp,permalink,media_url,caption}';

export async function coletar(so) {
  const ig = await nossoInstagram();
  let lista = await rest('redes_concorrentes?ativo=eq.true&select=id,usuario,nome,tipo');
  if (so) lista = lista.filter((c) => c.usuario === so);
  const resumo = [];
  for (const c of lista) {
    try {
      const j = await graph(ig, { fields: `business_discovery.username(${c.usuario}){${CAMPOS}}` });
      const b = j.business_discovery;
      const seg = b.followers_count || 1;
      const posts = (b.media?.data || []).map((m) => {
        const curtidas = m.like_count || 0; const comentarios = m.comments_count || 0;
        return {
          id: m.id, concorrente_id: c.id, tipo: m.media_product_type || m.media_type, midia: m.media_type,
          curtidas, comentarios,
          // engajamento por mil seguidores (comentário vale 3 curtidas): compara contas grandes e pequenas
          engajamento: Math.round(((curtidas + comentarios * 3) / seg) * 1000 * 100) / 100,
          legenda: (m.caption || '').slice(0, 2000), link: m.permalink, midia_url: m.media_url || null,
          publicado_em: m.timestamp, coletado_em: new Date().toISOString(),
        };
      });
      if (posts.length) await rest('redes_concorrentes_posts?on_conflict=id', { method: 'POST', body: posts, prefer: 'resolution=merge-duplicates' });
      await rest(`redes_concorrentes?id=eq.${c.id}`, { method: 'PATCH', body: { nome: c.nome || b.name || b.username, seguidores: b.followers_count, total_posts: b.media_count, coletado_em: new Date().toISOString(), erro: null } });
      const top = [...posts].sort((a, z) => z.engajamento - a.engajamento)[0];
      resumo.push(`@${c.usuario}: ${b.followers_count} seguidores, ${posts.length} posts lidos; melhor: ${top ? `${top.tipo} ${top.curtidas}❤ ${top.comentarios}💬` : '—'}`);
    } catch (e) {
      const erro = /Invalid user id|cannot be found|does not exist/i.test(e.message) ? 'Conta não encontrada ou não é comercial/criador.' : e.message.slice(0, 200);
      await rest(`redes_concorrentes?id=eq.${c.id}`, { method: 'PATCH', body: { erro, coletado_em: new Date().toISOString() } });
      resumo.push(`@${c.usuario}: ERRO — ${erro}`);
    }
  }
  return resumo;
}

// Analisa os vídeos mais engajados que ainda não têm análise (no máximo `n` por rodada, para não gastar a IA).
export async function analisarMelhores(n, so) {
  // Só mídia indoor e vídeo para comércio (outdoor fica fora: regra do dono). Um de cada concorrente por vez,
  // do mais engajado para o menos, para nenhum perfil grande esconder os outros. Acabaram os novos? Refaz os que
  // foram estudados antes da medição quadro a quadro (sem `versao`).
  const contas = (await rest('redes_concorrentes?ativo=eq.true&segmento=neq.outdoor&select=id,usuario')).filter((c) => !so || c.usuario === so);
  const filas = await Promise.all(contas.map((c) => rest(`redes_concorrentes_posts?concorrente_id=eq.${c.id}&or=(analise.is.null,analise->>versao.is.null)&midia=eq.VIDEO&midia_url=not.is.null&order=analisado_em.asc.nullsfirst,engajamento.desc&limit=${n}&select=id,midia_url,legenda,curtidas,comentarios,link`)));
  const posts = [];
  for (let i = 0; posts.length < n && filas.some((f) => f[i]); i += 1) for (const f of filas) if (f[i] && posts.length < n) posts.push(f[i]);
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'concorrentes-'));
  const feitos = [];
  const anotar = (s) => { feitos.push(s); console.log(s); };
  try {
    for (const p of posts) {
      try {
        const arq = path.join(pasta, `${p.id}.mp4`);
        const r = await fetch(p.midia_url, { signal: AbortSignal.timeout(90_000) });
        if (!r.ok) throw new Error(`download ${r.status}`);
        fs.writeFileSync(arq, Buffer.from(await r.arrayBuffer()));
        const folha = path.join(pasta, `${p.id}.jpg`);
        const analise = await analisarVideo(arq, { folha, contexto: `Legenda: ${p.legenda?.slice(0, 600)}\nCurtidas: ${p.curtidas}, comentários: ${p.comentarios}` });
        if (analise.erro_ia) throw new Error(analise.erro_ia); // não grava: tenta de novo na próxima rodada
        // O vídeo é apagado; fica na nuvem (pasta fechada) só a folha de quadros, para estudo interno.
        analise.folha = await enviarArquivo(`estudo-concorrentes/${p.id}.jpg`, folha, 'image/jpeg').catch(() => null);
        await rest(`redes_concorrentes_posts?id=eq.${p.id}`, { method: 'PATCH', body: { analise, analisado_em: new Date().toISOString() } });
        anotar(`${p.link}: ${analise.quadros.cortes} cortes em ${analise.quadros.duracao_s}s, ${analise.tipo_video}, adaptável: ${analise.adaptavel ? 'sim' : 'não'} — ${analise.gancho || ''}`.slice(0, 260));
      } catch (e) { anotar(`${p.link}: falhou (${e.message.slice(0, 120)})`); }
    }
  } finally { fs.rmSync(pasta, { recursive: true, force: true }); }
  return feitos;
}

if (process.argv[1]?.endsWith('analisar-concorrentes.mjs')) {
  const so = arg('so');
  const resumo = await coletar(so);
  console.log(resumo.join('\n'));
  if (quantosAnalisar > 0) { console.log('\nANÁLISES:'); await analisarMelhores(quantosAnalisar, so); }
}
