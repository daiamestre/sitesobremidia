import { describe, it, expect } from 'vitest';
// @ts-expect-error script .mjs sem tipos
import { acharSegredos, arquivoProibido, examinar } from '../../../scripts/ops/barrar-segredos.mjs';
// @ts-expect-error script .mjs sem tipos
import { exibeCofre } from '../../../scripts/ops/guarda-cofre.mjs';

// Chaves FALSAS montadas em pedaços, para este arquivo não carregar nenhuma chave inteira.
const j = (...p: string[]) => p.join('');
const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (role: string) => j(b64({ alg: 'HS256' }), '.', b64({ role, iss: 'supabase' }), '.', 'assinaturaFalsa123456');

describe('Nenhuma chave vai para o GitHub', () => {
  it('barra os tipos de chave conhecidos', () => {
    const casos = [
      j('sb', 'p_', 'a'.repeat(40)),
      j('sk', '-ant-', 'Abc123'.repeat(5)),
      j('gh', 'p_', 'A1'.repeat(20)),
      j('AK', 'IA', 'ABCDEFGHIJKLMNOP'),
      j('-----BEGIN ', 'PRIVATE KEY-----'),
      j('const SENHA = "', 'Xk9pQ2mZ7vL4', '"'),
      jwt('service_role'),
    ];
    for (const c of casos) expect(acharSegredos(c).length, c.slice(0, 6)).toBeGreaterThan(0);
  });

  it('deixa passar o que é público ou exemplo', () => {
    for (const c of [jwt('anon'), 'const TOKEN = process.env.X', 'API_KEY="sua-chave-aqui"', "url = 'https://x.com/oauth/v2/token'"]) {
      expect(acharSegredos(c)).toEqual([]);
    }
  });

  it('barra o valor real do cofre e nunca devolve o valor', () => {
    const r = acharSegredos('fetch(x, { key: "valorDoCofre999" })', [['MINHA_CHAVE', 'valorDoCofre999']]);
    expect(r).toEqual([{ linha: 1, tipo: 'valor real de MINHA_CHAVE (cofre)' }]);
    expect(JSON.stringify(r)).not.toContain('valorDoCofre999');
  });

  it('barra arquivos de chave, menos o .env.example', () => {
    for (const a of ['.env', 'x/.env.local', 'tokens.env', 'a/b.pem', 'release.keystore', 'credentials.json']) expect(arquivoProibido(a), a).toBe(true);
    for (const a of ['.env.example', 'src/env.ts', 'docs/x.md']) expect(arquivoProibido(a), a).toBe(false);
  });

  it('olha só as linhas adicionadas do diff', () => {
    const diff = ['+++ b/src/a.ts', '@@ -1,0 +5,2 @@', '+ok', j('+const k = "', 'sb', 'p_', 'f'.repeat(40), '"'), '+++ b/src/b.ts', '@@ -3 +3 @@', j('-sb', 'p_', 'f'.repeat(40))].join('\n');
    expect(examinar(['src/a.ts', 'src/b.ts'], diff, [])).toEqual(['src/a.ts:6: token Supabase (sbp_)']);
  });
});

describe('Claude não exibe o cofre', () => {
  it('barra exibir, deixa os scripts usarem', () => {
    expect(exibeCofre('Bash', { command: 'cat ~/.sobremidia-secrets/tokens.env' })).toBe(true);
    expect(exibeCofre('PowerShell', { command: 'Get-Content $HOME\\.sobremidia-secrets\\tokens.env' })).toBe(true);
    expect(exibeCofre('Read', { file_path: 'C:/Users/x/.sobremidia-secrets/tokens.env' })).toBe(true);
    expect(exibeCofre('Bash', { command: 'printenv' })).toBe(true);
    expect(exibeCofre('Bash', { command: 'node scripts/ops/sql.mjs "select 1"' })).toBe(false);
    expect(exibeCofre('Read', { file_path: 'src/App.tsx' })).toBe(false);
    expect(exibeCofre('Bash', { command: 'cd x && cat tokens.env' })).toBe(true);
    // só citar o nome numa busca nos documentos não é exibir o cofre
    expect(exibeCofre('Bash', { command: 'grep -n "segredo\\|tokens.env" docs/REGRAS_COMPLETAS.md' })).toBe(false);
  });
});
