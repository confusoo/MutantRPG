# Arca do Povo — arte alinhada ao grid

Snapshot do blob 4ddfe7018373fc4357692ee7cae8a2d4b234d4a7 de maps/arca.json no commit 980eb38570fcaa9cfcb5a74d4b896cde7cf7ee66. O desenho usa uma amostra de texturas raster extraídas dos conceitos anteriores, com sprites redesenhados por código. Não reproduz a arte conceitual pixel a pixel. A superfície e Nova Sect conservam a geometria, as portas e os dois andares reais. Não altera o mapa original nem o renderizador principal.

## Arquivos
- public/ark-grid-art/surface.svg e nova-sect.svg: 4224 × 3456, 24 pixels/célula, grupos terrain/objects/lighting, símbolos reutilizados.
- data.json: tiles originais, colisão efetiva e opacidade, portas, coordenadas e estatísticas.
- index.html: revisão local do Mestre, com caminhada, debug de colisões, zoom e ocultação parcial de objetos altos.
- scripts/generate-ark-grid-art.mjs: gerador reproduzível; usa os módulos reais camp.js, ark-scene.js e sector-rules.js.

## Verificação do snapshot
- surface.svg: 25344 células, 20068 livres, 20066 alcançáveis a partir da posição inicial. 291 detalhes cadastrados; 14/14 portas transitáveis e alcançáveis.
- nova-sect.svg: 25344 células, 1550 livres, 1550 alcançáveis a partir da posição inicial. 33 detalhes cadastrados; 0/0 portas transitáveis e alcançáveis.

## Abrir localmente
```sh
git switch art/ark-grid-aligned
npm install
node scripts/generate-ark-grid-art.mjs
npm start
```
Abra http://localhost:3000/ark-grid-art/ . O protótipo é de revisão do Mestre; contém informação secreta e não deve ser publicado como recurso de jogador em produção. A passagem na superfície (43,19) começa escondida sob um móvel; na Arca a transição de andar é coletiva e comandada pelo Mestre. O protótipo simula essa autorização, mas não conecta ao multiplayer. Ainda faltam revisão visual no navegador, animações ambientais, integração no renderizador principal e revisão manual das silhuetas dos sprites.
