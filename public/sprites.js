import { isMonster, monsterCanvas, monsterGrid } from './monster-art.js';
import './saurian-art.js'; // registers the Saurians' art with the monsters
// Hand-pixelled 32x32 miniatures. The same indexed pixels drive the board and picker.
const inks = {
  k: '16151c',
  d: '302835',
  v: '574451',
  u: '907174',
  w: 'fff2cc',
  s: 'b9c9b9',
  g: '718688',
  b: '39505a',
  r: '852e32',
  R: 'df4935',
  o: 'ff8643',
  y: 'ffd061',
  l: 'c18948',
  c: '754130',
  t: 'b5643e',
  p: 'f5a46c',
  h: 'ffd09a',
  m: '37493d',
  a: '72804c',
  f: 'b3b962',
  n: '97ee61',
  j: '267479',
  J: '41d6cf',
  i: 'b2ffff',
  z: '995089',
  Z: 'f59bb1',
};
export const clothes = {
  enforcer: 'rRo',
  gearhead: 'lyw',
  stalker: 'maf',
  fixer: 'jJi',
  doghandler: 'cth',
  chronicler: 'bsw',
  boss: 'rRy',
  slave: 'cpu',
  ghoul: 'mfn',
  cultist: 'vZz',
  helldriver: 'cto',
  morlock: 'bgJ',
  cannibal: 'rRp',
  nomad: 'lyh',
  exile: 'vzZ',
  arkmutant: 'gsh',
  merchant: 'coy',
  medic: 'gsw',
  mechanic: 'roy',
  chief: 'rRy',
  archivist: 'vZs',
  scribe: 'bjJ',
  elder: 'maf',
  oracle: 'zZy',
  novice: 'vzu',
  trader: 'jJs',
  dealer: 'roy',
};
const masks = Object.create(null);
// The front view as ink letters (see `inks`), '' = transparent.
export function letters(id) {
  const grid = Array.from({ length: 32 }, () => Array(32).fill(''));
  const dot = (x, y, c) => {
    if (grid[y] && x >= 0 && x < 32) grid[y][x] = c;
  };
  function rect(x, y, w, h, c) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) dot(i, j, c);
  }
  function stamp(x, y, rows) {
    rows.split('/').forEach((row, j) =>
      [...row].forEach((c, i) => {
        if (c !== '.') dot(i + x, j + y, c);
      }),
    );
  }
  function line(x, y, a, b, c, size = 1) {
    const n = Math.max(Math.abs(a - x), Math.abs(b - y), 1);
    for (let i = 0; i <= n; i++)
      rect(Math.round(x + ((a - x) * i) / n), Math.round(y + ((b - y) * i) / n), size, size, c);
  }
  function block(x, y, w, h, c) {
    rect(x + 1, y, w - 2, h, c);
    rect(x, y + 1, w, h - 2, c);
  }
  const human = Object.hasOwn(clothes, id) && clothes[id];
  if (human) {
    const [shade, mid, lit] = human;
    const wide = ['chief', 'boss', 'enforcer', 'cannibal', 'helldriver'].includes(id) ? 2 : 0;
    const hood = [
      'oracle',
      'novice',
      'scribe',
      'stalker',
      'doghandler',
      'cultist',
      'nomad',
      'exile',
      'ghoul',
    ].includes(id);
    const skin =
      id === 'ghoul' ? 'a' : id === 'morlock' ? 'g' : ['boss', 'fixer', 'arkmutant'].includes(id) ? 't' : 'p';
    // Backpack and layered boots
    if (['gearhead', 'stalker', 'trader', 'nomad'].includes(id))
      stamp(
        3,
        10,
        '..llttt/.lplltcc/ltccctcc/tggggtcg/tggbbtcg/bbbdbtcc/ctllltcc/ctccctcc/cwttctcc/ctccctcc/.cccctcc/..bbbbbb',
      );
    stamp(
      9,
      21,
      '..bbbbddbbbb/.ggbbkdkkbgb/.bbgbk...bbb/.dgdbk...bgb/.cltck...tcc/.vdddk...dddv/.ggvdk...dgvg/ggbbdk...dbbbg/bbbbbk...dddbb',
    );
    if (['chronicler', 'boss', 'cultist', 'nomad'].includes(id)) {
      block(8 - wide, 18, 16 + 2 * wide, 9, shade);
      for (let x = 9 - wide; x < 23 + wide; x += 4) line(x, 21, x - 1, 26, mid);
      rect(15, 21, 3, 6, 'd');
    }
    block(9 - wide, 13, 14 + 2 * wide, 10, shade);
    block(11 - wide, 14, 10 + wide, 7, mid);
    rect(15, 14, 2, 8, 'd');
    rect(14, 15, 1, 6, lit);
    for (const x of [7 - wide, 21 + wide]) {
      block(x, 14, 5, 8, shade);
      rect(x + 1, 15, 3, 3, mid);
      rect(x + 1, 15, 2, 1, lit);
      rect(x, 19, 5, 2, 'd');
      rect(x + 1, 19, 2, 1, 'g');
      stamp(x, 21, '.ppt./tpppc/.ccc.');
    }
    stamp(9, 21, 'ccttcccyyccccc/clllcdkllkdclc/.cccd......ccc');
    line(11, 14, 20, 20, 'c', 2);
    line(11, 14, 20, 20, 'l');
    stamp(15, 17, 'gws/sgb/bbb');
    // Face and scarf
    block(10, 4, 13, 10, 'c');
    block(11, 5, 12, 8, skin);
    rect(12, 10, 2, 2, skin);
    rect(18, 9, 1, 2, 'h');
    rect(14, 9, 2, 2, 'k');
    rect(20, 9, 2, 2, 'k');
    rect(16, 12, 4, 1, 'c');
    rect(11, 13, 11, 2, shade);
    rect(12, 13, 6, 1, lit);
    if (hood) {
      block(8, 3, 16, 6, shade);
      block(10, 2, 12, 4, mid);
      rect(12, 1, 8, 1, mid);
      line(10, 5, 13, 2, lit);
      rect(14, 2, 4, 1, lit);
      rect(8, 6, 4, 7, shade);
      rect(9, 6, 1, 5, mid);
      rect(11, 7, 12, 2, 'd');
      rect(12, 8, 2, 1, shade);
      rect(22, 5, 2, 5, shade);
    } else {
      stamp(9, 2, '....dddddd/...vvvuvvdd/.vvuvvvvvdddv/uvvvvddvdvvvd/vvddvv.d..dvd/dddvd......d./.ddv/.dd/.dv');
    }
    switch (id) {
      case 'enforcer':
        stamp(12, 1, '....RoRR/...RoyoRR/..RoyooRr/..RooRRr/..RRrRr/...rr');
        stamp(10, 8, 'bgggggggggbbb/bbbRRokkkbbkb/..kdrrk...k../...kkk.......');
        for (const x of [4, 21]) stamp(x, 12, '..s..s../..g..g../.wssggg./sggggbbb/gbbbbdbb/.rrRrrr');
        rect(16, 12, 5, 1, 'w');
        break;
      case 'gearhead':
        stamp(
          8,
          2,
          '....yyyyyyy/...ywyyllyyl/.lyyylllyyylc/lyylcccccclll/cccckkkkkkkkkk/.ckbiJkkbiJJkb/.ckJJjkkJJjbkb/..ckkk..kkkk',
        );
        stamp(10, 14, 'yyy....yyy/.yl....ly/.lyggggyl/.llbbbbll/.lylsblly/.llyyyyll');
        stamp(24, 7, '.gs..sg/gs....g/gs...gb/.ssggbb/..ggbb/...gb/...gb/...gb/...gb/...gb/...gb/...gb/...gb');
        break;
      case 'stalker':
        stamp(
          10,
          7,
          '..bbbbbbbbbbbb/.kkiJJJkkJJiJk/bbkJJjjkkjjJkk/..dkkkgggkkkd/..bbbgssggbb/..gsbkgbgbsg/..gbbkkkkbbg/...bbgggbbb',
        );
        line(8, 16, 5, 19, 's');
        rect(7, 16, 4, 1, 's');
        break;
      case 'fixer':
        stamp(
          6,
          1,
          '......bbbbbbb/.....gjjjjjjjb/....bJJjjjjjjbb/....byyyyyyyyyb/..bbgggggggggggb/bbbgggggggggggggbbb/..bbbbbbbbbbbbbbbb',
        );
        stamp(12, 8, 'kkkkkkkykkkk/.kbiJk..kJJk/..kkk....kkk');
        stamp(19, 18, '..y..y/.ywyoyy/ylylyll/.yyyyy/..ll');
        rect(11, 11, 1, 3, 'y');
        break;
      case 'doghandler':
        stamp(
          8,
          1,
          '....cccttcc/..cttlltttcc/.cttlcccccctc/cttccccccccttc/ctc..cc....ccc/.c..c..c.c.c./...c......c',
        );
        stamp(9, 12, '.rRrrrrrrrrrr/rRooooRRRRrr/rRRRRoRRrrr/rRr.rrRrr/Rr...rr/r');
        stamp(20, 17, '.lll./lyyyl/ly.yl/ly.yl/.lll./..cc/...c/...cc');
        break;
      case 'chronicler':
        stamp(
          9,
          2,
          '....ssssss/..swwsswwwsg/.swwssgggsssg/swwsgggggggggg/ssggg...gggggg/sggg......ggg/ggg/ggg/gg',
        );
        stamp(12, 8, '.kkk...kkk/kJiwkkkJiwk/kJsgk.kJsgk/.kkk...kkk');
        stamp(12, 11, 'ss....ss...s/.ggssswssssg/..gggggsssg/...ssggggg/.....sggg/......gg');
        stamp(17, 17, 'cccccccll/cwhhhhhlc/cwllllhlc/cwhhhhhlc/cwlllwhlc/cwhhhhhlc/cttttttcc/ccccccccc');
        break;
      case 'boss':
        stamp(9, 2, '...kkkkkkkk/.kggbbbbbbbk/kgbbbbywyybbk/kbbbbbyyybbbk/.kkkkkkkkkkkkk/....bbbbbbbbbb');
        stamp(12, 8, '....k....kkk/.....k..kkkk/......kkkkk/.......kkk');
        for (const x of [4, 19]) stamp(x, 13, '..yyyyy/.ywwylll/lllyylll/.tltltlt');
        line(12, 15, 16, 19, 'y');
        line(16, 19, 21, 14, 'y');
        rect(15, 19, 3, 2, 'l');
        break;
      case 'slave':
        stamp(9, 2, '....tttttt/..tpphhhppt/.tphhhppppppt/tppppppptpppt/tppppptpppptt/tppppptttpppt');
        stamp(9, 12, 'bbbbbbbbbbbbbb/bgsbgssgggbgbb/.bbbbbbbbbbbb');
        for (let j = 0; j < 4; j++) stamp(5 + (j % 2), 21 + j * 2, 'sgg/g.b/bbb');
        rect(14, 16, 5, 4, 't');
        line(12, 15, 20, 20, 's', 2);
        break;
      case 'merchant':
        stamp(8, 2, '..yyyyyyyyyy/.yyoolllloooy/yyoyyyyyyyyoyy/cccccccccccccc/yyccyyccyyccyy');
        stamp(9, 11, '..cccccccccccc/..cppccccppcc/...ccccyyccc');
        // Patched shoulder bag, brass clasp and a pair of salvaged lenses.
        line(10,14,21,21,'c',2);
        line(10,14,21,21,'l');
        stamp(18, 17, '.ccccccc/cylllllc/cwwyyylc/cccyyccc/cllylllc/.cccccc');
        stamp(11, 6, 'kkkkk.kkkkk/ksgbkkksgbk/kgbbk.kgbbk/.kkk...kkk');
        break;
      case 'medic':
        stamp(9, 2, '..ssssssssss/.swwwwRRwwwws/swwwwRRRRwwwws/swwwwwRRwwwwws/ggssssssssssgg');
        rect(12, 11, 11, 3, 'J');
        rect(14, 12, 7, 1, 'i');
        stamp(18, 18, '..gggg../.swwwws./swwwRRwws/swwRRRRws/swwwRRwws/sgggggggs');
        break;
      case 'mechanic':
        stamp(
          9,
          1,
          '...oRRRRRo/...yyyyyyy/..yooyoyoyy/.oyyyyyyyyyo/oyyyyyyyyyyyyo/kkggggkkggggkk/.kiJJjkkJiJjk/.kkkkkkkkkkkk',
        );
        line(6, 23, 4, 10, 'b', 3);
        line(6, 22, 4, 10, 's');
        stamp(2, 7, 'gg...gg/wg...sg/ws...sg/.wsssg/.gssgg/..ggg');
        break;
      case 'chief':
        stamp(8, 1, 'y......y......y/yy....yyy....yy/yyyyyyyyyyyyyyy/yooyyyoRoyyyoyy/ccccccccccccccc');
        rect(11, 10, 12, 1, 'k');
        rect(19, 9, 3, 3, 'k');
        for (const x of [4, 21]) stamp(x, 13, '..wwww/.wwwwwss/ssyysssg/.lyyyll');
        stamp(13, 17, '..yy/.ywwy/yyRRyy/.yyyy');
        break;
      case 'archivist':
      case 'scribe':
        stamp(11, 8, 'gggggg.gggggg/gwiiggggwiigg/gJJjg..gJJjg/.ggg....ggg');
        stamp(17, 16, 'ccccccccc/cwwwwwwhc/cwllllwhc/cwwwwwwhc/cwllllwhc/cwwwwwwhc/ccccccccc');
        if (id === 'scribe') {
          line(7, 22, 4, 11, 'l');
          stamp(2, 7, '...w/..ww/.www/www/.w');
        } else {
          rect(10, 4, 13, 2, 'Z');
          rect(9, 5, 3, 9, 'z');
        }
        break;
      case 'elder':
        stamp(10, 2, '....ssssss/..swwwwwwsss/.swssssswwsss/.ss.......sss/.gs........ss');
        stamp(10, 11, 'ss...ssss...ss/ssssswwwwsssss/.sswwsswwwwss/..sswwwsswws/...gswwwwws/....gsswws/......sss');
        line(5, 12, 5, 29, 'l', 2);
        block(4, 9, 4, 4, 'J');
        break;
      case 'oracle':
      case 'novice':
        block(10, 6, 13, 8, 'k');
        stamp(12, 8, '...zzz.../..zZZZz../.zZiwiZz./..zZZZz../...zzz...');
        if (id === 'oracle') for (let x = 6; x < 26; x += 4) line(16, 6, x, 1, 'y');
        break;
      case 'dealer':
        stamp(
          8,
          2,
          'rrr...oooo...rrr/roorooyyyyooroor/.orroyrrrryorro/.ooroyooryooroo/.royyyooryyyyor/..oryyyyyyyro/..kkyyyyyyykk/..orkkoyokkro/..ywrwwwwwrwy/..ywwwwkwwwwy/...wwskkksww/....wwwwwww',
        );
        rect(14, 15, 5, 6, 'w');
        stamp(13, 15, 'rr...rr/rRRrRRr/rr...rr');
        break;
      case 'trader':
        stamp(10, 1, '..JJJJJJJJ/.iJJjjjjjjj/Jjjjjjjjjjjjb/jjjbbjjjjjbbb/bbbJJJJJJJJJJJJ');
        stamp(18, 16, '..ggg/..bbb/.siiis/sJJiJJj/sJJiJJj/sJJjjjj/sjjjjjj/.bbbbb');
        break;
      case 'cultist':
      case 'ghoul':
      case 'morlock':
        block(12, 7, 11, 6, 'k');
        for (let x of [14, 20]) rect(x, 9, 2, 2, lit);
        if (id === 'ghoul') {
          stamp(12, 10, 'knnkkkkknnk/maafffffaan/.fwkwwkwkf/..w.ww.w');
          stamp(4, 11, '...s..s/..gs.sg/.gbbggb/ggssgggg/bbbbbbb');
          line(10,17,20,22,'c',2);
          for (let i=0;i<4;i++) rect(11+i*2,16+i,1,3,'y');
        }
        if (id === 'cultist') stamp(13, 2, '..y./.ywy/yyyyy/.ywy/..y');
        if (id === 'morlock') stamp(10, 1, '..sg..gg..sg/.sbg..bb..gs/..sg..gg..sg/...bbbbbbbb');
        break;
      case 'helldriver':
        block(8, 3, 17, 10, 'b');
        block(10, 5, 14, 5, 'd');
        rect(11, 6, 12, 2, 'o');
        rect(14, 6, 4, 1, 'y');
        rect(14, 3, 3, 2, 'R');
        rect(13, 11, 9, 1, 's');
        break;
      case 'cannibal':
        stamp(
          10,
          5,
          '..sssswwsssss/.sswwwssssssss/.swwsssssssggg/.sskkkssskkkgs/.sgkkkssskkkgs/..sssskkksssg/...gwwwwwssg/....w.w.w.w',
        );
        break;
      case 'nomad':
      case 'exile':
        rect(11, 11, 12, 3, mid);
        rect(12, 11, 10, 1, lit);
        line(11, 12, 2, 15, mid, 2);
        break;
      case 'arkmutant':
        stamp(8, 1, '..aaaaffffaaa/.afaffffffaaf/..aaaffffaaa/....aaaaaaa');
        rect(20, 9, 2, 2, 'n');
        stamp(7, 13, '.rrrrr/RRoorrR/.RoRrrr/..rRr/...rr');
        stamp(18, 16, 'ggggg/gwssb/gbbbb/ggggg');
        break;
    }
  } else if (['companion', 'zonedog', 'rat', 'beast'].includes(id)) {
    const rat = id === 'rat',
      wild = id === 'beast';
    const [dark, fur, light] = { rat: 'vup', beast: 'rRo', companion: 'clh', zonedog: 'maf' }[id];
    line(8, 19, 3, rat ? 23 : 14, dark, rat ? 2 : 3);
    line(3, rat ? 23 : 14, 1, rat ? 20 : 11, fur, 2);
    for (const x of [10, 20]) {
      rect(x, 20, 3, 9, 'd');
      rect(x, 28, 5, 2, 'v');
    }
    block(6, 16, 17, 8, dark);
    block(7, 15, 14, 6, 'd');
    line(8, 15, 18, 15, 'v');
    for (const x of [6, 17]) {
      line(x + 2, 20, x, 25, fur, 3);
      rect(x, 25, 3, 4, fur);
      rect(x, 28, 5, 2, light);
      dot(x + 2, 29, dark);
    }
    block(6, 19, 5, 4, fur);
    line(7, 19, 9, 19, light);
    if (!rat) stamp(16, 6, 'd.......d/dd.....ddd/dvd....dvd/dvvd..dvvd/ddvdd.dddd');
    else {
      block(16, 11, 6, 6, 'u');
      block(17, 12, 4, 4, 'p');
    }
    const y = rat ? 16 : 10;
    block(17, y, 10, 8, fur);
    block(17, y, 7, 5, 'd');
    rect(20, y + 3, 3, 1, light);
    rect(21, y + 4, 2, 2, 'k');
    dot(22, y + 4, id === 'companion' ? 'w' : 'R');
    block(23, y + 5, 7, 4, light);
    rect(28, y + 5, 3, 2, 'k');
    rect(24, y + 8, 4, 1, dark);
    if (!rat) {
      rect(25, 19, 1, 2, 'w');
      line(19, 18, 21, 21, light, 2);
    }
    if (id === 'companion') stamp(14, 16, '..ooR/...RRRR/...rRRRRRR/.RRRrrrRRR/RR...rrRR/...rRRRr');
    if (wild || id === 'zonedog') for (let x = 8; x < 18; x += 3) line(x, 16, x - 2, wild ? 9 : 13, light, 2);
  } else if (id === 'killertree') {
    for (let x = 2; x < 31; x += 5) {
      line(14, 21, x, 28, 'c', 2);
      line(15, 18, x, 6, 't', 2);
      block(x - 1, 4, 4, 6, 'a');
    }
    block(10, 9, 12, 16, 'c');
    rect(12, 10, 2, 14, 'l');
    for (const [x, y] of [
      [5, 6],
      [12, 2],
      [18, 5],
    ]) {
      block(x, y, 9, 7, 'm');
      rect(x + 1, y, 6, 2, 'f');
    }
    stamp(10, 12, 'nkkkktcckkkkn/.nnnkcccknnn/..kk.....kk/.kkkkkkkkkkk/.kwkwwkkwkwk/.kkkkrrrkkk/..wwkrrkwk');
  } else if (id === 'automaton') {
    for (const x of [6, 20]) {
      rect(x + 1, 19, 4, 9, 'b');
      block(x, 26, 7, 4, 'g');
      rect(x, 27, 5, 1, 's');
    }
    line(19, 9, 22, 2, 'g');
    rect(21, 2, 3, 2, 'R');
    block(5, 7, 22, 16, 'b');
    block(6, 7, 20, 12, 'g');
    rect(8, 7, 15, 2, 's');
    stamp(9, 11, 'kkkkkkkkkkkkkk/krrrRRooyyorrk/kkkkkkkkkkkkkk');
    for (const x of [2, 25]) {
      block(x, 13, 5, 11, 'l');
      rect(x + 1, 14, 3, 4, 'y');
      rect(x, 21, 5, 4, 'b');
    }
    for (let x = 10; x < 22; x += 3) rect(x, 17, 2, 4, 'd');
  } else if (['rotant', 'wasps'].includes(id)) {
    for (const x of [4, 12, 19]) {
      line(x + 3, 18, x, 23, 'v', 2);
      line(x, 23, x - 1, 28, 'd', 2);
    }
    if (id === 'wasps') {
      for (let x of [3, 12]) {
        line(15, 14, x, 4, 's', 5);
        line(16, 14, x, 4, 'i', 2);
      }
    }
    block(3, 13, 14, 9, 'r');
    block(4, 13, 11, 5, id === 'rotant' ? 'R' : 'y');
    for (let x = 6; x < 15; x += 4) line(x, 13, x - 2, 20, 'd', 2);
    block(16, 12, 11, 10, 'm');
    rect(21, 14, 5, 4, 'n');
    rect(23, 14, 2, 2, 'w');
    line(23, 12, 28, 7, 'a');
    stamp(23, 20, 'sg...sg/.sg.sg/..ggg');
  } else {
    const marks = {
      acidrain: '..gggg/.gssgggg/ggggggggg/........./.n..n..n/n..n..n./..n..n.',
      rothotspot: '..nnnnn/.nmnnnmn/nmmnnnmmn/nmmmnmmmn/nnnnmnnnn/nmmnnnmnn/.mmnnnmm/..nnnnn',
      storm: '....iiJ/...iJJ/..iJJ/.iJJJJJJ/....JJJ/...JJJ/..JJ/.J',
      artifact: '...yyy/..ylwwy/.ylwwwwy/yJJJJJJJy/yjJijjJjy/yjjjjjjjy/.yyjjjyy/...yyy',
      loot: '.lllllll/ltgtttgtl/ccgcccgcc/ggggyyggg/ctgtytgtc/ctgtttgtc/ccgcccgcc',
      ruin: '...gg/...gb..gg/gg.ggg.gb/gbggbgggb/ggggggggg/gbggbggbg/ggggggggg/gggbbbggg',
    };
    (marks[id] || marks.loot).split('/').forEach((row, y) =>
      [...row].forEach((c, x) => {
        if (c !== '.') rect(2 + x * 3, 4 + y * 3, 3, 3, c);
      }),
    );
  }
  return grid;
}
// letters -> colours, with a dark outline around the figure
// Warm key on exposed fabric, cold shade along the opposite seam.
const tones = {};
for (const [k,v] of Object.entries(inks)) {
  const tone = rgb => '#' + v.match(/../g).map((a,i) =>
    Math.min(255,Math.round(parseInt(a,16)*rgb[i])).toString(16).padStart(2,'0')).join('');
  tones[k] = [tone([1.32,1.22,1.05]),'#'+v,tone([.68,.74,.87])];
}
function litInk(v,left,right,above) {
  return tones[v][!left || !above ? 0 : !right ? 2 : 1];
}
export function ink(grid) {
  return grid.map((row, y) =>
    row.map((v, x) =>
      v ? litInk(v, row[x-1], row[x+1], grid[y-1]?.[x]) : grid[y - 1]?.[x] || grid[y + 1]?.[x] || row[x - 1] || row[x + 1] ? '#16151c' : '',
    ),
  );
}
export function pixels(id) {
  if (isMonster(id)) return monsterGrid(id);
  return (masks[id] ||= ink(letters(id)));
}
const urls = new Map();
export function spriteUrl(id) {
  // the Zone's monsters are painted on their own, bigger grids
  if (!urls.has(id) && isMonster(id)) urls.set(id, monsterCanvas(id).toDataURL());
  if (!urls.has(id)) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 32;
    const ctx = canvas.getContext('2d');
    pixels(id).forEach((row, y) =>
      row.forEach((v, x) => {
        if (v) {
          ctx.fillStyle = v;
          ctx.fillRect(x, y, 1, 1);
        }
      }),
    );
    urls.set(id, canvas.toDataURL());
  }
  return urls.get(id);
}
