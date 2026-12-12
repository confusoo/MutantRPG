# Zone Table

A private, real-time virtual table for our Mutant: Year Zero campaign. Everyone joins from their own browser (phone or desktop) while we talk over a voice call.

## What's in it

- **Rooms by code.** The GM starts a game and shares a 5-letter code or invite link. No accounts; each browser remembers its seat.
- **Shared map.** Grid map with an uploaded background image, tokens, fog of war (GM paints it), pings (double-click or the ◎ tool), pan and pinch-zoom.
- **Dice pools.** Base (yellow), skill (green, red when negative) and gear (black) dice. Sixes are successes. Any roll can be pushed once; after a push, 1s on base dice damage the attribute and grant mutation points (applied to the sheet automatically), 1s on gear dice lower the gear bonus. Secret rolls are seen only by the roller and the GM. D6 and D66 buttons for tables.
- **Character sheets.** Attributes with damage, skills (🎲 loads the pool), role skill, mutation/rot/XP points, conditions, mutations, talents, gear, relationships, notes. Players edit their own; the GM edits all; everyone can read the party's sheets.
- **GM tools.** Hidden tokens, fog, map settings, handouts (show an image to every player), remove players, clear the log.

All game text and art in this app is original. The rulebook is not included.

## Run it

```bash
npm install
npm start          # http://localhost:3000
npm test
```

Game state is saved to `data/rooms.json` (set `DATA_DIR` to move it). `PORT` sets the port.
