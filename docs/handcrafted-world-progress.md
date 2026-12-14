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
- The layouts are provisional: they repeat the same rows and central cross.
  Phase 2 replaces them.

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

## Next

Phase 2: give every surface a distinct composition.
