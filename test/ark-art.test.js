import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Object3D, Vector3 } from 'three';
import { kit } from '../public/world3d/batch.js';
import { yardVehicle } from '../public/world3d/ark-yard.js';

test('Ark vehicle silhouettes remain within the reserved horizontal span', () => {
  const palette = kit();
  const part = new Object3D(),
    point = new Vector3();
  for (const bus of [false, true])
    for (let v = 0; v < (bus ? 2 : 5); v++) {
      const bounds = new Box3();
      yardVehicle(
        (shape, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) => {
          assert.ok(Number.isInteger(color));
          part.position.set(x, y, z);
          part.rotation.set(rx, ry, rz, 'YXZ');
          part.scale.set(w, h, d);
          part.updateMatrix();
          const positions = palette.shapes[shape === 'glow' ? 'box' : shape].attributes.position;
          for (let i = 0; i < positions.count; i++)
            bounds.expandByPoint(point.fromBufferAttribute(positions, i).applyMatrix4(part.matrix));
        },
        bus,
        v,
      );
      assert.ok(bounds.min.x >= -0.5 && bounds.max.x <= 0.5);
      assert.ok(bounds.max.y > 0.88 && bounds.max.y < 1.04);
    }
  palette.dispose();
});
