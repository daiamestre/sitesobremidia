#!/usr/bin/env node
// Gancho do Claude Code (PreToolUse): impede exibir o cofre de segredos na conversa.
// Scripts podem LER o tokens.env por dentro (node); o que se barra é mostrar o conteúdo na tela.
import fs from 'node:fs';

const LER = String.raw`\b(?:cat|type|more|less|head|tail|bat|nl|strings|xxd|od|grep|rg|findstr|sed|awk|Get-Content|gc|Select-String|sls|code|notepad|start|copy|cp|scp|curl|base64)\b`;

export function exibeCofre(ferramenta, entrada = {}) {
  if (ferramenta === 'Read' || ferramenta === 'Grep') return /tokens\.env|\.sobremidia-secrets/i.test(`${entrada.file_path || ''} ${entrada.path || ''}`);
  const cmd = String(entrada.command || '');
  if (/\b(printenv|Get-ChildItem\s+env:|gci\s+env:)/i.test(cmd) || /^\s*(env|set)\s*$/m.test(cmd)) return true;
  // a PASTA do cofre num comando que lê ou copia arquivo
  if (/[\\/]\.sobremidia-secrets\b/i.test(cmd) && new RegExp(LER, 'i').test(cmd)) return true;
  // o ARQUIVO tokens.env como argumento de leitura ("cat tokens.env"); citar o nome num texto ou busca passa
  return new RegExp(LER + String.raw`[^|;&\n]*?(?:^|[\s'\\/])tokens\.env(?=$|[\s';|&)])`, 'im').test(cmd);
}

if (process.argv[1]?.endsWith('guarda-cofre.mjs')) {
  let e = {};
  try { e = JSON.parse(fs.readFileSync(0, 'utf8')); } catch { process.exit(0); }
  if (exibeCofre(e.tool_name, e.tool_input)) {
    console.error('Bloqueado: o cofre de segredos (~/.sobremidia-secrets) não pode ser exibido. Use os scripts que leem a chave por dentro.');
    process.exit(2);
  }
}
