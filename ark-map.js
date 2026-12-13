// A campaign settlement. Districts reserve space for projects, without granting DEV.
export const districts = [
  [19, 16, 'Hortas', 'Terra de cultivo|Chiqueiro|Moinho|Moinho de vento|Defumadouro'],
  [43, 16, 'Vigia', 'Torre de vigia|Vigilância|Heliógrafo|Rádio'],
  [64, 16, 'Casa do Ancião', 'Templo|Estátua|Calendário|Relógio solar'],
  [86, 16, 'Arquivo', 'Biblioteca|Escola|Máquina de impressão|Tinta e papel|Museu'],
  [106, 16, 'Água limpa', 'Roda d’água'],
  [19, 35, 'Currais', 'Grupo de caça|Estábulos'],
  [42, 35, 'Enfermaria', 'Cirurgia'],
  [64, 35, 'Assembleia', 'Autocracia|Livre iniciativa|Coletivismo|Sufrágio|Tribunal'],
  [86, 35, 'Cofre da Aurora', 'Banco'],
  [106, 35, 'Cais', 'Porto|Navio'],
  [19, 58, 'Muralhas', 'Defesas|Exército|Milícia|Arsenal'],
  [42, 58, 'Oficina', 'Oficina|Fundição|Laboratório de explosivos'],
  [64, 58, 'Feira', 'Mercado'],
  [86, 58, 'Praça cultural', 'Taverna|Teatro|Luta-livre da Zona|Destilaria'],
  [106, 58, 'Energia', 'Gerador|Luzes elétricas|Motor a vapor'],
  [19, 78, 'Expedições', 'Expedição à Zona|Povoado|Estrada|Carro a vapor'],
  [42, 78, 'Tocas', 'Abrigos'],
  [64, 78, 'Pátio ferroviário', 'Via férrea|Trem'],
  [86, 78, 'Domínio dos chefes', 'Mercado de escravos|Câmara de tortura|Canibalismo'],
];
export const hatch = { x: 43, y: 19 };
export const residents = [
  [64, 54, 'Mercante', 'merchant'],
  [42, 39, 'Médico', 'medic'],
  [42, 54, 'Engenhoqueiro', 'mechanic'],
  [64, 39, 'Chefão', 'chief'],
  [86, 39, 'Cronista Lia', 'archivist'],
  [86, 20, 'Cronista Nilo', 'scribe'],
  [64, 20, 'Ancião', 'elder'],
  [20, 54, 'Vigia', 'enforcer'],
  [42, 78, 'Moradora', 'arkmutant'],
  [106, 31, 'Barqueiro', 'stalker'],
  [19, 20, 'Cultivadora', 'nomad'],
  [56, 38, 'Iniciado', 'novice', -1],
  [77, 27, 'Oráculo Nova', 'oracle', -1],
  [89, 54, 'Sentinela', 'novice', -1],
];

export function arkMap(g, r) {
  const labels = [],
    floorLabels = [];
  const room = (grid, x, y, w, h, wall, base) => {
    grid.rect(x - w, y - h, w * 2 + 1, h * 2 + 1, wall);
    grid.rect(x - w + 1, y - h + 1, w * 2 - 1, h * 2 - 1, base);
    grid.rect(x - 1, y - h, 3, 2 * h + 1, base);
    grid.rect(x - w, y, w * 2 + 1, 1, base);
  };
  // Floodplain, breakwater, fortifications, service roads and rail bed.
  g.each((x, y) => {
    const bank = 115 + Math.round(3 * Math.sin(y / 7) + Math.cos(y / 2));
    g.set(x, y, x > bank ? 'w' : x > bank - 3 ? '~' : r.pick(['.', ',', ';', ';', '"', 'T', 't', 'o']));
  });
  room(g, 60, 47, 54, 41, 'h', ',');
  for (const x of [7, 109]) for (const y of [7, 84]) room(g, x, y, 3, 3, '#', 'x');
  for (const x of [30, 53, 75, 97]) g.rect(x - 1, 7, 3, 81, '_');
  for (const y of [26, 47, 67]) g.rect(6, y - 1, 108, 3, '_');
  g.rect(0, 46, 114, 4, '_');
  for (let x = 0; x < 112; x += 4) g.rect(x, 47, 2, 1, '-');
  for (let x = 1; x < 110; x++) {
    g.set(x, 86, 'x');
    g.set(x, 84, 'x');
    g.set(x, 85, x % 3 ? '_' : 'k');
  }
  for (let x = 11; x < 105; x += 3)
    for (const y of [9, 44, 51, 70, 82]) if (r.chance(0.45)) g.set(x, y, r.pick(['D', 'k', ';', 'r', 's', 'c']));
  for (const [x, y, text, projects] of districts) {
    const w = x === 106 ? 6 : 8;
    const hall = x === 64 && (y === 35 || y === 58);
    room(g, x, y, w, 6, hall ? '#' : r.pick(['h', 'B', '#']), hall ? 'x' : '=');
    labels.push({ x: x - w + 1, y: y - 5, text, projects: projects.split('|'), cx: x, cy: y });
    for (const dx of [-1, 1])
      for (const dy of [-1, 1]) {
        g.rect(x + dx * (w - 2) - 1, y + dy * 3, 3, 1, r.pick(['e', 'e', 'm', 'k']));
        g.set(x + dx * 3, y + dy * 4, 'e');
      }
    if (y === 78 && x !== 64) for (const dx of [-4, 4]) room(g, x + dx, y, 3, 4, 'h', '=');
    if (text === 'Hortas' || text === 'Currais') {
      for (let dx = -7; dx <= 7; dx++)
        if (dx) g.rect(x + dx, y - 4, 1, 9, text === 'Hortas' ? (dx % 3 ? ';' : '~') : dx % 3 ? ',' : 'k');
    }
    if (text === 'Água limpa') for (const dx of [-4, 2]) g.rect(x + dx, y - 3, 3, 7, '~');
    if (text === 'Feira') for (const dx of [-5, 3]) for (const dy of [-3, 1]) g.rect(x + dx, y + dy, 3, 2, 'D');
    if (text === 'Enfermaria') {
      g.rect(x - 1, y - 2, 3, 5, 'B');
      g.rect(x - 2, y - 1, 5, 3, 'B');
      g.rect(x - 1, y - 2, 3, 5, '=');
      g.rect(x - 2, y, 5, 1, '=');
    }
    if (text === 'Energia' || text === 'Oficina') for (const dx of [-4, 3]) g.rect(x + dx, y - 2, 2, 5, 'm');
    if (text === 'Assembleia') for (const dx of [-5, -3, 3, 5]) g.rect(x + dx, y - 2, 1, 5, 'e');
  }
  g.rect(53, 42, 23, 11, 'x');
  for (const dx of [54, 73]) for (const dy of [43, 50]) g.rect(dx, dy, 2, 2, 'F');
  for (const y of [31, 35, 39]) g.rect(111, y, 14, 2, 'x');
  g.rect(98, 69, 14, 13, ';');
  for (let x = 99; x < 112; x += 3) for (let y = 70; y < 81; y += 3) g.set(x, y, 'T');
  g.set(hatch.x, hatch.y, 'e');
  // The surface tile is ordinary furniture. Only the GM gets the hint.
  labels.push({ x: 40, y: 20, text: 'Passagem sob o armário', secret: true });
  const u = new g.constructor(g.cols, g.rows, 'X');
  const chamber = (x, y, w, h, text) => {
    u.rect(x - w, y - h, w * 2 + 1, h * 2 + 1, '#');
    u.rect(x - w + 1, y - h + 1, w * 2 - 1, h * 2 - 1, 'x');
    for (const dx of [-w + 2, w - 2]) u.rect(x + dx, y - h + 2, 1, 2 * h - 3, 'e');
    floorLabels.push({ x: x - w + 1, y: y - h + 1, text });
  };
  chamber(43, 19, 6, 5, 'Poço seco');
  chamber(56, 38, 10, 7, 'Dormitório');
  chamber(77, 27, 9, 8, 'Templo Nova');
  chamber(77, 54, 16, 9, 'Câmaras do eco');
  chamber(40, 61, 9, 7, 'Cisternas');
  chamber(60, 73, 9, 6, 'Arquivo proibido');
  u.rect(42, 19, 3, 21, '=');
  u.rect(42, 37, 37, 3, '=');
  u.rect(76, 27, 3, 29, '=');
  u.rect(39, 53, 52, 3, '=');
  u.rect(39, 54, 3, 8, '=');
  u.rect(59, 54, 3, 20, '=');
  for (const x of [68, 73, 81, 86])
    for (const y of [50, 58]) {
      u.rect(x - 1, y - 1, 3, 3, 'm');
      u.set(x, y, 'R');
    }
  for (const x of [73, 81]) u.rect(x, 24, 1, 6, 'F');
  for (const x of [35, 45]) u.rect(x, 58, 3, 7, '~');
  u.set(hatch.x, hatch.y, 'H');
  return {
    groundName: 'Arca',
    start: { x: 63, y: 47 },
    labels,
    items: [
      [18, 34],
      [100, 70],
      [25, 71],
      [81, 76],
    ].map(([x, y]) => ({ x, y, kind: 'scrap' })),
    floors: [
      {
        level: -1,
        name: 'Nova Sect • Câmaras',
        grid: u,
        labels: floorLabels,
        items: [
          {
            kind: 'note',
            x: 60,
            y: 73,
            name: 'Registro de vigílias',
            note: 'Há nomes da superfície entre os iniciados.',
          },
          { kind: 'threat', x: 77, y: 52, name: 'Coro do eco', note: 'O culto percebeu os visitantes.' },
          { kind: 'water', x: 43, y: 61, name: 'Reserva selada' },
        ],
      },
    ],
  };
}
