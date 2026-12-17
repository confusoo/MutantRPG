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

## Viagem entre lugares (journey.js)
No mapa da Zona (🧭) toque num lugar conhecido e em **🛣 Viajar**. O painel mostra o custo antes de partir:
- **Veículo**: combustível do veículo, 1 dose por trecho (mobilete 0,5); bicicleta e outros de pedal custam 1 comida por pessoa por trecho. Barcos não viajam por terra.
- **A pé**: 10 vezes mais, 5 comida + 5 água por pessoa por trecho (`FOOT_X`).
- Lugares: mobilete leva 2, automóvel 4. Um trecho = um setor do mapa da Zona.
O grupo cai numa estrada curta (cresce com os trechos). Quem dirige leva o veículo até o fim; ao chegar nas últimas casas todos aparecem no destino. O mestre tem os botões Chegar e Voltar (a faixa no topo do mapa) e pode partir sem custo.

### Nota do Mestre: aprovar e recuperar viagens
- **Pedidos**: quando um jogador toca em *Solicitar viagem*, aparece um cartão no topo do mapa para o Mestre com destino, quem vai, quem está offline e o custo. *Aprovar* ou *Recusar*. O jogador vê só o próprio custo e pode *Retirar pedido*. Pedir de novo o mesmo destino não duplica. O pedido some se o grupo mudar de mapa ou começar um combate.
- **Aprovação segura**: o Mestre aprova o que viu. Se mudaram assentos, combustível, comida ou o motorista, a aprovação é recusada, o cartão mostra a diferença (+/−) e é só aprovar de novo. Dois Mestres clicando juntos cobram uma vez só.
- **Partir sem custo** dispensa apenas o pagamento. Veículo quebrado, sem motorista ou personagem duplicado continuam impedindo a viagem.
- **Ao chegar ou voltar**, o que ficou na estrada (veículo que não seguiu, objetos soltos) é guardado no ponto de partida, com combustível e estado intactos, e o registro avisa. Se o destino não abrir, o grupo continua na estrada: tente *Chegar* de novo ou *Voltar*.
- Enquanto o grupo está na estrada, trocar de mapa ou apagar a estrada/origem fica bloqueado.
