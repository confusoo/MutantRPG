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

## Phase 6: the GM atlas workflow (done)

- The atlas card list has a search box (place names and landmark names, accents
  ignored) and filters: all, environments, special sectors, already in this
  campaign. Each card says whether the place is on the table, already in the
  campaign (reopening keeps every change) or new.
- A minimap of the current floor sits in the Zone tab; a tap on it moves the
  view there. Each floor in the floor list shows its plan. Landmark buttons
  and these plans are only in the GM's panel.
- Restore asks the server first and shows exactly what it will change, per
  floor: terrain squares, wall marks and props. Loot, fog, NPCs and
  discoveries stay.
- GM controls no longer mention generating maps. The event is now
  `atlas:open`; `sector:generate` remains as its old name for older clients
  and saves, and terrain rerolls are still refused.
- Each hidden find lists its kind, whether players can see it and the floor
  it is on. Buttons are larger on phones and the rows wrap.

## Phase 7: rendering and multiplayer (done)

- Atlas maps are drawn in 32 × 32-cell pieces the first time each comes into
  view, a few per frame. Opening a map or painting a tile no longer redraws
  the whole map. Longest blocking task while a player joins the 192 × 144
  castle, on a phone-speed CPU (4× slowdown): 975 ms before, 232 ms after;
  on desktop 199 ms before, 57 ms after.
- The Arca still draws whole, because its camp art spans the map: 590 ms on
  desktop and about 2.7 s at phone speed. This is unchanged from before and
  is listed as a limitation.
- Terrain identity uses references (phase 1); dynamic light is cheap at this
  size (a move reaches six players in 2.5 ms median), so it is not cached.
- Floors are shared by the whole table (the GM moves the group), so two
  players on different floors is not a state the game allows.
- All 19 locations open in one room: 2.3 MB save, 0.2 s server start. Loading
  sectors on demand is not needed at this size.

Known limitation: the floor plans in `public/world/` are static files, so a
player who guesses their address could see a location's layout (not its loot
or clues).

## Phase 5: finds and the 047 thread (done)

- Every landmark has its own written find, tied to an object drawn on the map
  at that spot (a valve, a scarecrow, a time clock...). 152 landmark finds,
  plus 7 kept from the old special-sector hearts and 35 below ground: 194 in
  all, and no text repeats anywhere in the atlas (tested).
- The texts live in `scripts/world/stories.mjs` (`STORIES` for the surface,
  `DEEP` for each basement level), so they can be edited without touching
  the layouts. Some basement rooms are left without a find on purpose.
- The Funcionário 047 thread runs through Fábricas, Povoado, Ruínas Intactas,
  the Estação and the Arca. Read in any order it is a puzzle; only the
  envelope under the Ancião's mattress, in the Arca, says whose badge it was.
- It does not reveal any plot of *Vozes da Arca*. It is a world-level mystery
  the GM can tie in or ignore.
- I stopped at 24 floors below ground rather than the plan's 60 hidden areas:
  each one sits under a building that explains it, and more would have been
  filler.
- A find is told once per campaign; walking past it again after changing
  floors does not repeat it (tested).

## Phase 4: prop art and collision (done)

- `public/world-art.js` now holds a registry, `PROP_INFO`: for each of the
  96 props its category, its size in squares, what it blocks and, for some,
  the one place it belongs to. Prop names are the stable ids; old saves keep
  working (all 83 earlier names are still there).
- Every prop has its own drawing in one style: seen from above with a small
  front face, 1-pixel dark outline, shadow to the lower right, fixed
  materials (wood, metal, rust, cloth, paper, stone). The variant number picks
  paint or cloth, and variants 8 and 9 are worn or broken (cracked glass, a
  dead tree, rust). Before, groups of props shared one generic block.
- 13 large props of several squares: car, truck, bus, tractor, market stall,
  big tree, water tower, tank, and five made for one place each (press in
  the Fábricas, pods in the Estação, altar in the Culto, racing bikes at the
  Helldrivers, throne in the Castelo). `scripts/world/large.mjs` says where;
  the build finds the nearest spot that fits.
- Art and collision now cover the same squares. A solid prop marks its whole
  footprint ('Q' blocks walking, 'J' also sight; the map draws the ground
  around it there). Before, half the cabinets blocked and half did not, and a
  two-square car blocked one square. A test checks every prop on every floor.
- Map template version 5. A location already open in a campaign keeps its
  saved props until the GM restores it.
- Contact sheet by category: `review/tile-contact-sheet.png` (each prop
  plain, two variants and worn).

Not done from the plan: the "830 assets" count. There are 98 props with a
few honest variants each, not 830.

### Animation (added after phase 8)

- `public/world-anim.js` draws what moves, over the cached terrain and under
  roofs and fog: flames on campfires and on the new burn barrels, the glow of
  candles, working lamps and the Culto's altars, bubbles in rot pools and in
  the Estação's pods. Only what is in view is drawn, every 90 ms, and only
  while something animated is in view. With "reduce motion" on, it is still.
- New props: `firebarrel` (burn barrel, blocks walking) and `cart` (2 × 1
  hand cart), placed in 12 locations through `large.mjs`.

## Phase 8: final acceptance (done)

- `npm test`: 79 of 79 pass. Browser review (`scripts/browser-review.cjs`)
  passes for all 19 locations: GM on desktop, player on a 390 px phone at 4×
  slower CPU, no page or console errors, no sideways scroll.
- Screenshots: `review/world-contact-sheet.png` (every location whole),
  `review/underground-contact-sheet.png`, `review/tile-contact-sheet.png`,
  and `review/browser-*.png` (GM, atlas, minimap, phone).
- README has an "Atlas da Zona" section: how the GM opens, reopens and
  restores places, floors, finds, saves and the version-5 note. The old
  claim about generating a second Arca is gone.
- `scripts/demo-video.cjs` records a demo (needs ffmpeg).
- Fixed on the way: large props could be painted over by later terrain
  passes (a convoy in the desert vanished); solid props now reserve their
  squares.

`main` is untouched. Merging this branch into `main` is a separate step.
