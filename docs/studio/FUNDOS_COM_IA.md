# Fundos com IA grátis (padrão fixo, dono 28/12/2026)

Vale para **toda** criação de fundo de vídeo e palco. Ferramenta: `node scripts/studio/criar-fundo-ia.mjs` (`--lista` mostra as receitas prontas).

## A receita
1. **Ficha da referência antes de criar.** Olhar a imagem e listar cada objeto: nome, quantos, lado, altura na tela (%), tamanho (% da largura), material, cor e luz. Nada da lista pode faltar.
2. **Escrever a cena em inglês, só com texto**, nesta ordem: parede (cor viva + material real) → cantos de cima → laterais → chão ou pódio → cantos de baixo → partículas e desfoque. O acabamento ultra realista e as proibições entram sozinhos.
3. **Gerar 2 sementes, olhar e conferir objeto por objeto com a ficha.** Faltou algo ou saiu no lugar errado: corrigir o texto e refazer antes de mandar.
4. **O dono aprova cada fundo.** Só depois entra no sistema.

## O que aprendemos
- Não usar desenho-guia: a imagem perde o realismo (versão descartada).
- Dizer quantidade, lado, altura e tamanho de cada peça. "Cortado pela borda" ajuda nos cantos.
- Fita de aviso cresce e invade o meio: pedir quase na horizontal e só numa faixa estreita da borda.
- Nome sem dúvida: "gold metal star", não só "star".

## Limites
- IA só para o **fundo**. Produto, título, logo e preço entram por cima, do catálogo do sistema.
- Nunca arcos nem arcos de neon. Nunca texto, logo, mascote, produto ou pessoa no fundo.
- Imagem de outra empresa serve de estudo (tema, composição, cores, tipos de objeto). Não entra na IA e não se copia marca nem mascote. Imagem do próprio dono pode ser recriada fiel.
- Encarte usa o fundo que o dono manda. Fundo de TV 16:9 também vem do dono; não esticar o fundo em pé.
- Custo zero: a cota diária (10.000 neurons) dá perto de 48 imagens de 1088×1920 (208 neurons cada) se nada mais usar. A cota é a mesma dos recursos de IA do sistema que usam a Cloudflare e renova às 21h de Brasília. Não gastar tudo em teste.
