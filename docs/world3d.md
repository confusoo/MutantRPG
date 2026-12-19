# Mesa 3D

No mapa, use **3D** para alternar a visualização local. Use **Q** e **E** ou as setas curvas para girar 90°. Arraste o chão para mover a câmera, use a roda ou a pinça para aproximar e clique no centro da casa ou na miniatura para selecionar. O botão de enquadrar mostra o mapa inteiro. A orientação e o modo ficam neste navegador. O mestre e os jogadores escolhem vistas independentes.

A versão 3D está em avaliação. A mesa inicia em 2D até este navegador escolher 3D. A opção 2D continua disponível em qualquer sala. Em caso de falha do WebGL 2, o jogo restaura o mapa em 2D. Mapas livres usam a imagem do mestre no chão. Retratos pessoais continuam nas fichas.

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
SEATS_3D=1 node scripts/world3d-review.cjs
ATLAS_3D=1 node scripts/world3d-review.cjs
```

The atlas check renders four views of every installed floor with local GM fixtures and saves an overview per floor under review/zone3d. The seat check joins a phone and GM to one temporary room, then uses a controlled sight fixture on the phone. The checks do not certify GPU speed or individual asset quality.

Regenerate the authored assets with Blender 4.3 or compatible. These commands overwrite the generated models.

```sh
blender -b -t 2 -P scripts/assets3d/landmarks.py
blender -b -t 2 -P scripts/assets3d/miniatures.py
node scripts/assets3d/optimize.mjs
```

## Remaining release gates

Review the non-unique prop and creature families, biome materials, lighting, dialogue and combat poses. Check floors and entrances from every direction with player fog, GM editing and live movement. Benchmark memory, loads, frame pacing and animation on physical phones and desktops before enabling 3D by default. Existing HUD effects and atmosphere still use Canvas2D.

## Additional checks

- `node scripts/assets3d/validate.mjs` assembles every template floor and checks the actual instance matrices, colors and bounds without rasterization.
- `GALLERY_3D=1 node scripts/world3d-review.cjs` saves four-angle sheets of the prop, character and vehicle families. Use the atlas run to inspect actual footprints, decorative layers and unique models in context.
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
