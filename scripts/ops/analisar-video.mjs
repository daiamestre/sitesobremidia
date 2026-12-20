#!/usr/bin/env node
// F-410 — Analisador de vídeo quadro a quadro.
// 1) FFmpeg: detecta cada corte (mudança de cena), mede a duração de cada tomada, cortes nos 3 primeiros
//    segundos (o "gancho"), formato, duração e volume; monta uma folha de contato (um quadro por tomada).
// 2) IA de vídeo grátis (Gemini) assiste ao vídeo e devolve a RECEITA: gancho, textos na tela, o que aparece
//    em cada tomada, ritmo, música, chamada final e POR QUE o vídeo prende a atenção.
// A receita é usada pela fábrica diária para fazer um vídeo NOSSO com a mesma estrutura (cortes, ritmo,
// gancho, estilo de texto), sempre com imagens e vídeos próprios ou de bancos livres — nunca o do concorrente.
//
// Uso:  node scripts/ops/analisar-video.mjs <arquivo.mp4|url> [--folha saida.jpg]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import './redes-comum.mjs';

const WINGET = `${process.env.LOCALAPPDATA}/Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-9.1-full_build/bin/ffmpeg.exe`;
export const FFMPEG = process.env.FFMPEG || (process.env.LOCALAPPDATA && fs.existsSync(WINGET) ? WINGET : 'ffmpeg');

function rodar(args) {
  return new Promise((ok, falha) => {
    const p = spawn(FFMPEG, ['-hide_banner', ...args]);
    let err = '';
    p.stderr.on('data', (d) => { err += d; });
    p.on('error', falha);
    p.on('close', (c) => (c === 0 ? ok(err) : falha(new Error(`ffmpeg ${c}: ${err.slice(-300)}`))));
  });
}

const r2 = (n) => Math.round(n * 100) / 100;

export async function medirCortes(arquivo, limiar = 0.3) {
  const log = await rodar(['-i', arquivo, '-filter:v', `select='gt(scene,${limiar})',showinfo`, '-af', 'volumedetect', '-f', 'null', '-']);
  const dur = log.match(/Duration: (\d+):(\d+):([\d.]+)/);
  const duracao = dur ? Number(dur[1]) * 3600 + Number(dur[2]) * 60 + Number(dur[3]) : 0;
  const tam = log.match(/Video:.*?(\d{2,5})x(\d{2,5})/);
  const w = tam ? Number(tam[1]) : 0; const h = tam ? Number(tam[2]) : 0;
  const cortes = [...log.matchAll(/pts_time:([\d.]+)/g)].map((m) => Number(m[1])).filter((t) => t > 0.15 && t < duracao - 0.1);
  const marcas = [0, ...cortes, duracao];
  const tomadas = marcas.slice(1).map((t, i) => r2(t - marcas[i])).filter((d) => d > 0.05);
  const vol = log.match(/mean_volume: (-?[\d.]+) dB/);
  return {
    duracao_s: r2(duracao), largura: w, altura: h,
    formato: !w ? '?' : w / h < 0.7 ? '9:16' : w / h < 0.9 ? '4:5' : w / h < 1.2 ? '1:1' : '16:9',
    cortes: cortes.length, tempos_corte: cortes.map(r2), tomadas_s: tomadas,
    tomada_media_s: tomadas.length ? r2(duracao / tomadas.length) : r2(duracao),
    cortes_3s: cortes.filter((t) => t <= 3).length,
    cortes_por_10s: duracao ? r2((cortes.length / duracao) * 10) : 0,
    tem_audio: !!vol, volume_medio_db: vol ? Number(vol[1]) : null,
  };
}

// Folha de contato: um quadro do meio de cada tomada (até 12), em grade 4 colunas.
export async function folhaDeContato(arquivo, quadros, saida) {
  const marcas = [0, ...quadros.tempos_corte, quadros.duracao_s];
  let meios = marcas.slice(1).map((t, i) => (marcas[i] + t) / 2);
  if (meios.length > 12) meios = meios.filter((_, i) => i % Math.ceil(meios.length / 12) === 0);
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'folha-'));
  try {
    for (const [i, t] of meios.entries()) await rodar(['-loglevel', 'error', '-y', '-ss', t.toFixed(2), '-i', arquivo, '-frames:v', '1', '-vf', 'scale=270:-2', path.join(pasta, `q${String(i).padStart(2, '0')}.jpg`)]);
    const cols = Math.min(4, meios.length); const lin = Math.ceil(meios.length / cols);
    await rodar(['-loglevel', 'error', '-y', '-framerate', '1', '-i', path.join(pasta, 'q%02d.jpg'), '-vf', `tile=${cols}x${lin}:padding=4:color=white`, '-frames:v', '1', saida]);
    return saida;
  } finally { fs.rmSync(pasta, { recursive: true, force: true }); }
}

const PEDIDO = `Você é um diretor de criação de redes sociais da SOBRE MÍDIA, um sistema de mídia indoor: o comércio (mercado, farmácia, padaria, açougue) cria encartes e vídeos de oferta no Studio e mostra nas próprias TVs, trocando tudo pelo celular ou computador. A SOBRE MÍDIA NÃO faz outdoor nem painel de rua.
Assista a este vídeo de um concorrente e responda SÓ em JSON, em português do Brasil, com estas chaves:
{
 "resumo": "o que o vídeo mostra, em 1 frase",
 "gancho": "o que acontece nos primeiros 3 segundos que segura quem está rolando o feed",
 "por_que": "por que este vídeo tem mais engajamento que a média (2 frases objetivas)",
 "estrutura": ["gancho", "problema", "solução", "prova", "chamada"]  (as etapas na ordem em que aparecem),
 "tomadas": [{"inicio_s": 0, "fim_s": 1.5, "mostra": "o que aparece (tipo de imagem: encarte de ofertas, tela do sistema, TV na loja, pessoa falando, produto com preço...)", "texto_na_tela": "texto exato ou null", "movimento": "zoom-in|zoom-out|pan|parado|câmera na mão|drone"}],
 "textos": {"estilo": "como os textos aparecem (tamanho, palavra por palavra, caixa alta, cor de destaque)", "quantidade_palavras_por_tela": 5},
 "audio": {"musica": "estilo e energia", "locucao": true, "efeitos": "whoosh, batida no corte..."},
 "chamada_final": "texto ou ação pedida no fim",
 "cores": ["#hex dominante", "#hex destaque"],
 "tipo_video": "oferta_animada|demonstracao_do_sistema|antes_e_depois|dica|pessoa_falando|depoimento|institucional|outro",
 "segue_nosso_padrao": true  (false se for outdoor/rua, se depender de pessoa famosa, meme ou trecho de terceiros, ou se não servir para comércio),
 "adaptavel": true  (dá para refazer só com telas do nosso sistema, nossos encartes, nossos produtos recortados e texto animado?),
 "como_adaptar": "passo a passo curto de como refazer com o nosso material, mantendo gancho, ordem e ritmo",
 "o_que_nao_usar": "marca, voz, música, rosto ou imagem que é do concorrente e precisa ser trocada",
 "tema_para_nos": "uma ideia de vídeo para a SOBRE MÍDIA usando a MESMA estrutura e ritmo"
}`;

export async function receitaPorIA(arquivo, contexto = '') {
  const chave = process.env.GEMINI_API_KEY;
  if (!chave) return { erro_ia: 'Sem GEMINI_API_KEY' };
  const bytes = fs.readFileSync(arquivo);
  if (bytes.length > 14 * 1024 * 1024) return { erro_ia: 'Vídeo grande demais para a IA grátis' };
  const corpo = { contents: [{ parts: [{ inline_data: { mime_type: 'video/mp4', data: bytes.toString('base64') } }, { text: `${PEDIDO}\n${contexto}` }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.4 } };
  for (const modelo of ['gemini-flash-latest', 'gemini-flash-lite-latest']) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${chave}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(150_000) }).catch(() => ({ status: 503, json: async () => ({}) }));
    const j = await r.json().catch(() => ({}));
    const t = j.candidates?.[0]?.content?.parts?.map((p) => p.text).join('');
    if (t) { try { return { ...JSON.parse(t), modelo_ia: modelo }; } catch { /* tenta o próximo */ } }
    if (r.status !== 429 && r.status !== 503 && r.status !== 404) return { erro_ia: `Gemini ${r.status}: ${(j.error?.message || '').slice(0, 150)}` };
  }
  return { erro_ia: 'IA ocupada; tentar de novo mais tarde' };
}

export async function analisarVideo(entrada, { contexto = '', folha } = {}) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'video-'));
  let original = entrada;
  // Cópia leve (480p, 15 qps): cortes, folha e IA usam a mesma, senão um vídeo 1080p leva minutos para ser medido.
  const arquivo = path.join(temp, 'leve.mp4');
  try {
  if (/^https?:/.test(entrada)) {
    original = path.join(temp, 'v.mp4');
    const r = await fetch(entrada, { signal: AbortSignal.timeout(90_000) });
    if (!r.ok) throw new Error(`download ${r.status}`);
    fs.writeFileSync(original, Buffer.from(await r.arrayBuffer()));
  }
    await rodar(['-loglevel', 'error', '-y', '-i', original, '-t', '120', '-vf', 'scale=-2:480', '-r', '15', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '30', '-c:a', 'aac', '-b:a', '48k', '-ac', '1', arquivo]);
    const quadros = await medirCortes(arquivo);
    const ia = await receitaPorIA(arquivo, contexto);
    const out = { quadros, ...ia, analisado_em: new Date().toISOString() };
    if (folha) out.folha = await folhaDeContato(arquivo, quadros, folha);
    return out;
  } finally { fs.rmSync(temp, { recursive: true, force: true }); }
}

if (process.argv[1]?.endsWith('analisar-video.mjs')) {
  const [entrada] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  if (!entrada) { console.log('Uso: node scripts/ops/analisar-video.mjs <arquivo.mp4|url> [--folha saida.jpg]'); process.exit(1); }
  const i = process.argv.indexOf('--folha');
  console.log(JSON.stringify(await analisarVideo(entrada, { folha: i > 0 ? process.argv[i + 1] : undefined }), null, 2));
}
