'use strict';
// Run the release functions against isolated objects. No production test hooks.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const art=require('../art/character-art.js');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
function section(start,end){
  const i=html.indexOf(start),j=html.indexOf(end,i+1);
  assert(i>=0&&j>i);return html.slice(i,j);
}
const view=new Function(`
 let motionClock=0;
 const player={},colony={hero:{}},TAU=2*Math.PI;
 ${section('const exchanges=new WeakMap()', 'function hitSpark(')}
 ${section('function combatDirection(', 'const raidArt=')}
 const wheelMotion=new Map();
 ${section('function cartView(', 'function drawHaulCart(')}
 return {dailyLife,markStrike,strikes,registerChat,showEffort,cartView,setClock:x=>motionClock=x};
`)();
const actor={id:'settler-1',rest:100,food:100,mood:{score:80}},friend={id:'settler-2'};
assert.equal(view.dailyLife(actor,'walk-4',false),'happy-4');
actor.food=10;
assert.match(view.dailyLife(actor,'idle',false),/^hungry-/);
actor.rest=10;actor.food=60;
assert.match(view.dailyLife(actor,'idle',false),/^tired-/);
actor.rest=100;view.registerChat(actor,friend);
assert.match(view.dailyLife(actor,'idle',false),/^talk-/);
view.setClock(120);view.showEffort(actor);
assert.match(view.dailyLife(actor,'idle',false),/^wipe-/);
assert.equal(view.dailyLife(actor,'sleep-4',false),'sleep-4');
actor.body={parts:{leftLeg:{wound:10}}};
assert.equal(view.dailyLife(actor,'walk-3',false),'hurt-3');
actor.combat={response:'flee'};
assert.equal(view.dailyLife(actor,'walk-5',false),'fear-5');
assert.equal(view.dailyLife(actor,'walk-5',true),'');
assert.equal(view.dailyLife(actor,'mine-3',false),'');
view.markStrike(friend,{dx:1,dy:0},5);
const first=view.strikes.get(friend);
for(let i=6;i<=20;i++)view.markStrike(friend,{dx:0,dy:1},i);
assert.equal(view.strikes.get(friend),first);
view.markStrike(friend,{dx:0,dy:1},21);
assert.notEqual(view.strikes.get(friend).dir,first.dir);
const cart={id:'a',x:0,y:0,load:0};
assert.equal(view.cartView(cart).angle,0);
cart.x=.25;
const next=view.cartView(cart).angle;
assert.notEqual(next,0);
assert.equal(view.cartView(cart).angle,next);
cart.load=25;assert.equal(view.cartView(cart).add,true);
cart.load=0;assert.equal(view.cartView(cart).add,false);
let total=0;
const factory=art.createCharacterArt({createElement(){
  const ctx={fillRect(x,y,w,h){
    assert(x>=0&&y>=0&&x+w<=48&&y+h<=56);this.ops++;
  },ops:0};
  return {getContext:()=>ctx};
}});
for(const [i,face] of art.FACE_DESIGNS.entries()){
 const p=art.appearanceFor('art-study-'+i);
 for(const d of art.DIRECTIONS)for(const kind of ['happy','hungry','tired','sleep','fear','hurt','talk','wipe']){
  for(let n=0;n<8;n++){
   const pose=kind==='sleep'?'sleep-'+n:['happy','fear','hurt'].includes(kind)?'walk-'+n:'idle';
   const frame=factory.frame(face.id,d,pose,'#f4efd7',null,p.bodyId,p,null,kind+'-'+n);
   assert(frame.getContext().ops>25);total++;
  }
 }
}
console.log('PASS: '+total+' daily frames, mood priority, conversation, recovery, hit gating and cart motion');

// Compare both render paths, including transparent edges and reused buffers.
const doc={createElement(){
 const data=Buffer.alloc(48*56*4),ctx={
  fillRect(x,y,w,h){
   const rgba=parseInt(this.fillStyle.slice(1),16)*256+255;
   for(let i=0;i<w;i++)data.writeUInt32BE(rgba,4*(x+i+48*y));
  },
  putImageData(image){data.set(image.data);}
 };
 return {data,getContext:()=>ctx};
}};
const sample=()=>{
 const painter=art.createCharacterArt(doc),rows=[];
 for(const name of ['talk','sleep','fear','tired','wipe','hungry','happy','hurt']){
  for(let n=0;n<8;n++){
   const pose=name==='sleep'?'sleep-'+n:'idle';
   rows.push(painter.frame(art.FACE_DESIGNS[0].id,'front',pose,'#8599b5',null,'A',null,null,name+'-'+n).data);
  }
 }
 return rows;
};
const original=globalThis.ImageData;
try{
 globalThis.ImageData=undefined;
 const slow=sample();
 globalThis.ImageData=class {constructor(w,h){this.data=new Uint8ClampedArray(w*h*4);}};
 const fast=sample();
 fast.forEach((buf,i)=>assert(buf.equals(slow[i]),'Mismatched pixel buffer at '+i));
 console.log('PASS: 64 night frames match the reference renderer byte for byte');
}finally{
 if(original===undefined)delete globalThis.ImageData;else globalThis.ImageData=original;
}
