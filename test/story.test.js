import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { io } from 'socket.io-client';
import { chapters, endings } from '../campaign-content.js';
import { sanitizeTalk } from '../talk.js';

test('all witnesses have complete, untruncated dialogue links', () => {
  for (const { npc } of chapters) {
    const { lines } = sanitizeTalk(npc.talk);
    assert.deepEqual(lines.map(l => l.text), npc.talk.lines.map(l => l.text));
    assert.equal(lines[0].options.filter(o => o.next).length, lines.length - 1);
    for (const line of lines.slice(1)) assert.equal(line.options[0].next, lines[0].id);
  }
});

test('Vozes da Arca across two seats, a restart and all five chapters', { timeout: 18000 }, async t => {
  const dir = mkdtempSync(path.join(tmpdir(), 'vozes-'));
  const env = { ...process.env, PORT: 3876, DATA_DIR: dir, DB_HOST: '', APP_USER: '' };
  let server, gm, player, state, publicState;
  async function start() {
    server = spawn('node', ['server.js'], { env });
    for await (const chunk of server.stdout) if (String(chunk).includes('running')) break;
    gm = io('http://localhost:3876').on('state', next => state = next);
    player = io('http://localhost:3876').on('state', next => publicState = next);
  }
  async function stop() {
    gm.close();
    player.close();
    const exit = once(server, 'exit');
    server.kill();
    await exit;
  }
  t.after(async () => {
    await stop();
    rmSync(dir, { recursive: true, force: true });
  });
  await start();
  const room = await gm.emitWithAck('room:create', { name: 'GM', book: true });
  await gm.emitWithAck('room:join', room);
  const seat = await player.emitWithAck('room:join', { code: room.code, name: 'Sol' });
  const act = (op, args = {}) => gm.emitWithAck('story:act', { op, index: state.story?.index, ...args });
  assert.ok((await player.emitWithAck('story:act', { op: 'start' })).error);
  await gm.emitWithAck('sector:generate', { env: 'arca', open: true, seed: 103 });
  const ark = state.sector.id;
  await player.emitWithAck('token:add', { x: 4, y: 4 });
  assert.ok((await act('start')).ok);
  for (const [index, chapter] of chapters.entries()) {
    if (index > 0 && index < 4) {
      const env = index === 2 ? 'ruinas_intactas' : 'fabricas';
      await gm.emitWithAck('sector:generate', { env, open: true, seed: 103 + index });
    }
    if (index === 4) await gm.emitWithAck('sector:switch', { id: ark });
    assert.equal(state.story.index, index);
    assert.ok((await act('advance')).error);
    assert.ok((await act('npc')).ok);
    const npc = state.tokens.find(x => x.label === chapter.npc.label);
    assert.ok((await player.emitWithAck('talk:open', { id: npc.id })).ok);
    assert.equal(publicState.story.secret, undefined);
    assert.equal(publicState.story.items, undefined);
    assert.equal(publicState.story.endings, undefined);
    assert.equal(publicState.talk.mine.text, chapter.npc.talk.lines[0].text);
    await player.emitWithAck('talk:choose', { option: publicState.talk.mine.options[0].id });
    assert.equal(publicState.talk.mine.text, chapter.npc.talk.lines[1].text);
    await player.emitWithAck('talk:close', {});
    if (chapter.enemy) {
      assert.ok((await act('enemy')).ok);
      const enemy = state.tokens.find(x => x.label === chapter.enemy.label);
      assert.ok(state.table.npc[enemy.id].skills.fight);
    }
    for (const slot of chapter.items.keys()) {
      const delivery = { slot, to: seat.playerId };
      assert.ok((await act('reward', delivery)).ok);
      assert.ok((await act('reward', delivery)).error);
    }
    for (const slot of chapter.tasks.keys()) assert.ok((await act('task', { slot, done: true })).ok);
    if (index === 0) {
      await stop();
      await start();
      await gm.emitWithAck('room:join', room);
      await player.emitWithAck('room:join', seat);
      assert.equal(state.story.items[0].to, seat.playerId);
      assert.ok(state.story.done.every(Boolean));
    }
    if (index < chapters.length - 1) assert.ok((await act('advance')).ok);
  }
  assert.ok((await act('finish', { slot: 0 })).ok);
  assert.deepEqual(state.story.ending, endings[0]);
  assert.ok((await act('finish', { slot: 1 })).error);
});
