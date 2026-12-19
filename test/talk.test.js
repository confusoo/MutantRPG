import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { io } from 'socket.io-client';
import { blankSheet } from '../sheet.js';
import { registerTalk, talkView, endUnavailableTalks, sanitizeTalk } from '../talk.js';

test('the dialogue the GM writes is cleaned up', () => {
  const t = sanitizeTalk({
    lines: [
      { id: 'a', text: '  Olá,   forasteiro ', options: [{ label: 'Troca?', next: 'b', take: 'gear:chain', give: 'scrap:grub' }, { label: 'Tchau', next: 'zzz' }] },
      { id: 'b', text: 'Feito.', options: [{ label: 'Presente', give: { src: 'gear', key: 'nope' } }] },
      { id: 'c' },
    ],
  });
  assert.equal(t.lines[0].options[0].id, "o1-1");
  assert.equal(t.lines[1].id, "b");
  assert.equal(sanitizeTalk({ lines: [{ text: "Oi" }] }).lines[0].id, "l1");
  assert.equal(t.lines.length, 2, 'an empty line is dropped');
  assert.equal(t.lines[0].text, 'Olá, forasteiro');
  assert.equal(t.lines[0].options[0].take.key, 'chain');
  assert.deepEqual(t.lines[0].options[0].give.res, { grub: 1 });
  assert.equal(t.lines[0].options[0].once, false, 'a trade can repeat');
  assert.equal(t.lines[1].options[0].once, false, 'nothing given, nothing to limit');
  assert.equal(t.lines[0].options[1].next, null, 'a link to a missing line ends the talk');
  assert.equal(t.lines[1].options[0].give, null, 'unknown items are dropped');
  assert.equal(sanitizeTalk({ lines: [] }), null);
});

const PORT = 3992;
const url = `http://localhost:${PORT}`;
let srv;
const emit = (s, ev, p) => new Promise((r) => s.emit(ev, p, r));
const sync = (s) => new Promise((r) => { s.once('state', r); emit(s, 'chat', { text: '.' }); });

test.before(async () => {
  srv = spawn('node', ['server.js'], { env: { ...process.env, PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'zt-')), DB_HOST: '', APP_USER: '' } });
  await new Promise((r) => srv.stdout.on('data', (d) => String(d).includes('running') && r()));
});
test.after(() => srv.kill());

test('a player taps an NPC next to them, picks replies, and trades items', async () => {
  const gm = io(url), pl = io(url), other = io(url);
  const room = await emit(gm, 'room:create', { name: 'Gus' });
  await emit(gm, 'room:join', { code: room.code, playerId: room.playerId, key: room.key });
  const me = await emit(pl, 'room:join', { code: room.code, name: 'Vanja' });
  const them = await emit(other, 'room:join', { code: room.code, name: 'Rudi' });
  await emit(gm, 'map:settings', { fog: false });
  await emit(gm, 'token:add', { label: 'Velha Mira', x: 10, y: 5 });
  await emit(pl, 'token:add', { x: 6, y: 5 });
  await emit(other, 'token:add', { x: 10, y: 7 });
  await emit(pl, 'item:add', { playerId: me.playerId, src: 'gear', key: 'chain' });
  let st = await sync(gm);
  const npc = st.tokens.find((t) => t.label === 'Velha Mira');
  const mine = st.tokens.find((t) => t.owner === me.playerId);

  // no dialogue yet; only the GM may write one
  assert.ok((await emit(pl, 'talk:set', { id: npc.id, talk: { lines: [{ text: 'x' }] } })).error);
  assert.ok((await emit(gm, 'talk:set', { id: mine.id, talk: { lines: [{ text: 'x' }] } })).error, 'a mutant is not an NPC');
  const script = {
    lines: [
      { id: 'hi', text: 'Quer trocar essa corrente?', options: [
        { id: 'trade', label: 'Troco pela lata de rango', take: 'gear:chain', give: 'scrap:grub', next: 'thanks' },
        { id: 'gift', label: 'Tem algo pra mim?', give: 'scrap:water', next: 'hi' },
        { id: 'bye', label: 'Tchau' },
      ] },
      { id: 'thanks', text: 'Bom negócio.', options: [{ id: 'ok', label: 'Até mais' }] },
    ],
  };
  assert.ok((await emit(gm, 'talk:set', { id: npc.id, talk: script })).ok);

  // the script stays with the GM: players only see that she talks
  st = await sync(pl);
  const seen = st.tokens.find((t) => t.id === npc.id);
  assert.equal(seen.talk, undefined);
  assert.equal(seen.talks, true);

  // too far: no talk. Walking up alone starts nothing; the tap does
  assert.match((await emit(pl, 'talk:open', { id: npc.id })).error, /Walk up/);
  await emit(pl, 'token:move', { id: mine.id, x: 9, y: 4 });
  assert.equal((await sync(pl)).talk.mine, null, 'no automatic trigger');
  assert.ok((await emit(pl, 'talk:open', { id: npc.id })).ok);
  st = await sync(pl);
  assert.equal(st.talk.mine.text, 'Quer trocar essa corrente?');
  assert.deepEqual(st.talk.mine.options.map((o) => o.id), ['trade', 'gift', 'bye']);
  assert.ok(st.talk.mine.options[0].take && st.talk.mine.options[0].give);
  assert.deepEqual((await sync(other)).talk.busy, [npc.id], 'others see her busy, not the words');
  assert.equal((await sync(gm)).talk.all[0].text, 'Quer trocar essa corrente?');

  // a gift, once: the second ask is refused
  const res0 = st.sheets[me.playerId].res.water || 0;
  assert.ok((await emit(pl, 'talk:choose', { option: 'gift' })).ok);
  st = await sync(pl);
  assert.equal(st.sheets[me.playerId].res.water, res0 + 1);
  assert.equal(st.talk.mine.options.find((o) => o.id === 'gift').used, true);
  assert.equal((await emit(pl, 'talk:choose', { option: 'gift' })).error, 'Already done.');

  // the trade: the chain leaves the bag, the grub arrives
  const grub0 = st.sheets[me.playerId].res.grub || 0;
  assert.ok((await emit(pl, 'talk:choose', { option: 'trade' })).ok);
  st = await sync(pl);
  assert.ok(!st.sheets[me.playerId].items.some((i) => i.key === 'chain'));
  assert.equal(st.sheets[me.playerId].res.grub, grub0 + 1);
  assert.equal(st.talk.mine.text, 'Bom negócio.');
  assert.ok(st.log.some((e) => /traded/.test(e.text || '')));

  // a reply with no next line ends the talk
  assert.ok((await emit(pl, 'talk:choose', { option: 'ok' })).ended);
  assert.equal((await sync(pl)).talk.mine, null);

  // no chain left: the trade is refused and nothing moves
  await emit(pl, 'talk:open', { id: npc.id });
  const r = await emit(pl, 'talk:choose', { option: 'trade' });
  assert.equal(r.error, 'You have no {item}.');
  st = await sync(pl);
  assert.equal(st.talk.mine.note, 'You have no {item}.');

  // walking away ends it
  await emit(pl, 'token:move', { id: mine.id, x: 5, y: 4 });
  assert.equal((await sync(pl)).talk.mine, null);

  // the GM clears the one-time gifts
  await emit(gm, 'talk:set', { id: npc.id, reset: true });
  await emit(pl, 'token:move', { id: mine.id, x: 9, y: 5 });
  await emit(pl, 'talk:open', { id: npc.id });
  assert.ok((await emit(pl, 'talk:choose', { option: 'gift' })).ok);

  // the dialogue is kept with the room
  st = await sync(gm);
  assert.equal(st.tokens.find((t) => t.id === npc.id).talk.lines.length, 2);
  for (const action of ['vanish', 'run', 'fight']) {
    if (action !== 'vanish') await emit(gm, 'token:add', { label: 'Velha Mira', x: 10, y: 5 });
    const { id } = (await sync(gm)).tokens.find(t => t.label === 'Velha Mira');
    const talk = { lines: [{ text: 'E agora?', options: [{ id: 'go', label: 'Vai!', action }] }] };
    assert.ok((await emit(gm, 'talk:set', { id, talk })).ok);
    assert.ok((await emit(pl, 'talk:open', { id })).ok);
    const events = [];
    pl.once('talk:depart', e => events.push(e));
    assert.deepEqual(await emit(pl, 'talk:choose', { option: 'go' }), { ok: true, ended: true });
    st = await sync(pl);
    assert.equal(st.talk.mine, null);
    if (action === 'fight') {
      assert.deepEqual(st.campaign.init.list.map(t => t.id).sort(), [id, mine.id].sort());
      assert.equal(st.campaign.phase, 'combat');
    } else {
      assert.deepEqual(events, [{ id, action }]);
      assert.ok(!st.tokens.some(t => t.id === id));
    }
  }
  gm.close(); pl.close(); other.close();
  void them;
});

test('defeat closes conversations and blocks stale replies and new talks', () => {
  const handlers = {};
  registerTalk((event, _, fn) => { handlers[event] = fn; }, { broadcast() {} });
  const npc = { id: 'n', talk: sanitizeTalk({ lines: [{ text: 'Oi', options: [{ label: 'Presente', give: 'scrap:grub' }] }] }) };
  const sheet = blankSheet();
  const p = { id: 'a' };
  const chat = { npc: npc.id, line: 'l1' };
  const room = { tokens: { n: npc }, table: { npc: { n: sheet } }, talks: { a: chat, b: chat } };
  const view = () => talkView(room, p, () => true);
  assert.equal(view().mine.text, 'Oi');
  sheet.dmg.str = sheet.attrs.str;
  assert.deepEqual(view(), { mine: null, busy: [], all: [] });
  assert.equal(handlers['talk:choose'](room, p, { option: 'o1-1' }).error, 'The talk is over.');
  assert.ok(handlers['talk:open'](room, p, { id: 'n' }).error);
  assert.equal(npc.talkDone, undefined);
  endUnavailableTalks(room);
  assert.deepEqual(room.talks, {});
});
