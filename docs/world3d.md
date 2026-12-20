# Mesa 3D

No mapa, use **3D** para alternar a visualização local. Use **Q** e **E** ou as setas curvas para girar 90°. Arraste o chão para mover a câmera, use a roda ou a pinça para aproximar e clique no centro da casa ou na miniatura para selecionar. O botão de enquadrar mostra o mapa inteiro na superfície e as salas escavadas no subsolo. A orientação e o modo ficam neste navegador. O mestre e os jogadores escolhem vistas independentes.

WASD, as setas do teclado e o controle de toque seguem a orientação da tela. A pé, fora de combate, há oito direções. Veículos e combate usam as quatro direções da grade. O mestre pode usar **⌂** para retirar os telhados e os andares de cima sem trocar o andar ativo. Uma miniatura que entra no prédio também abre o telhado automaticamente.

A versão 3D está em avaliação. A mesa inicia em 2D até este navegador escolher 3D. A opção 2D continua disponível em qualquer sala. Em caso de falha do WebGL 2, o jogo restaura o mapa em 2D. Mapas livres usam a imagem do mestre no chão. Retratos pessoais continuam nas fichas.

### Exploração e deslocamento

A grade fica oculta durante a exploração em 3D. Ela aparece de leve ao arrastar uma peça ou durante o combate. A distância continua sendo calculada em casas. Os carros e ônibus do acampamento bloqueiam a passagem, e os veículos estacionados entram no cálculo do caminho a pé. O mestre conserva as permissões de edição.

Quando a personagem chega a uma escada ou escotilha no novo piso, a miniatura sobe ou desce durante cerca de um segundo. Um novo movimento interrompe a animação. Com a preferência de movimento reduzido, aparece apenas a transição de tela. Na Arca, o mestre continua controlando o andar do grupo.

## Implementation checkpoint

- Keep the server, movement and visibility rules authoritative. No new fields in room saves. The only server additions serve locally installed Three.js modules.
- MapView owns the pointer lifecycle, map tools, user state and the overlay. The 3D mode uses its own WebGL canvas and projects the original HUD into the camera plane. The unrotated camera offset represents a world-space focus, including during battle framing.
- The world uses X and Z for grid coordinates. One cell is one unit. The active floor is at Y = 0. Camera projection and its inverse are in public/world3d/projection.js.
- The visual definitions are in public/world3d/registry.js, models.js, compendium.js and land.js. The global and local matrices in batch.js place repeated parts on the grid. The map uses the original sector volumes and footprints. Terrain stays cached across visibility changes. Full-sight filtering and the vision texture keep partial and unexplored cells from exposing 3D content.
- The GLBs in public/assets3d are original Blender builds. Rigged survivors use shared bone names. The client animates relative bone rotations using actual step timing and combat events. Independent NPCs and threats also use procedural mesh families. All built-in token IDs have visual coverage. Many share a body or prop design.

## Build and checks

Run from the repository root with Node 20 or newer. The browser review requires Playwright and a Chromium installation. Set CHROMIUM to override /usr/bin/chromium. It starts a temporary server on port 4143 or REVIEW_PORT.

```sh
npm ci
npm test
node scripts/assets3d/inventory.mjs > /tmp/asset-report.json
node scripts/world3d-review.cjs
SEATS_3D=1 INPUT_3D=1 node scripts/world3d-review.cjs
ATLAS_3D=1 node scripts/world3d-review.cjs
```

The atlas check renders four views of every installed floor with local GM fixtures and saves an overview per floor under review/zone3d. The seat check joins a phone and GM to one temporary room, then uses a controlled sight fixture on the phone. The checks do not certify GPU speed or individual asset quality.

Regenerate the authored assets with Blender 4.3 or compatible. These commands overwrite the generated models.

```sh
blender -b -t 2 -P scripts/assets3d/landmarks.py
blender -b -t 2 -P scripts/assets3d/miniatures.py
node scripts/assets3d/optimize.mjs
```

## Rendering and scale

- The floor texture comes from the same tile string used for movement. Procedural terrain, instanced scenery and miniature models share one WebGL depth buffer. The Canvas overlay handles gameplay indicators, labels, fog feedback and effects.
- A cell is one world unit. A standing survivor is approximately 1.2 units tall. The ground storey is 1.56 units. The next five storeys add 1.31 units each. Higher storeys add 0.13 units each to keep towers within view. Changing the active floor keeps its own playable grid at full scale.
- The prop fitter measures mesh vertices for each variant and aligns transport to the longer reserved dimension. Camp landmarks use their loaded geometry bounds. Interaction boxes use grid footprints and model heights. Automatic roof removal includes upper façades. Open yards and breached walls preserve the underlying tile layout.
- Dense forest uses distant silhouettes for all trees. Detailed 16 × 16 chunks are built on demand and retained until the land layer changes. The scene uses different light palettes for wetlands, forests, industrial ruins, dust, underground and night. Animated emitters use the authored floor and sight mask.

## Acceptance and release

The desktop and touch checks use Chromium with SwiftShader. Touch events come from Chromium device emulation. The movement fixture records attempted steps on an open floor. Server tests separately exercise collision, ownership, vehicles and multiplayer. Use real phones and desktop GPUs to measure loading, memory and frame pacing before enabling 3D by default. A rendered view and a valid transform cannot certify artistic quality or every line of sight. Review the saved sheets at normal playing zoom before changing the default.

## Additional checks

- `node scripts/assets3d/validate.mjs` assembles every template floor and checks instance matrices, colors, bounds and interaction IDs without rasterization. It explicitly builds all detailed forest chunks.
- `GALLERY_3D=1 node scripts/world3d-review.cjs` saves four-angle sheets of the prop, character and vehicle families. Use the atlas run to inspect actual footprints, decorative layers and unique models in context.
- `ATLAS_ONLY=1 node scripts/world3d-review.cjs` skips the other browser fixtures. It checks new frames, camera angles, WebGL errors and GM roof removal and restoration. The output folder defaults to `review/zone3d`. Set `ATLAS_OUT` to separate runs. The local `stats.json` records draw calls and triangles for each view, cumulative frame timestamps in milliseconds since the floor switch, roof counts and renderer resource counts. Timings include software rendering and test overhead.
- `ATLAS_FILTER` accepts a regular expression for the atlas file names when running with `ATLAS_3D=1`.
- The detail menu uses the gear beside the turn controls. Automatic chooses the low preset on narrow screens. The four manual presets change pixel ratio limits, lighting and shadows. A detail change recreates local GPU resources, preserving the camera and current game state.

## NPC art and animation pass

The registry maps 39 survivor and NPC identities to separate compressed Blender models. Each uses the same 11-joint skeleton. The earlier stand-ins for 15 NPC roles have been replaced with role-specific headgear, clothing and equipment. At close zoom, ambient residents also use these meshes when available. Small or distant figures and characters whose models are still loading use the lightweight procedural geometry.

Conversation gestures follow the current dialogue state. Block, hit and dodge reactions use the contact timing in the combat effects. The reduced motion preference suppresses the bone animation. Neither movement nor combat rules depend on rendering.

- Run `node test/miniatures.test.js` to decode each file and check for duplicate vertex positions, missing skin weights or missing pose joints.
- Run `RIGS_3D=1 node scripts/world3d-review.cjs` to load each model in Chromium, capture four views in `review/zone3d/rigs-*.png` and exercise combat reactions with motion on and off.
- Set `ONLY_NPCS=1` on the Blender miniatures command to regenerate the NPCs and campaign cast. Run the optimizer afterwards.

## Physical surfaces

Medium, high and ultra use a local 2 MiB texture array. Its eight seamless layers cover dirt, grass, split clay, concrete, sawn timber, oxidized steel, water and weave. Run `python3 scripts/assets3d/surfaces.py` with NumPy and SciPy to regenerate the packed slopes, roughness and albedo variation. The tile index map uses one byte per square. Custom map images retain their own artwork. Low detail skips the download and uses the procedural grain.

## Atlas review record

The installed atlas contains 24 maps, 65 floors and 219 building records. The geometry audit verified all 315 interaction targets for uniqueness, positive volume, camera fit and alignment with their footprint or Ark anchor. The Chromium low-detail atlas run checked 260 views and toggled 200 roof groups. Open locations and building records do not necessarily have individual roofs. After the final hatch, shoreline and grid adjustments, the Ark and Povoado were rerun separately across 16 views and 32 roof groups.

The inventory includes 174 prop types, 88 token identities, seven vehicle types and 42 GLBs. Of those files, 39 are rigged characters and three are landmarks. Other models use procedural geometry. The test suite passed 217 tests. The browser input fixture covered 48 direction and release cases across four bearings plus Q and E.
