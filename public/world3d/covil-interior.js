// The two decks use the same ribs, emergency lighting and brass instruments.
// Put tall equipment against the far hull. The near lip is a cutaway, and the
// centre passage, rot pools and ladder cells stay open for the party.
import { heightAtCell, covilLevel } from '../saurian-height.js';
import { prop, seed } from './models.js';

const ink = 0x111f2a, hull = 0x203946, steel = 0x436271, patina = 0x267274,
  jade = 0x50ac99, nickel = 0x9cbbb8, bone = 0xf6dfaa, tan = 0xb3905d,
  rust = 0x99462d, red = 0xdf4828, ochre = 0xf39b31, amber = 0xffc15c,
  flame = 0xffedb5, green = 0xbaff57, cyan = 0x74ffdb;
const sides = [-1, 1], half = Math.PI / 2;

function wheel(d, x, y, z, diameter, color = red) {
  d('ring', color, x, y, z, diameter, diameter, diameter * .52);
  for (let k = 0; k < 3; k++)
    d('box', color, x, y, z, diameter * .72, .04, .047, 0, 0, k * Math.PI / 3);
  d('round', nickel, x, y, z + .03, diameter * .2, .098, diameter * .2, half);
}

function bulkhead(d, x, y, cross, lower) {
  const high = y < 42 && !cross;
  const h = high ? 1.72 : cross ? .85 : .49;
  const n = cross ? y : x;
  const paint = lower ? rust : patina;
  d('box', ink, 0, h * .49, 0, 1, h, .86);
  d('box', n % 5 ? steel : hull, 0, h * .5, 0, .96, h - .04, .91);
  // Parallel bus lines read as continuous bands from the overview.
  d('box', paint, 0, h * .58, 0, 1, h * .33, .95);
  d('box', (n % 6) ? hull : red, 0, h, 0, .99, .1, .99);
  d('box', nickel, 0, h + .066, -.34, .98, .04, .073);
  d('box', n % 7 ? rust : ochre, 0, h + .083, .23, 1, .1, .117);
  if (n % 3 === 0 || cross && n % 2 === 0) {
    d('box', ink, -.36, h / 2, 0, .2, h + .33, 1.05);
    d('box', steel, -.36, h / 2, 0, .127, h + .37, 1.1);
    d('box', ochre, -.36, h + .15, .12, .138, .093, .68);
  }
  if (!high) return;
  for (const [a, color] of [[.25, rust], [1.4, ink]]) {
    d('round', color, 0, a, .51, .13, 1, .13, 0, 0, half);
    if (x % 2) d('round', nickel, .33, a, .51, .18, .088, .18, 0, 0, half);
  }
  if (n % 5 === 1) {
    d('round', ink, 0, .87, .5, .82, .18, .82, half);
    d('ring', tan, 0, .87, .62, .75, .75, .4);
    d('round', 0x103246, 0, .87, .625, .49, .05, .49, half);
    d('glow', 0x53c2b9, -.06, 1, .66, .22, .066, .025, 0, 0, .48);
  } else if (n % 5 === 3) {
    d('box', ink, 0, 1.43, .58, .92, .29, .18);
    d('glow', flame, 0, 1.43, .68, .68, .126, .07);
  } else if (n % 4 === 2) {
    for (let k = 0; k < 4; k++)
      d('box', ink, 0, .61 + k * .13, .5, .65, .075, .093, .3);
  }
}

// Keep the iris open. The bevel around it is split, like a railway tunnel
// sliced lengthwise, so no lintel hides a person in the door.
function portal(d) {
  for (const i of sides) {
    d('box', ink, i * .63, .49, 0, .33, .98, .54);
    d('box', red, i * .63, .47, 0, .22, .94, .61);
    d('box', ochre, i * .55, 1, 0, .16, .43, .6, 0, 0, i * .69);
    d('glow', amber, i * .63, .72, 0, .19, .092, .652);
    d('box', nickel, i * .51, .23, 0, .12, .42, .65, 0, 0, -i * .27);
    for (let j = -2; j <= 2; j++)
      d('box', j % 2 ? ink : ochre, j * .18, .017, i * .34, .15, .028, .17, 0, .24);
  }
}

function hatch(d, upward) {
  d('round', ink, 0, .036, 0, 1, .076, 1);
  d('ring', ochre, 0, .09, 0, 1.08, 1.08, .55, half);
  for (const i of sides) {
    d('round', nickel, i * .224, upward ? .69 : .18, -.32, .06, upward ? 1.4 : .39, .06);
    d('glow', amber, i * .224, upward ? 1.35 : .37, -.32, .094, .053, .094);
  }
  for (let j = 0; j < (upward ? 6 : 2); j++)
    d('box', j % 2 ? tan : ochre, 0, .13 + j * .206, -.32, .46, .06, .092);
  d('box', ink, 0, .052, .65, .72, .045, .36);
  for (const i of sides)
    d('glow', amber, i * .112, .081, .65, .33, .028, .083, 0, (upward ? -1 : 1) * i * .59);
}

function engine(d, shaft = false) {
  d('box', ink, 0, .12, 0, .95, .24, .93);
  d('round', steel, 0, .48, 0, .76, .93, .76, 0, 0, half);
  for (const i of sides) {
    d('round', rust, i * .39, .48, 0, .84, .107, .84, 0, 0, half);
    d('round', ink, i * .48, .48, 0, .62, .11, .62, 0, 0, half);
    d('round', shaft ? nickel : ochre, i * .54, .48, 0, .38, .086, .38, 0, 0, half);
    if (shaft) {
      d('round', nickel, i * 1.21, .48, 0, .22, 1.33, .22, 0, 0, half);
      for (let j = 0; j < 5; j++) {
        d('ring', tan, i * (.7 + .25 * j), .48, 0, .4, .4, .32, 0, half);
        d('ball', j % 2 ? bone : steel, i * (.79 + .25 * j), .58, .12, .174, .31, .17);
      }
    } else {
      for (let j = -1; j <= 1; j++) {
        d('round', patina, j * .248, .82, i * .22, .226, .55, .221, i * .45);
        d('round', nickel, j * .248, 1.07, i * .34, .23, .096, .23, i * .45);
      }
    }
  }
  if (!shaft) {
    d('box', red, 0, 1.045, 0, .9, .215, .255);
    d('round', ink, -.35, 1.21, -.19, .13, .52, .13);
    d('round', tan, -.35, 1.44, -.19, .18, .102, .18);
    d('glow', amber, 0, .52, .394, .37, .1, .05);
  }
}

function powerPack(d, ballast) {
  d('box', ink, 0, .38, 0, .975, .76, .84);
  d('box', patina, 0, .41, 0, .867, .53, .9);
  if (ballast) {
    d('box', steel, 0, .96, -.2, .88, .53, .26);
    for (let j = -1; j <= 1; j++) {
      d('round', nickel, j * .26, .79, .228, .045, .39, .045, j * .67);
      d('ball', j ? red : ochre, j * .26, .987 - Math.abs(j) * .041, .228 + j * .121, .18, .18, .18);
      d('glow', j ? amber : green, j * .26, 1.14, -.056, .147, .074, .04);
    }
    wheel(d, 0, .39, .5, .52);
  } else {
    for (const i of sides) {
      d('round', i < 0 ? red : nickel, i * .29, .81, 0, .19, .17, .19);
      d('box', rust, i * .295, .4, 0, .07, .815, .95);
    }
    for (let j = 0; j < 3; j++)
      d('glow', j === 2 ? amber : green, j * .11 - .11, .42, .46, .075, .21, .034);
  }
}

function consoleDesk(d, kind) {
  const sonar = kind === 'sonar';
  d('box', steel, 0, .34, -.072, .94, .68, .69);
  d('box', ink, 0, .64, .29, .96, .14, .3);
  d('box', patina, 0, .96, -.13, .98, .72, .55);
  d('box', ink, 0, 1, .153, .871, .55, .085);
  if (sonar) {
    d('ring', nickel, 0, 1, .21, .704, .704, .364);
    d('round', 0x0b382c, 0, 1, .245, .5, .037, .5, half);
    d('ring', jade, 0, 1, .264, .28, .28, .05);
    d('glow', green, -.096, .88, .28, .046, .046, .018);
  } else if (kind === 'radio') {
    for (const i of sides) {
      d('round', bone, i * .197, 1.08, .21, .33, .068, .33, half);
      d('round', ink, i * .197, 1.08, .255, .17, .042, .17, half);
    }
    d('round', nickel, .34, 1.58, -.21, .04, .83, .04, 0, 0, -.2);
    d('glow', amber, 0, .832, .202, .58, .063, .029);
  } else {
    d('box', 0x154854, 0, 1.011, .21, .72, .42, .053);
    for (let j = 0; j < 4; j++)
      d('glow', j ? cyan : flame, -.113 + j * .03, 1.15 - .089 * j, .246, .346 + j * .06, .04, .022);
  }
  for (let i = 0; i < 6; i++)
    d('box', [red, ochre, nickel, jade, bone, red][i], -.345 + i * .139, .74, .311, .096, .062, .115);
  for (let j = 0; j < 4; j++) d('box', hull, 0, .15 + j * .085, .29, .73, .053, .047);
}

function periscope(d) {
  for (const [r, h, y, color] of [
    [.95, .18, .09, ink], [.76, .12, .23, ochre], [.42, 1.68, 1.1, steel],
    [.55, .16, .72, tan], [.57, .41, 1.1, patina], [.48, .08, 1.51, ochre],
    [.46, .09, 1.88, nickel], [.23, .58, 2.2, tan],
  ]) d('round', color, 0, y, 0, r, h, r);
  for (const i of sides) {
    d('round', nickel, i * .372, 1, 0, .068, .3, .068, 0, 0, half);
    d('round', ink, i * .484, 1, 0, .106, .36, .106);
    d('round', ink, i * .122, 1.14, .303, .18, .272, .18, half);
    d('glow', cyan, i * .122, 1.14, .445, .089, .089, .025);
  }
  d('box', hull, 0, 2.44, .092, .36, .32, .53);
  d('glow', amber, 0, 2.45, .365, .25, .099, .04);
}

function throne(d) {
  d('round', steel, 0, .24, 0, .74, .48, .69);
  d('box', ink, 0, .51, 0, .94, .14, .85);
  d('box', red, 0, .61, .031, .72, .121, .63);
  d('box', rust, 0, 1.12, -.323, .81, 1.21, .21, -.12);
  d('box', red, 0, 1.14, -.2, .581, .91, .104, -.12);
  for (let j = -3; j <= 3; j++) {
    const h = 2 - Math.abs(j) * .113;
    d('cone', j % 2 ? bone : tan, j * .17, h - .09, -.39, .14, .73, .182, -.17, 0, -j * .245);
    d('ball', jade, j * .122, h - .34, -.21, .125, .13, .119);
  }
  for (const i of sides) {
    d('box', ochre, i * .38, .81, 0, .13, .11, .87);
    d('ball', bone, i * .38, .85, .337, .21, .223, .207);
    d('cone', bone, i * .465, 1.19, -.19, .18, 1.22, .18, 0, 0, -i * .25);
  }
  wheel(d, 0, 1.32, -.073, .49, ochre);
}

function bunk(d, captain) {
  for (const i of sides) for (const j of sides)
    d('box', hull, i * .5, captain ? .25 : .59, j * .36, .077, captain ? .5 : 1.18, .077);
  for (const y of captain ? [.28] : [.21, .91]) {
    d('box', rust, 0, y, 0, 1.15, .118, .788);
    d('box', captain ? red : patina, 0, y + .109, 0, 1.04, .136, .7);
    d('ball', bone, -.32, y + .23, 0, .31, .148, .56);
    for (const i of sides)
      d('box', captain ? ochre : tan, .22 + i * .134, y + .133, 0, .055, .155, .734);
    if (!captain) d('box', jade, .088, y - .025, .391, .38, .392, .048, -.1);
  }
}

function torpedo(d, x, z, wrapped) {
  d('round', patina, x, .69, z, .47, 1.22, .47, 0, 0, half);
  d('ball', red, x + .59, .69, z, .57, .481, .47);
  d('cone', tan, x - .675, .69, z, .426, .441, .427, 0, 0, half);
  for (const i of sides) {
    d('box', ink, x + i * .39, .178, z, .119, .379, .65);
    d('ring', rust, x + i * .39, .69, z, .69, .69, .47, 0, half);
    d('round', bone, x + i * .227, .69, z, .484, .064, .484, 0, 0, half);
  }
  for (let i = 0; i < 4; i++) d('box', nickel, x - .74, .69, z, .218, .627, .041, i * .79);
  if (wrapped) {
    for (let i = -2; i <= 2; i++)
      d('ring', i % 2 ? jade : 0x668746, i * .125, .69, 0, .642, .64, .28, .23 * i, half, -.19);
    d('glow', amber, .66, .82, .167, .113, .09, .09);
  }
}

// Pressure vessel behind the walkway. A trefoil and glowing fuel rods are
// large enough to recognise even when both battery banks are in the frame.
function reactor(d) {
  for (const i of sides) {
    d('round', rust, i * 1.57, 1.65, 0, .45, 3.3, .45);
    d('round', ochre, i * 1.32, 3.23, 0, .45, .97, .45, 0, 0, half);
    d('ball', red, i * 1.57, 3.23, 0, .518, .523, .51);
    d('round', nickel, i * 1.87, 1.39, .03, .15, 2.71, .15);
    d('round', steel, i * 2.1, 2.69, .03, .15, .55, .15, 0, 0, half);
    for (let k = 0; k < 3; k++)
      d('round', ink, i * 1.57, 1 + .82 * k, 0, .573, .19, .573);
  }
  d('round', ink, 0, 1.91, 0, 1.792, 3.742, 1.559);
  for (const [y, color, w, h] of [
    [.38, steel, 2.54, .76], [.82, rust, 2.34, .18], [.99, ochre, 2.15, .21],
    [1.32, hull, 2.1, .49], [1.58, jade, 2.08, .11], [3.05, steel, 2.25, .46],
    [3.34, ink, 2.36, .19], [3.52, ochre, 2.14, .22], [3.69, steel, 2.08, .17],
  ]) d('round', color, 0, y, 0, w, h, w * .84);
  d('cone', patina, 0, 4.04, 0, 1.91, .61, 1.5);
  for (let k = 0; k < 12; k++) {
    const a = k * Math.PI / 6, x = Math.sin(a), z = Math.cos(a) * .83;
    d('glow', green, x * .931, 2.21, z * .931, .344, 1.23, .216, 0, a);
    d('glow', 0xf1ffba, x * 1.05, 2.21, z * 1.05, .095, 1.19, .076, 0, a);
    d('box', steel, x, 3.322, z, .131, .846, .36, 0, a);
    d('box', ink, x * 1.066, .99, z * 1.066, .19, .221, .095, 0, a, .31);
    d('round', nickel, x * .666, 3.954, z * .666, .178, .478, .178);
  }
  d('round', ink, 0, 1.33, .962, 1.13, .23, 1.13, half);
  d('round', amber, 0, 1.33, 1.087, 1, .091, 1, half);
  for (let k = 0; k < 3; k++) {
    const a = k * Math.PI * 2 / 3;
    d('cone', ink, .275 * Math.sin(a), 1.33 - .275 * Math.cos(a), 1.133, .418, .35, .074, 0, 0, a);
  }
  d('round', ink, 0, 1.33, 1.152, .18, .056, .18, half);
}

function meal(d, chart) {
  d('round', steel, 0, .26, 0, .346, .52, .346);
  d('box', rust, 0, .55, 0, 1, .156, .82);
  d('box', chart ? bone : tan, 0, .65, 0, .89, .048, .684, 0, .055);
  if (chart) {
    for (const i of sides)
      d('round', bone, i * .38, .69, 0, .122, .69, .122, half);
    for (let i = 0; i < 7; i++) {
      d('box', patina, -.25 + i * .071, .678, Math.cos(i * .6) * .146, .063, .021, .049);
      if (i % 3 === 0) d('round', red, -.25 + i * .071, .723, Math.cos(i * .6) * .146, .063, .113, .063);
    }
  } else {
    d('round', bone, -.09, .697, .042, .53, .057, .53);
    d('ball', nickel, -.087, .748, .022, .36, .105, .122);
    d('cone', steel, -.25, .757, .02, .133, .149, .181, 0, 0, -half);
    d('round', jade, .274, .804, -.139, .149, .265, .149);
    d('round', jade, .274, .955, -.139, .079, .148, .079);
  }
}

function locker(d, type) {
  const cold = type === 'fridge', safe = type === 'cabinet';
  const h = safe ? .8 : 1.39;
  d('box', cold ? jade : steel, 0, h * .5, 0, .856, h, .789);
  d('box', ink, 0, h * .5, .427, .75, h * .9, .092);
  if (safe) {
    d('box', steel, .442, .375, .65, .624, .657, .124, 0, 1.07);
    d('box', bone, 0, .245, .475, .312, .128, .06, -.43);
    d('round', ochre, -.212, .252, .489, .132, .055, .132, half);
  } else {
    d('box', cold ? bone : patina, 0, .56, .457, .719, 1, .112);
    d('box', nickel, .253, .76, .542, .06, .34, .072);
    for (let k = 0; k < 3; k++) d('box', nickel, 0, 1.138 + k * .068, .487, .571, .039, .035);
    if (cold) d('box', red, -.18, .788, .527, .181, .205, .037, 0, 0, .32);
  }
}

function furnishing(d, type, x, lower, v) {
  switch (type) {
    case 'engine': return engine(d, lower);
    case 'generator': return powerPack(d, !lower);
    case 'battery': return powerPack(d, false);
    case 'chair': return x === 73 ? throne(d) : prop(d, type, v);
    case 'table': return meal(d, x === 75);
    case 'scope': return periscope(d);
    case 'bed': return bunk(d, x === 84);
    case 'console':
    case 'terminal':
    case 'radio': return consoleDesk(d, x === 84 ? 'sonar' : type);
    case 'fridge':
    case 'locker':
    case 'cabinet': return locker(d, type);
    case 'tank':
      if (x === 98) return torpedo(d, 0, 0, true);
      for (const side of sides) torpedo(d, 0, side * .465, false);
      return;
    case 'pipe':
      d('round', rust, 0, .21, 0, .35, .841, .35, 0, 0, half);
      for (const i of sides) d('round', nickel, i * .291, .21, 0, .433, .092, .433, 0, 0, half);
      d('round', steel, 0, .494, 0, .276, .691, .276);
      d('round', ink, 0, .843, 0, .359, .116, .359);
      return;
    case 'stove':
      d('box', steel, 0, .38, 0, .945, .756, .82);
      d('box', ink, 0, .36, .43, .73, .452, .097);
      d('glow', red, 0, .35, .49, .6, .211, .051);
      for (const i of sides) d('round', ink, i * .206, .773, 0, .362, .047, .362);
      d('round', nickel, .197, .91, 0, .374, .29, .374);
      d('round', rust, .197, 1.061, 0, .325, .036, .325);
      d('round', ink, -.292, 1.17, -.273, .158, .864, .158);
      return;
    case 'net':
      for (const i of sides) for (let k = -2; k <= 2; k++)
        d('box', i > 0 ? tan : jade, 0, .064 + .014 * i, .127 * k, .745, .036, .037, 0, i * .44);
      return;
    case 'candle': return prop(d, 'candles');
    default: return prop(d, type, v);
  }
}

const spotHeight = {
  scope: 2.6, radio: 1.96, generator: 1.22, chair: 2.23, terminal: 1.32,
  table: .81, cabinet: .8, fridge: 1.4, debris: .41,
};

export function covilInterior(world, s, cols, at, occupied, visible, hitbox) {
  const lower = covilLevel(s) === -2;
  const doors = lower ? [61, 74] : [51, 59, 66, 78, 86, 94];
  const tile = (x, y) => s.tiles[y * cols + x];
  function lamp(x, y, h, color, power) {
    if (visible(x, y)) world.arkLamps.push([x, heightAtCell(s, x, y) + h, y, color, power]);
  }
  for (let i = 0; i < s.tiles.length; i++) {
    const t = s.tiles[i];
    if (t === 'X') {
      occupied.add(i); // void around the cutaway, no generic rock border
      continue;
    }
    const x = i % cols, y = Math.floor(i / cols);
    if (!visible(x, y) || t === '?' || s.walls?.[x + ',' + y]) continue;
    if (t === 'U') {
      occupied.add(i);
      const cross = (doors.includes(x) && y > (lower ? 39 : 37) && y < (lower ? 47 : 49))
        || (y === 43 && (tile(x, y + 1) === 'U' || tile(x, y - 1) === 'U'));
      bulkhead(at(x + .5, y + .5, 1, 1, 1, cross ? half : 0), x, y, cross, lower);
    } else if (t === 'L') {
      occupied.add(i);
      hatch(at(x + .5, y + .5), lower || x === 70);
      lamp(x + .5, y + .5, 1.4, amber, 3.1);
    } else if (t === 'R') {
      occupied.add(i);
      const d = at(x + .5, y + .5);
      for (let n = 0; n < 6; n++)
        d('glow', n % 2 ? green : 0x7bc12c, seed(x, y, n) * .75 - .38, .021,
          seed(y, x, n) * .85 - .42, .1 + .18 * seed(x, y, n + 4), .018, .059);
    } else if (t === 'x' && y === 43) {
      const d = at(x + .5, y + .5, 1, 1, 1, doors.includes(x) ? half : 0);
      if (doors.includes(x)) portal(d);
      else for (const i of sides)
        d('box', x % 4 ? ochre : bone, 0, .012, i * .407, .814, .016, .073);
    } else if (!lower && x === 82 && (y === 42 || y === 44) && t === 'x') {
      portal(at(x + .5, y + .5));
    } else if (!lower && t === '.' && x >= 96) {
      occupied.add(i);
      const d = at(x + .5, y + .5);
      d('ring', tan, 0, .073, 0, .85, .79, .35, half);
      for (let k = 0; k < 3; k++)
        d('ball', k ? bone : jade, .17 * Math.cos(2.1 * k), .19, .17 * Math.sin(2.1 * k), .242, .357, .239);
    }
  }
  for (const { type, x, y, w = 1, h = 1, v = 0 } of s.details || []) {
    let seen = false;
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
      occupied.add(j * cols + i);
      seen ||= visible(i, j);
    }
    if (!seen) continue;
    const angle = type === 'scope' || type === 'radio' || type === 'chair' && x === 73 ? .68 : 0;
    const draw = at(x + w * .5, y + h * .5, 1, 1, 1, angle);
    draw('shade', ink, 0, .01, 0, w, 1, h * .88);
    furnishing(draw, type, x, lower, v);
    hitbox(world.view.spots?.find(p => p.x === x && p.y === y && !p.ark), x, y, w, h, spotHeight[type] || 1);
  }
  if (lower) {
    if (visible(67, 39) && tile(67, 39) === 'U') reactor(at(67.5, 39.5));
    lamp(67.5, 40.89, 2, 0x93ff4a, 11);
    lamp(66.76, 43.27, 1.38, green, 7.5);
    lamp(59.3, 45.62, 1.5, cyan, 4.6);
    lamp(79.4, 45.33, 1.44, amber, 5);
  } else {
    lamp(48.45, 45.76, 1.31, cyan, 5.3);
    lamp(53.8, 39.97, 1.53, 0xff6136, 6);
    lamp(64.5, 39.1, 1.51, amber, 5.5);
    lamp(72.5, 41.81, 1.77, cyan, 6.2);
    lamp(73.85, 47.36, 1.68, 0xff9d41, 7.3);
    lamp(83.97, 39.53, 1.39, cyan, 6.1);
    lamp(90.5, 39.6, 1.68, amber, 4);
    lamp(97.1, 43.61, 1.38, amber, 6.7);
  }
}

// Phase is supplied by the main renderer, including the reduced motion pose.
export function emitInterior(s, batch, visible, seconds, cols) {
  const lower = covilLevel(s) === -2;
  function anchor(x, z) {
    if (!visible(x, z)) return false;
    batch.at(x, heightAtCell(s, x, z) + .009, z);
    return true;
  }
  if (!lower && anchor(84.5, 38.5)) {
    const a = seconds * 2.38;
    batch.put('glow', green, .109 * Math.sin(a), 1 + .109 * Math.cos(a), .291, .025, .231, .022, 0, 0, -a);
  }
  if (lower && anchor(67.5, 39.5)) {
    const a = seconds * 1.6;
    for (let k = 0; k < 3; k++)
      batch.put('glow', amber, .782 * Math.sin(a + k * 2.094), 3.23, .71 * Math.cos(a + k * 2.094),
        .204, .124, .205);
  }
  for (let k = 0; k < 16; k++) {
    const t = (seconds * .78 + seed(3, k, 7)) % 1;
    const x = (lower ? 75 : 43) + seed(k, 7) * 7.8, z = 40 + seed(k, 4) * 7;
    if (s.tiles[Math.floor(z) * cols + Math.floor(x)] === '~' && anchor(x, z)) {
      if (t < .67) batch.put('glow', cyan, 0, 1.64 - t * 2.4, 0, .028, .126, .028);
      else batch.put('base', 0x83c1bf, 0, .032, 0, t - .65, 1, t - .65);
    }
    if (lower && anchor(66.06 + .856 * seed(k, 2) + k % 2, 42.07 + 1.856 * seed(k, 3))) {
      const r = .083 * Math.sin(t * Math.PI);
      batch.put('glow', k % 2 ? green : 0xeeff99, .056 * Math.sin(6 * t), t * 1.36, 0, r, r, r);
    }
  }
  if (lower ? anchor(79.5, 44.5) : anchor(53.15, 39.31))
    for (let i = 0; i < 6; i++) {
      const t = (seconds * .47 + i / 6) % 1, r = .19 * Math.sin(Math.PI * t);
      batch.put('stone', 0x92b0af, t * t * .61, (lower ? .1 : 1.47) + 1.91 * t, 0, r, r * 1.63, r, .7, t * 6);
    }
}
