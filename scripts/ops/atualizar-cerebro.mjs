// 8.15: regrava docs/cerebro/AGORA.md, a foto do dia do segundo cérebro.
// Só lê git e documentos do projeto (sem banco, sem rede, sem segredos).
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const sh = (c) => { try { return execSync(c, { encoding: 'utf8' }).trim(); } catch { return ''; } };
const ler = (f) => { try { return readFileSync(f, 'utf8'); } catch { return ''; } };
const hoje = new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });

const commits = sh('git log -12 --pretty=format:"- %h %ad %s" --date=format:%d/%m').split('\n').filter(Boolean);
const fs = [...new Set((ler('docs/engineering/FINDINGS_LEDGER.md').match(/F-[0-9]{3}/g) || []))]
  .sort((a, b) => Number(b.slice(2)) - Number(a.slice(2))).slice(0, 8);
const acoes = ler('docs/ACOES_DO_DONO.md');
const abertas = (acoes.match(/^- \[ \]/gm) || []).length;
const feitas = (acoes.match(/^- \[x\]/gim) || []).length;
const retomada = (ler('docs/PONTO_DE_RETOMADA.md').match(/Atualizado em:.*$/m) || ['(sem data)'])[0];

const md = `# AGORA: foto do dia (gerada sozinha)

Gerada em **${hoje}** por \`node scripts/ops/atualizar-cerebro.mjs\`. Não editar à mão.

## Últimos commits
${commits.join('\n') || '- (sem git)'}

## Correções mais recentes (F-NN)
${fs.length ? fs.join(', ') : '(nenhuma)'}. Detalhe: grep no \`docs/engineering/FINDINGS_LEDGER.md\`.

## Esperando o dono
${abertas} ações abertas e ${feitas} concluídas em \`docs/ACOES_DO_DONO.md\` (mostrar só quando ele perguntar).

## Ponto de retomada
${retomada} (\`docs/PONTO_DE_RETOMADA.md\`).
`;
writeFileSync('docs/cerebro/AGORA.md', md);
console.log(`AGORA.md gravado: ${commits.length} commits, ${fs.length} F-NN, ${abertas} ações do dono abertas`);
