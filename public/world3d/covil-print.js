import * as T from 'three';

// Render at the art resolution, then enlarge with nearest sampling. Ink belongs
// to the far side of a depth break, so small silhouettes retain their colour.
export class CovilPrint {
  constructor() {
    this.target = new T.WebGLRenderTarget(1,1,{
      colorSpace: T.SRGBColorSpace, minFilter: T.NearestFilter, magFilter: T.NearestFilter,
      depthTexture: new T.DepthTexture(1,1,T.UnsignedIntType),
    });
    this.camera = new T.OrthographicCamera(-1,1,1,-1,0,2);
    this.pass = new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: {
        plate:{value:this.target.texture}, depthMap:{value:this.target.depthTexture},
        unproject:{value:new T.Matrix4()}, cloud:{value:null}, time:{value:0}, marsh:{value:false},
        stepUV:{value:new T.Vector2()}, span:{value:0}, pixel:{value:0},
      },
      vertexShader:`
        varying vec2 coord;
        void main(){coord=uv; gl_Position=vec4(position.xy,0.,1.);}
      `,
      fragmentShader:`
        varying vec2 coord;
        uniform sampler2D plate, depthMap, cloud;
        uniform mat4 unproject;
        uniform bool marsh;
        uniform float time;
        uniform vec2 stepUV;
        uniform float span,pixel;
        float depth(vec2 p){return texture2D(depthMap,p).r;}
        void main(){
          vec2 uv=(floor(coord/stepUV)+.5)*stepUV;
          vec2 x=vec2(stepUV.x,0.), y=vec2(0.,stepUV.y);
          float d=depth(uv);
          vec4 nearEdges=(d-vec4(depth(uv+x),depth(uv-x),depth(uv+y),depth(uv-y)))*span;
          float edge=max(max(nearEdges.r,nearEdges.g),max(nearEdges.b,nearEdges.a));
          float line=smoothstep(.15+2.0*pixel,.45+3.*pixel,edge);
          vec3 c=sRGBTransferOETF(texture2D(plate,uv)).rgb;
          float l=dot(c,vec3(.27,.62,.11));
          vec3 ink=vec3(.044,.067,.080);
          // Cold bog shadows and faded ochre on the exposed ridges. Only
          // small lights, warning marks and hot metal retain strong chroma.
          float glint=smoothstep(.48,.84,l);
          c=mix(vec3(l),c,(marsh?.72:.83)+glint*.13);
          c=clamp((c-.32)*1.13+.309,0.,1.);
          c=mix(c,ink,.50*(1.-smoothstep(.0,.29,l)));
          c+=vec3(-.004,.012,.018)*(1.-glint)+vec3(.043,.013,-.012)*glint;
          c=mix(c,ink,.78*line);
          if(marsh && d<.999) {
            // Recover world space from the orthographic depth so that banks
            // of mist hug the channels and slide behind elevated silhouettes.
            vec3 p=(unproject*vec4(vec3(uv,d)*2.-1.,1.)).xyz;
            vec2 drift=time*vec2(.004,-.0017);
            float cloud1=texture2D(cloud,p.xz*.023+drift).r;
            float cloud2=texture2D(cloud,p.xz*.066+drift*1.6).r;
            float fog=smoothstep(.44,.77,.71*cloud1+.29*cloud2);
            float low=1.-smoothstep(.1,2.1,p.y);
            float haze=.038+.066*coord.y+.28*fog*low;
            c=mix(c,vec3(.44,.53,.49),haze*(1.-glint));
          }
          // Keep the high lights unbroken; dither only inside shadow ramps.
          float dots=mod(floor(uv.x/stepUV.x)+floor(uv.y/stepUV.y),2.);
          c=floor(c*23.+.5+(dots-.5)*.51*(1.-l))/23.;
          if(d>.999) c=mix(vec3(.048,.080,.108),vec3(.087,.145,.165),coord.y);
          c*=1.-.24*dot(coord-.5,coord-.5);
          gl_FragColor=vec4(c,1.);
        }
      `,
    }));
    this.pass.frustumCulled=false;
  }
  render(renderer,scene,camera,w,h,u,low,marsh,paint) {
    const scale = (u < 24 && !low) || w < 650 ? 1 : 2;
    const cols = Math.ceil(w/scale), rows = Math.ceil(h/scale);
    this.target.setSize(cols,rows);
    const uniforms = this.pass.material.uniforms;
    uniforms.stepUV.value.set(1/cols,1/rows);
    uniforms.span.value = camera.far-camera.near;
    uniforms.pixel.value = w/(cols*u);
    renderer.setRenderTarget(this.target);
    renderer.render(scene,camera);
    uniforms.marsh.value=marsh;
    uniforms.cloud.value=paint.grainMap.value;
    uniforms.time.value=paint.elapsed.value;
    uniforms.unproject.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
    renderer.setRenderTarget(null);
    renderer.render(this.pass,this.camera);
  }
  dispose(){
    this.target.dispose();
    this.pass.material.dispose();
    this.pass.geometry.dispose();
  }
}
