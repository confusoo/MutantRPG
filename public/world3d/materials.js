import { isCovil } from '../saurian-height.js';
import { station, lakeside } from './station.js';
import { arkUniforms } from './ark-finish.js';
import { physicalMap, vertexFinish, fragmentFinish } from './finish.js';
import * as T from 'three';
import { seed } from './models.js';

// Periodic multi-scale grain. Sampled in world space, including on vertical panels.
function grain() {
  const n = 256,
    pixels = new Uint8Array(n * n);
  const mix = (a, b, t) => a + (b - a) * t;
  function noise(x, y, scale) {
    const a = Math.floor(x / scale),
      b = Math.floor(y / scale);
    const r = (i, j) => seed(i % (n / scale), j % (n / scale), scale);
    const u = x / scale - a,
      v = y / scale - b;
    return mix(mix(r(a, b), r(a + 1, b), u), mix(r(a, b + 1), r(a + 1, b + 1), u), v);
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let sum = 0;
      for (const scale of [1, 2, 4, 8, 16, 32]) sum += noise(x, y, scale);
      pixels[x + y * n] = Math.max(0, Math.min(255, 128 + (sum - 3) * 76));
    }
  const tex = new T.DataTexture(pixels, n, n, T.RedFormat);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}
export function surfaces(detailed = true) {
  const vision = new T.DataTexture(new Uint8Array([255]), 1, 1, T.RedFormat);
  vision.needsUpdate = true;
  const uniforms = {
    lakeMask: { value: null },
    onLake: { value: false },
    arkAtlas: { value: null },
    arkActive: { value: false },
    vision: { value: vision },
    terrainMap: { value: null },
    physicalMap: { value: detailed ? physicalMap() : null },
    boardSize: { value: new T.Vector2() },
    restricted: { value: false },
    survey: { value: 0 },
    grainMap: { value: grain() },
    cellGrid: { value: 0 },
    elapsed: { value: 0 },
    covil: { value: false },
    targetPoint: { value: new T.Vector4() },
    focusPoint: { value: new T.Vector3() },
    focusRadius: { value: 0 },
  };
  function finish(material, kind = 'scenery') {
    const physical = detailed && material.isMeshStandardMaterial && kind !== 'board';
    material.customProgramCacheKey = () => kind + (physical ? '-physical' : '');
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader =
        'varying vec3 point3d;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
        #include <project_vertex>
        vec4 p3d=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          p3d=instanceMatrix*p3d;
        #endif
        point3d=(modelMatrix*p3d).xyz;
      `,
        );
      if (physical) {
        const varyings = 'varying vec2 finishUV; varying float surfaceID;\n';
        shader.vertexShader =
          varyings +
          shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vertexFinish);
        shader.fragmentShader =
          varyings +
          arkUniforms + 'uniform highp sampler2DArray physicalMap; uniform sampler2D terrainMap;\n' +
          shader.fragmentShader.replace(
            '#include <normal_fragment_maps>',
            '#include <normal_fragment_maps>\n' + fragmentFinish(kind),
          );
      }
      // Low detail skips the relief library but keeps the Ark ground artwork.
      if (!physical && kind === 'terrain') {
        shader.fragmentShader = arkUniforms + 'uniform sampler2D terrainMap;\n' + shader.fragmentShader;
      }
      if (kind === 'terrain') {
        shader.fragmentShader = 'uniform sampler2D lakeMask; uniform bool onLake;\n' +
          shader.fragmentShader.replace('#include <lights_physical_fragment>', lakeside + '\n#include <lights_physical_fragment>');
      }
      const ground = kind === 'terrain' || kind === 'board';
      shader.fragmentShader =
        `
        varying vec3 point3d;
        uniform sampler2D grainMap,vision;
        uniform vec2 boardSize;
        uniform bool restricted;
        uniform float cellGrid,elapsed,focusRadius,survey;
        uniform bool covil;
        uniform vec4 targetPoint;
        uniform vec3 focusPoint;
      ` +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec2 st3d=point3d.xz;
        if(restricted || survey > 0.) {
          float seen = texture2D(vision,st3d/boardSize).r;
          if(restricted && seen < .99)discard;
          diffuseColor.rgb *= mix(vec3(1.),vec3(.58,.68,.78),survey*(1.-seen));
        }
        ${
          kind === 'board'
            ? ''
            : `
        vec2 uv3d=st3d+point3d.y*vec2(.73,.92);
        float dust=texture2D(grainMap,uv3d*.235).r;
        float fleck=texture2D(grainMap,uv3d*1.35).r;
        diffuseColor.rgb*=.71+.37*dust+.19*fleck;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.125,.055,.022),smoothstep(.72,.97,dust)*.34);
        `
        }
        ${
          ground
            ? `
          vec2 g3d=abs(fract(st3d-.5)-.5)/max(fwidth(st3d),vec2(.0001));
          float line3d=1.-smoothstep(.0,1.05,min(g3d.x,g3d.y));
          float contrast3d = smoothstep(.007,.085,max(diffuseColor.r,diffuseColor.g));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.92,.84,.59),line3d*cellGrid*mix(.08,1.,contrast3d));
          ${
            kind === 'terrain' && !physical
              ? `
          if(arkActive) {
            float tile = texture2D(terrainMap,st3d/boardSize).r * 255.;
            if(tile < 3.5) {
              float cover = smoothstep(.3,.6,dust*.6+fleck*.4+diffuseColor.g-diffuseColor.r);
              diffuseColor.rgb = mix(arkSample(st3d*.19,vec2(1.,1.))*vec3(.46,.69,.86),
                                      arkSample(st3d*.27,vec2(0.,1.))*vec3(.48,1.15,.88),cover);
            }
          }
          if(diffuseColor.b>diffuseColor.r*1.85 && diffuseColor.g>diffuseColor.r*1.7){
            float eddy=texture2D(grainMap,vec2(st3d.x*.13,st3d.y*.76)+elapsed*vec2(.015,.029)).r;
            diffuseColor.rgb+=vec3(.1,.19,.175)*smoothstep(.65,.94,eddy);
          }`
              : ''
          }
        `
            : kind === 'actors'
              ? ''
              : `
          vec3 here=(viewMatrix*vec4(point3d,1.)).xyz;
          vec3 centre=(viewMatrix*vec4(focusPoint,1.)).xyz;
          float proximity=2.;
          if(focusRadius>0. && here.z>centre.z+.12)
            proximity=length((here.xy-centre.xy)*vec2(1.,.72))/focusRadius;
          if(targetPoint.w>0.){
            vec3 target=(viewMatrix*vec4(targetPoint.xyz,1.)).xyz;
            if(here.z>target.z+.12)
              proximity=min(proximity,length((here.xy-target.xy)*vec2(1.,.72))/targetPoint.w);
          }
          if(proximity<1.){
            float pattern=fract(dot(floor(gl_FragCoord.xy),vec2(.75487766,.56984029)));
            if(pattern>.16+smoothstep(.58,1.,proximity))discard;
          }
        `
        }
      `,
        );
      if (kind === 'actors' && material.isMeshStandardMaterial) {
        shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
          if(covil) {
            // A soft key on the miniatures keeps their painted faces visible
            // under the deep cast shadows of the cypresses and tower.
            float rim=pow(1.-clamp(abs(normal.z),0.,1.),3.);
            outgoingLight+=diffuseColor.rgb*.58+vec3(.16,.13,.073)*rim;
          }
          #include <opaque_fragment>
        `);
      }
    };
    return material;
  }
  function sight(state) {
    const { cols, rows, fog, dynamicLight, revealed } = state.map;
    uniforms.onLake.value = !!(station(state.sector) && uniforms.arkAtlas.value);
    uniforms.arkActive.value = !!(((state.sector?.camp && !state.sector.floor) || station(state.sector)) && uniforms.arkAtlas.value);
    uniforms.covil.value = isCovil(state.sector);
    uniforms.restricted.value = !state.isGM && !!(fog || dynamicLight);
    uniforms.boardSize.value.set(cols, rows);
    // The GM needs to distinguish explored cells on the deck even when
    // they overlap unrevealed ground in screen space.
    const preview = state.map.preview;
    const survey = state.isGM && isCovil(state.sector) && (fog || preview);
    uniforms.survey.value = survey ? (preview && !fog ? .65 : 1) : 0;
    if (!uniforms.restricted.value && !survey) return;
    const mask = new Uint8Array(cols * rows);
    function fill(cells, ceiling) {
      for (const [key, value] of Object.entries(cells || {})) {
        const [x, y] = key.split(',').map(Number);
        const i = y * cols + x;
        if (value === 1) mask[i] = ceiling;
        else if (survey && value) mask[i] = 128;
      }
    }
    if (!survey || fog) fill(revealed, survey && preview ? 128 : 255);
    if (survey && preview) fill(preview, 255);
    const map = uniforms.vision.value;
    if (map.image.width !== cols || map.image.height !== rows) {
      map.dispose();
      uniforms.vision.value = new T.DataTexture(mask, cols, rows, T.RedFormat);
    } else map.image.data = mask;
    uniforms.vision.value.needsUpdate = true;
  }
  return {
    uniforms,
    finish,
    sight,
    async load() {
      if (!detailed) return;
      const response = await fetch('/assets3d/surfaces.bin');
      if (!response.ok) throw Error('Surface library ' + response.status);
      const data = new Uint8Array(await response.arrayBuffer());
      if (!uniforms.physicalMap.value) return;
      const next = physicalMap(data);
      uniforms.physicalMap.value.dispose();
      uniforms.physicalMap.value = next;
    },
    dispose() {
      uniforms.lakeMask.value?.dispose();
      uniforms.arkAtlas.value?.dispose();
      uniforms.physicalMap.value?.dispose();
      uniforms.physicalMap.value = null;
      uniforms.terrainMap.value?.dispose();
      uniforms.grainMap.value.dispose();
      uniforms.vision.value.dispose();
    },
  };
}
