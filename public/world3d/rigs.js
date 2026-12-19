import { GLTFLoader } from '/vendor/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '/vendor/addons/libs/meshopt_decoder.module.js';
import { clone } from '/vendor/addons/utils/SkeletonUtils.js';
import { rigged, roleOf } from './registry.js';

export const loader = () => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
export class Rigs {
  constructor(world) {
    this.world = world;
    this.sources = new Map();
    this.units = new Map();
    this.actions = new Map();
  }
  load(role) {
    if (!rigged.includes(role) || this.sources.has(role)) return;
    this.sources.set(role, null);
    loader()
      .loadAsync('/assets3d/' + role + '.glb')
      .then(({ scene }) => {
        if (this.world.dead) return this.world.freeModel(scene);
        this.sources.set(role, scene);
        this.world.view.dirty = true;
      })
      .catch((err) => console.warn('Miniature', role, err));
  }
  create(role, source) {
    const model = clone(source),
      bones = {};
    model.traverse((o) => {
      if (o.isBone) bones[o.name] = o;
      if (!o.isSkinnedMesh) return;
      o.material = this.world.paint.finish(o.material.clone(), 'actors');
      o.material.metalness = 0.07;
      o.material.roughness = 0.85;
      o.castShadow = o.receiveShadow = true;
      o.frustumCulled = false;
    });
    this.world.scene.add(model);
    return { role, model, bones };
  }
  remove(id) {
    const unit = this.units.get(id);
    if (!unit) return;
    unit.model.removeFromParent();
    unit.model.traverse((o) => {
      if (o.isSkinnedMesh) {
        o.skeleton.dispose();
        o.material.dispose();
      }
    });
    this.units.delete(id);
  }
  begin() {
    for (const unit of this.units.values()) unit.model.visible = false;
  }
  play(id, type, duration, angle) {
    if (!this.world.view.reducedMotion.matches)
      this.actions.set(id, { type, start: performance.now(), duration, angle });
  }
  pose(t, root, phase, now, dead, effect) {
    const role = roleOf(t.icon);
    this.load(role);
    const source = this.sources.get(role);
    if (!source) return false;
    let unit = this.units.get(t.id);
    if (unit?.role !== role) {
      this.remove(t.id);
      this.units.set(t.id, (unit = this.create(role, source)));
    }
    const { bones: b, model } = unit;
    model.visible = true;
    root.decompose(model.position, model.quaternion, model.scale);
    const action = this.actions.get(t.id);
    const age = action ? (now - action.start) / action.duration : 1;
    const pulse = dead || age >= 1 ? 0 : Math.sin(Math.PI * Math.max(0, age));
    if (pulse && Number.isFinite(action.angle)) model.rotation.set(0, action.angle, 0);
    const hit = action?.type === 'hit' ? pulse : 0;
    const swing = action?.type === 'swing' ? pulse : 0,
      aim = action?.type === 'shoot' ? pulse : 0;
    const idle = dead || this.world.view.reducedMotion.matches ? 0 : Math.sin(now * 0.0027 + t.x) * 0.033;
    const stride = dead ? 0 : Math.sin(phase);
    b.Chest.rotation.set(idle + hit * 0.33, -swing * 0.61, hit * 0.27);
    b.Head.rotation.set(-idle * 0.5, -idle * 2 + swing * 0.43, 0);
    b.Hip.position.y = 0.444 + Math.abs(stride) * 0.024;
    for (const i of [-1, 1]) {
      const arm = i === 1 ? swing * 1.35 + aim * 0.64 : aim * 0.78;
      b['Arm' + i].rotation.set(i * stride * 0.332 - arm, 0, i * (0.06 + hit * 0.43));
      b['Hand' + i].rotation.x = -0.102 - arm * 0.25;
      b['Thigh' + i].rotation.x = -i * stride * 0.52;
      b['Boot' + i].rotation.x = Math.max(0, -i * stride) * 0.48;
    }
    model.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      o.material.emissive.setHex(effect?.flash ? 0x9d4114 : 0);
      const alpha = (effect?.alpha ?? 1) * (t.hidden ? 0.47 : 1);
      if (o.material.transparent !== alpha < 1) {
        o.material.transparent = alpha < 1;
        o.material.needsUpdate = true;
      }
      o.material.opacity = alpha;
    });
    return true;
  }
  end(now) {
    for (const [id, unit] of this.units) if (!unit.model.visible) this.remove(id);
    for (const [id, a] of this.actions) if (now >= a.start + a.duration) this.actions.delete(id);
  }
  dispose() {
    for (const id of this.units.keys()) this.remove(id);
    for (const source of this.sources.values()) if (source) this.world.freeModel(source);
  }
}
