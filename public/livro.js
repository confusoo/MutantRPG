import { relics } from './relics.js';
// Brazilian print page numbers. No server state or random rolls here.
export const resources = { grub: 'Grude', water: 'Água', bullets: 'Balas', booze: 'Birita' };
export const dev = { food: 'Comida', tech: 'Tecnologia', culture: 'Cultura', war: 'Guerra' };
export const talentList = {
  Gearhead: ['Inventor', 'Remendador', 'Tunador'],
  Stalker: ['Caçador de Monstros', 'Catador', 'Podridômetro'],
  Fixer: ['Crápula', 'Informação importante', 'Trambiqueiro'],
  Enforcer: ['Atravessar', 'Golpe surpresa', 'Jeitinho meigo'],
  Boss: ['Chantagista', 'Comandante', 'Pistoleiros'],
  Chronicler: ['Agitador', 'Artista', 'Serra-osso'],
  'Dog Handler': ['Cão de briga', 'Melhor amigo do mutante', 'Sabujo'],
  Slave: ['Cínico', 'Rebelde', 'Resiliente'],
  all: 'Açougueiro|Admirado|Aritmética pessoal|Arqueólogo|Assassino|Bom jogo de pernas|Burro de carga|Cabeça fria|Combatente veterano|Conselheiro|Covarde|Cozinheiro da Zona|Especialista em arma|Estóico|Estômago de passarinho|Faz-tudo|Franco atirador|Guarda-costas|Insone|Mão pesada|Maquinista|Maus presságios|Pau pra toda obra|Peso mosca|Render-se jamais|Saque rápido|Solitário|Terapeuta'.split(
    '|',
  ),
};
export const has = (s, t) =>
  String(s.talents || '')
    .toLowerCase()
    .split(/[,;\n]+/)
    .some((x) => x.trim() === t.toLowerCase());
export const split = (s) =>
  String(s || '')
    .split(/[,;\n]+/)
    .map((x) => x.trim())
    .filter(Boolean);
export const questions = [
  'Participou?',
  'Trabalhou em um projeto?',
  'Explorou um setor novo?',
  'Arriscou algo pelo parceiro?',
  'Protegeu um PNJ com algum sacrifício?',
  'Arriscou algo contra um rival?',
  'Sacrificou algo pelo seu sonho?',
];
export const mutations = [
  ['Anfíbio', 75, 'Respirar na água|R Absorver dano|Mordida'],
  ['Asas de Inseto', 75, 'Voar|A Voo em conflito|Zumbido'],
  ['Cuspe Ácido', 76, 'Ácido|Dissolver|Abrir fechadura'],
  ['Esporos', 76, 'Fadiga|Náusea|Fuga'],
  ['Homem-Fera', 76, 'Garras|Rugido|R Reerguer'],
  ['Ímã Humano', 77, 'Mover metal|Arremesso|R Proteção contra metal'],
  ['Insetóide', 77, 'R Carapaça|Escalar|Curar dano'],
  ['Luminescência', 77, 'Ofuscar|Iluminar|Ocultar'],
  ['Necrófago', 77, 'Alimentar-se|Mordida'],
  ['Papa-Podridão', 77, 'R Absorver podridão|Consumir podridão|Emitir podridão'],
  ['Parasita', 78, 'Absorver atributo|Copiar mutação|Transferir trauma'],
  ['Patocinese', 78, 'Medo|Curar dúvida|Emoção coletiva'],
  ['Pernas de Rã', 78, 'Saltar|A Salto em conflito|Fuga'],
  ['Pirocinese', 79, 'Ignição|Chamas|Aquecer'],
  ['Planta Humana', 79, 'Nutrição|Espinhos|R Casca'],
  ['Quatro Braços', 79, 'A Ação extra|A Defesa extra|Escalar'],
  ['Rastreador', 79, 'Rastrear|Perceber|Farejar grude'],
  ['Reflexos Extremos', 79, 'A Iniciativa|A Ação extra|R Esquiva'],
  ['Reptiliano', 80, 'Camuflagem|Contorção|Hipnose'],
  ['Sonar', 80, 'Ecolocalização|Atordoar|R Interferir'],
  ['Sopro de Fogo', 80, 'Ignição|Chamas|Dispersar'],
  ['Telepatia', 81, 'Ler mente|Sugerir|Confusão'],
  ['Terror Mental', 81, 'Confusão|Dúvida|Distrair|Ilusão'],
  ['Titereiteiro', 81, 'Controlar'],
  ['Velocista', 81, 'A Corrida|Fuga'],
];
// Table defaults for single-target trauma and reactions to an incoming strike.
export const traumaByPower = new Map([
  ...['Mordida', 'Ácido', 'Garras', 'Arremesso', 'Chamas', 'Espinhos'].map(x => [x, 'str']),
  ...['Fadiga', 'Zumbido', 'Ofuscar', 'Atordoar'].map(x => [x, 'agi']),
  ...['Hipnose', 'Confusão'].map(x => [x, 'wit']),
  ...['Dúvida', 'Medo', 'Rugido'].map(x => [x, 'emp']),
]);
export const defensivePowers = new Set(['R Absorver dano', 'R Carapaça', 'R Casca', 'R Esquiva', 'R Proteção contra metal']);
// These effects require a scene decision beyond spending MP and rolling a mishap.
export const manualPowers = new Set([
  'Respirar na água', 'Dissolver', 'Abrir fechadura', 'Náusea', 'Fuga', 'Mover metal',
  'Escalar', 'Alimentar-se', 'R Absorver podridão', 'Copiar mutação', 'Emoção coletiva',
  'Saltar', 'Ignição', 'Aquecer', 'Rastrear', 'Perceber', 'Contorção', 'Ecolocalização',
  'R Interferir', 'Dispersar', 'Ler mente', 'Sugerir', 'Distrair', 'Ilusão', 'Controlar',
]);
export const mishaps = [
  '',
  'Trauma permanente e nova mutação',
  'Desorientação • sem mutações até o próximo turno',
  'Custo dobrado',
  'Bloqueada nesta sessão',
  'Alteração na aparência',
  'PM devolvidos e nova ativação possível',
];
export const foodRate = (a) => 1 + Math.min(3, Math.floor(a.food / 10));
export const completed = (a, name) => a.projects.some((x) => x.name === name && x.done);
export function goods(a) {
  // Integral lots keep currency physical even for fractional prices
  return [
    ['water', 'Água limpa', 1, 2],
    ['grub', 'Grude', 1, foodRate(a)],
    ['booze', 'Birita', 1, completed(a, 'Destilaria') ? 8 : 4],
    ['scrapbino', 'Binóculos', 3, 1, 0.5, 'scout', 1, 6],
    ['toolbox', 'Ferramentas', 1, 1, 1, 'jury', 1, 2],
    ['blanket', 'Cobertor', 1, 1, 1, 'endure', 2, 1, 'frio'],
    ['rope', 'Corda', 1, 1, 1, 'move', 2, 1, 'escalar'],
    ['tarp', 'Tenda', 3, 1, 2, 'endure', 2, 6, 'frio'],
    ['suit', 'Traje anti-Podridão', 4, 1, 1, '', 0, 8, 'proteção 3'],
    ['torch', 'Tochas', 1, 2, 0.25, '', 0, 1, 'luz • 1 hora'],
    ['lamp', 'Lanterna a óleo', 1, 1, 0.5, '', 0, 2, '1 dose por dia'],
    ['flashlight', 'Lanterna', 3, 1, 0.5, '', 0, 6, 'Oficina + Bateria'],
    ['lighter', 'Acendedor', 1, 1, 0],
    ['boots', 'Botas', 1, 1, 0, 'endure', 1, 2, 'jornada'],
    ['hoe', 'Enxada', 1, 1, 1, '', 0, 2, 'projetos +1'],
    ['pot', 'Panelas', 1, 1, 1, '', 0, 1, 'cozinhar +1'],
    ['hook', 'Gancho', 1, 1, 1, 'move', 2, 1, 'escalar com corda'],
    ['jacket', 'Casaco', 1, 1, 0, 'endure', 2, 2, 'frio'],
    ['dog', 'Cachorro', 3, 1, 0, '', 0, 6],
    ['mount', 'Montaria', 5, 1, 0, '', 0, 10, 'Estábulos'],
    ['pig', 'Porco', 1, 1, 0, '', 0, 1, 'Chiqueiro'],
    ['guide', 'Batedor', 4, 1, 0, '', 0, 8, 'serviço por dia'],
    ['poet', 'Cronista', 3, 1, 0, '', 0, 6, 'serviço'],
    ['medic', 'Curandeiro', 3, 1, 0, '', 0, 6, 'serviço'],
    ['mechanic', 'Engenhoqueiro', 10, 1, 0, '', 0, 99, 'serviço'],
    ['guard', 'Guarda-costas', 4, 1, 0, '', 0, 8, 'serviço por dia'],
  ].map(([key, name, cost, n, weight, skill, bonus, max = cost, note = '']) => ({
    key,
    name,
    cost,
    n,
    weight,
    skill,
    bonus,
    max,
    note,
    requires: { flashlight: 'Oficina', mount: 'Estábulos', pig: 'Chiqueiro' }[key],
  })).concat(relics.filter(r=>r.tier===0));
}
// name, labour per PC, skills, prerequisites, development dice, required projects, narrative check
export const projects = [
  ['Defesas', 2, 'force scout', {}, { war: 2 }],
  ['Grupo de caça', 1, 'endure shoot', {}, { food: 2 }],
  ['Terra de cultivo', 3, 'endure knowzone', {}, { food: 3 }],
  ['Chiqueiro', 2, 'endure knowzone', {}, { food: 2 }],
  ['Templo', 1, 'endure manipulate', {}, { culture: 1 }],
  ['Luta-livre da Zona', 1, 'fight manipulate', {}, { war: 1 }],
  ['Canibalismo', 1, 'fight manipulate', {}, { food: 3, culture: -1 }, [], 'Emergência alimentar'],
  ['Mercado de escravos', 2, 'fight manipulate', {}, { food: 1, war: 1 }],
  ['Museu', 2, 'comprehend', { culture: 5 }, { culture: 1, tech: 1 }],
  ['Estátua', 1, 'endure sense', { culture: 5 }, { culture: 1 }],
  ['Relógio solar', 1, 'comprehend', { culture: 5 }, { tech: 1 }],
  ['Torre de vigia', 1, 'endure scout', { tech: 5 }, { war: 1 }],
  ['Porto', 2, 'endure comprehend', { tech: 10 }, {}, [], 'Perto de água'],
  ['Moinho', 2, 'endure comprehend', { tech: 10 }, { food: 2 }, ['Terra de cultivo']],
  ['Defumadouro', 2, 'endure', { food: 5, tech: 10 }, { food: 1 }, ['Grupo de caça']],
  ['Mercado', 2, 'manipulate', { food: 10, culture: 10 }, { food: 1, culture: 1 }],
  ['Milícia', 2, 'fight manipulate', { war: 10 }, { war: 2 }],
  ['Biblioteca', 3, 'comprehend', { culture: 10 }, { culture: 3 }],
  ['Estábulos', 2, 'endure knowzone', { food: 10 }, { food: 1, war: 1 }],
  ['Taverna', 1, 'endure sense', { food: 10 }, { culture: 1 }],
  ['Teatro', 2, 'manipulate', { culture: 10 }, { culture: 2 }],
  ['Câmara de tortura', 1, 'fight manipulate', { war: 10, culture: 10 }, { war: 2 }],
  ['Tribunal', 2, 'fight comprehend', { war: 10, culture: 10 }, { culture: 1, war: 1 }],
  ['Roda d’água', 1, 'endure comprehend', { tech: 10 }, { tech: 1 }, [], 'Água corrente'],
  ['Oficina', 3, 'endure comprehend', { tech: 10 }, { tech: 2 }],
  ['Vigilância', 1, 'sneak manipulate', { war: 10, culture: 10 }, { war: 1 }],
  ['Calendário', 1, 'comprehend', { tech: 15, culture: 10 }, { tech: 1 }],
  ['Moinho de vento', 1, 'endure comprehend', { tech: 15, food: 10 }, { tech: 1 }, ['Oficina']],
  ['Tinta e papel', 1, 'endure comprehend', { tech: 15, culture: 10 }, { culture: 1, tech: 1 }],
  ['Destilaria', 1, 'comprehend', { tech: 15, food: 5 }, {}, ['Oficina']],
  ['Exército', 2, 'fight manipulate', { war: 20 }, { war: 2 }],
  ['Banco', 1, 'comprehend manipulate', { war: 10, culture: 20 }, { culture: 1 }],
  ['Navio', 3, 'endure comprehend', { tech: 20 }, { food: 1, culture: 1, war: 1 }, ['Porto']],
  ['Gerador', 2, 'comprehend', { tech: 20 }, { tech: 2 }, ['Oficina'], 'Fonte de energia'],
  ['Heliógrafo', 2, 'endure comprehend', { tech: 20 }, { culture: 1 }, ['Oficina'], 'Contato externo'],
  ['Escola', 2, 'comprehend knowzone', { culture: 20 }, { culture: 1, tech: 1 }],
  ['Abrigos', 2, 'move scout', { war: 20, tech: 10 }, { war: 2 }],
  [
    'Máquina de impressão',
    2,
    'endure comprehend',
    { tech: 20, culture: 20 },
    { culture: 2 },
    ['Oficina', 'Tinta e papel'],
  ],
  ['Povoado', 3, 'endure', { war: 20, culture: 20 }, {}, [], 'Setor adequado'],
  ['Estrada', 1, 'endure comprehend', { tech: 20 }, {}, [], 'Por setor • bônus ao conectar povoado'],
  ['Fundição', 3, 'endure comprehend', { tech: 25 }, {}, ['Oficina']],
  ['Laboratório de explosivos', 1, 'comprehend', { tech: 30, war: 10 }, { war: 1 }, ['Destilaria']],
  ['Autocracia', 2, 'comprehend', { war: 30 }, { war: 2 }],
  ['Livre iniciativa', 2, 'manipulate', { tech: 30 }, { tech: 2 }],
  ['Coletivismo', 2, 'manipulate', { food: 30 }, { food: 2 }],
  ['Sufrágio', 2, 'manipulate', { culture: 30 }, { tech: 2 }],
  ['Motor a vapor', 2, 'endure comprehend', { tech: 30 }, { tech: 2 }, ['Fundição', 'Destilaria']],
  ['Carro a vapor', 3, 'comprehend', { tech: 30 }, {}, ['Motor a vapor']],
  ['Via férrea', 2, 'endure comprehend', { tech: 35 }, {}, ['Fundição']],
  ['Trem', 3, 'comprehend', { tech: 30 }, { food: 1, culture: 1, tech: 1 }, ['Motor a vapor', 'Via férrea']],
  ['Arsenal', 2, 'shoot comprehend', { tech: 35, war: 10 }, { war: 2 }, ['Fundição']],
  ['Cirurgia', 2, 'comprehend', { tech: 35 }, {}, ['Destilaria']],
  ['Luzes elétricas', 2, 'comprehend', { tech: 40 }, { tech: 2 }, ['Oficina', 'Gerador']],
  ['Rádio', 2, 'comprehend', { tech: 50 }, { culture: 3 }, ['Oficina', 'Gerador']],
].map(([name, k, skills, needs, gains, prior = [], check]) => ({
  name,
  k,
  skills: skills.split(' '),
  needs,
  gains,
  prior,
  check,
}));
export function missing(a, r) {
  const conflicts = [
    ['Autocracia', 'Sufrágio'],
    ['Livre iniciativa', 'Coletivismo'],
    ['Livre iniciativa', 'Autocracia'],
    ['Livre iniciativa', 'Mercado de escravos'],
  ];
  return [
    ...Object.entries(r.needs)
      .filter(([k, n]) => a[k] < n)
      .map(([k, n]) => dev[k] + ' ' + n),
    ...r.prior.filter((n) => !completed(a, n)),
    ...conflicts
      .filter((c) => c.includes(r.name) && a.projects.some((x) => c.includes(x.name) && x.name !== r.name))
      .map((c) => 'Incompatível com ' + c.find((n) => n !== r.name)),
  ];
}
export const injuries =
  'Sem fôlego|Atordoado|Pulso torcido|Tornozelo torcido|Concussão|Canela ferida|Nariz quebrado|Dedos quebrados|Dedos dos pés quebrados|Dentes quebrados|Virilha|Coxa|Bíceps|Tendão de Aquiles|Ombro|Costelas|Antebraço|Perna|Orelha|Olho|Pulmão|Rim|Joelho|Cotovelo|Pé|Hemorragia abdominal|Rosto|Intestinos|Espinha|Pescoço|Hemorragia interna|Artéria do braço|Artéria da perna|Jugular|Coração|Crânio'.split(
    '|',
  );
export const specialist = {
  Gearhead: ['Fazer Gambiarra', 'wit'],
  Fixer: ['Fazer Um Trato', 'emp'],
  Stalker: ['Encontrar o Caminho', 'agi'],
  Chronicler: ['Inspirar', 'emp'],
  Boss: ['Comandar', 'wit'],
  Enforcer: ['Intimidar', 'str'],
  'Dog Handler': ['Incitar Cachorro', 'agi'],
  Slave: ['Superar', 'str'],
};
export const beasts = {
  ghoul: ['Carniçal', 3, 3, 2, 2, 1],
  enforcer: ['Brutamonte', 5, 3, 2, 2, 2],
  gearhead: ['Engenhoqueiro', 2, 3, 5, 3, 0],
  stalker: ['Batedor', 2, 5, 3, 2, 0],
  fixer: ['Negociante', 2, 2, 3, 5, 0],
  boss: ['Chefão', 3, 3, 2, 4, 1],
  arkmutant: ['Mutante', 3, 3, 3, 3, 0],
};
export const stunts = {
  last: 'Durável',
  quality: '+1 de equipamento',
  protection: '+1 de proteção',
  capacity: 'Dobrar lotação',
  damage: '+1 dano',
  fatigue: '1 de fadiga',
  initiative: '+2 na próxima iniciativa',
  drop: 'Derrubar objeto',
  trip: 'Derrubar ou empurrar',
  hold: 'Agarrar',
  cancel: 'Anular sucesso',
  counter: 'Contra-atacar',
  grub: 'Grude D6',
  water: 'Água 2D6',
  bullets: 'Balas D6',
  booze: 'Birita 2D6',
  secret: 'Informação',
  find: 'Indício de artefato',
  rot: 'Avaliar podridão',
  quick: 'Metade do tempo',
  cross: 'Atravessar em ¼',
  custom: 'Efeito narrativo',
  armor: 'Armadura +3',
  engine: 'Bônus +1',
  learn: 'Ensinar',
  recover: 'Recuperar',
  support: 'Ajudar',
  info: 'Obter informação',
};
export const skillLabels = {
  endure: 'Suportar',
  force: 'Impelir',
  fight: 'Lutar',
  sneak: 'Esgueirar',
  move: 'Mover',
  shoot: 'Atirar',
  scout: 'Observar',
  comprehend: 'Compreender',
  knowzone: 'Conhecer a Zona',
  sense: 'Sentir Emoções',
  manipulate: 'Manipular',
  heal: 'Curar',
};
export const names = { str: 'Força', agi: 'Agilidade', wit: 'Astúcia', emp: 'Empatia' };

// Starting resources (number of D6) from pp. 31–45. The skill distributions
// are suggested builds, editable at creation, not additional role restrictions.
export const origins = {
  Gearhead: ['Engenhoqueiro', 2, 1, 1, 'knuckles chain scrappistol', 'comprehend scout move'],
  Stalker: ['Batedor', 1, 1, 2, 'scraprifle scrappistol bow', 'shoot sneak knowzone'],
  Enforcer: ['Brutamonte', 1, 2, 1, 'spikedbat knuckles scrapaxe', 'fight force endure'],
  'Dog Handler': ['Adestrador', 1, 1, 1, 'chain scrapknife sling scraprifle', 'move scout sneak'],
  Boss: ['Chefão', 2, 2, 1, 'spikedbat scrapknife scrappistol', 'manipulate fight sense'],
  Chronicler: ['Cronista', 1, 1, 1, '', 'heal comprehend sense'],
  Slave: ['Escravo', 0, 1, 1, 'spikedbat chain sling', 'endure force fight'],
  Fixer: ['Negociante', 2, 2, 1, 'scrapknife knuckles derringer', 'manipulate sense sneak'],
};
export function template(role) {
  const primary = specialist[role][1],
    other = { str: 'agi', agi: 'wit', wit: 'agi', emp: 'wit' }[primary];
  const [a, b, c] = origins[role][5].split(' ');
  return {
    attrs: { str: 3, agi: 3, wit: 3, emp: 3, [primary]: 4, [other]: 4 },
    skills: { [a]: 3, [b]: 2, [c]: 2 },
  };
}

// Chapter 2. Validate the original spread before paying for an extra mutation.
export function startingBuild(role) {
  const { attrs, skills } = template(role);
  return {
    attrs,
    skills: { ...Object.fromEntries(Object.keys(skillLabels).map((k) => [k, 0])), ...skills, role: 3 },
  };
}
export function creationLimits(role, group, key) {
  return group === 'attrs' ? [2, specialist[role][1] === key ? 5 : 4] : [key === 'role' ? 1 : 0, 3];
}
export function creationError(role, group, values) {
  const target = group === 'attrs' ? 14 : 10;
  const keys = Object.keys(startingBuild(role)[group]);
  if (!values || Object.keys(values).length !== keys.length) return 'Distribuição incompleta.';
  let total = 0;
  for (const k of keys) {
    const [min, max] = creationLimits(role, group, k);
    if (!Number.isInteger(values[k]) || values[k] < min || values[k] > max)
      return (names[k] || skillLabels[k] || specialist[role][0]) + ' deve ficar entre ' + min + ' e ' + max + '.';
    total += values[k];
  }
  return total === target ? '' : 'Distribua exatamente ' + target + ' pontos.';
}
export function canCreate(s, m) {
  return !!(
    s &&
    m?.book &&
    !m.started &&
    !m.ended &&
    !m.fight &&
    !s.created &&
    s.role === 'Other' &&
    !s.items.length &&
    !split(s.mutations).length &&
    !Object.values(s.res).some(Boolean)
  );
}

export function isMerchant(t) {
  return !!t && !t.owner && !t.handler && !t.hidden && t.label?.trim().toLowerCase() === 'mercante';
}
