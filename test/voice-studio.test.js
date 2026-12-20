import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { PRESETS, controls, settings } from '../public/voice-presets.js';
import { readLibrary } from '../public/voice-studio.js';

test('voice presets have distinct recipes and bounded controls', () => {
  assert.equal(PRESETS.length, 31);
  assert.equal(new Set(PRESETS.map(p => p.id)).size, 31);
  assert.equal(new Set(PRESETS.map(p => JSON.stringify([p.values, p.fx]))).size, 31);
  for (const p of PRESETS) {
    assert.deepEqual(Object.keys(p.values), Object.keys(controls));
    assert.deepEqual(settings(p.values), p.values);
  }
});

test('local library preserves shortcut order and drops stale voices', () => {
  const saved = { id:'npc-123', name:'Arca', base:'duplo', values:{ pitch:200, room:-1, mix:0 } };
  const raw = JSON.stringify({ saved:[saved, saved, { ...saved, id:'npc-456', base:'unavailable' }],
    favorites:['monstro', saved.id, 'missing', 'monstro'] });
  const result = readLibrary(raw);
  assert.deepEqual(result.favorites, ['monstro', 'npc-123']);
  assert.equal(result.saved.length, 1);
  assert.deepEqual(result.saved[0].values, settings({ pitch:12, mix:0 }));
  assert.deepEqual(readLibrary('{'), { saved:[], favorites:[] });
});

test('neutral timbre reconstructs the input after one frame and shifts remain finite', () => {
  const processors = {};
  runInNewContext(readFileSync(new URL('../public/voice-worklet.js', import.meta.url), 'utf8'), {
    AudioWorkletProcessor: class { port = {}; }, sampleRate:48000,
    registerProcessor(name, Processor) { processors[name] = Processor; },
  });
  const node = new processors['voice-timbre']();
  const data = Float32Array.from({ length:8192 }, (_, i) => .3 * Math.sin(i * .05) + .13 * Math.sin(i * .16));
  const output = new Float32Array(data.length);
  for (let i = 0; i < data.length; i += 128) {
    node.process([[data.subarray(i, i + 128)]], [[output.subarray(i, i + 128)]],
      { shift:[i < 4096 ? 1 : 1.5], air:[0], rasp:[0], hiss:[0] });
  }
  assert.ok(output.every(Number.isFinite));
  for (let i = 1024; i < 4096; i++) assert.ok(Math.abs(output[i] - data[i - 1024]) < .00001);
  assert.ok(output.some((v, i) => i > 6000 && Math.abs(v - data[i - 1024]) > .05));
  node.port.onmessage({ data:'stop' });
  assert.equal(node.process([], [], {}), false);
});
