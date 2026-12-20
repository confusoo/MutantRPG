// Artwork is stored top-down. Mirror each quadrant inside an inset border
// so mip filtering cannot introduce sharp seams between the materials.
export const arkUniforms = `
  uniform sampler2D arkAtlas;
  uniform bool arkActive;
  vec3 arkSample(vec2 p, vec2 tile) {
    vec2 uv = abs(fract(p*.5)*2.-1.);
    return texture2D(arkAtlas, (tile+.024+.952*uv)*.5).rgb;
  }
`;

export function arkSurfaceShader(kind) {
  if (kind === 'terrain')
    return `
    if (arkActive && layer == 4.) {
      diffuseColor.rgb *= arkSample(st3d*.36,vec2(1.,0.))*3.1;
    }
    if (arkActive && layer != 6. && layer != 4. && layer != 5.) {
      vec2 p = st3d + vec2(.15*dust,.18*fleck);
      vec3 meadow = arkSample(p*.27,vec2(0.,1.));
      vec3 rubble = arkSample(mat2(.8,.6,-.6,.8)*p*.19,vec2(1.,1.));
      float humidity = texture2D(grainMap,st3d*.028).r;
      float green = smoothstep(.29,.57, humidity*.5+dust*.32+fleck*.18
                  +clamp((diffuseColor.g-diffuseColor.r)*.86,-.12,.14));
      float lightness = clamp(dot(diffuseColor.rgb,vec3(.8,2.7,.5)),.23,1.15);
      vec3 cover = mix(rubble*vec3(.46,.69,.86),meadow*vec3(.48,1.15,.88),green);
      diffuseColor.rgb = mix(diffuseColor.rgb, cover*(.45+lightness*.65),.98);
      roughnessFactor = mix(.69,.98,smoothstep(.17,.48,humidity));
    }
  `;
  if (kind === 'actors') return '';
  return `
    if (arkActive) {
      vec2 p = point3d.xz + point3d.y * vec2(.31,1.);
      if (layer==4.) {
        vec3 boards = arkSample(p*vec2(.51,.28),vec2(1.,0.));
        diffuseColor.rgb = mix(diffuseColor.rgb,boards*(.44+diffuseColor.rgb*2.7),.76);
      } else if (layer==5. || layer==3.) {
        vec3 paint = arkSample(p*.39,vec2(0.,0.));
        float corrosion = smoothstep(.025,.16,paint.r-paint.b);
        float metal = layer==5. ? .62 : .28;
        vec3 patina = paint*(.22+diffuseColor.rgb*2.);
        diffuseColor.rgb = mix(diffuseColor.rgb,patina,metal);
        diffuseColor.rgb = mix(diffuseColor.rgb,paint*.76,corrosion*metal);
      }
      diffuseColor.rgb *= mix(vec3(.48,.57,.53),vec3(1.),smoothstep(.0,.54,point3d.y));
    }
  `;
}
