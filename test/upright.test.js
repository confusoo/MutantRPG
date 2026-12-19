import test from 'node:test';
import assert from 'node:assert/strict';
import { upright, volumeCamera } from '../public/volume.js';
import { lens } from '../public/lens.js';

test('sprites stand upright and parallax reverses across the camera centre', () => {
  const view = {left:0,top:0,right:16,bottom:10};
  const optics = lens(800,500,50);
  for (const kind of ['actor','solid','vehicle','structure','item']) {
    for (const x of [200,400,600]) {
      const {scale,shear} = upright(view,50,1,x,250,kind);
      const base = optics.project(x,250);
      const top = optics.project(x+50*shear,250-50*scale);
      assert.ok(top.y < optics.project(x,200).y);
      assert.equal(Math.sign(top.x-base.x),Math.sign(x-400));
    }
  }
  assert.equal(volumeCamera(view,50,0),null);
});

test('the original sprite is painted once, anchored at the feet, and reused for occlusion', t => {
  const saved = globalThis.document;
  t.after(()=>{if(saved) globalThis.document=saved; else delete globalThis.document;});
  const image={width:32,height:32};
  globalThis.document={createElement:()=>({getContext:()=>({drawImage(){},fillRect(){}})})};
  const calls=[];
  const ctx={
    save(){},restore(){},translate(...v){assert.deepEqual(v,[350,250]);},
    transform(...v){this.matrix=v;},
    drawImage(source,...v){if(source===image) calls.push([this.matrix,v]);}
  };
  const paint=volumeCamera({left:0,top:0,right:16,bottom:10},50,1);
  const mask=paint(ctx,image,325,200,50,50,250,'actor');
  assert.equal(calls.length,1);
  assert.equal(ctx.imageSmoothingEnabled,false);
  assert.deepEqual(calls[0][1],[-25,-50,50,50]);
  assert.equal(mask.depth,5);
  mask.paint(ctx);
  assert.deepEqual(calls[0],calls[1]);
});
