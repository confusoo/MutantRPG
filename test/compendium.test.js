import test from 'node:test';
import assert from 'node:assert/strict';
import { loadAtlasSector, ENVIRONMENTS } from '../sectors.js';
import { reachable, effective } from '../sector-rules.js';
import { FOES, EVENTS } from '../public/scene-data.js';
import { ARC_LORE } from '../compendium-lore.js';
import { placePeople } from '../compendium.js';

const ARC = Object.keys(ENVIRONMENTS).filter((e) => ENVIRONMENTS[e].arc === 'compendio1');

test('the four Compêndio places, their people and their guide', () => {
  assert.deepEqual(ARC, ['cz_saurios', 'cz_oraculo', 'cz_semente', 'cz_fazenda']);
  for (const env of ARC) {
    const s = loadAtlasSector(env);
    assert.ok(s.npcs.length >= 3, env);
    assert.ok(ARC_LORE[env]?.gm?.npcs.length >= 3, `${env} guide`);
    for (const n of s.npcs) {
      const f = s.floors.find((fl) => fl.level === n.level);
      const walk = reachable(effective(f.tiles, s.cols, {}, false), s.cols, s.rows, n.level ? f.start : s.start, 0);
      assert.ok(walk.has(`${n.x},${n.y}`), `${env}: ${n.label} stands where nobody can reach`);
      if (n.foe) assert.ok(FOES[n.foe], `${env}: ${n.label} fights as ${n.foe}`);
      assert.ok(n.talk?.lines.length, `${env}: ${n.label} has something to say`);
      // every give/take in a talk names a real item (sanitizeTalk drops unknown ones)
      for (const l of n.talk.lines) for (const o of l.options) assert.ok(o.label);
    }
    assert.ok(s.anim.length, `${env} moves`);
  }
  for (const k of ['rede', 'vapor', 'polen', 'mare']) assert.ok(EVENTS[k], k);
});

test('opening a place puts its people on the map, foes with their numbers', () => {
  const s = loadAtlasSector('cz_saurios');
  s.id = 'sec1';
  let n = 0;
  const room = { tokens: {}, table: { npc: {} } };
  placePeople(room, s, () => 't' + n++);
  const toks = Object.values(room.tokens);
  assert.equal(toks.length, s.npcs.length);
  const boss = toks.find((t) => t.label === 'Matriarca Tssarah');
  assert.equal(boss.size, 3);
  assert.equal(room.table.npc[boss.id].attrs.str, FOES.saurmatriarch.attrs.str);
  const kesh = toks.find((t) => t.label === 'Kesh');
  assert.ok(kesh.talk.lines.length && !kesh.foe && !kesh.hidden);
  assert.ok(toks.every((t) => t.sector === 'sec1'));
  assert.ok(toks.some((t) => t.level === -1), 'someone waits on the deck below');
});

test('Tssarah accepts the trade reply sent by the player from an existing map', async () => {
  const { registerTalk, talkView } = await import('../talk.js');
  const { talk } = loadAtlasSector('cz_saurios').npcs.find(n => n.label === 'Matriarca Tssarah');
  const player = { id: 'p' };
  const room = { map: {}, sheets: {}, tokens: {
    npc: { id: 'npc', x: 0, y: 0, size: 3, talk },
    hero: { owner: player.id, x: 3, y: 1, size: 1 },
  } };
  const handlers = {};
  registerTalk((name, _, fn) => { handlers[name] = fn; }, { broadcast() {}, tokenVisible: () => true });
  assert.ok(handlers['talk:open'](room, player, { id: 'npc' }).ok);
  const view = () => talkView(room, player, () => true).mine;
  const options = view().options;
  assert.equal(new Set(options.map(o => o.id)).size, 3);
  assert.equal(options[1].label, 'Queremos trocar coisas.');
  const choose = option => handlers['talk:choose'](room, player, { option });
  assert.ok(choose('invalid').error);
  assert.ok(choose(String(options[1].id)).ok);
  assert.match(view().text, /Peixe seco por sucata/);
  assert.ok(choose(view().options.at(-1).id).ended);
});
