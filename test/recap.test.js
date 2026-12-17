// The return to the Ark (recap.js): snapshot on leaving, recap on return, one-time decisions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sectorHooks } from '../sectors.js';
import { registerRecap, journalQuestion } from '../recap.js';

function world() {
  const handlers = {},
    logs = [],
    events = [];
  registerRecap((ev, _o, fn) => (handlers[ev] = fn), {
    broadcast: () => {},
    addLog: (_r, l) => logs.push(l.args.text),
    emitRoom: (_r, ev) => events.push(ev),
  });
  const sheet = (name) => ({ name, res: { grub: 4, water: 4, bullets: 6, booze: 0 }, rot: 0, wounds: [], items: [], dmg: { str: 0, agi: 0, wit: 0, emp: 0 }, xp: 0, notes: '', dream: 'Ver o mar', relationships: 'Protejo: Dorinha' });
  const room = {
    campaign: { ark: { food: 1, projects: [{ id: 'p1', name: 'Poço', done: false }] } },
    sheets: { a: sheet('Ana'), b: sheet('Bruno') },
    table: { book: true },
    tokens: {},
  };
  const ark = { id: 'ark', env: 'arca' },
    ruin = { id: 'r', env: 'esp_estacao', templateId: 'esp_estacao', name: 'Estação' };
  const go = (from, to) => sectorHooks.afterSwitch.forEach((h) => h(room, from, to));
  const gm = { id: 'gm', isGM: true },
    pa = { id: 'a', isGM: false },
    pb = { id: 'b', isGM: false };
  return { room, handlers, logs, events, ark, ruin, go, gm, pa, pb };
}
const trip = (w) => {
  w.go(w.ark, w.ruin);
  w.room.sheets.a.res.grub -= 2;
  w.room.sheets.a.res.bullets -= 3;
  w.room.sheets.a.wounds.push({ id: 'w1', name: 'Costela' });
  w.room.sheets.a.dmg.str = 1;
  w.room.sheets.b.items.push({ id: 'art1', src: 'artifact', name: 'Widget', pt: 'Bomba de ar', understood: false, dev: ['food', 9], known: [] });
  w.handlers['recap:promise'](w.room, w.pb, { text: 'Voltar com água para o Cego' });
  w.go(w.ruin, w.ark);
  return w.handlers['recap:get'](w.room, w.gm).recaps[0];
};

test('leaving starts an outing, returning builds one recap with spent, injuries, finds and promises', () => {
  const w = world();
  const r = trip(w);
  assert.equal(w.room.campaign.outing, undefined);
  assert.equal(r.spent.grub, 2);
  assert.equal(r.spent.bullets, 3);
  assert.ok(r.injuries.some((i) => i.name === 'Ana' && i.wounds[0] === 'Costela'));
  assert.ok(r.discoveries.some((d) => d.text.includes('Estação')));
  assert.ok(r.discoveries.some((d) => d.text.includes('artefato')));
  assert.equal(r.promises[0].text, 'Voltar com água para o Cego');
  assert.ok(w.events.includes('recap:new'));
  assert.equal(w.room.campaign.recaps.length, 1);
});

test('the private GM column and unknown artifact names never reach players', () => {
  const w = world();
  w.go(w.ark, w.ruin);
  w.room.sheets.b.items.push({ id: 'art1', src: 'artifact', name: 'Widget', pt: 'Bomba de ar', understood: false, dev: ['food', 9], known: [] });
  w.go(w.ruin, w.ark);
  const gm = w.handlers['recap:get'](w.room, w.gm).recaps[0];
  const pl = w.handlers['recap:get'](w.room, w.pb).recaps[0];
  const other = w.handlers['recap:get'](w.room, w.pa).recaps[0];
  assert.ok(gm.gm && gm.gm.consequence);
  assert.equal(pl.gm, undefined);
  assert.ok(!JSON.stringify(pl).includes(gm.gm.consequence), 'consequence hidden until revealed');
  assert.equal(pl.items[0].name, 'Artefato misterioso');
  assert.equal(gm.items[0].name, 'Bomba de ar');
  assert.equal(other.items.length, 0, 'someone else’s find is not listed');
  assert.ok(!Object.keys(other.journal).includes('b'));
});

test('a decision needs the assembly approval', () => {
  const w = world(),
    r = trip(w);
  assert.match(w.handlers['recap:decide'](w.room, w.gm, { id: r.id, item: 'art1', kind: 'storage' }).error, /aprova/);
  assert.equal(w.room.sheets.b.items.length, 1);
});

test('project, storage and debt decisions; repeating is refused', () => {
  const w = world(),
    r = trip(w);
  const d = (o) => w.handlers['recap:decide'](w.room, w.gm, { id: r.id, approved: true, ...o });
  assert.match(d({ item: 'art1', kind: 'project', project: 'nope' }).error, /projeto/);
  assert.equal(w.room.sheets.b.items.length, 1, 'a refused decision moves nothing');
  const before = JSON.stringify(w.room.campaign.ark);
  assert.ok(d({ item: 'art1', kind: 'project', project: 'p1' }).ok);
  assert.equal(JSON.stringify(w.room.campaign.ark), before, 'no DEV or progress added');
  assert.equal(w.room.sheets.b.items.length, 0);
  assert.equal(w.room.table.lockers.shared.items[0].reservedFor, 'Poço');
  assert.match(d({ item: 'art1', kind: 'storage' }).error, /já decidiu/);
  const again = w.handlers['recap:get'](w.room, w.gm).recaps[0];
  assert.equal(again.items[0].decision.kind, 'project');
});

test('debt hands the item to the creditor and records it', () => {
  const w = world(),
    r = trip(w);
  assert.match(w.handlers['recap:decide'](w.room, w.gm, { id: r.id, item: 'art1', kind: 'debt', approved: true }).error, /a quem/i);
  assert.ok(w.handlers['recap:decide'](w.room, w.gm, { id: r.id, item: 'art1', kind: 'debt', creditor: 'Ilona', approved: true }).ok);
  assert.equal(w.room.campaign.debts[0].to, 'Ilona');
  assert.equal(w.room.sheets.b.items.length, 0);
});

test('journal answer is kept once, XP once and shared with the session flag; reopening replays nothing', () => {
  const w = world(),
    r = trip(w);
  assert.match(r.journal.a.q, /pôs em risco/, 'injured player gets the risk question');
  assert.match(w.handlers['recap:get'](w.room, w.pb).recaps[0].journal.b.q, /promessa/);
  assert.ok(w.handlers['recap:answer'](w.room, w.pa, { id: r.id, text: 'Deixei o Dino para trás.' }).ok);
  assert.match(w.handlers['recap:answer'](w.room, w.pa, { id: r.id, text: 'outra' }).error, /já respondeu/);
  assert.equal(w.room.sheets.a.notes.split('📓').length, 2);
  assert.ok(w.handlers['recap:get'](w.room, w.gm).recaps[0].hints.a.includes('Participou?'));
  assert.ok(w.handlers['recap:xp'](w.room, w.gm, { id: r.id, who: 'a', n: 2 }).ok);
  assert.match(w.handlers['recap:xp'](w.room, w.gm, { id: r.id, who: 'a', n: 2 }).error, /já foi entregue/);
  assert.equal(w.room.sheets.a.xp, 2);
  const snap = JSON.stringify([w.room.sheets, w.room.table.population, w.room.campaign.ark]);
  for (let i = 0; i < 3; i++) w.handlers['recap:get'](w.room, i % 2 ? w.gm : w.pa);
  assert.equal(JSON.stringify([w.room.sheets, w.room.table.population, w.room.campaign.ark]), snap);
  const o = { id: r.id, who: 'b', n: 99 };
  assert.match(w.handlers['recap:xp'](w.room, w.gm, o).error, /inválido/);
});

test('the physical consequence is revealed once and only then reaches players', () => {
  const w = world(),
    r = trip(w);
  assert.equal(w.handlers['recap:get'](w.room, w.pa).recaps[0].revealed, null);
  assert.ok(w.handlers['recap:note'](w.room, w.gm, { id: r.id, consequence: 'Um credor espera no portão.' }).ok);
  assert.ok(w.handlers['recap:reveal'](w.room, w.gm, { id: r.id }).ok);
  assert.equal(w.handlers['recap:get'](w.room, w.pa).recaps[0].revealed, 'Um credor espera no portão.');
  assert.match(w.handlers['recap:reveal'](w.room, w.gm, { id: r.id }).error, /já foi mostrada/);
  assert.equal(w.logs.filter((l) => l.includes('No portão')).length, 1);
});

test('a second trip makes a second recap and journal questions follow the sheet', () => {
  const w = world();
  trip(w);
  w.go(w.ark, w.ruin);
  w.go(w.ruin, w.ark);
  assert.equal(w.room.campaign.recaps.length, 2);
  assert.match(journalQuestion({ dream: '', relationships: 'Protejo: Dorinha' }, false, false), /Dorinha/);
  assert.match(journalQuestion({ dream: '', relationships: '' }, false, false), /pele/);
});
