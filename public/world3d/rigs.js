import { legPose } from './gait.js';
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
  play(id, type, duration, angle, delay = 0) {
    if (!this.world.view.reducedMotion.matches)
      this.actions.set(id, { type, start: performance.now() + delay, duration, angle });
  }
  pose(t, root, phase, now, dead, effect, grip = 0) {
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
    const moving = !dead && !this.world.view.reducedMotion.matches;
    const action = moving && this.actions.get(t.id);
    const age = action ? (now - action.start) / action.duration : 1;
    const pulse = age > 0 && age < 1 ? Math.sin(Math.PI * age) : 0;
    if (pulse && Number.isFinite(action.angle)) model.rotation.set(0, action.angle, 0);
    const amount = (type) => action?.type === type ? pulse : 0;
    const hit = amount('hit'), block = amount('block'), dodge = amount('dodge');
    const swing = amount('swing'), aim = amount('shoot');
    // Match the melee lunge at 42% of the action. Wind back before extending.
    const strike = swing * Math.tanh((age - .25) * 13);
    const idle = moving ? Math.sin(now * .0027 + t.x) * .033 : 0;
    const walking = !dead && phase !== 0 && !grip;
    const stride = dead ? 0 : Math.sin(phase);
    const talk = this.world.view.state?.talk;
    const speaking = moving && !pulse && !phase && (talk?.mine?.npc === t.id ||
      talk?.all?.some(line => line.npc === t.id));
    const gesture = speaking ? .55 + .45 * Math.sin(now * .006 + t.x) : 0;
    const nod = speaking ? .094 * Math.sin(now * .013) : 0;
    b.Chest.rotation.set(idle + (walking && moving ? .1 : 0) - hit * .33 + dodge * .18, -strike * .61 + stride * .09, hit * .27 + dodge * .42);
    b.Head.rotation.set(nod - idle * .5, -idle * 2 + strike * .43, -.15 * dodge);
    b.Hip.position.y = .444 - (walking ? stride * stride * .055 : 0) - dodge * .065;
    b.Hip.position.x = walking && moving ? -.021 * Math.cos(phase) : 0;
    for (const i of [-1, 1]) {
      const arm = (i === 1 ? strike * 1.35 + aim * .64 : aim * .78 + gesture * .51) + block * .73 + grip * (1.96 - i * stride * .14);
      b['Arm' + i].rotation.set(i * stride * .51 - arm, -i * block * .5, i * (.06 + hit * .43));
      b['Hand' + i].rotation.x = -.102 - arm * .25 - block * .8 - (i < 0 ? gesture * .6 : 0);
      const leg = walking ? legPose(phase, i) : null;
      b['Thigh' + i].rotation.x = (leg?.thigh ?? -i * stride * .52) - dodge * .54 - grip * .47;
      b['Boot' + i].rotation.x = (leg?.knee ?? Math.max(0, -i * stride) * .48) + dodge * 1.05 + grip * .4;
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
