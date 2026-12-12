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

// Portuguese text for the guide (same wording, our own).
import { addPT } from './i18n.js';
addPT({
  'Start of session': 'Início da sessão', Recap: 'Recapitulação',
  'Someone sums up last session. Remind everyone of open threads and who owes whom.': 'Alguém resume a última sessão. Lembre a todos das pontas soltas e de quem deve a quem.',
  'Mutation points': 'Pontos de Mutação', 'Each player adds mutation points equal to how many mutations they have.': 'Cada jogador ganha Pontos de Mutação iguais ao número de mutações que tem.',
  'Ark phase': 'Fase da Arca', Assembly: 'Assembleia',
  'The players argue over which Ark projects the People should work on. Skip if no player is in the Ark.': 'Os jogadores discutem em quais projetos o Povo deve trabalhar. Pule se nenhum PJ estiver na Arca.',
  'Work on projects': 'Trabalhar nos projetos', 'Add progress to projects on the Zone tab. A finished project raises the Ark’s development levels.': 'Some progresso aos projetos na aba Zona. Um projeto concluído aumenta os níveis de desenvolvimento da Arca.',
  'Development levels': 'Níveis de desenvolvimento', 'Food, Culture, Tech and Warfare. Update the numbers on the Zone tab.': 'Comida, Cultura, Tecnologia e Guerra. Atualize os números na aba Zona.',
  'A new threat': 'Uma nova ameaça', 'Bring a fresh problem to the Ark, or skip it if the players already have enough trouble.': 'Traga um problema novo para a Arca, ou pule se os jogadores já tiverem encrenca suficiente.',
  'Ark events': 'Eventos na Arca', 'Bosses scheme, rations run short, someone gets hurt. Give the players a reason to act.': 'Chefões tramam, a comida acaba, alguém se fere. Dê aos jogadores um motivo para agir.',
  'Plan the expedition': 'Planejar a expedição', 'Who goes, where to, what they carry. Check grub, water and bullets on the sheets.': 'Quem vai, para onde e o que leva. Confira grude, água e balas nas fichas.',
  'Move on the Zone map': 'Mover no mapa da Zona', 'Move the party token and reveal the fog as they go. Track time of day.': 'Mova o token do grupo e revele a névoa no caminho. Acompanhe a hora do dia.',
  'Set the sector’s Rot level. When a mutant takes a Rot point, press Take a Rot point on the Zone tab.': 'Defina o nível de Podridão do setor. Quando um mutante receber um ponto, use Receber Ponto de Podridão na aba Zona.',
  'Exploring a sector': 'Explorando um setor', 'Build the sector': 'Montar o setor', 'Pick or roll its environment and Rot level. Name it on the Zone tab so everyone sees it.': 'Escolha ou role o ambiente e a Podridão. Dê um nome na aba Zona para todos verem.',
  'Roll the threat dice (Zone tab). 1s mean something is there; 6s can mean artifacts.': 'Role os dados de ameaça (aba Zona). 1 indica ameaça; 6 pode indicar artefatos.',
  'What is it?': 'O que é?', 'Humanoid, monster or phenomenon. Place its token hidden until the players see it.': 'Humanoide, monstro ou fenômeno. Coloque o token escondido até os jogadores verem.',
  'Artifacts and scrap': 'Artefatos e sucata', 'Hand out what they find. Let them figure out how old-world things work.': 'Entregue o que encontrarem. Deixe que descubram como funcionam as coisas da Velha Era.',
  Atmosphere: 'Atmosfera', 'Describe sounds, smells, ruins and weather. Show a handout if you have a picture.': 'Descreva sons, cheiros, ruínas e clima. Mostre uma imagem se tiver.',
  'Face to face': 'Cara a cara', 'Let the players react: talk, sneak, run or fight.': 'Deixe os jogadores reagirem: conversar, esgueirar, fugir ou lutar.',
  'Social conflict': 'Conflito social', 'Manipulate and Sense Emotion. A pushed failure makes things worse.': 'Manipular e Sentir Emoções. Uma falha forçada piora tudo.',
  'Add tokens to the tracker and roll initiative. Highest goes first. Use Next to walk the order.': 'Adicione os tokens e role iniciativa. O maior age primeiro. Use Próximo para seguir a ordem.',
  Turns: 'Turnos', 'On their turn a mutant takes one action and one maneuver, or two maneuvers.': 'No seu turno o mutante faz uma ação e uma manobra, ou duas manobras.',
  'Distance and movement': 'Distância e movimento', 'Arm’s length, near, short, long, distant. Moving one step costs a maneuver.': 'Alcance das mãos, perto, curta, longa, distante. Mover uma categoria custa uma manobra.',
  'Close combat': 'Corpo a corpo', 'Fight rolls, defending and grappling.': 'Rolagens de Lutar, defesa e agarrar.',
  Shooting: 'Tiros', 'Shoot rolls, aiming, reloading and cover.': 'Rolagens de Atirar, mirar, recarregar e cobertura.',
  Broken: 'Acabado', 'At zero Strength a mutant is broken. Check for a critical injury.': 'Com Força zero o mutante está acabado. Verifique ferimento grave.',
  'Critical injuries': 'Ferimentos graves', 'Roll on your table and note the effect on the sheet.': 'Role na tabela e anote o efeito na ficha.',
  'End of session': 'Fim da sessão', Recover: 'Recuperar', 'Rest, heal damage and deal with injuries.': 'Descansar, curar trauma e tratar ferimentos.',
  'Hunger, thirst, sleep, cold': 'Fome, sede, sono, frio', 'Mark conditions on the sheets for anyone who went without.': 'Marque as condições na ficha de quem ficou sem.',
  'Shake off the Rot': 'Livrar-se da Podridão', 'Back in a clean place, Rot points start to fade. Some may stay for good.': 'Num lugar limpo, os pontos de Podridão somem aos poucos. Alguns podem ficar para sempre.',
  Experience: 'Experiência', 'Talk through the session together and hand out XP on each sheet.': 'Conversem sobre a sessão e distribuam XP em cada ficha.',
  'Relationships and dreams': 'Relacionamentos e sonhos', 'Players may change who they trust, who they hate, and their big dream.': 'Os jogadores podem mudar em quem confiam, quem odeiam e o grande sonho.',
});
