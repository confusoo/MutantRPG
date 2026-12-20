# Arca do Povo · segunda revisão visual

A superfície da Arca combina luz fria, pontos de luz quente nas bancas, solo úmido e vegetação entre as sucatas. As cinco imagens fornecidas serviram de referência para a paleta e o contraste. O atlas original em `public/assets3d/ark-surfaces.webp` reúne capim, asfalto, metal oxidado e madeira envelhecida. Ele carrega junto aos modelos da Arca. A qualidade baixa conserva o terreno texturizado e dispensa o relevo.

Os ônibus e carros têm carrocerias modeladas por seções. As lonas cedem entre os apoios, e os muros de madeira usam travessas, estacas e chapas sobrepostas. As peças de cenário respeitam o traçado existente. As mercadorias continuam decorativas e não alteram estoques.

## Movimento e verificação

A direção do movimento orienta as miniaturas. O ciclo acompanha a distância percorrida, inclusive na diagonal e no arraste. O modo de movimento reduzido mantém a passada durante o deslocamento e desativa o balanço lateral e a respiração.

- `WALK_CHECK=1 node scripts/world3d-review.cjs` verifica as posições relativas das botas, a flexão do joelho e o retorno ao repouso no esqueleto 3D. A sequência também testa seleção, câmera, arraste e qualidade baixa.
- `ARK_REVIEW=1 node scripts/world3d-review.cjs` captura os quatro enquadramentos da Arca em `review/`.
## Capturas do jogo

Em cada par, a imagem da esquerda mostra a versão anterior e a da direita mostra a revisão.

### Garagem
![Garagem antes e depois](ark/yard.jpg)

### Mercado do Rio
![Bancas antes e depois](ark/market.jpg)

### Moradias
![Telhados antes e depois](ark/homes.jpg)

### Miniaturas de teste junto à caixa d'água
![Seis miniaturas com bases contornadas](ark/tokens.jpg)
