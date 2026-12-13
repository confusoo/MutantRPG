import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { releaseInfo } from '../release.js';

test('release fingerprint distinguishes deploys and code changes, ignores campaign data', (t) => {
  const root = mkdtempSync(path.join(tmpdir(), 'release-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(path.join(root, 'public'));
  const file = path.join(root, 'public', 'character.js');
  writeFileSync(file, 'v1');
  const initial = releaseInfo(root);
  writeFileSync(path.join(root, 'room.json'), 'saved');
  assert.deepEqual(initial, releaseInfo(root));
  assert.notEqual(initial.id, releaseInfo(root, 'deploy-2').id);
  writeFileSync(file, 'v2');
  assert.notEqual(initial.id, releaseInfo(root).id);
  assert.notDeepEqual(initial.areas, releaseInfo(root).areas);
});
