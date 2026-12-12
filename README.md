# Zone Table

A private, real-time virtual table for our Mutant: Year Zero campaign. Everyone joins from their own browser (phone or desktop) while we talk over a voice call.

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

```bash
npm install
npm start          # http://localhost:3000
npm test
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
