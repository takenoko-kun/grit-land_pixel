'use strict';
const assert=require('node:assert/strict');
const {GritBestiary:book}=require('../art/bestiary.js');
const doc={createElement(){return {getContext(){return {
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  putImageData:image=>this.bytes=image.data
};}};}};
const art=book.create(doc);
assert.deepEqual(book.groups.map((_,i)=>book.entries.filter(e=>e.group===i).length),[10,10,8,6]);
assert.equal(new Set(book.entries.map(e=>e.id)).size,34);
const original=art.frame(0,0,'idle',0);
assert.equal(original,art.frame(0,0,'idle',0));
assert.notDeepEqual(original.bytes,art.frame(0,0,'idle',0,true).bytes);
let count=0;
for(const e of book.entries)for(const pose in book.poses)for(let d=0;d<8;d++){
  const hashes=new Set();
  for(let f=0;f<8;f++){
    const c=art.frame(e.index,d,pose,f),w=c.width,h=c.height;
    let n=0,hash=0;
    for(let j=3;j<c.bytes.length;j+=4)if(c.bytes[j]){
      const x=(j>>2)%w,y=Math.floor((j>>2)/w);
      if(x===0||x===w-1||y===0||y===h-1)assert.fail('Edge: '+[e.id,d,pose,f]);
      n++;hash=(Math.imul(hash,31)+j+c.bytes[j-2])|0;
    }
    assert(n>30,'Empty sprite: '+[e.id,d,pose,f]);
    hashes.add(hash);count++;
  }
  assert(hashes.size>1,'Static motion: '+[e.id,d,pose]);
}
assert.equal(art.count(),art.limit);
assert.deepEqual(original.bytes,art.frame(0,0,'idle',0).bytes);
assert.equal(count,10880);
console.log('PASS: '+count+' frames, movement, clipping, night tint and cache eviction');
