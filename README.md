# Zone Table

Zone Table is a private, real-time virtual tabletop for a Mutant: Year Zero campaign. Players join a room by code on desktop or mobile. The group shares an atlas, character sheets, dice rolls, voice chat and tactical encounters. The game master controls discoveries, fog of war and the campaign journal.

[Run locally](#run-it) · [Project stack](#how-the-island-was-built) · [Next steps](#next-steps) · [Guia da mesa](#mesa-assistida-em-português) · [Roteiro do Mestre — contém segredos](docs/primeiro-arco.md)

## The Saurians of Mãe-Casco

![A stranded submarine dominates the flooded island, with a stilt village on the near bank and a camp across the marsh](docs/saurians/island.png)

The goal was to give players a choice worth discussing before their first move. Climb the exposed gangway for a commanding view, approach the ship from the north, or wade through the swamp and slip into the broken stern. The village sits above the floodwater. Mud, oxidized steel and moss dominate the palette, with small pools of lantern light marking entrances.

| Stilt houses in the flooded village | Southern gangway to the upper deck |
| --- | --- |
| ![Shaman’s hut and plank steps at the waterline](docs/saurians/swamp.png) | ![Lanterns lead up the timber gangway to the conning tower](docs/saurians/pier.png) |

### Explore the island

1. [Start the server](#run-it), open [localhost:3000](http://localhost:3000) and create a room as **Mestre**. Open **Zona → Atlas → Ilha da Mãe-Casco** in the first Zone compendium.
2. Use **WASD**, the arrow keys or touch controls to move. Rotate the 3D view with **Q / E** or the curved arrows. The island opens in 3D by default. **3D** toggles the local view without changing anyone else's camera.
3. Climb or descend one tier per step. Stop on the tower hatch to reach the command deck, or take the [breach at the stern](docs/saurians/stern.png) from the marsh. A second ladder leads from the engine room to the reactor hold. Step back onto the passage to return. Each player changes floors independently.

| Inside Mãe-Casco · −1 | Reactor hold · −2 |
| --- | --- |
| ![Command deck with control panels, a raised throne and a return ladder](docs/saurians/bridge.png) | ![Lower compartment with a reactor, sunken sump and ladder back up](docs/saurians/reactor.png) |

**Existing campaigns** keep their saved terrain. For the updated layout, review **Restaurar terreno** as Mestre before confirming. It replaces custom terrain painting and wall edits. Use a fresh room to explore without changing a campaign.

### Combat on the slopes

Only **Ilha da Mãe-Casco** and its two interior floors use the elevation rules. They apply in both 2D and 3D. A difference of one or two tiers adds one skill die for the higher attacker and costs the lower attacker one die. At three tiers or more the adjustment is two dice. Melee requires a gap of at most one tier. Raised ground and bulkheads can block shots, and attacks cannot cross floors.

![The attack panel shows Ira firing from tier 4 toward a sentry on tier 1, with two extra dice and melee unavailable](docs/saurians/combat.png)

*Staged encounter in the browser client. Ira has an 84% chance of success before defense with this rifle and dice pool. In the island's 3D view, Shift+Q and Shift+E select melee and shooting while Q and E rotate the camera.*

### How the island was built

The design started with the [existing atlas layout](scripts/world/compendium.mjs) and the two-pixels-across, one-pixel-down grid described in [Pixelblog 41](https://www.slynyrd.com/blog/2022/11/28/pixelblog-41-isometric-pixel-art). A 45° camera angle and 30° downward tilt preserve those diagonals as the view rotates in quarter turns.

| Layer | Tools and responsibilities |
| --- | --- |
| Terrain | [Godot 4.7 and GDScript](scripts/covil/bake.gd) build the three floor meshes, pixel textures and [shared height grid](public/covil-grid.js) from the 120 × 88 map. |
| Submarine | [Blender 4.3 and Python](scripts/covil/hull.py) build the hull, deck fittings, tower and torn stern at the same scale as the playable tiles. |
| Browser | [Three.js and WebGL 2](public/world3d/world.js) draw the models, swamp scenery and cutaway interiors. A [pixel shader](public/world3d/covil-print.js) handles the final image. Canvas draws movement paths and targeting information. |
| Multiplayer | Node.js, Express and Socket.IO keep the table in sync. The browser and server share [movement](sector-rules.js) and [attack calculations](public/tactics.js). The [server](conflict.js) checks the attacker's actual floor before resolving a roll. Rooms use files or MySQL. |

The exported GLBs and height grid are included. Playing requires only the Node server and a browser. To rebuild the art from the repository root with Blender and Godot installed, run the following commands. They overwrite the generated assets.

```sh
blender -b -t 2 -P scripts/covil/hull.py
godot --headless --path scripts/covil --script bake.gd
```

### Checks

| What | Where |
| --- | --- |
| Two players walk through the four village doors, both gangways, the tower hatch, the stern breach and the reactor ladder, in and out. The second arrival gets a free tile. | [test/covil-routes.test.js](test/covil-routes.test.js) |
| Uphill and downhill shots, ridges and bulkheads in the way, melee across ledges, separate floors, and unchanged dice pools outside the island. | [test/covil-combat.test.js](test/covil-combat.test.js) |
| Loading time, frame rate, roof cutaways, fog and target visibility at the four camera angles, on a desktop and an emulated phone. Needs Playwright. | `node scripts/covil-profile.cjs` |
| What the high ground is worth between two equal pairs of shooters. | `node scripts/covil/balance.mjs` |

The first two run with `npm test`.

The simulation puts a number on the bonus. On the same squares without height rules each pair wins about half the fights. With them, a pair one or two tiers up wins roughly 60–75%, and a pair on deck firing at the beach (three tiers) wins roughly 70–85%. Inexperienced characters feel it most. The simulated shooters never move, take cover or enter by the breach, so this is a starting point for tuning and not a verdict.

### Next steps

- Play a full encounter with a group. Compare how often players choose the gangways and the breach, then tune the high-ground bonus using the results. The three-tier bonus is the first candidate.
- Run `HEADED=1 PART=speed node scripts/covil-profile.cjs` on desktops with a GPU, and measure on real phones. So far it has only run with software rendering, which says nothing about real frame rates.

## Mapa 3D em avaliação

Na barra do mapa, toque em **3D**. Gire a mesa em passos de 90° com **Q** e **E** ou com as setas curvas. Use a engrenagem para escolher a qualidade. Toque em **3D** novamente para voltar ao mapa clássico. Cada jogador controla a própria câmera. [Controles, geração de modelos e testes](docs/world3d.md).

## Mesa assistida em português

Uma sala nova criada pelo navegador abre no modo Livro. Em mesas antigas, o Mestre pode entrar em **Ações** e ativar o modo Livro. Confira as opções da campanha antes de começar. A tabela alternativa de sucata, as melhorias caseiras, os artefatos livres e o El Tigre podem ser ativados separadamente.

1. Cada jogador entra com o código. Antes de iniciar a sessão, abra **Ações → Criar personagem passo a passo** ou use o botão em **Ficha**. O guia abre automaticamente para fichas novas. O rascunho fica na aba do navegador. A primeira mutação fica reservada na mesa, inclusive depois de recarregar. Os recursos só são rolados ao confirmar. Clique em **Ir para o mapa** para colocar a peça e, se for Adestrador, o cão.
2. Em **Ações → Sessão**, o Mestre inicia a partida e administra os recursos. Os dados mecânicos das fichas ficam protegidos após o início. O Mestre pode ajustar exceções. O diário permite desfazer a última ação assistida enquanto outra mudança não tiver invalidado a cópia em memória.
3. Em **Ações → Estoque**, o Mestre publica os lotes e pode adicionar o **Mercante** em mapas sem esse NPC. Na Arca, fora de combate, clique ou toque no Mercante para abrir a Feira. Fechar a janela, trocar de tela, perder o NPC de vista ou iniciar um conflito encerra o atendimento. Compras disponíveis são automáticas. Serviços, pedidos especiais e ofertas sem estoque publicado passam por aprovação. Em **Trocas**, os dois inventários são conferidos novamente ao aceitar.
4. Na **Bancada**, selecione sucata e um dispositivo. Resolva os dados, force se quiser e gaste sucessos extras. Um dispositivo de uso único precisa da façanha Durável para sobreviver ao primeiro uso. O Mestre decide se as peças, a descrição e o tempo são plausíveis.
5. O Mestre pode abrir um setor na aba Zona. Em **Testes**, o Batedor procura o caminho. A pista marca onde investigar. Em **Conflito**, selecione as peças e role iniciativa. Uma manobra normal cobre dois quadrados. Declare a defesa antes dos dados, resolva as façanhas e encerre o turno. O Mestre pode assumir uma decisão pendente.
6. Voltem à Arca para negociar, trabalhar nos projetos, recuperar traumas e avaliar as perguntas de experiência. O relógio coletivo avança por decisão do Mestre. A virada do dia consome provisões.

O painel inferior esquerdo acompanha trauma e recuperação, dados de Lutar e Atirar antes dos ajustes de distância, proteção, balas e PM. Ação, manobra, mira e cobertura acompanham o turno. No celular, esses dados também aparecem em Conflito. O painel lateral no desktop mantém o mapa à vista. No celular, toque em **Ações** ou numa peça e deslize a lista de abas. Feche o painel para mover no mapa.

### Visão e noite

Em **Mesa → Mapa**, o mestre pode ligar as duas opções separadamente. Ambas começam desligadas e ficam salvas na sala.

- **Iluminação dinâmica** limita cada jogador ao campo de visão da própria peça. O raio inicial é de 5 casas, ajustável de 1 a 30. Coloque a peça para começar a enxergar. Paredes e cercas dos setores bloqueiam a visão. Um mapa livre com imagem usa apenas a distância. O cão não amplia o alcance. O mestre continua vendo o mapa inteiro. Ao desligar, a névoa anterior volta sem registrar o percurso feito nesse modo.
- **Noite na Arca** ilumina o acampamento com tochas, fogueiras, tendas e refletores. As luzes não ampliam o raio de visão e não afetam o subsolo. O brilho fica estático quando o dispositivo pede menos movimento.

### Arca do Povo

Em **Ações → Início → Abrir Arca do Povo**, o Mestre cria ou reabre a Arca de 128 × 96 casas. Em **Ações → Arca → Mapa do assentamento**, localize um morador ou um projeto. Toque na peça para interagir. As 19 áreas reservam espaço para os projetos e seus benefícios continuam dependendo da conclusão das obras.

Em **Ações → Arca → Arena do Povo**, o Mestre pode anunciar um pronunciamento, assembleia, festival ou torneio. O aviso aparece para a mesa e fica no diário. **Ver arena** centraliza a câmera sem mover os personagens. O Mestre conduz a atividade e encerra o evento pelo mesmo menu. Mudar de setor também encerra o aviso.

A superfície usa trilhas de terra, abrigos de lona e bancas de feira. Aproxime uma peça de jogador das placas para descobrir histórias no registro da mesa. Cada campanha tem uma só Arca do atlas: abri-la de novo retoma a mesma, com tudo o que mudou.

O Mestre confirma a maioria da Assembleia para a Expedição à Zona. Definam juntos o setor a partir da distância sorteada. Com jogadores, o Mestre confirma o retorno com os espólios. Sem jogadores, role o retorno a partir da sessão seguinte. Na defesa, o Mestre controla as duas forças, aplica a decisão do grupo de forçar os dados e seleciona os projetos perdidos.

Aproxime a peça de um jogador da passagem indicada ao Mestre para revelar o acesso. O Mestre muda o andar de todo o grupo pela barra do mapa. O subsolo começa com névoa.

No canto inferior esquerdo, acompanhe os atributos atuais e máximos, os dados de Lutar e Atirar, proteção, balas e PM. Modificadores circunstanciais entram na resolução do teste. Em combate, o painel também mostra ação, manobra e condições.

### Atlas da Zona

A Zona tem 19 locais desenhados à mão: 13 ambientes e os 5 setores especiais do livro, além da Arca. Cada um tem a sua planta, 8 marcos com nome, andares permanentes debaixo de prédios e um achado escrito em cada marco. O terreno não é sorteado: o mesmo local é igual em todas as campanhas.

- **Abrir um local.** Em **Zona → Atlas**, o Mestre busca pelo nome de um local ou marco e filtra por ambientes, especiais ou "aqui". Cada cartão diz se o local está na mesa, já foi visitado nesta campanha (reabrir) ou é novo. Abrir de novo retoma o mesmo local, com espólios, névoa e descobertas.
- **Minimapa.** Mostra a planta do local; um clique leva a câmera até lá. Só o Mestre vê.
- **Andares.** A barra de andares mostra as miniaturas de cada nível. Ao trocar de andar, o grupo chega ao lado da escada, cada peça numa casa livre, e volta pela mesma escada.
- **Achados.** Uma peça de jogador perto de um marco revela o achado no registro, uma vez por campanha. A lista de achados do Mestre mostra o tipo, se está visível aos jogadores e em que andar está.
- **Restaurar terreno.** Desfaz paredes quebradas e pintura do Mestre. Antes, a mesa mostra o que vai mudar em cada andar. Espólios, névoa, PNJs e descobertas ficam.
- **Objetos.** Móveis, máquinas e veículos que bloqueiam ocupam no mapa exatamente as casas que bloqueiam. Os grandes (ônibus, caminhões, torres d'água, bancas) ocupam várias casas.

**Salvamento e atualização.** Cada campanha guarda a sua cópia de cada local aberto. Quando os mapas do atlas mudam (versão 5 agora), um local já aberto mantém o que estava salvo até o Mestre restaurar o terreno. O nome antigo do evento, `sector:generate`, continua aceito.

**Para quem mexe no código.** Os mapas são JSON em `maps/`, montados por `node scripts/build-world.mjs` a partir de `scripts/world/` (plantas em `layouts.mjs`, porões em `basements.mjs`, textos em `stories.mjs`, objetos grandes em `large.mjs`). Os desenhos e o registro dos objetos ficam em `public/world-art.js`. `node scripts/review-world.mjs` gera as folhas de revisão em `review/`; `node scripts/browser-review.cjs [local]` abre a mesa num navegador como Mestre e como celular. O andamento do plano está em `docs/handcrafted-world-progress.md`.

### Limites da automação

O livro continua sendo a referência para efeitos narrativos, condições especiais, duração de serviços, ferimentos letais, talentos situacionais e poderes sem efeito numérico programado. O Mestre arbitra esses casos. Os atalhos de dados livres e o controle de iniciativa manual continuam disponíveis fora da resolução assistida. Os modelos de personagens e PNJs são sugestões. O painel novo está em português.

Execute `npm test` com Node 20 ou superior após `npm ci`. Os testes de integração iniciam servidores locais com dados temporários. O PDF do grupo não faz parte deste repositório.

## What's in it

- **Rooms by code.** The GM starts a game and shares a 5-letter code or invite link. No accounts; each browser remembers its seat.
- **Shared map.** Grid map with an uploaded background image, tokens, fog of war (GM paints it), pings (double-click or the ◎ tool), pan and pinch-zoom.
- **Dice pools.** Base (yellow), skill (green, red when negative) and gear (black) dice. Sixes are successes. Any roll can be pushed once; after a push, 1s on base dice damage the attribute and grant mutation points (applied to the sheet automatically), 1s on gear dice lower the gear bonus. Secret rolls are seen only by the roller and the GM. D6 and D66 buttons for tables.
- **Character sheets.** Attributes with damage, skills (🎲 loads the pool), role skill, mutation/rot/XP points, conditions, mutations, talents, gear, relationships, notes. Players edit their own; the GM edits all; everyone can read the party's sheets.
- **GM tools.** Hidden tokens, fog, map settings, handouts (show an image to every player), remove players, clear the log.

All game text and art in this app is original. The rulebook is not included.

- **Zone tab.** Current phase (shown to everyone), sector name and Rot level, "Take a Rot point" (rolls one die per Rot point, 1s become Strength damage), GM threat roll (1s = threat, 6s = artifacts, night +3), initiative tracker (D6 each, highest first), Ark development levels and projects.
- **GM tab.** Upload the rulebook PDF you own: it is stored only on the server's data folder, served only to the GM, never to players and never in this repo. Full-text search (accent-insensitive, and it repairs PDFs with scrambled font encoding), bookmarks, and a session guide whose steps open the matching page (default page numbers are for the Brazilian edition).
- **Login.** One shared login for the table, configured by environment variables.
- **Items tab.** Inventory with load (twice Strength), grub, water, bullets and booze counters. Weapons and gear roll their own gear dice, and a pushed roll wears the item's bonus down. Armor rolls, consumables that heal, giving items to other players, and giving artifacts to the Ark (adds their development bonus).
- **Zone finds (GM).** Roll a random artifact (D666, from the book's table) or a piece of scrap (D66, our own table), reroll, pick one yourself, or switch entries off so they never come up. The player opens a shaking crate to see what they got. Artifacts the Ark doesn't understand yet stay a mystery until someone rolls Comprehend.
- **Gearhead's workbench.** Jury-rig scrap weapons, armor and gadgets from scrap (Wits + Jury-rig, can be pushed). Gadgets last one use unless you score an extra success; extra successes make the item better. Repair and upgrade items the same way.
- **Soundboard (GM).** Upload short sounds and play them for the whole table with one tap; loops for ambience.
- **Tokens.** Original icons for the eight roles, Zone threats, NPCs, phenomena and markers, or upload a picture.
- **Português e inglês.** Brazilian Portuguese by default, English with one tap.

## Run it

Use Node.js 20 or newer. Run `npm test` separately to check the project.

```bash
npm ci
npm start          # http://localhost:3000
```

Game state is saved to `data/rooms.json` and the GM's PDF to `data/books/` (set `DATA_DIR` to move them). `PORT` sets the port.

### MySQL (optional)

Set `DB_HOST`, `DB_PORT` (default 3306), `DB_USER`, `DB_PASS` and `DB_NAME` to keep rooms and sounds in MySQL instead of files. The tables `zt_rooms` and `zt_blobs` are created on start, and an existing `rooms.json` is moved in the first time. The rulebook PDF always stays on disk.

### Login

Set these environment variables on the server (without `APP_USER` the login is off, which is handy locally):

```bash
APP_USER=gsena
APP_PASS_HASH=$(npm run -s hash-password -- 'the password')
SESSION_SECRET=$(openssl rand -hex 32)
```

Only the hash is stored, never the password itself.

### Admin area

`/admin.html` lists every game on the server (code, who opened it, players, last use, space taken by data, sounds and the uploaded book). From there you can delete a game, which sends its players back to the start screen, and block new games from being opened. It has its own password, separate from the shared site login:

```bash
ADMIN_PASS_HASH=$(npm run -s hash-password -- 'the admin password')
```

Without `ADMIN_PASS_HASH` the admin area stays closed (locally, with the site login off, it is open).

## Novidades da versão

A janela de entrada mostra as notas uma vez por versão em cada navegador. **Novidades da versão** permite rever o resumo. Edite a lista `notes` em `release.js` para explicar mudanças aos jogadores. Se as notas permanecerem iguais, quem já visitou vê as áreas alteradas desde a última versão reconhecida.

O servidor cria a versão ao iniciar, usando o conteúdo dos arquivos do jogo e o identificador do deploy. Defina `DEPLOY_ID` com um valor único por publicação para distinguir inclusive republicações do mesmo código. Docker aceita a variável em execução ou como argumento de build. Render e Railway também podem fornecer seus próprios IDs de deploy. Sem um identificador, só mudanças nos arquivos monitorados geram uma versão nova. Dados das partidas ficam fora do cálculo.
