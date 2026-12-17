# Campanha: mapa da Zona, trilha do Éden, relógios e ameaças

O botão **🧭** (barra da esquerda) abre o painel da campanha. Código: `trail.js` (servidor) e `public/trail-ui.js`.

## Mapa da Zona (todos)

- Grade de 11 × 9 setores com a Arca no centro, no espírito do Registro da Zona do livro (coordenadas, terreno, Podridão, ameaça, notas).
- Cada lugar do atlas e do Compêndio fica num setor. O Mestre muda o lugar, a Podridão, o que os jogadores veem e uma nota de cada setor.
- Os jogadores só veem o que exploraram (◆) e os rumores que ouviram (?). Chegar a um lugar marca o setor como explorado e mostra os lugares para onde os rumores dele apontam.
- A Podridão do setor passa a valer para o relógio do dia quando o grupo chega.
- **Levar o grupo para lá** abre o local do atlas.

## Éden (Mestre)

Os quatro artefatos do livro (Toca-fitas, Câmera, Cartão e Diário): onde estão, quem tem e se o grupo já ouviu falar ou pegou. Com o Toca-fitas, os cinco centros de comando (Alpha a Echo) aparecem no mapa dos jogadores; com a Câmera, o Delta é marcado como Éden.

## Relógios e finais (Mestre)

- Lugares com prazo (Puros, lua cheia dos piratas, míssil, casco do Castelo, prisioneiros dos Helldrivers, Horta Velha, Presidente) começam a contar na primeira visita e andam um passo por dia.
- Cada lugar tem finais que mudam a Arca: dados de DEV (rolados como no resto da mesa) e população. Os valores são regra da mesa, exceto o Éden (+2D6 em Tecnologia e Cultura, do livro).

## Ameaças e eventos (Mestre)

- Uma Ameaça contra a Arca por sessão: sortear (sem repetir até acabar a lista), escolher, piorar, encerrar.
- Eventos D66 na Arca e na Zona com os nomes do livro e sugestões da mesa.

Teste: `node --test test/trail.test.js`. Revisão no navegador: `node scripts/trail-review.cjs [pasta]`.
