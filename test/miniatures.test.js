import { NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import test from 'node:test';
import assert from 'node:assert/strict';
import { inventory } from '../scripts/assets3d/inventory.mjs';

test('each survivor loads a distinct skinned mesh with all pose joints', async () => {
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions([EXTMeshoptCompression])
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const units = inventory().units.filter(t => t.rig);
  assert.ok(units.length >= 26);
  const seen = new Set();
  for (const { id, rig } of units) {
    assert.equal(id, rig);
    const root = (await io.read('public/assets3d/' + rig + '.glb')).getRoot();
    const joints = root.listSkins()[0].listJoints().map(j => j.getName());
    for (const name of ['Hip', 'Chest', 'Head', 'Arm1', 'Arm-1', 'Hand1', 'Hand-1',
      'Thigh1', 'Thigh-1', 'Boot1', 'Boot-1']) assert.ok(joints.includes(name), id + ' missing ' + name);
    const mesh = root.listMeshes()[0].listPrimitives()[0];
    const vertices = mesh.getAttribute('POSITION').getArray();
    assert.ok(vertices.every(Number.isFinite));
    assert.equal(mesh.getAttribute('WEIGHTS_0').getCount(), vertices.length / 3);
    const signature = Buffer.from(vertices.buffer, vertices.byteOffset, vertices.byteLength).toString('base64');
    assert.ok(!seen.has(signature), 'Duplicate mesh for ' + id);
    seen.add(signature);
  }
});
