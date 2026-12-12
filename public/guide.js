// The GM's session guide: a running order for a session, in our own words.
// Each step can open a page in the GM's own copy of the rulebook. `pt` holds
// default PDF page numbers for the Brazilian edition (Mutante: Ano Zero);
// the GM can override any of them.
export const PHASES = [
  ['ark', 'In the Ark'],
  ['journey', 'Into the Zone'],
  ['sector', 'Exploring'],
  ['encounter', 'Encounter'],
  ['combat', 'Combat'],
  ['home', 'Back home'],
];

export const GUIDE = [
  {
    phase: 'ark',
    title: 'Start of session',
    steps: [
      ['recap', 'Recap', 'Someone sums up last session. Remind everyone of open threads and who owes whom.', 18],
      ['mpgain', 'Mutation points', 'Each player adds mutation points equal to how many mutations they have.', 22],
    ],
  },
  {
    phase: 'ark',
    title: 'Ark phase',
    steps: [
      ['assembly', 'Assembly', 'The players argue over which Ark projects the People should work on. Skip if no player is in the Ark.', 105],
      ['arkwork', 'Work on projects', 'Add progress to projects on the Zone tab. A finished project raises the Ark’s development levels.', 106],
      ['arkdev', 'Development levels', 'Food, Culture, Tech and Warfare. Update the numbers on the Zone tab.', 103],
      ['arkthreat', 'A new threat', 'Bring a fresh problem to the Ark, or skip it if the players already have enough trouble.', 146],
      ['arkevents', 'Ark events', 'Bosses scheme, rations run short, someone gets hurt. Give the players a reason to act.', 132],
    ],
  },
  {
    phase: 'journey',
    title: 'Into the Zone',
    steps: [
      ['expedition', 'Plan the expedition', 'Who goes, where to, what they carry. Check grub, water and bullets on the sheets.', 124],
      ['travel', 'Move on the Zone map', 'Move the party token and reveal the fog as they go. Track time of day.', 123],
      ['rot', 'Rot', 'Set the sector’s Rot level. When a mutant takes a Rot point, press Take a Rot point on the Zone tab.', 127],
    ],
  },
  {
    phase: 'sector',
    title: 'Exploring a sector',
    steps: [
      ['makesector', 'Build the sector', 'Pick or roll its environment and Rot level. Name it on the Zone tab so everyone sees it.', 157],
      ['threatroll', 'Threat roll', 'Roll the threat dice (Zone tab). 1s mean something is there; 6s can mean artifacts.', 159],
      ['threattype', 'What is it?', 'Humanoid, monster or phenomenon. Place its token hidden until the players see it.', 160],
      ['artifact', 'Artifacts and scrap', 'Hand out what they find. Let them figure out how old-world things work.', 161],
      ['atmos', 'Atmosphere', 'Describe sounds, smells, ruins and weather. Show a handout if you have a picture.', 161],
    ],
  },
  {
    phase: 'encounter',
    title: 'Encounter',
    steps: [
      ['meet', 'Face to face', 'Let the players react: talk, sneak, run or fight.', 82],
      ['social', 'Social conflict', 'Manipulate and Sense Emotion. A pushed failure makes things worse.', 85],
    ],
  },
  {
    phase: 'combat',
    title: 'Combat',
    steps: [
      ['init', 'Initiative', 'Add tokens to the tracker and roll initiative. Highest goes first. Use Next to walk the order.', 82],
      ['actions', 'Turns', 'On their turn a mutant takes one action and one maneuver, or two maneuvers.', 83],
      ['range', 'Distance and movement', 'Arm’s length, near, short, long, distant. Moving one step costs a maneuver.', 83],
      ['melee', 'Close combat', 'Fight rolls, defending and grappling.', 86],
      ['ranged', 'Shooting', 'Shoot rolls, aiming, reloading and cover.', 88],
      ['broken', 'Broken', 'At zero Strength a mutant is broken. Check for a critical injury.', 92],
      ['crits', 'Critical injuries', 'Roll on your table and note the effect on the sheet.', 93],
    ],
  },
  {
    phase: 'home',
    title: 'End of session',
    steps: [
      ['recover', 'Recover', 'Rest, heal damage and deal with injuries.', 92],
      ['upkeep', 'Hunger, thirst, sleep, cold', 'Mark conditions on the sheets for anyone who went without.', 95],
      ['decon', 'Shake off the Rot', 'Back in a clean place, Rot points start to fade. Some may stay for good.', 127],
      ['xp', 'Experience', 'Talk through the session together and hand out XP on each sheet.', 25],
      ['relations', 'Relationships and dreams', 'Players may change who they trust, who they hate, and their big dream.', 23],
    ],
  },
];
