import test from 'node:test';
import assert from 'node:assert/strict';
import { miniature, salvageModel } from '../public/miniatures.js';
import { clothes } from '../public/sprites.js';

test('3D miniatures have visible, distinct poses, warm lighting and transparent edges', t => {
  // The rasterizer only needs an RGBA output buffer.
  const previous=globalThis.document;
  t.after(()=>{ if(previous) globalThis.document=previous; else delete globalThis.document; });
  globalThis.document={createElement(){
    return {getContext(){return {
      createImageData:(w,h)=>({data:new Uint8ClampedArray(4*w*h)}),
      putImageData:img=>{this.pixels=img.data;}
    };}};
  }};
  for(const id of [...Object.keys(clothes),'beast','rat','companion','zonedog']) {
    const front=miniature(id,'down',0,3,0);
    assert.equal(front,miniature(id,'down',0,3,0));
    assert.equal(front.pixels[3],0);
    assert.ok(front.pixels.filter((v,i)=>i%4===3 && v).length>600,id);
    assert.notDeepEqual(front.pixels,miniature(id,'left',1,3,0).pixels,id);
    assert.notDeepEqual(front.pixels,miniature(id,'down',0,-2,1).pixels,id);
  }
  for(const id of ['crate','generator','stall','tent','barrel','bus','water','bed','bullets']) {
    const a=salvageModel(id,1,2,0),b=salvageModel(id,1,-4,1);
    assert.notDeepEqual(a.pixels,b.pixels,id);
  }
  assert.equal(salvageModel('rug',0,3,0),null);
});
