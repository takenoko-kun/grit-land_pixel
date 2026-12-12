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
// These six views were compared to the approved Village A study at native
// resolution, before recording the production sheets including their margins.
const approved={
  0: '7975c4003b0a0ff9e2434f4deb702e3850c0cbd8270f65ea00525be553208f89',
  1: '561477b95e3380fa404998becd4278d17153e8cb9277fa60979b0b5f86947bf8',
  5: 'f5e7f1074ab4752f6a2c58f748360685622941e3bd89cdcd1d7f8491cffa672a',
  10: 'c02eb96585b1d307f68abef524c5f54a61f67e4f502d787cd4317488c274871c',
  15: '19e587dd1956d137a4c5398f79474c4440be645d35762629dd05ea4e9e123b8b',
  33: '074e9a02146221934e7645bafa4bb32dcdf2b0d568b832b68f61d5f0176ec426',
};
for(const [i,digest] of Object.entries(approved)){
  const hash=require('node:crypto').createHash('sha256');
  for(const pose of ['idle','walk'])for(let f=0;f<8;f++)hash.update(art.frame(+i,2,pose,f).bytes);
  assert.equal(hash.digest('hex'),digest,'Village A front frames: '+book.entries[i].name);
}
for(const e of book.entries)assert.equal(e.attacks.length,e.group===3?5:3,e.name);
let count=0;
for(const e of book.entries)for(const pose in book.poses)for(let d=0;d<8;d++){
  const sequences=new Set();
  for(let v=0;v<(pose==='attack'?e.attacks.length:1);v++){
    const hashes=new Set();
    for(let f=0;f<(pose==='attack'?16:8);f++){
      const c=art.frame(e.index,d,pose,f,false,v),w=c.width,h=c.height;
      let n=0,hash=0;
      for(let j=3;j<c.bytes.length;j+=4)if(c.bytes[j]){
        const x=(j>>2)%w,y=Math.floor((j>>2)/w);
        if(x===0||x===w-1||y===0||y===h-1)assert.fail('Edge: '+[e.id,d,pose,f,v]);
        n++;hash=(Math.imul(hash,31)+j+c.bytes[j-2])|0;
      }
      assert(n>30,'Empty sprite: '+[e.id,d,pose,f,v]);
      hashes.add(hash);count++;
    }
    const key=[...hashes].join();
    assert(!sequences.has(key),'Duplicate '+[e.id,d,v]);sequences.add(key);
    assert(hashes.size>1,'Static motion: '+[e.id,d,pose]);
  }
}
assert.equal(art.count(),art.limit);
assert.deepEqual(original.bytes,art.frame(0,0,'idle',0).bytes);
assert.equal(count,23296);
console.log('PASS: '+count+' frames, movement, clipping, night tint and cache eviction');
