/**
 * F-306 (pedido do dono, 12/11/2026): ASSISTENTE passo a passo (fácil, no celular) entre a escolha do modelo e a tela de
 * edição que já existe (que não muda). Palco: Produtos → Sua loja (nome, logo, tela) → Locução (opcional) → Revisar →
 * "Criar meu vídeo" → edição de sempre, com "Visualizar vídeo e salvar". Encarte: Produtos → Sua loja → "Criar meu encarte".
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';

const palco = fs.readFileSync('src/components/studio/PalcoDeOfertas.tsx', 'utf8');
const encartes = fs.readFileSync('src/components/studio/PastaDeEncartes.tsx', 'utf8');
const assistente = fs.readFileSync('src/components/studio/AssistenteDeCriacao.tsx', 'utf8');

describe('F-306: assistente de criação', () => {
  it('escolher o modelo abre o assistente na etapa 1 (palco e encarte)', () => {
    expect(palco).toContain("p.set('assistente', '1'); p.set('passo', '1');");
    expect(encartes).toContain("p.set('assistente', '1'); p.set('passo', '1');");
  });
  it('palco: 3 etapas, locução opcional, e no fim a edição de sempre', () => {
    // F-353 (dono): F-499: 1) modelo, logo, empresa e fundo · 2) produtos · 3) locutor e música (sem etapa de edição do vídeo)
    const ordem = ["id: 'visual'", "id: 'produtos'", "id: 'locucao'"].map((id) => palco.indexOf(id));
    expect(ordem.every((i) => i > 0)).toBe(true);
    expect([...ordem].sort((a, b) => a - b)).toEqual(ordem);
    expect(palco).toContain('textoConcluir="Criar meu vídeo"');
    expect(palco).toContain('<PainelDeLocucao segmento={segmento} produtos={produtosDaLocucao} aoMudar={setLocucao} automatica />');
    expect(fs.readFileSync('src/components/studio/PainelDeLocucao.tsx', 'utf8')).toContain('data-testid="locucao-criar-automatica"');
    // no fim, a prévia toca sozinha embaixo da linha do tempo
    // P-34: no fim, o vídeo é ENTREGUE pronto (o MP4 se monta sozinho, com Baixar/Salvar/Publicar)
    expect(palco).toContain('setPedidoDeVideo((n) => n + 1)');
    expect(palco).toContain('data-testid="palco-previa-grande"');
    expect(fs.readFileSync('src/pages/studioai/VideoEditorPage.tsx', 'utf8')).toContain('data-testid="video-play-centro"');
  });
  it('encarte: produtos → sua loja → criar (abre o editor de sempre)', () => {
    expect(encartes).toContain('textoConcluir="Criar meu encarte"');
    expect(encartes).toContain('navegar(enderecoDoEditorDoEncarte(o, s.produtos, s.quantos, ');
  });
  it('etapa obrigatória trava o Avançar; voltar não perde nada; a etapa fica no endereço', () => {
    expect(assistente).toContain('disabled={!e.pronta}');
    expect(assistente).toContain("onClick={() => irPara(i)}");
    expect(palco).toContain("p.set('passo', String(n))");
  });
  it('na edição: "Visualizar vídeo e salvar" monta o vídeo e mostra Salvar/Publicar/Baixar', () => {
    expect(palco).toContain('data-testid="palco-visualizar-salvar"');
    expect(palco).toContain('exportarAgora: pedidoDeVideo');
    expect(fs.readFileSync('src/pages/studioai/VideoEditorPage.tsx', 'utf8')).toContain('if (n > ultimoPedido.current) { ultimoPedido.current = n; exportar(); }');
  });
  it('F-309: lista com promoção e preço normal entra sem aviso pedindo promoção; avisos nunca cobrem o Avançar', () => {
    const lista = fs.readFileSync('src/components/studio/ProdutosComFotos.tsx', 'utf8');
    expect(lista).not.toContain('Ligue "Promoção"');
    expect(lista).not.toMatch(/precoDe == null\)\) toast/);
    expect(assistente).toContain("document.body.classList.add('com-barra-fixa')");
    // a barra vai direto no <body>: fica no rodapé da TELA (a animação da página não a empurra para o fim do conteúdo)
    expect(assistente).toContain('{createPortal(<div className="fixed inset-x-0 bottom-0');
    expect(fs.readFileSync('src/index.css', 'utf8')).toContain('body.com-barra-fixa [data-sonner-toaster][data-y-position="bottom"]');
  });
  it('F-307: "Editar direto" pula o passo a passo e vai para a edição de sempre (palco e encarte)', () => {
    const galeria = fs.readFileSync('src/components/studio/GaleriaDeModelos.tsx', 'utf8');
    expect(galeria).toContain('data-testid="modelo-editar-direto"');
    expect(galeria).toContain('Editar direto');
    expect(galeria).toContain("aoEditarDireto ? 'Criar vídeo passo a passo' : 'Editar este modelo'");
    expect(palco).toContain('aoEditarDireto={editarDireto}');
    expect(palco).toContain('const editarDireto = (id: string) => passar(id, false);'); expect(palco).toContain("else { p.delete('assistente'); p.delete('passo'); }");
    expect(encartes).toMatch(/aoEditarDireto=\{\(id\) => passar\(\(\) => \{.*abrirEditor\(o\)/);
  });
});
