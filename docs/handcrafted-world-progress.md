# Permanent world implementation

The first checkpoint stores 19 existing layouts as static JSON templates. These are provisional layouts, exported once from the previous code. They are not the finished handcrafted world.

Implemented

- Load stored templates without running terrain generation in the atlas flow.
- Reuse the saved atlas instance on subsequent opens.
- Remove generator size and seed controls and terrain reroll button.
- Reject terrain rerolls on the server.
- Start new atlas maps with empty loot lists on every floor.
- Keep existing campaign maps intact.

Validation

The atlas isolation and empty-loot test passes. Syntax checks pass. The existing multiplayer sector test assumes a requested procedural map size and generated loot and needs adaptation. Full compatibility is not verified.

Remaining

- Build and visually review the 19 detailed layouts at the proposed scale.
- Create original sector-specific tiles and Easter eggs.
- Introduce layered rendering and chunk caching.
- Replace procedural extra-floor creation with authored floors.
- Add atlas previews and landmark navigation.
- Adapt multiplayer tests and perform mobile and lighting review.
