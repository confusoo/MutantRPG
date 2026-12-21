import { station } from './station.js';
import { walkingPhase } from './gait.js';
import { findModel } from './finds.js';
import { stairPose } from './stairs.js';
import { emit, lightPalette } from './atmosphere.js';
import { pose } from '../folk.js';
import * as T from 'three';
import { Rigs, loader } from './rigs.js';
import { landmarks } from './registry.js';
import { surfaces } from './materials.js';
import { kit, Batch } from './batch.js';
import { beam, wear, handBeam } from '../vehicles-data.js';
import { actor, vehicle, soot, rust } from './models.js';
import { updateForest, buildLand, allowed, disposeLayer, heightAt } from './land.js';
import { projection, yaw, pitch } from './projection.js';
import { isCovil, heightAtCell, footHeight, covilLevel } from '../saurian-height.js';
import { emitInterior } from './covil-interior.js';
import { CovilPrint } from './covil-print.js';
import { upright } from './controls.js';
import { iconById } from '../tokens.js';

const facing = { down: 0, up: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 };
export class World {
  constructor(view) {
    this.view = view;
    this.turn = Number(localStorage.getItem('zone3d.turn')) & 3;
    this.angle = yaw(this.turn);
    this.alignCamera();
    const auto = matchMedia('(max-width: 760px)').matches ? 'low' : 'high';
    const quality = localStorage.getItem('zone3d.quality');
    this.quality = ['low', 'medium', 'high', 'ultra'].includes(quality) ? quality : auto;
    this.low = this.quality === 'low';
    this.dpr = { low: 1, medium: 1.25, high: 1.75, ultra: 2 }[this.quality];
    this.renderer = new T.WebGLRenderer({ antialias: !this.low, alpha: false });
    const canvas = this.renderer.domElement;
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    canvas.setAttribute('aria-hidden', 'true');
    view.c.before(canvas);
    canvas.addEventListener('webglcontextlost', () => {
      if (!this.dead) view.flatFallback(Error('WebGL context lost'));
    });
    this.scene = new T.Scene();
    this.scene.background = new T.Color(0x171719);
    this.camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 2200);
    this.kit = kit();
    this.paint = surfaces(!this.low);
    this.materialsReady = this.paint
      .load()
      .then(() => {
        if (!this.dead) view.dirty = true;
      })
      .catch((err) => console.warn('Using base materials', err));
    this.paint.finish(this.kit.matte);
    this.paint.finish(this.kit.glow, 'accents');
    this.paint.finish(this.kit.shadow, 'contact');
    this.actorMaterial = this.paint.finish(this.kit.matte.clone(), 'actors');
    this.actors = new Batch({ ...this.kit, matte: this.actorMaterial });
    this.hemi = new T.HemisphereLight(0xffefd7, 0xa18b84, 1.71);
    this.sun = new T.DirectionalLight(0xffdfae, 2.1);
    this.sun.castShadow = true;
    const resolution = this.quality === 'ultra' ? 2048 : this.quality === 'medium' ? 512 : 1024;
    this.sun.shadow.mapSize.set(resolution, resolution);
    this.sun.shadow.normalBias = 0.026;
    Object.assign(this.sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 132 });
    this.sun.shadow.camera.updateProjectionMatrix();
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.scene.add(this.hemi, this.sun, this.sun.target, this.actors.group);
    this.lights = Array.from(
      { length: this.low ? 2 : this.quality === 'ultra' ? 7 : 4 },
      () => new T.PointLight(0xff9a47, 0, 6, 1.7),
    );
    this.scene.add(...this.lights);
    this.beams = Array.from({ length: 2 }, () => new T.SpotLight(0xffe6a8, 0, 10, 0.42, 0.45));
    for (const light of this.beams) this.scene.add(light, light.target);
    this.ray = new T.Raycaster();
    this.picks = [];
    this.labels = [];
    this.heroes = new Map();
    this.rigs = new Rigs(this);
    this.water = false;
  }
  alignCamera() {
    // At 45° yaw a 30° camera gives an exact two-across, one-down grid.
    this.covil = isCovil(this.view.state?.sector);
    this.axes = projection(this.angle, this.covil ? .5 : pitch);
  }
  loadCovil(name) {
    this.covilAssets ??= new Set();
    if (this.covilAssets.has(name)) return;
    this.covilAssets.add(name);
    loader().loadAsync('/assets3d/' + name + '.glb').then(({scene}) => {
      if (this.dead) return this.freeModel(scene);
      const hull = name === 'covil-hull';
      scene.traverse(m => {
        if (!m.isMesh) return;
        const mat = m.material;
        mat.roughness = .92;
        mat.metalness = 0;
        if (mat.map) {
          mat.map.magFilter = T.NearestFilter;
          mat.map.minFilter = T.NearestMipmapLinearFilter;
        }
        m.receiveShadow = m.castShadow = true;
        this.paint.finish(mat, hull ? 'hull' : 'board');
      });
      this.heroes.set(name, scene);
      this.refresh = this.view.dirty = true;
    }).catch(err => console.warn('Covil', name, err));
  }
  loadHeroes() {
    const needModels = this.view.state.sector?.camp && !this.modelsRequested;
    if (this.loading && !needModels) return;
    if (needModels) this.modelsRequested = true;
    const gltf = loader();
    const atlas = this.atlasLoading ??= new T.TextureLoader().loadAsync('/assets3d/ark-surfaces.webp').then(texture => {
      if (this.dead) return texture.dispose();
      texture.colorSpace = T.SRGBColorSpace;
      texture.anisotropy = this.low ? 1 : 4;
      this.paint.uniforms.arkAtlas.value = texture;
    });
    this.loading = Promise.allSettled([
      atlas,
      ...(needModels ? landmarks : []).map(async (name) => {
        const glb = await gltf.loadAsync('/assets3d/' + name + '.glb');
        const model = glb.scene;
        model.traverse((o) => {
          if (!o.isMesh) return;
          o.castShadow = o.receiveShadow = true;
          this.paint.finish(o.material, name);
          o.material.vertexColors = true;
          o.material.metalness = 0.14;
          o.material.roughness = 0.83;
        });
        if (this.dead) this.freeModel(model);
        else this.heroes.set(name, model);
      }),
    ]).then((results) => {
      for (const r of results) if (r.status === 'rejected') console.warn('Landmark load', r.reason);
      if (!this.dead) {
        this.refresh = true;
        this.view.dirty = true;
      }
    });
  }
  freeModel(model) {
    model.traverse((m) => {
      if (m.isMesh) {
        m.geometry.dispose();
        m.material.map?.dispose();
        m.material.dispose();
      }
    });
  }
  dispose() {
    this.dead = true;
    this.rigs.dispose();
    this.print?.dispose();
    disposeLayer(this.scene);
    this.kit.dispose();
    this.paint.dispose();
    this.actorMaterial.dispose();
    this.sun.shadow.dispose();
    for (const model of this.heroes.values()) this.freeModel(model);
    this.renderer.domElement.remove();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
  rotate(n) {
    this.turn = (this.turn + n + 4) % 4;
    localStorage.setItem('zone3d.turn', String(this.turn));
    this.tween = {
      start: performance.now(),
      from: this.angle,
      to: (this.tween?.to ?? this.angle) + (n * Math.PI) / 2,
    };
    this.tick(performance.now());
  }
  tick(now) {
    if (this.tween) {
      const { start, from, to } = this.tween;
      const t = this.view.reducedMotion.matches ? 1 : Math.min(1, Math.max(0, (now - start) / 395));
      this.angle = from + (to - from) * t * t * (3 - 2 * t);
      if (t === 1) {
        this.angle = yaw(this.turn);
        this.tween = null;
      }
      this.alignCamera();
      this.view.dirty = true;
    }
    if (this.rigs.actions.size) this.view.dirty = true;
    if (
      !this.view.reducedMotion.matches &&
      this.view.cam.z * this.view.g > 12 &&
      (this.view.state?.tokens.length ||
        this.water ||
        this.view.state?.sector?.anim?.length ||
        this.residents?.length) &&
      now - this.last > (this.residents?.length ? 40 : 125) &&
      this.view.c.clientWidth
    )
      this.view.dirty = true;
  }
  sync() {
    const v = this.view,
      s = v.state;
    if (s.sector?.camp || station(s.sector)) this.loadHeroes();
    if (this.covil !== isCovil(s.sector)) this.alignCamera();
    const deck = 'covil-' + -covilLevel(s.sector);
    if (this.covil) {
      this.loadCovil(deck);
      if (!covilLevel(s.sector)) this.loadCovil('covil-hull');
    } else if (this.print) {
      this.print.dispose();
      this.print = null;
    }
    if (this.prev === s && !this.refresh && this.bg === v.bg) return;
    this.prev = s;
    this.refresh = false;
    this.paint.sight(s);
    const surfaceKey = [this.covil && this.heroes.has(deck) ? deck : '', v.groundKey, s.map.cols, s.map.rows, v.g, JSON.stringify(s.map.placement)].join('|');
    if (this.surface && (surfaceKey !== this.surfaceKey || this.bg !== v.bg)) {
      disposeLayer(this.surface);
      this.surface = null;
    }
    this.surfaceKey = surfaceKey;
    const fog = !s.isGM && (s.map.fog || s.map.dynamicLight);
    const key = [
      surfaceKey,
      s.sector?.camp,
      s.isGM,
      JSON.stringify(s.sector?.volumes),
      JSON.stringify(s.sector?.walls),
      JSON.stringify(s.sector?.buildings),
      fog ? JSON.stringify(s.map.revealed) : '',
    ].join('|');
    if (this.key === key && this.bg === v.bg && this.heroCount === this.heroes.size) return;
    this.key = key;
    this.bg = v.bg;
    this.heroCount = this.heroes.size;
    if (this.land) disposeLayer(this.land);
    buildLand(this);
  }
  // The foot cell keeps priority. A raised head or a vehicle can also be clicked.
  pick(w, spots = false) {
    const v = this.view;
    const screen = w.screen || v.project(w.x / v.g, w.y / v.g);
    this.ray.setFromCamera(
      { x: (screen.x / v.c.clientWidth) * 2 - 1, y: 1 - (screen.y / v.c.clientHeight) * 2 },
      this.camera,
    );
    const pt = new T.Vector3(),
      cam = this.camera.position;
    let dist = Infinity,
      id;
    for (const hit of (spots ? this.spotBoxes : this.picks) || []) {
      if (this.ray.ray.intersectBox(hit.box, pt) && cam.distanceToSquared(pt) < dist) {
        if (spots && !allowed(v.state, pt.x, pt.z)) continue;
        dist = cam.distanceToSquared(pt);
        id = spots ? hit.spot : hit.id;
      }
    }
    if (spots) return id;
    return v.state.tokens.find((t) => t.id === id && !t.ride && this.shown?.has(t.id));
  }
  render(now) {
    this.last = now;
    const { view: v, renderer: r, camera: cam, scene } = this;
    const { c, state: s } = v,
      w = c.clientWidth,
      h = c.clientHeight;
    if (!w || !h || !s) return;
    this.sync();
    const u = v.g * v.cam.z,
      x = (w / 2 - v.cam.x) / u,
      z = (h / 2 - v.cam.y) / u;
    if (w !== this.width || h !== this.height || this.pixelMode !== this.covil) {
      this.pixelMode = this.covil;
      this.width = w;
      this.height = h;
      r.setPixelRatio(this.covil ? 1 : Math.min(this.dpr, devicePixelRatio));
      r.setSize(w, h, false);
    }
    updateForest(this, u > (this.low ? 21 : 13), x, z, w / u, h / u);
    cam.left = -w / (2 * u);
    cam.right = -cam.left;
    cam.top = h / (2 * u);
    cam.bottom = -cam.top;
    cam.updateProjectionMatrix();
    const span = this.axes.lift * 1000;
    cam.position.set(x + span * Math.sin(this.angle), this.axes.pitch * 1000, z + span * Math.cos(this.angle));
    cam.lookAt(x, 0, z);
    const night = !!v.night;
    const ark = (s.sector?.camp && !s.sector.floor) || station(s.sector);
    this.sun.position.set(x - 26, ark || this.covil ? 24 : 41, z + (ark ? -23 : 19));
    this.sun.target.position.set(x, 0, z);
    const level = s.sector?.floors?.[s.sector.floor]?.level ?? 0;
    const [key, sky, ground, direct, ambient] = lightPalette(s.sector?.env, level, night);
    this.sun.color.set(key);
    this.sun.intensity = direct;
    this.hemi.color.set(sky);
    this.hemi.groundColor.set(ground);
    this.hemi.intensity = ambient;
    r.shadowMap.enabled = !this.low && u > (this.covil ? 16 : 30) && !this.paint.uniforms.restricted.value;
    const lamps = this.covil ? this.arkLamps.filter(([a,,b]) => allowed(s,a,b)) : night
      ? v.night.lights.filter((p) => allowed(s, p.x, p.y)).map((p) => [p.x, 1.08, p.y])
      : ark ? this.arkLamps.filter(([a,,b]) => allowed(s, Math.floor(a), Math.floor(b))) : [];
    const near = lamps.length
      ? lamps.map((p) => ({ p, d: (p[0] - x) ** 2 + (p[2] - z) ** 2 })).sort((a, b) => a.d - b.d)
      : [];
    this.lights.forEach((l, i) => {
      l.color.set(near[i]?.p[3] ?? 0xff9a47);
      l.intensity = near[i] ? (near[i].p[4] ?? (night ? 6 : 3.3)) + (v.reducedMotion.matches ? 0 : 0.4 * Math.sin(now * 0.006 + i)) : 0;
      if (near[i]) l.position.set(...near[i].p);
    });
    // Some residents live indoors. Keep exteriors visible until a
    // player enters, combat starts, or the GM chooses the cutaway.
    const privateRoofs = station(s.sector) || this.covil;
    const eyes = s.tokens
      .filter((t) => (s.isGM ? !t.ride && (!privateRoofs || t.owner || s.table?.fight || (this.covil && t.id === v.walker.pilot)) : t.owner === s.me))
      .map((t) => {
        const p = v.glidePos(t.id, now) || t;
        return { x: p.x + t.size / 2, y: p.y + t.size / 2 };
      });
    for (const roof of this.roofs) {
      const { group, b, material } = roof;
      const open =
        (s.isGM && v.cutaway) ||
        eyes.some((t) => heightAt(b, Math.floor(t.x) - b.x, Math.floor(t.y) - b.y) > 0);
      const target = open ? 0 : 1;
      const progress = v.reducedMotion.matches ? 1 : Math.min(1, (now - (roof.time ?? now - 300)) / 260);
      roof.time = now;
      material.opacity +=
        Math.sign(target - material.opacity) * Math.min(progress, Math.abs(target - material.opacity));
      group.visible = material.opacity > 0;
      if (material.opacity !== target) v.dirty = true;
    }
    const uniforms = this.paint.uniforms;
    uniforms.cellGrid.value = s.table?.fight || v.drag?.type === 'token' || v.tactics?.moving
      ? Math.min(0.073, Math.max(0, (u - 6) * 0.004)) : 0;
    uniforms.elapsed.value = v.reducedMotion.matches ? 0 : now / 1000;
    uniforms.focusRadius.value = 0;
    uniforms.targetPoint.value.w = 0;
    const targetId = this.covil && (s.table?.fight?.pending?.to || v.tactics?.targetId);
    const a = this.actors;
    a.begin();
    if (this.covil && level < 0 && u > 12)
      emitInterior(s.sector, a, (x,z) => allowed(s,x,z), uniforms.elapsed.value, s.map.cols);
    else if (u > 12)
      emit(s.sector, level, s.map.cols, a, (x, z) => allowed(s, x, z), uniforms.elapsed.value, this.low);
    this.rigs.begin();
    const draw = a.put.bind(a);
    this.shown = new Set();
    this.picks.length = 0;
    this.labels = [];
    for (const light of this.beams) light.intensity = 0;
    let cone = 0;
    for (const resident of this.residents) {
      const p = pose(resident, v.reducedMotion.matches ? 0 : now);
      if (!allowed(s, p.x, p.y) || v.underRoof(p.x + 0.5, p.y + 0.5)) continue;
      const scale = resident.kid ? 0.63 : 0.9;
      a.at(p.x + 0.5, 0.03, p.y + 0.5, scale, scale, scale, facing[p.dir]);
      const phase = p.step && !v.reducedMotion.matches ? p.distance * 2 * Math.PI / scale : 0;
      const person = { id: resident, icon: resident.id, x: p.x };
      if (
        scale * u < (this.low ? 32 : 21) ||
        !this.nearCamera(p.x + 0.5, p.y + 0.5, scale) ||
        !this.rigs.pose(person, a.root, phase, now, false)
      ) {
        actor(draw, resident.id, iconById[resident.id]?.color || rust, Math.sin(phase) * 0.49, 0);
      }
    }
    for (const item of s.sector?.items || []) {
      if (!allowed(s, item.x, item.y) || v.underRoof(item.x, item.y)) continue;
      a.at(item.x + 0.5, heightAtCell(s.sector,item.x,item.y) + 0.03, item.y + 0.5, 0.58, 0.58, 0.58);
      findModel(draw, item.kind);
      draw('base', item.found ? 0xffbe44 : 0xad9360, 0, 0.005, 0, 1.31, 1, 1.31);
    }
    for (const t of s.tokens) {
      if (t.ride || (!s.isGM && t.hidden)) continue;
      const p = v.glidePos(t.id, now),
        pos = p || t,
        size = t.size || 1;
      if (t.owner !== s.me && (!allowed(s, t.x, t.y) || v.underRoof(pos.x + size / 2, pos.y + size / 2)))
        continue;
      if (s.isGM && privateRoofs && this.roofs.some(({group,b}) =>
        group.visible && heightAt(b, Math.floor(pos.x)-b.x, Math.floor(pos.y)-b.y)>0)) continue;
      this.shown.add(t.id);
      const dragging = v.drag?.type === 'token' && v.drag.t.id === t.id;
      const o = dragging ? null : v.fx.offset(t.id, now);
      const dead = s.table?.npc?.[t.id]?.defeated;
      const stair = !dragging && !dead && !v.reducedMotion.matches && stairPose(v.stairMotion, t, now);
      if (stair) v.dirty = true;
      else if (v.stairMotion?.id === t.id) v.stairMotion = null;
      const ladder = stair && v.stairMotion.ladder;
      const approach = ladder ? Math.min(1,stair.grip) : 0;
      const cx = (dragging ? v.drag.wx / v.g : pos.x + (o?.dx || 0)) + size / 2
        + (ladder ? (ladder.x-t.x)*approach : 0);
      const cz = (dragging ? v.drag.wy / v.g : pos.y + (o?.dy || 0)) + size / 2
        + (ladder ? (ladder.y-t.y)*approach : 0);
      const k = size * (t.scale || 1);
      const floor = dragging ? heightAtCell(s.sector,cx,cz) : footHeight(s.sector,pos,size);
      if (t.id === targetId) uniforms.targetPoint.value.set(cx,floor+.54*k,cz,.84*k);
      if (dragging || t.id === s.table?.fight?.active || (!uniforms.focusRadius.value && t.owner === s.me)) {
        uniforms.focusPoint.value.set(cx, floor + 0.54 * k, cz);
        uniforms.focusRadius.value = (this.covil ? .84 : .66) * k;
      }
      const radius = k * (t.veh ? 0.36 : 0.183),
        height = k * (t.veh || dead ? 0.46 : 1.13),
        lift = floor + k * ((o?.lift || 0) + (stair?.lift || 0));
      this.picks.push({
        id: t.id,
        box: new T.Box3(
          new T.Vector3(cx - radius, lift, cz - radius),
          new T.Vector3(cx + radius, lift + height, cz + radius),
        ),
      });
      if ((night || s.map.dynamicLight) && cone < this.beams.length) {
        const beamInfo = beam(t, s.map.lightRadius) || handBeam(t, s.sheets?.[t.owner], s.map.lightRadius);
        if (beamInfo) {
          const l = this.beams[cone++],
            { ang, len, half } = beamInfo;
          l.intensity = 32;
          l.distance = len;
          l.angle = half;
          l.position.set(cx, floor + 0.62 * k, cz);
          l.target.position.set(cx + Math.cos(ang) * 4, floor, cz + Math.sin(ang) * 4);
        }
      }
      const walking = !dragging && !dead && !t.veh && p && p.k < 1;
      const dragged = dragging && !dead && !t.veh && v.drag.distance;
      const phase = dragged ? 2 * Math.PI * v.drag.distance / k
        : stair ? stair.phase : walking ? walkingPhase(p, k)
        : t.veh && p && !v.reducedMotion.matches ? (p.k + p.n) * Math.PI : 0;
      a.at(cx, floor + (this.covil ? 0.025 : 0.012), cz, k, 1, k);
      draw('shade', soot, 0, 0, 0, 0.79, 1, 0.65);
      const ring =
        s.table?.fight?.active === t.id || t.veh?.riders?.includes(s.table?.fight?.active)
          ? 0xffd35b
          : t.owner === s.me
            ? 0xfff5ce
            : t.color || 0xdfb46f;
      if (s.sector?.camp && !s.sector.floor) {
        draw('base', 0x211c18, 0, 0.006, 0, 1.046, 1, 1.046);
        draw('base', 0x211c18, 0, 0.006, 0, 0.952, 1, 0.952);
      }
      draw('base', ring, 0, 0.01, 0, 1, 1, 1);
      if (o?.glow) draw('base', 0xb7f875, 0, 0.02, 0, 1.12, 1, 1.12);
      a.at(
        cx,
        dead ? floor + 0.219 * k : 0.024 + lift,
        cz,
        k,
        k,
        k,
        dragged ? v.drag.heading : stair ? Math.PI : walking ? Math.atan2(p.dx, p.dy) : facing[t.dir] || 0,
        dead ? -Math.PI / 2 : (o?.tilt || 0) * Math.PI,
      );
      if (o?.wings)
        for (const side of [-1, 1])
          draw(
            'ball',
            0xe8c593,
            side * 0.54,
            0.76,
            -0.15,
            0.85,
            0.115,
            0.39,
            0,
            side * 0.26,
            side * (0.4 + Math.sin(now * 0.024) * 0.33),
          );
      const color = o?.flash ? 0xffbe83 : iconById[t.icon]?.color || t.color || rust;
      if (t.veh) {
        vehicle(draw, t.veh.kind, wear(t) >= 2 ? rust : color, phase);
        if (t.veh.dmg > 0)
          for (let j = -2; j <= 2; j++)
            draw('cone', 0x9ca5ad, j * 0.091, 0.156, 0.489, 0.073, 0.154, 0.073, Math.PI / 2);
        for (const [i, id] of (t.veh.riders || []).entries()) {
          const rider = s.tokens.find((p) => p.id === id && !p.hidden);
          if (!rider) continue;
          const side = i % 2 ? 1 : -1,
            z = 0.12 - Math.floor(i / 2) * 0.122;
          draw('ball', rider.color || 0xcd9956, side * 0.195, 0.459, z, 0.106, 0.106, 0.106);
          if (t.veh.driver === id) draw('glow', 0xffca58, side * 0.195, 0.513, z, 0.067, 0.017, 0.066);
        }
        if (wear(t) >= 2)
          for (let i = 0; i < 3; i++) {
            const f = ((v.reducedMotion.matches ? 0 : now / 1200) + i / 3) % 1;
            draw('stone', soot, 0.06 + f * 0.08, 0.37 + f * 0.51, 0.32, 0.073 + f * 0.14, 0.131, 0.115);
          }
      } else if (
        k * u < (this.low ? 32 : 21) ||
        !this.nearCamera(cx, cz, k) ||
        !this.rigs.pose(t, a.root, phase, now, dead, o, stair?.grip)
      )
        actor(
          draw,
          t.icon || 'human',
          color,
          0.54 * Math.sin(phase),
          dead || v.reducedMotion.matches ? 0 : Math.sin(now * 0.003 + cx) * 0.017,
          Math.min(1, Math.hypot(o?.dx || 0, o?.dy || 0) * 4),
        );
    }
    v.departures = v.departures.filter(({ t, run, dx, dy, duration, start }) => {
      const elapsed = now - start,
        progress = elapsed / duration;
      if (progress >= 1 || v.reducedMotion.matches) return false;
      const x = t.x + (run ? dx * progress : 0),
        z = t.y + (run ? dy * progress : 0);
      if (!allowed(s, x, z) || v.underRoof(x, z)) return false;
      const size = t.size,
        scale = run ? size : Math.max(0.001, size * (1 - progress));
      a.at(x + size / 2, heightAtCell(s.sector,x+size/2,z+size/2) + (run ? 0.03 : progress), z + size / 2, scale, scale, scale, facing[t.dir]);
      const phase = run ? elapsed * 0.036 : 0;
      if (!this.rigs.pose(t, a.root, phase, now, false, { alpha: 1 - progress }))
        actor(draw, t.icon || 'human', iconById[t.icon]?.color || rust, 0.48 * Math.sin(phase), 0);
      v.dirty = true;
      return true;
    });
    this.rigs.end(now);
    a.finish();
    if (this.covil) {
      this.print ??= new CovilPrint();
      this.print.render(r,scene,cam,w,h,u,this.low,level===0,uniforms);
    } else r.render(scene, cam);
  }
  nearCamera(x, y, k) {
    const p = this.view.project(x, y),
      pad = k * this.view.g * this.view.cam.z * 2;
    return p.x > -pad && p.x < this.width + pad && p.y > -pad && p.y < this.height + pad;
  }
  labelFits(x, y, width, height) {
    const p = this.view.project(x, y);
    const rect = {
      left: p.x - 2,
      top: p.y - height / 2 - 2,
      right: p.x + width + 2,
      bottom: p.y + height / 2 + 2,
    };
    if (
      this.labels.some(
        (r) => r.left < rect.right && r.right > rect.left && r.top < rect.bottom && r.bottom > rect.top,
      )
    )
      return false;
    this.labels.push(rect);
    return true;
  }
  badge(ctx, t, x, y, lift) {
    if (!this.shown?.has(t.id)) return;
    const { state: s, g, cam } = this.view,
      w = g * t.size;
    ctx.save();
    const center = this.view.raised((x+w/2)/g,(y+w/2)/g,lift);
    ctx.translate(center.x*g,center.y*g);
    if (g * cam.z >= 19 && t.label)
      upright(ctx, 0, 0, () => {
        const name = s.table?.npc?.[t.id]?.defeated ? 'Derrotado' : (t.hidden ? '◌ ' : '') + t.label;
        const size = Math.max(11 / cam.z, g * 0.18);
        ctx.font = '600 ' + size + 'px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const width = ctx.measureText(name).width + size * 0.81;
        ctx.fillStyle = '#14110ed9';
        ctx.fillRect(-width / 2, w * 0.35, width, size * 1.35);
        ctx.fillStyle = '#faeacf';
        ctx.fillText(name, 0, w * 0.35 + size * 0.675);
      });
    ctx.restore();
  }
}
