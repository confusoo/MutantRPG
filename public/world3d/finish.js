import { arkSurfaceShader } from './ark-finish.js';
import * as T from 'three';
import { timber, oak, iron, zinc, brass, rust, glass } from './models.js';

const layers = ['', ' ,;"Tjtuz', 'd', 'aor#Bv_-lIX', 'kN=W', 'xhUAK', '~wPR'];
export function surfaceIndex(tile) {
  if (!tile) return 0;
  return Math.max(
    0,
    layers.findIndex((s) => s.includes(tile)),
  );
}
export function terrainIndex(tiles, cols, rows) {
  const data = new Uint8Array(cols * rows);
  for (let i = 0; i < data.length; ++i) data[i] = surfaceIndex(tiles[i]);
  const map = new T.DataTexture(data, cols, rows, T.RedFormat);
  map.needsUpdate = true;
  return map;
}

export function physicalMap(bytes) {
  const n = bytes ? 256 : 1;
  if (bytes && bytes.length !== n * n * 4 * 8) throw Error('Invalid surface library');
  const data = bytes || new Uint8Array(Array(8).fill([128, 128, 196, 128]).flat());
  const map = new T.DataArrayTexture(data, n, n, 8);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

const matches = (colors) =>
  colors
    .map((hex) => {
      const rgb = new T.Color(hex)
        .toArray()
        .map((c) => c.toFixed(7))
        .join(',');
      return 'distance(instanceColor,vec3(' + rgb + '))<0.0001';
    })
    .join('||');

// Classify paint once per vertex. Skinned surfaces retain their bind-space pattern.
export const vertexFinish = `
  finishUV = position.xz + position.y * vec2(.73,.92);
  surfaceID = 7.;
  #ifdef USE_INSTANCING_COLOR
    if (${matches([timber, oak, 0x5c4231, 0x655247, 0x98603c, 0x6a3d28])}) surfaceID=4.;
    else if (${matches([iron, zinc, rust, brass, glass, 0x55646b, 0x9ca39a])}) surfaceID=5.;
    else surfaceID=3.;
  #endif
`;
export function fragmentFinish(kind) {
  const terrain = kind === 'terrain';
  const baseLayer = kind === 'watertower' ? '5.' : kind === 'bar' ? '4.' : 'surfaceID';
  return `
    float layer = ${terrain ? 'floor(texture2D(terrainMap, st3d/boardSize).r * 255. + .5)' : baseLayer};
    vec2 coords = ${kind === 'actors' ? 'finishUV * 1.35' : 'uv3d * .25'};
    ${terrain ? `
    if (layer == 1. || layer == 0.) {
      float patchiness = texture2D(grainMap,st3d*.039).r*.68 + texture2D(grainMap,st3d*.19).r*.32;
      diffuseColor.rgb *= mix(vec3(.54,.65,.42),vec3(1.22,1.08,.87),smoothstep(.29,.69,patchiness));
    }` : ''}
    bool wet = layer == 6.;
    if (wet) coords += elapsed * vec2(.019,.046);
    vec4 relief = texture(physicalMap,vec3(coords,layer));
    if (wet) {
      vec4 second = texture(physicalMap,vec3(st3d.yx*.37-elapsed*vec2(.014,.028),6.));
      relief.xy = mix(relief.xy, second.yx,.47);
      diffuseColor.rgb += vec3(.09,.17,.16)*smoothstep(.555,.74,relief.w+second.w*.12);
    }
    diffuseColor.rgb *= .47 + 1.06*relief.w;
    roughnessFactor = clamp(relief.z,wet ? .16 : .72,1.);
    if (layer==5.) {
      float worn = smoothstep(.49,.81,relief.z);
      metalnessFactor = mix(.62,.07,worn);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.255,.078,.031),worn*.53);
    }
    ${arkSurfaceShader(kind)}
    // Project the world-space micro-gradient onto the actual face tangent plane.
    vec2 slope = (relief.xy-.5) * ${kind === 'actors' ? '.52' : '1.1'};
    vec3 grad = mat3(viewMatrix)*vec3(slope.x,${terrain ? '0.' : 'dot(slope,vec2(.73,.92))'},slope.y);
    normal=normalize(normal+grad-normal*dot(normal,grad));
  `;
}
