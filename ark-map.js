import { camp } from './public/camp.js';
// A campaign settlement. Districts reserve space for projects, without granting DEV.
export const districts = [
  [18, 13, 'Hortas', 'Terra de cultivo|Chiqueiro|Moinho|Moinho de vento|Defumadouro'],
  [43, 12, 'Vigia', 'Torre de vigia|Vigilância|Heliógrafo|Rádio'],
  [58, 11, 'Casa do Ancião', 'Templo|Estátua|Calendário|Relógio solar'],
  [79, 18, 'Arquivo', 'Biblioteca|Escola|Máquina de impressão|Tinta e papel|Museu'],
  [97, 14, 'Água limpa', 'Roda d’água'],
  [16, 31, 'Currais', 'Grupo de caça|Estábulos'],
  [41, 30, 'Enfermaria', 'Cirurgia'],
  [62, 32, 'Assembleia', 'Autocracia|Livre iniciativa|Coletivismo|Sufrágio|Tribunal'],
  [82, 30, 'Cofre da Aurora', 'Banco'],
  [105, 34, 'Cais', 'Porto|Navio'],
  [15, 52, 'Muralhas', 'Defesas|Exército|Milícia|Arsenal'],
  [43, 48, 'Oficina', 'Oficina|Fundição|Laboratório de explosivos'],
  [64, 49, 'Feira', 'Mercado'],
  [89, 53, 'Praça cultural', 'Taverna|Teatro|Luta-livre da Zona|Destilaria'],
  [102, 50, 'Energia', 'Gerador|Luzes elétricas|Motor a vapor'],
  [20, 69, 'Expedições', 'Expedição à Zona|Povoado|Estrada|Carro a vapor'],
  [42, 71, 'Tocas', 'Abrigos'],
  [63, 76, 'Pátio ferroviário', 'Via férrea|Trem'],
  [84, 66, 'Domínio dos chefes', 'Mercado de escravos|Câmara de tortura|Canibalismo'],
];
export const hatch = { x: 43, y: 19 };
export const residents = [
  [64, 54, 'Mercante', 'merchant'],
  [42, 39, 'Médico', 'medic'],
  [42, 54, 'Engenhoqueiro', 'mechanic'],
  [63, 39, 'Chefão', 'chief'],
  [83, 38, 'Cronista Lia', 'archivist'],
  [79, 26, 'Cronista Nilo', 'scribe'],
  [58, 21, 'Ancião', 'elder'],
  [18, 55, 'Vigia', 'enforcer'],
  [42, 78, 'Moradora', 'arkmutant'],
  [106, 37, 'Barqueiro', 'stalker'],
  [19, 21, 'Cultivadora', 'nomad'],
  [56, 38, 'Iniciado', 'novice', -1],
  [77, 27, 'Oráculo Nova', 'oracle', -1],
  [89, 54, 'Sentinela', 'novice', -1],
];

export function arkMap(g, r) {
  const labels = [],
    floorLabels = [];
  // Scrub grows in patches on the floodplain, with a muddy estuary to the east.
  const bank = (y) => Math.round(111 + 4 * Math.sin(y / 8) + 3 * Math.cos(y / 3.3));
  g.each((x, y) => {
    const shore = bank(y) - x + r.int(-1, 1);
    const edge = Math.hypot((x - 60) / 53, (y - 46) / 38);
    const cover = Math.sin(x / 6 + y / 5) + Math.cos(y / 3.3 - x / 8) + Math.sin(x / 2.5 - y / 9) + r() * 0.85;
    let ch = cover > 1.3 ? ';' : cover < -0.9 ? 's' : ',';
    if (shore < 4) ch = shore < -3 ? 'w' : shore < 1 ? '~' : r.pick(['j', '%', '%', ';']);
    else if (r.chance(edge > 1 ? 0.29 : 0.09))
      ch = r.pick(cover > 1 ? ['"', 'T', 'T', 't', '"'] : ['t', 'r', 'o', '"', 's', 'a']);
    g.set(x, y, ch);
  });
  // Broken scrap palisades follow the high ground. Wide gaps are gates.
  for (let i = 0; i < 360; i++) {
    if ([0, 44, 91, 143, 178, 231, 275, 318, 360].some((v) => Math.abs(i - v) < 5)) continue;
    const a = (i * Math.PI) / 180,
      rad = 1 + 0.052 * Math.sin(7 * a) + 0.035 * Math.cos(13 * a);
    const x = Math.round(58 + 52 * rad * Math.cos(a)),
      y = Math.round(46 + 41 * rad * Math.sin(a));
    if (x > bank(y) - 4) continue;
    g.set(x, y, r.pick(['h', 'h', 'h', 'v', 'c', 'f', 'r']));
    if (r.chance(0.4)) g.set(x - 1, y + 1, r.pick(['r', 'c', 'k', 't', 'o']));
  }
  // Old foundations, contaminated pools and collapsed metalwork outside the camp.
  for (const [x, y] of [
    [4, 15],
    [9, 78],
    [72, 3],
    [99, 9],
    [51, 90],
    [80, 89],
    [2, 62],
    [24, 4],
  ]) {
    g.rect(x - 3, y, 8, 1, 'v');
    g.rect(x - 3, y - 3, 1, 4, '#');
    for (let i = 0; i < 30; i++)
      g.set(x + r.int(-5, 5), y + r.int(-3, 4), r.pick(['r', 'r', 'a', 'c', 'p', 't', 's', 'h']));
  }
  for (const [x, y] of [
    [5, 31],
    [29, 90],
    [97, 4],
    [6, 85],
  ]) {
    for (let i = 0; i < 27; i++) g.set(x + r.int(-3, 3), y + r.int(-2, 2), r.pick(['R', 'R', 's', 'r']));
  }
  // Meandering footpaths join shared clearings, with narrower spurs to tents.
  function trail(points) {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1],
        [u, v] = points[i],
        n = Math.ceil(Math.hypot(u - x, v - y) * 2);
      for (let j = 0; j <= n; j++) {
        const t = j / n,
          bend = Math.sin(t * Math.PI) * 0.11;
        const px = Math.round(x + (u - x) * t + (v - y) * bend),
          py = Math.round(y + (v - y) * t - (u - x) * bend);
        g.set(px, py, '.');
        if (r.chance(0.72)) g.set(px + r.int(-1, 1), py + r.int(-1, 1), '.');
      }
    }
  }
  for (const path of [
    [
      [0, 48],
      [17, 46],
      [27, 50],
      [40, 55],
      [51, 53],
      [63, 47],
      [77, 47],
      [85, 40],
      [97, 38],
      [108, 39],
    ],
    [
      [12, 93],
      [21, 72],
      [33, 60],
      [27, 50],
      [19, 37],
      [22, 22],
      [32, 21],
      [43, 19],
      [58, 21],
      [64, 29],
      [62, 38],
      [63, 47],
    ],
    [
      [30, 22],
      [40, 40],
      [46, 46],
      [40, 55],
      [44, 64],
      [41, 78],
      [50, 82],
      [63, 78],
      [75, 79],
      [85, 74],
      [90, 61],
      [104, 58],
    ],
    [
      [41, 40],
      [53, 39],
      [62, 38],
      [70, 42],
      [78, 36],
      [79, 26],
      [88, 23],
      [99, 25],
      [104, 37],
    ],
    [
      [58, 21],
      [68, 18],
      [79, 26],
    ],
    [
      [27, 50],
      [18, 55],
      [21, 72],
      [30, 75],
      [41, 78],
    ],
    [
      [44, 64],
      [55, 60],
      [64, 56],
      [63, 47],
    ],
    [
      [63, 78],
      [60, 68],
      [64, 56],
      [75, 59],
      [90, 61],
      [86, 51],
      [97, 38],
    ],
    [
      [73, 59],
      [79, 66],
      [85, 74],
    ],
    [
      [51, 53],
      [55, 60],
      [49, 71],
      [41, 78],
    ],
    [
      [98, 38],
      [100, 49],
      [104, 58],
      [101, 72],
    ],
  ])
    trail(path);
  for (const [x, y, text, projects] of districts) {
    labels.push({ x: x - 3, y: y - 2, text, projects: projects.split('|'), cx: x, cy: y });
    g.set(x, y, '.');
  }
  // Vegetable beds, animal pen, rainwater collection and a pier of scavenged boards.
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 7; j++) {
      const x = 13 + 2 * i + Math.floor(j / 3),
        y = 13 + j - (i % 2);
      g.set(x, y, ';');
      g.set(x - 1, y, '%');
    }
  g.rect(12, 35, 9, 6, 'f');
  g.rect(13, 36, 7, 4, ',');
  g.rect(19, 38, 2, 2, '.');
  for (const x of [92, 96]) g.rect(x, 15, 3, 3, '~');
  for (const [x, y] of [
    [42, 52],
    [101, 60],
    [85, 36],
    [65, 82],
    [96, 53],
  ]) {
    for (let i = 0; i < 19; i++) g.set(x + r.int(-4, 4), y + r.int(-2, 2), r.pick(['m', 'p', 'c', 'r', 'k']));
  }
  g.rect(104, 38, 15, 2, 'k');
  g.rect(114, 36, 2, 6, 'k');
  for (const { x, y, tile } of camp) g.set(x, y, tile);
  for (const [x, y, , , level] of residents) if (!level) g.set(x, y, '.');
  g.set(63, 47, '.');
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
    camp: true,
    start: { x: 63, y: 47 },
    labels,
    items: [
      ...[
        [18, 34],
        [100, 70],
        [25, 71],
        [81, 76],
      ].map(([x, y]) => ({ x, y, kind: 'scrap' })),
      {
        kind: 'note',
        auto: true,
        x: 59,
        y: 49,
        name: 'Fiado só amanhã',
        story: 'No verso da placa há 317 riscos. Ninguém sabe quando é amanhã.',
      },
      {
        kind: 'note',
        auto: true,
        x: 68,
        y: 80,
        name: 'Último ônibus',
        story: 'Duas passagens ainda presas ao banco. João e Hudson, só ida para o Éden.',
      },
      {
        kind: 'note',
        auto: true,
        x: 87,
        y: 61,
        name: 'Rádio pirata',
        story: 'Uma voz entre os chiados pede um pastel e um caldo de cana. A tomada está solta.',
      },
      {
        kind: 'note',
        auto: true,
        x: 40,
        y: 57,
        name: 'Manual do Engenhoqueiro',
        story: 'Página única. Se sobrar uma peça, guarde para o próximo conserto.',
      },
      {
        kind: 'note',
        auto: true,
        x: 17,
        y: 72,
        name: 'Mapa do tesouro',
        story: 'A cruz vermelha marca a própria placa. Há marcas de patas e um osso enterrado.',
      },
    ],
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
