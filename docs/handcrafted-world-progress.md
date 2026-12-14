# Handcrafted world: progress

The work follows the 8-phase remaining-work plan. Each phase lands on
`feature/handcrafted-world` through its own pull request. `main` stays
untouched until a separate merge request.

## In place before phase 1

- 19 fixed atlas templates in `maps/*.json`, compiled offline by
  `scripts/build-world.mjs`. The server only reads them.
- Atlas cards with previews (`public/world/*.svg`, `catalog.json`), empty
  initial loot, permanent floors, named landmarks, discoverable notes, roof
  fading, visible-chunk drawing, terrain restore and the terrain cache.
- The first layouts repeated the same rows and central cross. Phase 2
  replaced them.

## Phase 1: stabilize (done)

Findings and fixes

- **The terrain cache never ran.** The client asks for it on connect, but
  joining a room replaced `socket.data` and dropped the request, so every
  state carried the full terrain. The opt-in now survives the join.
- **A client could be left without terrain.** When its copy did not match a
  cached update it asked again, but the server did not answer until the next
  change. `atlas:cache` now sends a full state at once.
- **The cache cost grew with the map.** Each broadcast serialized the whole
  terrain and every prop for each socket to compare it. It now compares the
  room's own strings and arrays by reference. The map view does the same for
  props instead of serializing them on every update.
- **The lighting test was flaky, not broken.** Under a loaded machine it could
  read an update sent before the token existed. It now waits for the token.

New checks

- `test/atlas-live.test.js`: two rooms on one location stay independent;
  restore keeps GM loot and discoveries; loot and terrain edits survive a
  server restart; the cache resends terrain after a paint, a floor switch, a
  client request and a reconnect, and never for clients that did not opt in.
- `node scripts/browser-review.cjs [location]`: GM on a 1440 px desktop opens
  a location, a player joins on a 390 px phone. Checks the 19 cards and
  previews, page and console errors, sideways scroll and the map canvas.
- `node scripts/bench-atlas.mjs`: baseline figures below.

Baseline (cloud container, local server, largest map 192 × 144)

| Measure | 2 players | 6 players |
| --- | --- | --- |
| State with terrain cached | 3.2 KB | 6.2 KB |
| State with full terrain | 57 KB | 60 KB |
| Move reaching every player, median | 1.5 ms | 2.3 ms |
| Opening the largest map | 5 ms | 5 ms |

All 19 locations open in one room: 27 ms to open, a 3.0 MB save, server
start with that save 0.2 s. MySQL stores rooms in `LONGTEXT`, so the size
fits; each save serializes the whole room.

## Phase 2: a distinct composition for every location (done)

The maps are now authored in `scripts/world/layouts.mjs` with a small kit
(`scripts/world/kit.mjs`): roads, rivers, bridges, organic patches, walled
compounds and buildings with real room layouts (hall, split, grid, corridor,
wings, cells), doors that stay clear, windows, furniture along the walls and
one written clue each. `node scripts/build-world.mjs` compiles them to
`maps/*.json` (template version 3). Saved campaigns keep their old maps.

| Location | Composition |
| --- | --- |
| Arca do Povo | Original camp untouched; river continues south; walled south district with crop plots, river market, water collectors; east bank across a bridge with workshops, infirmary, archive, observatory; guard posts on the palisade |
| Campo | Homestead and silo on the farm road, furrowed fields, irrigation canal with feeder ditches and bridges, windbreak, windmill hill, abandoned machinery |
| Cratera Enorme | Rings from rim to centre (ejecta, terrace, fused glass, rubble slope, pools); switchback descent with sandbags; riskier western route; evacuation convoy |
| Deserto de Cinzas | Ash dunes, half-buried motorway with wrecks, old street grid showing through, roofs sunk to the eaves, fenced buried playground, radio mast line |
| Fábricas Abandonadas | One fenced campus: assembly hall with conveyor flow, offices, canteen, chemical store, loading dock with containers and rail spur, power plant with chimneys and steam pipes |
| Mata Densa | Forest masses with clearings, river from the falls, two bridges, winding trails, cave |
| Mata Morta | Burn gradient from living west edge to ash centre, dry riverbed with stagnant pools, bells on dead trees, burned hamlet |
| Matagal | Winding suburban streets, hedged lots, play area, drainage channel to the culvert |
| Pântano | Water and mud banks, boardwalks between raised buildings, shallows as wet alternative routes, boats at the piers |
| Povoado | Irregular square with well and statue, streets at odd angles, varied house fronts, cemetery |
| Ruínas Desabando | Fallen spans across the avenues as cover, sinkholes, rubble slopes, flats with missing façades, parking structure |
| Ruínas Deterioradas | Commercial avenue with shopfronts on both sides, service alleys behind, restaurant terrace, cinema posters |
| Ruínas Encobertas | Street grid under vegetation, flooded lane with a footbridge, vine-covered buildings, botanical complex |
| Ruínas Intactas | Tidy orthogonal block with tree-lined pavements and large intact buildings |
| A Estação Pura | Double quarantine fence, one checkpoint, decontamination tents, lab wings around the heart |
| A Outra Arca | Plank-walled settlement with banner streets, assembly hall, older foundations outside the wall |
| O Culto Nova | Processional way from the south gate with candles and reflecting pools, hidden service passages, pilgrims' camp, stone circle |
| Os Helldrivers | Racing oval around the compound, straight past the stands, garages, fuel depot, tire walls |
| Castelo da Ferrugem | Outer wall with corner towers, inner terrace ring with ladders, foundry, prison, throne hall |

Checks added to `test/atlas.test.js`: no location has a blank stretch larger
than 32 × 32 cells of one tile, and no two locations share more than 35 % of
their building footprints. All 19 locations pass the browser smoke test.
Fixed on the way: the GM's sector panel crashed when the Arca was opened from
the atlas.

## Phase 3: buildings, interiors and permanent floors (done)

- Every location has its own underground floors (`scripts/world/basements.mjs`),
  dug under the footprint of the building whose stairs lead down: the silo
  cellar and tunnel on the farm, a buried lab and the fissure below the crater,
  the turbine hall and night-shift archive under the power plant, the waterfall
  galleries, an ossuary, storm drains, the pump house, a crypt and town vault,
  car parks, the metro platform with its rail tunnel, the seed bank, the
  hospital's lower ward and morgue, and one or two sealed levels in each
  special sector. 23 floors in all, plus the Arca's own.
- Stairs line up: the surface stairs, the landing below and any stairs further
  down share coordinates. Furniture, props and clues keep off the stairs and
  the squares around them, and the GM sees a "▼ floor name" label by each
  staircase before switching.
- Switching floors places the group on the landing, each player on the nearest
  free square instead of all on one; coming back up they arrive at the stairs,
  not at the map edge.
- A clue that sat where nobody could walk (deep water in a special sector's
  heart) now sits on the nearest shore.
- Tests: stairs match between floors, landings are walkable with room for a
  group of six, every clue on every floor can be reached, and a two-player
  stair descent and return.
- `node scripts/review-world.mjs` also draws `review/underground-contact-sheet.png`.

## Next

Phases 6 and 7: the GM atlas workflow and multiplayer rendering.
