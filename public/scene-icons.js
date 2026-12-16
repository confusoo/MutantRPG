// Little pixel icons for effects, events and weather (10×10, outlined), used on
// the map badges, the GM's panel and the players' bar.
import { INK } from './monster-art.js';

const C = {
  k: INK, w: '#fff2cc', g: '#6c8a2e', G: '#97ee61', b: '#5e4024', B: '#3d2a18', r: '#d24a4a', R: '#852e32',
  o: '#ff8a3d', y: '#ffd061', p: '#b48ad8', P: '#5a2a60', s: '#9aa7b0', S: '#4a4650', c: '#71d6cf', l: '#c8e070',
  n: '#7a5a32', d: '#2a231b', m: '#5a5040',
};
const cloud = '...ssss.../.ssswwss../sswwwwwss./swwwwwwwws/.ssssssss.';
const P = {
  preso: '....g...g./...gGg.gGg/..g.bb..g./...bBBb.../..bB..Bb../.bB....Bb./.b..bb..b./...bBBb.../..bb..bb../.b......b.',
  vozes: '...ppp..../..pwwwp.p./.pwPPwp..p/.pwP.pwp.p/.pwPp.p..p/..pwP.p.p./...pwp..../...pwp..../....p...../..........',
  medo: '..yyyyyy../.yyyyyyyy./yykkyykkyy/yywkyywkyy/yyyyyyyyyy/yyykkkkyyy/yykRRRRkyy/yykRRRRkyy/.yykkkkyy./..yyyyyy..',
  sangrando: '....r...../....r...../...rrr..../...rrr..../..rrwrr.../..rwrrr.../.rrrrrRr../.rrrrrRr../..rrrRr.../...RRR....',
  veneno: '..wwwwww../.wwwwwwww./wwwwwwwwww/wwkkwwkkww/wwkkwwkkww/wwwwkkwwww/.wwwwwwww./..wkwkwk../..wwwwww../G.G....G.G',
  chamas: '....o...../...oo...../...ooo..o./..oyoo.oo./..oyyoooo./.ooyyyooo./.oyywyyoo./.oyywwyyo./.ooyyyyoo./..oooooo..',
  cego: '........../..SSSSSS../.SkkkkkkS./SkkkkkkkkS/SkkSSSSkkS/.SkkkkkkS./..SSSSSS../..s.s.s.s./........../..........',
  tonto: '.y......y./yyy....yyy/.y..ss..y./...s..s.../..s.ss.s../..s.s..s../...s..s.../....ss..../.y......y./yyy....yyy',
  podre: '....ll..../...llll.../...llll.../....ll..../..l.kk.l../.lll..lll./llll..llll/.ll....ll./........../..........',
  lento: '........../....nnnn../...nyyyyn./..nyynnyn./..nynyynn./s.nyyyyn../ss.nnnn.../sssssssss./.sssssssss/..........',
  custom: '....y...../....y...../...yyy..../yyyyyyyyy./.yyyyyyy../..yyyyy.../..yy.yy.../.yy...yy../.y.....y../..........',
  lock: '...ssss.../..s....s../..s....s../.yyyyyyyy./.yyykkyyy./.yyykkyyy./.yyyykyyy./.yyyyyyyy./........../..........',
  rocks: '........../...ss...../..ssSs..../.sssSSs.../.ssSSSs.nn/..sSSs.nnn/ss....snnn/sSs..ssSn./sSSsssSSs./..........',
  mud: '........../........../...n....../..nmn..n../.nmmmnnmn./nnnnnnnnnn/nmnnmnnmnn/nnnmnnnnmn/.nnnnnnnn./..........',
  rain: cloud + '/.c..c..c./c..c..c.../.c..c..c./c..c..c...',
  storm: cloud + '/....yy..../...yy...../..yyyy..../....y.....',
  acid: cloud + '/.l..l..l./l..l..l.../.l..l..l./l..l..l...',
  ash: cloud + '/..s....s../s....s..../...s....s./.s..s.....',
  dust: '........../.nnnn...../....nnnnn./nnnn....../...nnnnnn./.nnn....../....nnnn../nnnnn...../...nnnnnn./..........',
  snow: cloud + '/.w..w..w./...w..w.../w..w..w.../..w..w..w.',
  none: '....y...../.y..y..y../..yyyyy.../.yyyyyyy../yyyyyyyyyy/.yyyyyyy../..yyyyy.../.y..y..y../....y...../..........',
};
// effect and event keys -> icon
const ALIAS = { raizes: 'preso', fogo: 'chamas', nuvem: 'podre', gas: 'veneno', lama: 'mud', escombros: 'rocks', sombra: 'cego', rede: 'preso', vapor: 'podre', polen: 'tonto', mare: 'mud' };

const grids = new Map();
function grid(key) {
  key = ALIAS[key] || key;
  if (!P[key]) key = key.startsWith('custom') ? 'custom' : 'custom';
  if (grids.has(key)) return grids.get(key);
  const rows = P[key].split('/');
  const g = Array.from({ length: 12 }, () => Array(12).fill(''));
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') g[y + 1][x + 1] = C[ch]; }));
  const out = g.map((r) => r.slice());
  for (let y = 0; y < 12; y++)
    for (let x = 0; x < 12; x++)
      if (!g[y][x] && [g[y - 1]?.[x], g[y + 1]?.[x], g[y][x - 1], g[y][x + 1]].some(Boolean)) out[y][x] = INK;
  grids.set(key, out);
  return out;
}
const canvases = new Map();
export function iconCanvas(key) {
  if (!canvases.has(key)) {
    const c = document.createElement('canvas');
    c.width = c.height = 12;
    const ctx = c.getContext('2d');
    grid(key).forEach((row, y) => row.forEach((v, x) => { if (v) { ctx.fillStyle = v; ctx.fillRect(x, y, 1, 1); } }));
    canvases.set(key, c);
  }
  return canvases.get(key);
}
const urls = new Map();
export function iconUrl(key) {
  if (!urls.has(key)) urls.set(key, iconCanvas(key).toDataURL());
  return urls.get(key);
}
export const iconImg = (key, size = 24, cls = 'px-ico') =>
  `<img class="${cls}" src="${iconUrl(key)}" width="${size}" height="${size}" alt="" draggable="false">`;
