/* Developer-only workspace. This script is excluded from release builds.
   It is deliberately separate from the game's Canvas HUD and saved data. */
(function(global){
'use strict';
// Individual character previews use the same approved faces, proportions and animation as gameplay.
const FW=48,FH=56,ANCHOR_X=24,ANCHOR_Y=54;
// The ten approved faces now live in the product runtime, not in the dev-only file.
function createCharacterArt(doc,runtime){
 if(!runtime?.createCharacterArt)throw Error('runtime character renderer unavailable');
 return runtime.createCharacterArt(doc);
}
const TABS=[['game','ゲーム'],['characters','キャラクター'],['buildings','建物'],['info','各種情報']];
// v0.17.1 — Developer-only animal art studies. No simulated animals,
// species stats, item production, taming, collision or saved state.
// Native units match the approved 28/32/36px human sprites and 48x24 tiles.
const ANIMAL_W=72,ANIMAL_H=64,ANIMAL_X=36,ANIMAL_Y=52;
const ANIMAL_DIRECTIONS=Object.freeze([['front','下'],['front-right','右下'],['right','右'],['back-right','右上'],['back','上'],['back-left','左上'],['left','左'],['front-left','左下']].map(Object.freeze));
const ANIMAL_ACTIONS=Object.freeze({idle:'待機',move:'移動',feed:'採食',rest:'休息',fly:'飛翔'});
const LAND_ACTIONS=Object.freeze(['idle','move','feed','rest']);
const ANIMAL_STUDIES=Object.freeze([
 // length, width, torso height, legs, head radius, palette (outline/shadow/base/light)
 {id:'deer',name:'シカ',group:'野生候補',kind:'land',description:'細い長脚・枝角・明るい腹',length:26,width:9,height:10,legs:15,head:4,coat:['#382e29','#785138','#b17e50','#d9b181'],actions:LAND_ACTIONS},
 {id:'rabbit',name:'ウサギ',group:'野生候補',kind:'land',description:'小さな丸い体・長い耳・跳ねる歩様',length:10,width:7,height:8,legs:3,head:3,coat:['#39352e','#817364','#baa78a','#e0d0ae'],actions:LAND_ACTIONS},
 {id:'boar',name:'イノシシ',group:'野生候補',kind:'land',description:'背の毛・大きな鼻先・短い脚',length:23,width:12,height:12,legs:6,head:5,coat:['#292a26','#55443b','#806552','#ad8a6d'],actions:LAND_ACTIONS},
 {id:'dog',name:'イヌ',group:'運搬候補',kind:'land',description:'立ち耳・長い尾・軽い体つき',length:19,width:8,height:9,legs:8,head:4,coat:['#35312a','#88613f','#c19660','#e6cc94'],actions:LAND_ACTIONS},
 {id:'sheep',name:'ヒツジ',group:'家畜候補',kind:'land',description:'羊毛の丸い輪郭・暗い顔と脚',length:23,width:13,height:13,legs:7,head:4,coat:['#423e35','#9a9682','#dedbc3','#f5efd8'],actions:LAND_ACTIONS},
 {id:'cow',name:'ウシ',group:'家畜候補',kind:'land',description:'幅広い体・斑模様・小さな角',length:30,width:14,height:14,legs:11,head:5,coat:['#37332f','#928676','#d1bea5','#f1e0c3'],actions:LAND_ACTIONS},
 {id:'donkey',name:'ロバ',group:'荷役候補',kind:'land',description:'長い耳・暗い背筋・丈夫な脚',length:28,width:10,height:12,legs:12,head:4,coat:['#343534','#696e6c','#9a9b90','#c7c4ac'],actions:LAND_ACTIONS},
 {id:'chicken',name:'ニワトリ',group:'家畜・鳥候補',kind:'bird',description:'赤い鶏冠・尾羽・ついばみ',coat:['#40352e','#97724e','#d2ab75','#f4dba6'],actions:LAND_ACTIONS},
 {id:'sparrow',name:'スズメ',group:'野鳥候補',kind:'bird',description:'茶色の頭・頬の斑・羽ばたき',coat:['#40352e','#745740','#a37e56','#e5d4b1'],actions:Object.freeze(['idle','move','feed','fly'])},
 {id:'butterfly',name:'チョウ',group:'昆虫候補',kind:'insect',description:'左右の模様のある翅・小さな体',coat:['#39332b','#9a613a','#dba356','#f3d78b'],actions:Object.freeze(['idle','fly','rest'])}
].map(s=>Object.freeze({...s,coat:Object.freeze(s.coat)})));
const animalSpec=id=>ANIMAL_STUDIES.find(s=>s.id===id);
// Pixel buffer, not vector anti-aliasing. All shading/feet use integral pixels.
function animalPixels(id,direction='front-right',action='idle',phase=0){
 const s=animalSpec(id),di=ANIMAL_DIRECTIONS.findIndex(d=>d[0]===direction);
 if(!s||di<0||!s.actions.includes(action)||!Number.isInteger(phase)||phase<0||phase>7)return null;
 const px=Array(ANIMAL_W*ANIMAL_H).fill(null),[edge,shade,base,hi]=s.coat;
 const ang=di*Math.PI/4,dx=Math.sin(ang),dy=Math.cos(ang)*.5,vx=Math.cos(ang),vy=-Math.sin(ang)*.5;
 const P=(u,v,z=0)=>[Math.round(ANIMAL_X+dx*u+vx*v),Math.round(ANIMAL_Y+dy*u+vy*v-z)];
 function dot(x,y,c){x=Math.round(x);y=Math.round(y);if(x<0||x>=ANIMAL_W||y<0||y>=ANIMAL_H)throw Error('animal pixel outside cell '+id+'/'+direction+'/'+action+'/'+phase+' '+x+','+y);px[y*ANIMAL_W+x]=c;}
 function at(u,v,z,c){dot(...P(u,v,z),c);}
 function line(a,b,c,w=1){
  let [x,y]=a;const [X,Y]=b,Dx=Math.abs(X-x),Dy=-Math.abs(Y-y),sx=x<X?1:-1,sy=y<Y?1:-1;let err=Dx+Dy;
  for(;;){dot(x,y,c);if(w>1)dot(x+1,y,c);if(x===X&&y===Y)break;const e=2*err;if(e>=Dy){err+=Dy;x+=sx;}if(e<=Dx){err+=Dx;y+=sy;}}
 }
 const limb=(a,b,c,w=1)=>line(P(...a),P(...b),c,w);
 function oval(center,rx,ry,fill,border=null){
  rx=Math.max(1,Math.round(rx));ry=Math.max(1,Math.round(ry));
  const [cx,cy]=center;
  for(let y=-ry;y<=ry;y++)for(let x=-rx;x<=rx;x++){
   if((x/rx)**2+(y/ry)**2>1.02)continue;
   const inner=rx>1&&ry>1&&(x/(rx-1))**2+(y/(ry-1))**2<=1.05;
   dot(cx+x,cy+y,border&&!inner?border:fill);
  }
 }
 function ball(u,v,z,rx,ry,fill,border=edge){oval(P(u,v,z),rx,ry,fill,border);}
 const front=di<=1||di===7,back=di>=3&&di<=5,nearV=vy>=0?1:-1;
 const step=[-2,-1,0,2,3,2,0,-2],lift=[0,0,0,1,3,3,1,0];
 const bob=action==='move'?[0,0,1,1,0,0,1,1][phase]:0;
 const breath=phase===2||phase===3||phase===6||phase===7?1:0;
 if(s.kind==='land'){
  const L=s.length,W=s.width,H=s.height,rest=action==='rest',feed=action==='feed',walking=action==='move';
  const leg=rest?Math.max(1,Math.floor(s.legs*.22)):s.legs,bz=leg+Math.floor(H/2)+bob+(rest?breath:0);
  const rx=Math.max(4,Math.round(Math.abs(dx)*L/2+Math.abs(vx)*W/2));
  const ry=Math.max(3,Math.round(H/2+Math.abs(dy)*L*.20+Math.abs(vy)*W*.15));
  const tailU=-L/2+1,tailZ=bz+Math.floor(H/3);
  if(id==='rabbit')ball(tailU,0,bz+1,2,2,hi);
  else if(id==='boar'){
   limb([tailU,0,bz+2],[tailU-3,0,bz+4],edge);at(tailU-3,1,bz+5,base);
  }else{
   const tailMove=walking?step[phase]:action==='idle'?breath:0;
   const tailEnd=id==='dog'?tailZ+5:id==='deer'?tailZ+2:Math.max(2,leg-1);
   limb([tailU,0,tailZ],[tailU-(id==='dog'?6:3),tailMove*.6,tailEnd],shade,2);
   at(tailU-(id==='dog'?6:3),tailMove*.6,tailEnd,edge);
  }
  const feet=[];
  for(let i=0;i<4;i++){
   const u=(i<2?1:-1)*L*.31+(Math.abs(dx)>.6?(i%2?1:-1):0),v=(i%2?1:-1)*W*.33,ph=(phase+((i===0||i===3)?0:4))%8;
   const stride=walking?step[ph]*(id==='rabbit'?.65:1):rest?(i<2?2:-2):0;
   const z=walking?lift[ph]:0;
   feet.push({u,v,stride,z,depth:dy*u+vy*v});
  }
  feet.sort((a,b)=>a.depth-b.depth);
  function drawLeg(f,near){
   const ink=id==='sheep'||id==='deer'||id==='donkey'?shade:near?base:shade;
   const a=[f.u,f.v,leg+2+bob],k=[f.u+f.stride*.45,f.v,Math.max(1,leg*.45+f.z*.6)],b=[f.u+f.stride,f.v,f.z];
   limb(a,k,edge,id==='cow'||id==='boar'?2:1);limb(k,b,ink,id==='cow'||id==='boar'?2:1);
   const [x,y]=P(...b);dot(x,y,edge);dot(x+(dx<0?-1:1),y,edge);
  }
  for(const f of feet.slice(0,2))drawLeg(f,false);
  let hu=L*.46,hz=bz+(id==='deer'?9:id==='donkey'?7:id==='cow'?4:id==='dog'?4:id==='rabbit'?2:0);
  if(feed)hz=Math.max(s.head+2,hz-[2,4,8,12,12,8,4,2][phase]*(id==='rabbit'?.4:id==='boar'?.5:1));
  if(rest)hz=Math.min(hz,s.head+6);
  function drawHead(){
   const hr=s.head,hc=id==='sheep'?'#62564a':id==='boar'?shade:base;
   if(id==='deer'||id==='donkey'||id==='cow'||id==='dog'){
    const neck=id==='cow'?4:3;limb([L*.25,0,bz+1],[hu,0,hz],edge,neck);limb([L*.26,0,bz+2],[hu,0,hz],base,Math.max(1,neck-2));
   }
   ball(hu,0,hz,hr,Math.max(3,hr-1),hc);
   ball(hu-.5,-nearV, hz+1,Math.max(1,hr-2),1,id==='sheep'?'#978474':hi,hc);
   // Distinct snout/silhouette; leave front features hidden on rear views.
   const noseU=hu+(id==='boar'?4:id==='donkey'||id==='dog'||id==='cow'?3:2);
   if(!back||di!==4){
    ball(noseU,0,hz-2,id==='cow'||id==='boar'?3:2,2,id==='boar'?'#b38b79':id==='cow'?'#b68f7b':hi);
    if(!back)at(noseU+1,0,hz-2,edge);
   }
   const ears=id==='rabbit'?7:id==='donkey'?6:id==='dog'?4:id==='boar'?3:2;
   for(const v of [-1,1]){
    const eV=v*hr*.64,ez=hz+hr-1,eu=hu-1+(Math.abs(dx)>.6?v*.9:0);
    limb([eu,eV,ez],[eu-1,eV*1.35,ez+ears],edge,2);
    limb([eu,eV,ez+1],[eu-1,eV*1.35,ez+ears-1],id==='rabbit'||id==='donkey'?'#bd9787':hi);
   }
   if(id==='deer'){
    for(const v of [-1,1]){
     const z=hz+4,a=[hu-1,v*2,z],b=[hu-4,v*5,z+7],c=[hu-3,v*6,z+10];
     limb(a,b,'#d6bf97');limb(b,c,'#d6bf97');limb(b,[hu-6,v*5,z+10],'#c4a67d');limb([hu-2,v*3,z+4],[hu+1,v*4,z+7],'#d6bf97');
    }
   }
   if(id==='cow')for(const v of [-1,1])limb([hu-1,v*3,hz+3],[hu-2,v*6,hz+6],'#e7d4b3');
   if(id==='boar'&&!back)at(noseU-1,nearV*2,hz-3,'#ead6a7');
   if(!back){
    const eyes=front?[-1,1]:[nearV];
    for(const v of eyes){at(hu+1,v*Math.max(2,hr-1),hz+1,edge);at(hu+1,v*Math.max(2,hr-1),hz+2,hi);}
   }
  }
  if(back)drawHead();
  oval(P(0,0,bz),rx,ry,base,edge);
  oval(P(-L*.10,0,bz-1),Math.max(2,rx-2),Math.max(1,ry-2),shade);
  oval(P(-L*.08,-nearV*W*.10,bz+1),Math.max(2,rx-3),Math.max(1,ry-3),base);
  oval(P(-L*.14,-nearV*W*.12,bz+2),Math.max(1,Math.floor(rx*.62)),Math.max(1,Math.floor(ry*.33)),hi);
  if(id==='sheep'){
   for(const u of [-L*.30,0,L*.27])for(const v of [-1,1]){
    ball(u,v*W*.22,bz+H*.20,3,3,hi,base);ball(u,v*W*.30,bz-H*.13,3,2,base,shade);
   }
  }else if(id==='cow'){
   for(const [u,v,z] of [[-L*.28,nearV*W*.38,bz+1],[L*.16,nearV*W*.40,bz-1],[-L*.03,-nearV*W*.30,bz+4]])ball(u,v,z,4,3,'#675345','#675345');
  }else if(id==='deer'){
   for(const u of [-5,0,5])at(u,nearV*W*.34,bz+2,hi);
   ball(-L*.28,nearV*W*.22,bz-2,3,2,'#d5bb8c','#d5bb8c');
  }else if(id==='boar'||id==='donkey'){
   for(let u=-L*.39;u<=L*.32;u+=3)limb([u,0,bz+H*.41],[u-1,0,bz+H*.48+(id==='boar'?2:0)],edge);
  }else if(id==='dog'){
   ball(L*.22,nearV*W*.18,bz-1,3,2,hi,base);
   ball(-L*.27,nearV*W*.26,bz,3,2,'#946b45','#946b45');
  }else if(id==='rabbit')ball(-L*.25,nearV*W*.24,bz-1,3,3,base,shade);
  for(const f of feet.slice(2))drawLeg(f,true);
  if(!back)drawHead();
 }else if(s.kind==='bird'){
  const large=id==='chicken',fly=action==='fly',rest=action==='rest',feed=action==='feed',walk=action==='move',L=large?10:6,R=large?6:4;
  const z=fly?13+[0,1,2,3,3,2,1,0][phase]:rest?3+breath:large?7+bob:4+bob;
  if(!fly&&!rest)for(const v of [-1,1]){
   const p=(phase+(v===1?4:0))%8,u=walk?step[p]*.7:0;
   limb([0,v*2,z-2],[u,v*2,walk?lift[p]*.4:0],'#b9935b');
   limb([u,v*2,0],[u+2,v*2,0],'#caa870');
  }
  // Tail fans are placed behind the body, not a second separate sprite.
  for(const v of [-2,0,2])limb([-L*.3,v,z],[-L*.9,v*1.4,z+(large?5:1)],v===0?edge:shade,2);
  const hx=L*.40,hz=feed?Math.max(2,z+2-[0,1,3,5,5,3,1,0][phase]):z+(large?5:3);
  const drawBirdHead=()=>{
   ball(hx,0,hz,large?3:2,large?3:2,large?hi:shade);
   if(large){for(let u=-1;u<=1;u++)at(hx+u,0,hz+4+(u===0?1:0),'#c65a46');at(hx+2,0,hz-3,'#b44c42');}
   else if(!back)at(hx,nearV*2,hz-1,hi);
   if(di!==4){limb([hx+1,0,hz-1],[hx+(large?4:3),0,hz-2],'#d4a250');if(!back)at(hx+1,nearV*1.3,hz+1,edge);}
  };
  if(back)drawBirdHead();
  ball(0,0,z,R,large?5:3,base);
  if(fly){
   const flap=[-4,-2,1,4,5,3,0,-3][phase];
   for(const v of [-1,1]){
    limb([0,v*2,z],[-2,v*6,z+flap],shade,3);
    limb([-2,v*6,z+flap],[-5,v*10,z+flap*1.4],base,3);
    limb([-1,v*5,z+flap],[-4,v*9,z+flap*1.4],hi);
   }
  }else ball(-1,nearV*2,z,R-1,large?3:2,shade,edge);
  ball(L*.15,0,z+1,2,1,hi,hi);
  if(!back)drawBirdHead();
 }else{
  const fly=action==='fly',z=fly?11+[0,2,4,5,4,2,0,1][phase]:2;
  const spread=fly?[2,4,7,9,8,6,3,1][phase]:action==='rest'?1:3+breath;
  for(const v of [-1,1]){
   const p=P(-.5,v*spread*.58,z+Math.max(1,Math.round((9-spread)*.34)));
   const rx=Math.max(1,Math.round(Math.abs(vx)*spread*.62+Math.abs(dx)*2)),ry=Math.max(2,Math.round(3+Math.abs(vy)*spread*.40));
   oval(p,rx,ry,base,edge);oval([p[0],p[1]+1],Math.max(1,rx-2),Math.max(1,ry-2),hi,shade);
   if(spread>3){const rear=P(-3,v*spread*.48,z+1);oval(rear,Math.max(1,rx-1),Math.max(2,ry-1),base,edge);dot(rear[0],rear[1],hi);}
   if(rx>2){dot(p[0]+v,p[1],edge);dot(p[0]+v,p[1]-1,hi);}
  }
  limb([-2,0,z],[3,0,z],edge,1);
  for(const v of [-1,1])limb([2,0,z+1],[4,v*1.5,z+3],edge);
 }
 return px;
}
function renderAnimalStudy(g,id,direction,action,phase){
 const px=animalPixels(id,direction,action,phase);if(!px)return false;
 g.clearRect(0,0,ANIMAL_W,ANIMAL_H);g.imageSmoothingEnabled=false;
 for(let y=0;y<ANIMAL_H;y++)for(let x=0;x<ANIMAL_W;){
  const ink=px[y*ANIMAL_W+x];if(!ink){x++;continue;}let end=x+1;
  while(end<ANIMAL_W&&px[y*ANIMAL_W+end]===ink)end++;
  g.fillStyle=ink;g.fillRect(x,y,end-x,1);x=end;
 }
 return true;
}
function createAnimalArt(doc){
 const cache=new Map(),limit=384;
 return {limit,get size(){return cache.size;},frame(id,direction,action,phase){
  const key=[id,direction,action,phase].join('|');if(cache.has(key))return cache.get(key);
  const c=doc.createElement('canvas');c.width=ANIMAL_W;c.height=ANIMAL_H;
  if(!renderAnimalStudy(c.getContext('2d'),id,direction,action,phase))return null;
  if(cache.size>=limit)cache.delete(cache.keys().next().value);cache.set(key,c);return c;
 }};
}


/* v0.17.2 — Provisional clothing/armor styles, developer-only. No item IDs,
   slots, crafting recipes, temperature/armor values or simulation state. */
// v0.17.3: the same native icon contract for developer-only item studies.
// Work props are existing visual gestures, not equippable items. All other
// studies are provisional and must never create inventory kinds or state.
const ITEM_STUDIES=Object.freeze([
 ['axe','斧','作業道具','chop-0','woodmetal'],['pick','つるはし','作業道具','mine-1','woodmetal'],['hammer','金槌','作業道具','hammer-2','woodmetal'],['broom','ほうき','作業道具','sweep-3','straw'],['sickle','鎌','作業道具','harvest-4','woodmetal'],['cup','飲用杯','作業道具','drink-4','cup'],
 ['club','棍棒','装備試作',null,'leather'],['sword','剣','装備試作',null,'woodmetal'],['bow','弓','装備試作',null,'leather'],['shield','木の盾','装備試作',null,'leather'],['helmet','鉄兜','装備試作','wardrobe:linen/helmet','metal'],['plate','鉄の胸甲','装備試作','wardrobe:linen/none/plate/none','metal'],
 ['bread','パン','食品試作',null,'bread'],['meat','肉','食品試作',null,'meat'],['wool','羊毛','素材試作',null,'wool'],['leather','革','素材試作',null,'leather'],['ore','鉱石','素材試作',null,'ore'],
 ['seed-pouch','種袋','作業道具','sow-2','straw'],
 ['cloth-bolt','布地','素材試作',null,'wool'],['iron-ingot','鉄インゴット','素材試作',null,'metal'],
 ['linen-vest','亜麻の作業着','衣服試作','wardrobe:linen/none','wardrobe:linen'],
 ['wool-coat','羊毛の上着','衣服試作','wardrobe:wool/none','wardrobe:wool'],
 ['leather-vest','革の胴衣','衣服試作','wardrobe:leather/none','wardrobe:leather'],
 ['mail-shirt','鎖帷子','防具試作','wardrobe:mail/none','wardrobe:mail'],
 ['cloth-cap','布の頭巾','頭部試作','wardrobe:linen/cap','wardrobe:cap'],
 ['wide-hat','つば広の帽子','頭部試作','wardrobe:linen/brim','wardrobe:brim'],
 ['quilt-armor','布の胸当て','防具試作','wardrobe:linen/none/quilt/none','wardrobe:quilt'],
 ['mantle','短い肩掛け','外套試作','wardrobe:linen/none/none/mantle','wardrobe:mantle'],
 ['travel-cloak','旅の外套','外套試作','wardrobe:linen/none/none/travel','wardrobe:travel']
].map(Object.freeze));
const ITEM_STUDY_INKS=Object.freeze({
 woodmetal:['#49392f','#694b38','#b38355','#e0dfc4','#b4bdb5','#7b8682'],
 straw:['#49392f','#694b38','#b38355','#e1b974','#b99a5d','#8c7548'],
 cup:['#49392f','#805c3b','#b38355','#e1b974','#527e8d','#a8d2d3'],
 metal:['#333d42','#64757c','#96a8ac','#d4ded6','#7b8c8f','#926d43'],
 leather:['#50392c','#886344','#b38a5d','#d6b07c','#8b9b9b','#6f503a'],
 bread:['#69452e','#a06c40','#cb9855','#edc986','#b2844b','#e3b274'],
 meat:['#653b36','#9b5c4f','#bf8070','#e3b59b','#d9c2a2','#9a6a58'],
 wool:['#6b6656','#b4ad98','#d9d5c1','#f5efd9','#948c76','#c5bda6'],
 ore:['#394340','#65736d','#919e95','#c6cfc0','#b48250','#e1b582']
});
function studyMask(id){
 const px=Array(256).fill('.');
 const dot=(x,y,k)=>{if(x<0||y<0||x>15||y>15)throw Error('study pixel outside cell');px[y*16+x]=k;};
 const rect=(x,y,w,h,k)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)dot(x+i,y+j,k);};
 function line(x,y,X,Y,k){const dx=Math.abs(X-x),dy=-Math.abs(Y-y),sx=x<X?1:-1,sy=y<Y?1:-1;let e=dx+dy;for(;;){dot(x,y,k);if(x===X&&y===Y)break;const f=2*e;if(f>=dy){e+=dy;x+=sx;}if(f<=dx){e+=dx;y+=sy;}}}
 function oval(cx,cy,rx,ry,k,edge='o'){for(let y=-ry;y<=ry;y++)for(let x=-rx;x<=rx;x++){if((x/rx)**2+(y/ry)**2>1.01)continue;const inside=(x/Math.max(1,rx-1))**2+(y/Math.max(1,ry-1))**2<=1.01;dot(cx+x,cy+y,inside?k:edge);}}
 const handle=(x,y,X,Y)=>{line(x,y,X,Y,'o');line(x+1,y,X+1,Y,'m');};
 if(id==='axe'){handle(3,14,10,4);rect(9,2,5,6,'o');rect(10,3,3,4,'a');rect(12,3,1,3,'h');rect(9,5,1,2,'b');}
 else if(id==='pick'){handle(3,14,9,4);line(3,5,7,2,'b');line(7,2,10,2,'a');line(10,2,14,6,'a');line(5,4,9,3,'h');dot(14,7,'b');}
 else if(id==='hammer'){handle(3,14,10,5);rect(7,2,7,5,'o');rect(8,3,5,3,'a');rect(8,3,4,1,'h');rect(8,5,5,1,'b');}
 else if(id==='broom'){handle(5,10,13,1);for(let y=10;y<15;y++)for(let x=3-(y-10>2?1:0);x<=8+(y-10>2?1:0);x++)dot(x,y,y===10||y===14?'o':x%2?'h':'a');rect(4,11,4,1,'s');}
 else if(id==='sickle'){handle(3,14,8,8);line(8,8,11,7,'b');line(11,7,12,4,'a');line(12,4,10,2,'a');line(10,2,6,2,'h');line(6,2,4,4,'a');line(11,6,10,7,'h');}
 else if(id==='cup'){rect(3,5,9,8,'o');rect(4,6,7,6,'m');rect(4,5,7,2,'a');rect(5,5,5,1,'b');rect(12,7,3,5,'o');rect(12,8,2,3,'.');rect(4,10,7,2,'s');}
 else if(id==='club'){handle(3,14,9,7);oval(10,5,4,4,'m');line(9,2,12,4,'h');rect(8,5,1,2,'s');}
 else if(id==='sword'){handle(3,14,5,11);line(3,9,7,13,'s');line(4,9,8,13,'m');line(6,10,14,2,'a');line(7,10,14,3,'h');line(6,9,13,2,'b');}
 else if(id==='bow'){line(4,1,4,14,'h');line(4,1,8,3,'m');line(8,3,11,7,'m');line(11,7,9,11,'m');line(9,11,4,14,'m');line(5,2,9,5,'s');line(10,8,7,12,'s');}
 else if(id==='shield'){for(let y=2;y<14;y++){const w=y<9?11:11-(y-8)*2;const x=8-Math.floor(w/2);rect(x,y,w,1,'o');if(w>2)rect(x+1,y,w-2,1,y<4?'h':'m');}line(6,3,6,10,'s');line(10,3,10,10,'s');oval(8,7,2,2,'a');dot(7,6,'h');}
 else if(id==='helmet'){oval(8,7,6,5,'m');rect(3,6,10,5,'m');rect(2,9,12,1,'o');rect(4,10,8,3,'.');rect(2,10,2,3,'s');rect(12,10,2,3,'s');line(5,4,8,3,'h');}
 else if(id==='plate'){rect(2,2,4,5,'o');rect(10,2,4,5,'o');rect(3,3,2,3,'h');rect(11,3,2,3,'m');rect(4,5,8,9,'o');rect(5,6,6,7,'m');rect(5,6,2,4,'h');rect(5,11,6,2,'b');rect(7,11,2,2,'h');}
 else if(id==='bread'){oval(8,9,7,5,'m');for(let i=0;i<3;i++)line(4+i*3,6,3+i*3,8,'h');line(3,11,12,11,'s');}
 else if(id==='meat'){oval(6,7,5,4,'m');line(3,5,7,4,'h');rect(8,9,5,2,'a');oval(12,10,2,2,'a');}
 else if(id==='wool'){for(const [x,y] of [[5,6],[9,5],[11,8],[5,10],[9,11]])oval(x,y,4,3,'m');for(const [x,y] of [[4,4],[8,3],[10,7],[4,8],[8,9]])line(x,y,x+2,y,'h');}
 else if(id==='leather'){for(let y=3;y<14;y++){const w=y<6||y>11?12:8;rect(8-Math.floor(w/2),y,w,1,'o');rect(9-Math.floor(w/2),y,w-2,1,y%3?'m':'h');}rect(6,3,4,2,'.');rect(6,12,4,2,'.');}
 else if(id==='ore'){oval(8,8,6,5,'m');line(5,5,10,5,'h');rect(5,7,2,2,'a');rect(10,9,2,2,'a');dot(6,7,'b');dot(11,9,'b');}

 else if(id==='seed-pouch'){rect(6,2,4,2,'h');rect(5,4,6,2,'s');oval(8,10,5,5,'m');line(5,7,5,12,'h');rect(7,8,2,2,'a');dot(9,11,'h');}
 else if(id==='cloth-bolt'){rect(2,4,12,9,'o');rect(3,5,10,7,'m');rect(3,5,8,2,'h');rect(11,5,3,7,'s');rect(12,6,2,5,'h');rect(12,7,1,3,'o');}
 else if(id==='iron-ingot'){for(let y=6;y<12;y++){const x=y<8?9-y:1,w=16-2*x;rect(x,y,w,1,'o');if(w>2)rect(x+1,y,w-2,1,y<8?'h':y<10?'m':'s');}line(3,7,11,7,'h');}
 else if(['linen-vest','wool-coat','leather-vest','mail-shirt','quilt-armor'].includes(id)){
  const sleeve=id==='linen-vest'||id==='wool-coat'||id==='mail-shirt';
  rect(5,2,6,3,'o');rect(6,2,4,2,'.');
  rect(3,4,10,4,'o');rect(4,5,8,3,'h');
  if(sleeve){rect(1,4,3,5,'o');rect(2,5,2,3,'m');rect(12,4,3,5,'o');rect(12,5,2,3,'s');}
  rect(4,7,8,7,'o');rect(5,7,6,6,'m');
  if(id==='linen-vest'){rect(6,8,4,5,'a');rect(6,8,1,5,'b');}
  else if(id==='wool-coat'){line(7,7,7,12,'s');for(let y=8;y<13;y+=2)dot(8,y,'a');}
  else if(id==='leather-vest'){line(5,8,10,12,'h');rect(5,11,6,2,'s');}
  else if(id==='mail-shirt'){for(let y=7;y<13;y++)for(let x=5;x<11;x++)if((x+y)%2===0)dot(x,y,'h');rect(5,11,6,1,'a');}
  else{for(let y=7;y<13;y++)for(let x=5;x<11;x++)if((x-y)%3===0||(x+y)%3===0)dot(x,y,'s');rect(5,12,6,1,'a');}
 }
 else if(id==='cloth-cap'){oval(8,7,6,5,'m');rect(3,8,10,4,'m');rect(5,9,6,3,'.');rect(3,9,2,4,'s');rect(11,9,2,4,'s');line(4,5,8,3,'h');}
 else if(id==='wide-hat'){oval(8,6,4,4,'m');line(6,3,9,3,'h');rect(4,7,8,2,'a');oval(8,10,7,2,'m');line(2,10,12,10,'h');}
 else if(id==='mantle'||id==='travel-cloak'){
  const end=id==='mantle'?10:15;
  for(let y=2;y<end;y++){const w=y<5?4+(y-2)*3:y<9?11:id==='mantle'?12:Math.min(14,10+Math.floor((y-8)/2)),x=8-Math.floor(w/2);rect(x,y,w,1,'o');if(w>2)rect(x+1,y,w-2,1,y<5?'h':'m');if(y>4&&y<end-1){dot(8,y,'s');if(y%3===0)dot(x+2,y,'h');}}
  rect(6,2,4,2,'.');dot(8,5,'a');if(id==='travel-cloak')rect(7,13,2,2,'.');
 }
 return Array.from({length:16},(_,i)=>px.slice(i*16,i*16+16).join('')).join(' ');
}
function itemStudies(runtime){return ITEM_STUDIES.map(([id,name,category,pose,palette])=>{
 const wardrobe=palette.startsWith('wardrobe:')?[...WARDROBE_BODIES,...WARDROBE_HEADS,...WARDROBE_ARMORS,...WARDROBE_CLOAKS].find(s=>s.id===palette.slice(9)):null;
 const ink=wardrobe?[...wardrobe.palette,'#a4825b','#6f503a']:ITEM_STUDY_INKS[palette];
 return {id,name,category,pose,spec:runtime.itemSpec(id,name,ink,studyMask(id))};
});}

const WARDROBE_BODIES=Object.freeze([
 {id:'none',name:'元の服',detail:'採用済みの服・外見'},
 {id:'linen',name:'亜麻の作業着',detail:'生成り・革の前掛け',palette:['#534437','#87664b','#b8a17a','#e0d1ac']},
 {id:'wool',name:'羊毛の上着',detail:'青緑・縫い目と布の留め具',palette:['#2f4244','#456669','#6f9692','#b4ccc0']},
 {id:'leather',name:'革の胴衣',detail:'茶革・肩と縫い合わせ',palette:['#40312b','#714a36','#a47751','#d0a173']},
 {id:'mail',name:'鎖帷子',detail:'銀灰色・織り目と革の帯',palette:['#343e42','#58666a','#849598','#c4ceca']}
].map(s=>Object.freeze({...s,palette:s.palette?Object.freeze(s.palette):null})));
const WARDROBE_HEADS=Object.freeze([
 {id:'none',name:'帽子なし',detail:'採用済みの髪と顔'},
 {id:'cap',name:'布の頭巾',detail:'灰青色・顔は開放',palette:['#333f49','#536d83','#819aac','#bac8ca']},
 {id:'brim',name:'つば広の帽子',detail:'褐色・革の帽子',palette:['#44352b','#806044','#b48b59','#e2bd7d']},
 {id:'helmet',name:'開放型鉄兜',detail:'鉄色・顔を隠さない',palette:['#333d42','#64757c','#96a8ac','#d4ded6']}
].map(s=>Object.freeze({...s,palette:s.palette?Object.freeze(s.palette):null})));
const WARDROBE_ARMORS=Object.freeze([
 ['none','胴防具なし','衣服のみ',null],['quilt','布の胸当て','縫い目のある布防具',['#4e4534','#80714f','#b6a479','#dfcfa1']],['plate','鉄の胸甲','鉄の面・革の留め具',['#3b474b','#65797e','#a2b2b0','#dce2d5']]
].map(([id,name,detail,palette])=>Object.freeze({id,name,detail,palette:palette&&Object.freeze(palette)})));
const WARDROBE_CLOAKS=Object.freeze([
 ['none','外套なし','元の輪郭',null],['mantle','短い肩掛け','暖色の肩掛け',['#4e392d','#74543e','#a07855','#c9a879']],['travel','旅の外套','青灰色の外套',['#303e43','#4f666d','#789197','#a9bdb6']]
].map(([id,name,detail,palette])=>Object.freeze({id,name,detail,palette:palette&&Object.freeze(palette)})));
function wardrobeKey(body,head,armor='none',cloak='none'){return armor==='none'&&cloak==='none'?body+'/'+head:[body,head,armor,cloak].join('/');}
function wardrobeLayer(key){
 if(typeof key!=='string')return null;
 const parts=key.split('/');if(parts.length!==2&&parts.length!==4)return null;
 const body=WARDROBE_BODIES.find(v=>v.id===parts[0]),hat=WARDROBE_HEADS.find(v=>v.id===parts[1]),armor=WARDROBE_ARMORS.find(v=>v.id===(parts[2]??'none')),cloak=WARDROBE_CLOAKS.find(v=>v.id===(parts[3]??'none'));
 if(!body||!hat||!armor||!cloak)return null;
 const layer={};
 if(body.palette){
  const [edge,shade,base,hi]=body.palette;
  layer.bodyColor=(k,y,x,w,h,view)=>{
   if(k==='o')return edge;
   const u=(x+.5)/w,v=(y+.5)/h;
   const dark='vlb'.includes(k),bright='CLBg'.includes(k);
   let ink=dark?shade:bright?hi:base;
   if(body.id==='linen'){
    if(!view.back&&v>.32&&u>.20&&u<.80)ink=(y===Math.floor(h*.70)||u<.33)?'#805f42':'#ad865c';
    if(view.back&&v>.16&&v<.65&&(u<.27||u>.73))ink='#7e6043';
    if(v>.85)ink=shade;
   }else if(body.id==='wool'){
    if(v>.78&&v<.91)ink=shade;
    if(!view.back&&Math.abs(u-.5)<.10&&v>.20&&v<.66)ink=y%3===1?'#d7bc79':shade;
   }else if(body.id==='leather'){
    if(v<.29)ink=hi;
    if(Math.abs(u-.50)<.10&&v>.26&&v<.78)ink=y%2?'#d1a36c':edge;
    if(v>.67&&v<.86)ink=shade;
   }else if(body.id==='mail'){
    if(v>.74&&v<.89)ink=u>.42&&u<.58&&!view.back?'#d1aa68':'#694b37';
    else ink=(x+y)%3===0?hi:(x+2*y)%3===0?shade:base;
   }
   return ink;
  };
 }
 // Armor is above the cloth on the native torso, leaving its hem visible.
 if(armor.palette||cloak.palette){
  const clothColor=layer.bodyColor;
  layer.bodyColor=(k,y,x,w,h,view)=>{
   const u=(x+.5)/w,v=(y+.5)/h,original=clothColor?.(k,y,x,w,h,view)||null;
   if(cloak.palette&&view.back&&v>.13&&v<(cloak.id==='travel'?.78:.48)&&u>.10&&u<.90)
    return cloak.palette[k==='o'?0:x%4===0?1:y===1?3:2];
   if(!armor.palette||k==='o'||u<.17||u>.83||v<.20||v>.72)return original;
   const [edge,shade,base,hi]=armor.palette,rim=y===Math.ceil(h*.2)||y===Math.floor(h*.72)||u<.28||u>.72;
   return rim?edge:armor.id==='quilt'?((x+y)%4===0?shade:(x-y)%4===0?hi:base):(y===2||Math.abs(u-.43)<.1?hi:u>.65?shade:base);
  };
 }
 if(cloak.palette)layer.behind=({bodyY,bottom,bodyWidth,side,diagonal,phase,moving,reclining,paint})=>{
  if(reclining)return;
  const [edge,shade,base,hi]=cloak.palette,top=bodyY+1,end=Math.min(-6,cloak.id==='travel'?bottom+2:top+5),span=Math.max(3,Math.floor(bodyWidth/2));
  const sway=moving?[0,1,1,2,1,0,-1,-1][phase]:0;
  for(let y=top;y<=end;y++){
   const f=(y-top)/Math.max(1,end-top),half=span+Math.floor(f*2)+1,offset=side?-2-Math.round(f*(1+sway)):diagonal?-1-Math.round(f*sway):Math.round(f*sway);
   for(let x=-half;x<=half;x++){
    if(y===top&&Math.abs(x)>span||y===end&&Math.abs(x)===half)continue;
    paint(x+offset,y,Math.abs(x)===half||y===end?edge:x<0?shade:(x+y)%6===0?hi:base);
   }
  }
 };
 if(hat.palette){
  const [o,s,m,h]=hat.palette,palette={o,s,m,h};
  layer.head=({headX,headY,side,back,diagonal,paint})=>{
   // Separate hand-authored profiles, mirrored by the native character renderer.
   // Front-facing hats only cover the crown (above the original face window).
   let rows;
   if(hat.id==='cap')rows=side?['....oooooo.....','..oohhhhmooo...','.ohhmmmmmmsoo..','ommmmmmmmmmsso.','ommmmmmmmmmssoo','.osssssssssooo.']:back?['....ooooooo....','..oohhhhhmmoo..','.ohhmmmmmmmsoo.','ommmmmmmmmmmsoo','ommmmmmmmmmmsoo','.ossssssssssso.','..ossssssssoo..']:['....ooooooo....','..oohhhhhmmoo..','.ohhmmmmmmmsoo.','ommmmmmmmmmmsoo','ommmmmmmmmmmsoo','.ooooooooooooo.'];
   if(hat.id==='brim')rows=side?['.....ooooo.......','....ohhhhmoo.....','...ommmmmssoo....','...osssssssso....','.ooooooooooooooo.','ohhhhhmmmmmmmssso','.ooooooooooooooo.']:back?['.....ooooooo.....','....ohhhhmmmo....','...ommmmmmssoo...','...ossssssssoo...','.ooooooooooooooo.','ohhhhmmmmmmmsssso','.ooooooooooooooo.']:['.....ooooooo.....','....ohhhhmmmo....','...ommmmmmssoo...','...ossssssssoo...','.ooooooooooooooo.','ohhhhmmmmmmmsssso','.ooooooooooooooo.'];
   if(hat.id==='helmet')rows=side?['.....oooooo......','...oohhhhmooo....','..ohhmmmmmssooo..','.ohmmmmmmmmsssoo.','.ommmmmmmmmsssoo.','.ossssssssooooo..']:back?['.....ooooooo.....','...oohhhhhmmoo...','..ohhmmmmmmmsoo..','.ohmmmmmmmmmssoo.','.ommmmmmmmmmssso.','.ommmmmmmmmmssso.','.ossssssssssssoo.','..ooooooooooooo..']:['.....ooooooo.....','...oohhhhhmmoo...','..ohhmmmmmmmsoo..','.ohmmmmmmmmmssoo.','.ommmmmmmmmmssso.','.ooooooooooooooo.'];
   const w=Math.max(...rows.map(v=>v.length));
   for(let y=0;y<rows.length;y++){
    const row=rows[y],left=headX-Math.floor(w/2)+Math.floor((w-row.length)/2);
    for(let x=0;x<row.length;x++)if(row[x]!=='.')paint(left+x,headY-2+y,palette[row[x]]);
   }
  };
 }
 return layer;
}
function createWardrobeArt(doc,runtime){return runtime.createCharacterArt(doc,undefined,wardrobeLayer);}
const WARDROBE_MOTIONS=Object.freeze([['idle','待機'],['walk','歩行'],['carry','運搬'],['chop','木材採集'],['hammer','施工'],['eat','食事'],['sleep','睡眠'],['rest','休息']].map(Object.freeze));
function wardrobePose(motion,phase){return motion==='idle'?'idle':motion+'-'+phase;}

const BUILDINGS=[
 ['camp','野営地','集落'],['wall','木壁','建築'],['wall-v','木壁・別方向','建築'],['wall-cutaway','木壁・透過表示','建築'],['wall-v-cutaway','木壁・別方向の透過表示','建築'],['door-cutaway','閉扉・透過表示','建築'],['door-v','閉扉・別方向','建築'],['wall-corner','連結木壁・角','建築'],['floor','木床','建築'],['door','木扉・開','建築'],['door-closed','木扉・閉','建築'],['bed','木製寝床','家具'],
 ['wall-plan','木壁・設計図','施工'],['wall-materials','木壁・資材搬入','施工'],['wall-progress','木壁・施工中','施工'],['wall-demolish','木壁・解体中','施工'],['bed-plan','寝床・設計図','施工'],['floor-plan','木床・設計図','施工'],['door-plan','木扉・設計図','施工'],
 ['water','飲水地点','資源'],['wood-site','木材採集地','資源'],['stone-site','石材採集地','資源'],['food-site','食料採集地','資源'],['wood-stack','木材','資源'],['stone-stack','石材','資源'],['food-stack','食料','資源'],['water-stack','水','資源'],['grain-stack','収穫した小麦・麦束','農業'],['flour-stack','小麦粉・布袋','食品生産'],['food-risk','食料・リスク表示','食品生産'],
 ['mill','製粉台','食品生産'],['mill-plan','製粉台・設計図','食品生産'],['mill-materials','製粉台・材料待ち','食品生産'],['mill-ready','製粉台・準備完了','食品生産'],['mill-active','製粉台・加工中','食品生産'],['mill-paused','製粉台・中断中','食品生産'],['oven','かまど','食品生産'],['oven-plan','かまど・設計図','食品生産'],['oven-materials','かまど・材料待ち','食品生産'],['oven-ready','かまど・準備完了','食品生産'],['oven-active','かまど・加工中','食品生産'],['oven-paused','かまど・中断中','食品生産'],
 ['farm-empty','小麦畑・耕地／収穫後','農業'],['farm-sown','小麦・播種直後','農業'],['farm-sprout','小麦・発芽','農業'],['farm-growing','小麦・生育中','農業'],['farm-ripening','小麦・出穂','農業'],['farm-mature','小麦・成熟','農業'],['farm-dead','小麦・枯死','農業'],
 ['temple','古代神殿','遺跡'],['ruins','崩壊した回廊','遺跡'],['shrine','森の祠','遺跡'],['plaza','石像の広場','遺跡'],['statue','石像','遺跡'],['stone','石柱','遺跡'],['bridge','木製の橋','地物'],['crystalGarden','水晶の庭園','地物'],['waterfall','白霧の滝','地物'],['fern','シダ','植生'],['reed','葦','植生'],['lantern','ランタン','地物']
];
// Developer-only design studies. No construction, room, roof, inventory or save state.
// Released game omits this entire renderer. Runtime assets retain their real native scale.
const INTERIOR_STUDIES=Object.freeze([
 ['table','木製テーブル','家具試作'],['chair','木製椅子','家具試作'],['shelf','収納棚','家具試作'],
 ['window','木枠の窓','建築試作'],['room-cutaway','室内構成・屋根なし','室内試作'],['room-roof','外観・屋根あり','屋根試作']
]);
function renderInteriorStudy(g,kind,w,h,drawAsset){
  if(!INTERIOR_STUDIES.some(s=>s[0]===kind))return false;
  const ink={dark:'#493a2d',shade:'#6f5037',mid:'#986c45',light:'#be9661',edge:'#d0b281',glass:'#759b9b',glassHi:'#b4d5c9',roof:'#8e6553',roofShade:'#614a44',roofHi:'#ab8369',ground:'#304b37'};
  const P=(x,y)=>(u,v,z=0)=>[x+u-v,y+(u+v)*.5-z];
  function poly(points,fill,stroke=null){
    g.beginPath();g.moveTo(Math.round(points[0][0]),Math.round(points[0][1]));
    for(let i=1;i<points.length;i++)g.lineTo(Math.round(points[i][0]),Math.round(points[i][1]));g.closePath();
    if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=1;g.stroke();}
  }
  function line(p,q,c){g.beginPath();g.moveTo(Math.round(p[0]),Math.round(p[1]));g.lineTo(Math.round(q[0]),Math.round(q[1]));g.strokeStyle=c;g.lineWidth=1;g.stroke();}
  function ip(p,points,c,s=null){poly(points.map(a=>p(...a)),c,s);}
  function block(p,u,v,U,V,z,Z,top=ink.light,left=ink.mid,right=ink.shade){
    ip(p,[[u,V,z],[U,V,z],[U,V,Z],[u,V,Z]],left,ink.dark);
    ip(p,[[U,v,z],[U,V,z],[U,V,Z],[U,v,Z]],right,ink.dark);
    ip(p,[[u,v,Z],[U,v,Z],[U,V,Z],[u,V,Z]],top,ink.dark);
    line(p(u,V,Z),p(U,V,Z),ink.edge);
  }
  function furniture(p,id){
    if(id==='table'){
      for(const u of [-10,7])for(const v of [-8,5])block(p,u,v,u+3,v+3,0,16);
      block(p,-10,5,10,8,8,10,ink.mid,ink.shade,ink.dark);
      block(p,-12,-9,12,9,16,19);
      for(const v of [-4,1,6])line(p(-11,v,19.2),p(11,v,19.2),ink.shade);
      for(const u of [-9,1])line(p(u,-6,19.2),p(u+6,-6,19.2),ink.edge);
    }else if(id==='chair'){
      for(const u of [-6,4])for(const v of [-6,4])block(p,u,v,u+2,v+2,0,9);
      block(p,-7,-7,7,7,9,11);
      for(const v of [-6,4])block(p,-7,v,-5,v+2,11,25);
      for(const z of [16,21])block(p,-7,-6,-5,6,z,z+3);
    }else if(id==='shelf'){
      block(p,-10,-6,10,-4,4,27,ink.mid,ink.shade,ink.dark);
      for(const u of [-10,8])block(p,u,-6,u+2,6,0,28);
      for(const z of [3,14,25])block(p,-10,-6,10,6,z,z+2);
      // Decorative bowls, not stored goods.
      for(const [u,z,c] of [[-5,5,'#9eac98'],[1,16,'#c5ae85'],[5,5,'#ac895e']])block(p,u,-2,u+4,3,z,z+4,c,ink.shade,ink.dark);
    }else if(id==='window'){
      block(p,-12,-4,12,4,0,15,ink.mid,ink.shade,ink.dark);
      block(p,-12,-4,12,4,32,42,ink.light,ink.mid,ink.shade);
      block(p,-12,-4,-7,4,15,32);block(p,7,-4,12,4,15,32);
      block(p,-8,-4,8,4,14,17);block(p,-8,-4,8,4,30,33);
      ip(p,[[-7,3.8,17],[7,3.8,17],[7,3.8,30],[-7,3.8,30]],ink.glass,ink.dark);
      line(p(0,4,17),p(0,4,30),ink.dark);line(p(-7,4,24),p(7,4,24),ink.dark);
      line(p(-6,4.1,28),p(-2,4.1,28),ink.glassHi);line(p(2,4.1,28),p(6,4.1,28),ink.glassHi);
      for(const u of [-11,8]){block(p,u,4,u+3,6,17,30,ink.mid,ink.light,ink.shade);for(const z of [21,26])line(p(u,6,z),p(u+3,6,z),ink.shade);}
    }
  }
  g.clearRect(0,0,w,h);g.imageSmoothingEnabled=false;
  if(!kind.startsWith('room-')){
    const p=P(w/2,h-24);
    ip(p,[[-12,-12,0],[12,-12,0],[12,12,0],[-12,12,0]],ink.ground);
    furniture(p,kind);return true;
  }
  const roof=kind==='room-roof',cx=w/2,cy=h/2+24;
  const tile=(u,v)=>[cx+(u-v)*24,cy+(u+v-4)*12];
  for(let depth=0;depth<=8;depth++)for(let u=0;u<=4;u++){
    const v=depth-u;if(v<0||v>4)continue;drawAsset('floor',...tile(u,v));
  }
  for(let depth=0;depth<=8;depth++)for(let u=0;u<=4;u++){
    const v=depth-u;if(v<0||v>4)continue;
    const [x,y]=tile(u,v),p=P(x,y),edge=u===0||v===0||u===4||v===4,front=u===4||v===4;
    if(edge){
      if(v===4&&u===2){drawAsset(roof?'door-closed':'door-cutaway',x,y);continue;}
      if(u===2&&v===0){furniture(p,'window');continue;}
      const id=u===0||u===4?'wall-v':'wall';
      drawAsset(!roof&&front?id+'-cutaway':id,x,y);
      // Cosmetic corner posts, a part of this layout study only.
      if((u===0||u===4)&&(v===0||v===4))block(p,-4,-4,4,4,0,!roof&&front?8:42,ink.mid,ink.shade,ink.dark);
      continue;
    }
    if(u===1&&v===1)drawAsset('bed',x,y);
    else if(u===1&&v===2)furniture(p,'shelf');
    else if(u===3&&v===1)drawAsset('mill',x,y);
    else if(u===3&&v===2)drawAsset('oven',x,y);
    else if(u===2&&v===2)furniture(p,'table');
    else if(u===2&&v===3)furniture(p,'chair');
    else if(u===2&&v===1)drawAsset('person',x,y);
  }
  if(roof){
    const p=P(cx,cy),a=62,z=42,r=66;
    ip(p,[[-a,-a,z],[0,-a,r],[a,-a,z]],ink.shade,ink.dark);
    ip(p,[[-a,a,z],[0,a,r],[a,a,z]],ink.mid,ink.dark);
    ip(p,[[-a,-a,z],[0,-a,r],[0,a,r],[-a,a,z]],ink.roofHi,ink.dark);
    ip(p,[[0,-a,r],[a,-a,z],[a,a,z],[0,a,r]],ink.roofShade,ink.dark);
    for(let u=-a+8;u<a;u+=8){const zz=r-Math.abs(u)/a*(r-z);line(p(u,-a,zz),p(u,a,zz),u<0?ink.roof:ink.dark);}
    for(let v=-a+8;v<a;v+=11){line(p(-a,v,z),p(0,v,r),ink.roof);line(p(0,v,r),p(a,v,z),ink.roof);}
    line(p(0,-a,r+1),p(0,a,r+1),ink.edge);
  }
  return true;
}
// Fixed lighting comparisons call the production renderer. Seasonal samples
// are developer-only art prototypes: no calendar, crop or temperature changes.
const LIGHT_STUDIES=Object.freeze([
 ['night','月明かり・局所光なし'],['camp','焚き火・暖色'],['lantern','ランタン・暖色'],['crystal','水晶・寒色'],['oven','稼働中かまど・暖色']
]);
const SEASON_STUDIES=Object.freeze([['spring','春・若葉と花'],['summer','夏・深い緑'],['autumn','秋・紅葉と落ち葉'],['winter','冬・積雪と枯れ枝']]);
function renderSeasonStudy(g,kind,w,h){
  if(!SEASON_STUDIES.some(s=>s[0]===kind))return false;
  const pal={
    spring:{ground:['#8eaa67','#9cb675','#829e60'],grass:'#668c55',leaf:['#4b7049','#729b5a','#9ebe73','#c7d694'],bark:'#6f5541',accent:'#e4bdc7'},
    summer:{ground:['#718f55','#7f9d5c','#69874f'],grass:'#4a7346',leaf:['#294c3c','#416e42','#699749','#98b462'],bark:'#68503b',accent:'#e2d091'},
    autumn:{ground:['#a5945f','#b3a16a','#918651'],grass:'#8a774e',leaf:['#734a39','#a3603d','#c78d4c','#e5b562'],bark:'#72513c',accent:'#c56e40'},
    winter:{ground:['#b5c7c3','#c6d5d0','#9fbbb8'],grass:'#839b99',leaf:['#536b66','#6d8780','#a3b9b3','#e2ece5'],bark:'#746b62',accent:'#e7efeb'}
  }[kind];
  const cx=w/2,cy=h-47;
  const hash=(x,y,s)=>{let a=Math.imul(x+71,374761393)^Math.imul(y+113,668265263)^Math.imul(s+13,1274126177);a=Math.imul(a^(a>>>13),1274126177);return ((a^(a>>>16))>>>0)/4294967296;};
  const rect=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(a)),Math.max(1,Math.round(b)));};
  function poly(points,c){g.beginPath();g.moveTo(Math.round(points[0][0]),Math.round(points[0][1]));for(let i=1;i<points.length;i++)g.lineTo(Math.round(points[i][0]),Math.round(points[i][1]));g.closePath();g.fillStyle=c;g.fill();}
  function line(x,y,X,Y,c,width=1){g.beginPath();g.moveTo(Math.round(x),Math.round(y));g.lineTo(Math.round(X),Math.round(Y));g.strokeStyle=c;g.lineWidth=width;g.stroke();}
  const p=(u,v)=>[cx+(u-v)*24,cy+(u+v-2)*12];
  g.clearRect(0,0,w,h);g.imageSmoothingEnabled=false;
  // Same native 48×24 tile scale as game. Hand-placed path through a 3×3 patch.
  for(let sum=0;sum<=4;sum++)for(let u=0;u<3;u++){
    const v=sum-u;if(v<0||v>=3)continue;const [x,y]=p(u,v),base=pal.ground[(u+v)%3],path=u===2;
    poly([[x-24,y],[x,y-12],[x+24,y],[x,y+12]],path?(kind==='winter'?'#aab8b2':'#b29a72'):base);
    for(let j=0;j<8;j++){
      const ox=Math.floor(hash(u,v,j)*30-15),oy=Math.floor((hash(v,j,u)*2-1)*(8-Math.abs(ox)*.29));
      rect(x+ox,y+oy,2+j%2,1,path?(kind==='winter'?'#d9e4df':'#8e7856'):pal.grass);
      if(!path&&j%3===0){rect(x+ox,y+oy-2,1,2,pal.grass);if(kind==='spring'||kind==='autumn')rect(x+ox-1,y+oy-3,3,2,pal.accent);}
    }
  }
  function tree(x,y,small=false){
    const k=small?.67:1,tx=x,ty=y;
    poly([[tx-8*k,ty],[tx-4*k,ty-5*k],[tx-3*k,ty-46*k],[tx-6*k,ty-60*k],[tx,ty-68*k],[tx+4*k,ty-50*k],[tx+4*k,ty-6*k],[tx+10*k,ty]],pal.bark);
    line(tx-1*k,ty-3*k,tx-1*k,ty-55*k,kind==='winter'?'#b1a89b':'#a27c53',2);
    for(const [dx,dy,X,Y] of [[0,-24,-21,-46],[0,-31,22,-54],[-1,-42,-16,-70],[1,-46,12,-78]]){
      line(tx+dx*k,ty+dy*k,tx+X*k,ty+Y*k,pal.bark,3);
      if(kind==='winter'){line(tx+X*k,ty+Y*k,tx+(X-7)*k,ty+(Y-10)*k,pal.bark,1);rect(tx+X*k-2,ty+Y*k-1,5,2,pal.accent);}
    }
    const clusters=kind==='winter'?[[-18,-46,13,6],[17,-54,12,5],[-13,-69,10,5],[10,-78,9,4]]:[[-23,-43,20,16],[23,-46,22,18],[-21,-63,22,18],[20,-65,20,20],[-6,-74,24,20],[9,-86,18,17],[-2,-55,27,18]];
    for(const [i,[ox,oy,rx,ry]] of clusters.entries()){
      const x0=tx+ox*k,y0=ty+oy*k,points=[];
      for(let j=0;j<10;j++){const a=j*Math.PI/5,r=.84+hash(i,j,kind.length)*.24;points.push([x0+Math.cos(a)*rx*k*r,y0+Math.sin(a)*ry*k*r]);}
      poly(points,pal.leaf[0]);poly(points.map(([xx,yy])=>[x0+(xx-x0)*.82,y0+(yy-y0)*.72-2*k]),pal.leaf[1]);
      for(let j=0;j<11;j++){
        const a=hash(j,i,17)*Math.PI*2,r=Math.sqrt(hash(i,j,31))*.78;
        const X=x0+Math.cos(a)*rx*k*r,Y=y0+Math.sin(a)*ry*k*r-2*k;
        rect(X,Y,3*k,2*k,pal.leaf[j%3===0?3:2]);
        if(kind==='spring'&&j%4===0)rect(X,Y-1,2,2,pal.accent);
      }
    }
  }
  tree(...p(0,0),true);tree(...p(1,1),false);
  for(let i=0;i<12;i++){
    const [x,y]=p(i%2,2),ox=Math.round(hash(i,3,53)*28-14),oy=Math.round(hash(5,i,27)*12-6);
    if(kind==='autumn'){rect(x+ox,y+oy,3,1,pal.accent);rect(x+ox+1,y+oy+1,2,1,pal.leaf[3]);}
    else if(kind==='winter'){rect(x+ox,y+oy,5,2,pal.leaf[3]);}
    else if(i%2===0){rect(x+ox,y+oy-2,1,3,pal.grass);rect(x+ox-1,y+oy-3,3,2,pal.accent);}
  }
  return true;
}
const esc=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number.isFinite(n)?n.toLocaleString('ja-JP'):'—';
const pct=n=>Number.isFinite(n)?Math.round(n)+'%':'—';
const pos=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)?Math.floor(p.x)+', '+Math.floor(p.y):'—';
const labels={flour:'小麦粉',production:'生産',mill:'製粉台',oven:'かまど',grain:'小麦',farm:'農業',sow:'種まき',harvest:'収穫',wood:'木材',stone:'石材',food:'食料',water:'飲水',off:'休業',build:'建築',camp:'野営地',gather:'採集',deliver:'運搬',eat:'食事',drink:'飲水',rest:'休息',buildDeliver:'資材運搬',buildWork:'施工'};
const tr=values=>'<tr>'+values.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>';
function table(headers,rows){return '<div class="dev-table-wrap"><table><thead><tr>'+headers.map(x=>'<th scope="col">'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+(rows.length?rows.join(''):'<tr><td colspan="'+headers.length+'">該当データなし</td></tr>')+'</tbody></table></div>';}
const css=[
 '#developer-tools{--bg:#152321;--panel:#1e302b;--line:#41564b;--accent:#d5bb80;--text:#e8e9db;--muted:#a8baad;position:fixed;inset:0 0 auto;z-index:20;background:var(--bg);color:var(--text);font-family:"Yu Gothic",Meiryo,"Noto Sans JP",system-ui,sans-serif;font-size:14px;line-height:1.5;box-shadow:0 2px 10px #0006;}',
 '#developer-tools *{box-sizing:border-box} #developer-tools [hidden]{display:none!important}',
 '#dev-header{min-height:52px;display:flex;align-items:end;gap:12px;padding:8px 14px 0;border-bottom:1px solid var(--line);background:var(--bg);flex-wrap:wrap;}',
 '.dev-brand{align-self:center;display:flex;align-items:center;gap:8px;margin-right:3px;font-weight:700;letter-spacing:.04em;white-space:nowrap}.dev-brand small{font-size:10px;color:var(--accent);border:1px solid #766848;padding:1px 5px;border-radius:3px}',
 '#dev-tabs{display:flex;gap:4px;align-items:end;flex:1;min-width:0}.dev-tab{border:1px solid var(--line);border-bottom:0;background:#25362f;color:#c5d0c3;border-radius:5px 5px 0 0;padding:8px 18px;font:inherit;white-space:nowrap;cursor:pointer}.dev-tab[aria-selected="true"]{background:#394b38;color:#f6e3ae;border-color:#8c996d;box-shadow:inset 0 2px var(--accent);font-weight:700}.dev-tab:hover{background:#405148}.dev-head-note{align-self:center;color:var(--muted);font-size:11px;padding-bottom:3px;white-space:nowrap}',
 '#dev-panel{position:fixed;inset:var(--dev-header,52px) 0 0;background:#12201d;overflow:auto;overscroll-behavior:contain;padding:20px 24px 32px;scrollbar-color:#516758 #172522;}',
 '.dev-content{max-width:1500px;margin:auto}.dev-title{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:18px}.dev-title h1{font-size:25px;margin:0 0 5px;color:#f3e5bd}.dev-title p{margin:0;color:var(--muted);font-size:13px}.dev-controls{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.dev-controls label{display:flex;align-items:center;gap:6px;color:#c6d3c7;white-space:nowrap}',
 '#developer-tools button:not(.dev-tab),#developer-tools select{font:inherit;color:var(--text);background:#31463a;border:1px solid #64765f;padding:7px 10px;border-radius:4px;cursor:pointer}#developer-tools button:not(.dev-tab):hover{background:#435740}#developer-tools button:focus-visible,#developer-tools select:focus-visible,#developer-tools input:focus-visible{outline:2px solid #e6cd8d;outline-offset:2px}',
 '.dev-status{color:#cdd8c7;font-size:12px;white-space:nowrap}.dev-section{margin-top:24px}.dev-section h2{font-size:17px;margin:0 0 10px;color:#eadbb1}.dev-muted{font-size:12px;color:var(--muted)}',
 '.dev-card{background:var(--panel);border:1px solid var(--line);border-radius:7px;padding:13px;min-width:0}.dev-card h2,.dev-card h3{margin:0 0 6px;color:#f2e5c2;font-size:16px}.dev-card p{font-size:13px;color:#b8c9ba;margin:6px 0}.dev-chip{display:inline-block;border:1px solid #71815c;color:#e1cd97;padding:2px 6px;border-radius:3px;font-size:12px;margin-right:6px}',
 '.dev-character-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.dev-char-row{display:grid;grid-template-columns:260px minmax(0,1fr);gap:12px}.dev-sprite-field{height:248px;background:repeating-linear-gradient(135deg,#253b2c 0 14px,#293f30 14px 28px);border:1px solid #4c6250;border-radius:4px;display:flex;align-items:center;justify-content:center;gap:12px}.dev-sprite-field figure,.dev-frames figure{margin:0;text-align:center}.dev-sprite-field figcaption,.dev-frames figcaption{font-size:10px;color:#c6d4c3}.dev-sprite-field canvas,.dev-frames canvas{display:block;width:48px;height:56px;image-rendering:pixelated;cursor:default;margin:auto}.dev-sprite-field canvas[data-large]{width:192px;height:224px}.dev-frames canvas{width:96px;height:112px}.dev-frames{display:flex;gap:12px;align-items:center;justify-content:space-around;padding:7px 4px;margin:9px 0;background:#182a23;border-radius:4px;flex-wrap:wrap}.dev-swatch{display:inline-block;width:16px;height:16px;margin-right:4px;border:1px solid #ffffff28;border-radius:2px;vertical-align:middle}.dev-try{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px}.dev-try button{font-weight:600}.dev-applied{font-size:12px;color:#dfcc96}',
 '.dev-face-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(235px,1fr));gap:12px}.dev-face-card{display:flex;flex-direction:column}.dev-face-card p{flex:1;min-height:39px}.dev-face-visual{height:130px;display:flex;align-items:center;justify-content:center;gap:12px;background:#2c4534;border:1px solid #4b6651;border-radius:4px;margin-top:5px}.dev-face-visual figure{margin:0;text-align:center}.dev-face-visual canvas{display:block;width:48px;height:56px;margin:auto;image-rendering:pixelated;cursor:default}.dev-face-visual canvas[data-head]{width:126px;height:96px}.dev-face-visual figcaption{font-size:11px;color:#c6d4c3;margin-top:4px}.dev-face-card .dev-try{margin-top:4px}.dev-face-card .dev-try button{width:100%;font-size:12px}',
 '.dev-individual-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px}.dev-individual-visual{height:184px;display:flex;align-items:center;justify-content:center;gap:5px;background:#2c4534;border-radius:4px}.dev-individual-visual canvas{width:144px;height:168px;image-rendering:pixelated;cursor:default}.dev-motion-grid{display:grid;grid-template-columns:repeat(8,minmax(64px,1fr));gap:6px;margin:8px 0;overflow:auto}.dev-motion-grid figure{margin:0;text-align:center;background:#263c2e;border:1px solid #4b6651;border-radius:4px;padding:5px 0}.dev-motion-grid canvas{display:block;width:96px;height:112px;max-width:100%;object-fit:contain;image-rendering:pixelated;margin:auto;cursor:default}.dev-motion-grid figcaption{font-size:11px;color:#d9e0cd}',
 '.dev-animal-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px}.dev-animal-card canvas{display:block;width:144px;height:128px;max-width:100%;object-fit:contain;margin:auto;background:#2b4131;border-radius:4px;image-rendering:pixelated;cursor:default}.dev-animal-card h3{font-size:14px}.dev-animal-card p{font-size:12px}.dev-animal-card button{width:100%}.dev-animal-compare{display:flex;gap:12px;flex-wrap:wrap;align-items:center}.dev-animal-compare figure{margin:0;text-align:center}.dev-animal-compare canvas{width:216px;height:192px;max-width:100%;image-rendering:pixelated;background:#2b4131;cursor:default}.dev-animal-compare figcaption{font-size:12px;color:#c5d2bd}.dev-animal-motion canvas{width:144px;height:128px}',
 '.dev-wardrobe-compare{display:flex;gap:12px;flex-wrap:wrap;justify-content:center;background:#263d30;border:1px solid #4b6651;border-radius:5px;padding:8px}.dev-wardrobe-compare figure{margin:0;text-align:center}.dev-wardrobe-compare canvas{display:block;width:144px;height:168px;image-rendering:pixelated;max-width:100%;margin:auto}.dev-wardrobe-compare figcaption{font-size:12px;color:#d9e0cd}.dev-wardrobe-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(138px,1fr));gap:8px}.dev-wardrobe-card canvas{display:block;width:96px;height:112px;max-width:100%;image-rendering:pixelated;margin:auto;background:#304536;border-radius:4px}.dev-wardrobe-card p{font-size:12px}#wardrobe-studies select,#wardrobe-studies button{min-height:44px}',
 '.dev-item-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:8px}.dev-item-pair{display:flex;align-items:center;justify-content:space-around;gap:5px;flex-wrap:wrap}.dev-item-pair figure{margin:0;text-align:center}.dev-item-pair canvas{display:block;image-rendering:pixelated;background:#2b4131;border-radius:4px;margin:auto;cursor:default}.dev-item-pair canvas[data-item-icon],.dev-item-pair canvas[data-item-study]{width:64px;height:64px}.dev-item-pair canvas[data-item-stack]{width:96px;height:auto}.dev-item-pair canvas[data-item-study-ground]{width:64px;height:48px}.dev-item-pair canvas[data-item-carry],.dev-item-pair canvas[data-item-pose]{width:72px;height:84px}.dev-item-pair figcaption{font-size:11px;color:#c7d5bf}',
 '.dev-light-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}.dev-light-pair{display:grid;grid-template-columns:1fr 1fr;gap:4px}.dev-light-pair figure{margin:0;text-align:center}.dev-light-pair canvas{width:100%;height:auto;display:block;image-rendering:pixelated;background:#182b35;border:1px solid #41564b}.dev-light-pair figcaption{font-size:11px;color:#a8baad}.dev-season-card canvas{display:block;width:220px;height:auto;max-width:100%;margin:auto;image-rendering:pixelated;background:#273c2e;border:1px solid #455e4b}',
 '.dev-interior-rooms{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:12px}.dev-interior-room canvas{display:block;width:360px;height:auto;max-width:100%;image-rendering:pixelated;background:#304536;border:1px solid #455e4b;margin:auto}.dev-interior-room p{font-size:12px;color:#b7c9b7}',
 '.dev-building-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(178px,1fr));gap:10px}.dev-building-card canvas{width:168px;height:156px;max-width:100%;object-fit:contain;background:#273c2e;border:1px solid #455e4b;border-radius:4px;image-rendering:pixelated;cursor:default;margin:0 auto 8px}.dev-building-card h3{font-size:14px}.dev-building-card p{font-size:11px;margin:3px 0}',
 '.dev-table-wrap{overflow:auto;border:1px solid var(--line);border-radius:5px}.dev-table-wrap table{width:100%;border-collapse:collapse;text-align:left;font-size:13px;white-space:nowrap}.dev-table-wrap th{background:#293d32;color:#d6e0cb;font-weight:600}.dev-table-wrap td,.dev-table-wrap th{padding:8px 10px;border-bottom:1px solid #354b40}.dev-table-wrap tr:last-child td{border-bottom:0}.dev-table-wrap tbody tr:nth-child(even){background:#1c2c26}',
 '.dev-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px}.dev-metric{background:var(--panel);border:1px solid var(--line);padding:12px;border-radius:5px}.dev-metric span{font-size:12px;color:var(--muted);display:block}.dev-metric strong{font-size:23px;color:#f1e4b9;font-weight:600;font-variant-numeric:tabular-nums}.dev-info-cols{display:grid;grid-template-columns:1fr 1fr;gap:16px}.dev-release-link{color:#d5bd84;text-decoration:underline}',
 '@media(max-width:900px){.dev-head-note{display:none}.dev-character-grid{grid-template-columns:1fr}#dev-panel{padding:14px}.dev-info-cols{grid-template-columns:1fr}.dev-tab{padding:8px 12px}}',
 '@media(max-width:600px){#dev-header{padding:5px 6px 0;gap:4px}.dev-brand{font-size:11px}#dev-tabs{flex:0 0 100%;gap:3px}.dev-tab{flex:1;padding:7px 4px;font-size:12px;text-align:center}.dev-title h1{font-size:20px}.dev-char-row{grid-template-columns: minmax(0,1fr)}.dev-sprite-field{gap:4px}.dev-frames{gap:5px}.dev-frames canvas{width:72px;height:84px}.dev-building-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.dev-info-cols{display:block}}'
].join('\n');
function createWorkspace(game,doc,win){
  if(!game?.developerInfo?.()||doc.getElementById('developer-tools'))return null;
  const art=createCharacterArt(doc,win.GritCharacterArt);win.__devCharacterArt=art;
  let active='game',live=false,targetId='player',face='front',previewPose='idle',animTick=0,headerHeight=52;
  const animalArt=createAnimalArt(doc);let animalId='deer',animalDirection='front-right',animalAction='move';
  const runtime=win.GritCharacterArt,itemArt=runtime.createItemArt(doc),itemCatalog=itemStudies(runtime);
  const wardrobeArt=createWardrobeArt(doc,runtime);let wardrobeBody='wool',wardrobeHead='cap',wardrobeArmor='none',wardrobeCloak='none',wardrobeDir='front-right',wardrobeMotion='walk';
  const root=doc.createElement('div');root.id='developer-tools';
  const style=doc.createElement('style');style.textContent=css;doc.head.appendChild(style);
  root.innerHTML='<header id="dev-header"><div class="dev-brand">GRIT-LAND <small>DEV</small></div><nav id="dev-tabs" role="tablist" aria-label="開発専用タブ">'+TABS.map(([id,label])=>'<button id="dev-tab-'+id+'" class="dev-tab" type="button" data-tab="'+id+'" role="tab" aria-controls="dev-panel" aria-selected="'+(id==='game')+'" tabindex="'+(id==='game'?'0':'-1')+'">'+label+'</button>').join('')+'</nav><span class="dev-head-note">開発専用 · 製品版では非表示</span></header><section id="dev-panel" role="tabpanel" aria-label="開発情報" hidden></section>';
  doc.body.appendChild(root);
  const header=root.querySelector('#dev-header'),panel=root.querySelector('#dev-panel');
  function syncLayout(){
    headerHeight=Math.ceil(header.getBoundingClientRect().height)||52;
    root.style.setProperty('--dev-header',headerHeight+'px');
    game.configureDeveloperView(active,headerHeight,live);
  }
  function controls(){
    return '<div class="dev-controls"><label><input type="checkbox" data-live-run '+(live?'checked':'')+'> ゲーム進行を続ける</label><span class="dev-status" data-run-status></span></div>';
  }
  function top(title,description){return '<div class="dev-title"><div><h1>'+title+'</h1><p>'+description+'</p></div>'+controls()+'</div>';}
  function actorOptions(){
    return game.developerInfo().actors.map(a=>'<option value="'+esc(a.id)+'" '+(a.id===targetId?'selected':'')+'>'+esc(a.name)+'</option>').join('');
  }
  function frameCanvas(d,head=false){
    return '<canvas width="'+(head?21:FW)+'" height="'+(head?16:FH)+'" data-sprite="'+d.id+'" '+(head?'data-head':'data-anim')+' aria-label="'+esc(d.name)+(head?' 顔の拡大':' ゲーム実サイズ')+'"></canvas>';
  }
  function animalHTML(){
    const a=animalSpec(animalId),cell=(attr,value)=>'<canvas width="'+ANIMAL_W+'" height="'+ANIMAL_H+'" '+attr+'="'+esc(value)+'"></canvas>';
    return '<section class="dev-section" id="animal-studies"><h2>動物のピクセルアート試作（ゲーム未連動）</h2><p class="dev-muted">現実の動物10候補。種・体格・役割は仮案です。動物のAI・飼育・繁殖・産物・運搬はSYS-701等の実装待ち。戦闘用調教は追加しません。</p>'+
    '<div class="dev-controls"><label>動物 <select data-animal-choice>'+ANIMAL_STUDIES.map(s=>'<option value="'+s.id+'" '+(s.id===animalId?'selected':'')+'>'+esc(s.name)+'</option>').join('')+'</select></label><label>向き <select data-animal-direction-select>'+ANIMAL_DIRECTIONS.map(([id,n])=>'<option value="'+id+'" '+(id===animalDirection?'selected':'')+'>'+n+'</option>').join('')+'</select></label><label>動作 <select data-animal-action>'+a.actions.map(id=>'<option value="'+id+'" '+(id===animalAction?'selected':'')+'>'+ANIMAL_ACTIONS[id]+'</option>').join('')+'</select></label></div>'+
    '<div class="dev-animal-compare"><figure>'+cell('data-animal-live','selected')+'<figcaption data-animal-label></figcaption></figure><figure>'+cell('data-animal-scale','player')+'<figcaption>旅人・32px（同じ縮尺）</figcaption></figure></div>'+
    '<h3>8方向・8位相</h3><div class="dev-motion-grid dev-animal-motion">'+ANIMAL_DIRECTIONS.map(([id,n])=>'<figure>'+cell('data-animal-direction',id)+'<figcaption>'+n+'</figcaption></figure>').join('')+'</div><div class="dev-motion-grid dev-animal-motion">'+Array.from({length:8},(_,i)=>'<figure>'+cell('data-animal-phase',String(i))+'<figcaption>コマ '+(i+1)+'</figcaption></figure>').join('')+'</div>'+
    '<h3>種別比較（同じ2倍表示）</h3><div class="dev-animal-grid">'+ANIMAL_STUDIES.map(s=>'<article class="dev-card dev-animal-card"><h3>'+esc(s.name)+'</h3>'+cell('data-animal-study',s.id)+'<p>'+esc(s.group)+' · 未実装</p><p>'+esc(s.description)+'</p><button data-action="animal-select" data-id="'+s.id+'">8方向を確認</button></article>').join('')+'</div></section>';
  }
  function drawAnimalStudies(){
    if(active!=='characters')return;
    const a=animalSpec(animalId),phase=animTick%8;
    function draw(c,id,dir,action,ph){
      const key=[id,dir,action,ph].join('|');if(c.dataset.animalDrawn===key)return;
      const sprite=animalArt.frame(id,dir,action,ph);if(!sprite)return;
      const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.imageSmoothingEnabled=false;g.drawImage(sprite,0,0);c.dataset.animalDrawn=key;
    }
    for(const c of panel.querySelectorAll('canvas[data-animal-study]'))draw(c,c.dataset.animalStudy,'front-right','idle',0);
    for(const c of panel.querySelectorAll('canvas[data-animal-live]'))draw(c,animalId,animalDirection,animalAction,phase);
    for(const c of panel.querySelectorAll('canvas[data-animal-direction]'))draw(c,animalId,c.dataset.animalDirection,animalAction,phase);
    for(const c of panel.querySelectorAll('canvas[data-animal-phase]'))draw(c,animalId,animalDirection,animalAction,Number(c.dataset.animalPhase));
    for(const c of panel.querySelectorAll('canvas[data-animal-scale]')){
      if(c.dataset.animalDrawn)continue;
      const p=art.appearanceFor('player'),g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);art.draw(g,p.faceId,ANIMAL_X,ANIMAL_Y,'front-right','idle','#f4efd7',null,p.bodyId,p);c.dataset.animalDrawn='player';
    }
    const label=panel.querySelector('[data-animal-label]');if(label)label.textContent=a.name+' / '+ANIMAL_ACTIONS[animalAction]+' / 3倍表示';
  }
  function selectAnimal(id){
    const a=animalSpec(id);if(!a)return false;animalId=id;
    if(!a.actions.includes(animalAction))animalAction=a.actions.includes('move')?'move':'fly';
    const choice=panel.querySelector('[data-animal-choice]'),actions=panel.querySelector('[data-animal-action]');
    if(choice)choice.value=id;if(actions){actions.innerHTML=a.actions.map(k=>'<option value="'+k+'">'+ANIMAL_ACTIONS[k]+'</option>').join('');actions.value=animalAction;}
    drawAnimalStudies();return true;
  }

  function wardrobeHTML(){
    const opts=(arr,val)=>arr.map(([id,n])=>'<option value="'+id+'" '+(id===val?'selected':'')+'>'+esc(n)+'</option>').join('');
    const cell=(attr,v,label)=>'<canvas width="48" height="56" '+attr+'="'+esc(v)+'" aria-label="'+esc(label)+'"></canvas>';
    const card=(slot,s)=>'<article class="dev-card dev-wardrobe-card"><h3>'+esc(s.name)+'</h3>'+cell('data-wardrobe-card',slot==='body'?s.id+'/none':slot==='head'?'none/'+s.id:slot==='armor'?wardrobeKey('linen','none',s.id):wardrobeKey('none','none','none',s.id),s.name)+'<p>'+esc(s.detail)+'</p></article>';
    return '<section class="dev-section" id="wardrobe-studies"><h2>衣服・帽子・防具の試着（ゲーム未連動）</h2><p class="dev-muted">上の人物選択と同じ住民を使います。衣服・胴防具・帽子・外套を独立して重ねます。顔・髪色・身長・体型・棒状の手足・歩行を維持します。装備品の所持・防御・保温・作業速度・セーブは変更しません。</p>'+
    '<div class="dev-controls"><label>衣服 <select data-wardrobe-body>'+opts(WARDROBE_BODIES.map(s=>[s.id,s.name]),wardrobeBody)+'</select></label><label>帽子・兜 <select data-wardrobe-head>'+opts(WARDROBE_HEADS.map(s=>[s.id,s.name]),wardrobeHead)+'</select></label><label>胴防具 <select data-wardrobe-armor>'+opts(WARDROBE_ARMORS.map(s=>[s.id,s.name]),wardrobeArmor)+'</select></label><label>外套 <select data-wardrobe-cloak>'+opts(WARDROBE_CLOAKS.map(s=>[s.id,s.name]),wardrobeCloak)+'</select></label><label>向き <select data-wardrobe-dir>'+opts(ANIMAL_DIRECTIONS,wardrobeDir)+'</select></label><label>動作 <select data-wardrobe-motion>'+opts(WARDROBE_MOTIONS,wardrobeMotion)+'</select></label><button data-action="wardrobe-reset">すべて外す</button></div>'+
    '<p class="dev-muted" data-wardrobe-label></p><div class="dev-wardrobe-compare"><figure>'+cell('data-wardrobe-main','base','元の服')+'<figcaption>元の服</figcaption></figure><figure>'+cell('data-wardrobe-main','styled','試着した服')+'<figcaption>試着（比較専用）</figcaption></figure></div>'+
    '<h3>8方向・8位相</h3><div class="dev-motion-grid">'+ANIMAL_DIRECTIONS.map(([d,n])=>'<figure>'+cell('data-wardrobe-direction',d,n)+'<figcaption>'+n+'</figcaption></figure>').join('')+'</div><div class="dev-motion-grid">'+Array.from({length:8},(_,i)=>'<figure>'+cell('data-wardrobe-phase',String(i),'コマ '+(i+1))+'<figcaption>コマ '+(i+1)+'</figcaption></figure>').join('')+'</div>'+
    '<h3>衣服4案・帽子/兜3案・胴防具2案・外套2案（2倍表示）</h3><div class="dev-wardrobe-grid">'+WARDROBE_BODIES.filter(s=>s.id!=='none').map(s=>card('body',s)).join('')+WARDROBE_HEADS.filter(s=>s.id!=='none').map(s=>card('head',s)).join('')+WARDROBE_ARMORS.filter(s=>s.id!=='none').map(s=>card('armor',s)).join('')+WARDROBE_CLOAKS.filter(s=>s.id!=='none').map(s=>card('cloak',s)).join('')+'</div></section>';
  }
  function drawWardrobe(){
    if(active!=='characters')return;
    const d=game.developerInfo(),person=d.actors.find(a=>a.id===targetId)||d.actors[0],p=person?.profile;if(!p)return;
    const id=d.appearance[person.id]||p.faceId,style=wardrobeKey(wardrobeBody,wardrobeHead,wardrobeArmor,wardrobeCloak),phase=animTick%8;
    function draw(c,dir,motion,ph,layer){
      const pose=wardrobePose(motion,ph),key=[id,p.bodyId,p.height,p.build,p.hair,dir,pose,layer].join('|');
      if(c.dataset.wardrobeDrawn===key)return;
      const sprite=wardrobeArt.frame(id,dir,pose,'#f4efd7','wood',p.bodyId,p,layer);if(!sprite)return;
      const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.imageSmoothingEnabled=false;g.drawImage(sprite,0,0);c.dataset.wardrobeDrawn=key;
    }
    for(const c of panel.querySelectorAll('canvas[data-wardrobe-main]'))draw(c,wardrobeDir,wardrobeMotion,phase,c.dataset.wardrobeMain==='base'?'none/none':style);
    for(const c of panel.querySelectorAll('canvas[data-wardrobe-direction]'))draw(c,c.dataset.wardrobeDirection,wardrobeMotion,phase,style);
    for(const c of panel.querySelectorAll('canvas[data-wardrobe-phase]'))draw(c,wardrobeDir,wardrobeMotion,Number(c.dataset.wardrobePhase),style);
    for(const c of panel.querySelectorAll('canvas[data-wardrobe-card]'))draw(c,'front-right','idle',0,c.dataset.wardrobeCard);
    const label=panel.querySelector('[data-wardrobe-label]');if(label)label.textContent=person.name+' / '+WARDROBE_BODIES.find(s=>s.id===wardrobeBody).name+' / '+WARDROBE_HEADS.find(s=>s.id===wardrobeHead).name+' / '+WARDROBE_ARMORS.find(s=>s.id===wardrobeArmor).name+' / '+WARDROBE_CLOAKS.find(s=>s.id===wardrobeCloak).name;
  }
  function characterHTML(){
    const people=game.developerInfo().actors;
    const dirs=[['front','下'],['front-right','右下'],['right','右'],['back-right','右上'],['back','上'],['back-left','左上'],['left','左'],['front-left','左下']];
    return top('キャラクター','顔10種類と棒状の手足を正式採用。住民ごとに顔・身長・体型・髪色が異なります。')+
    '<div class="dev-controls"><label>試着する人物 <select data-actor>'+actorOptions()+'</select></label><label>向き <select data-face>'+dirs.map(([id,n])=>'<option value="'+id+'" '+(face===id?'selected':'')+'>'+n+'</option>').join('')+'</select></label><label>動作 <select data-preview-pose>'+[['idle','待機'],['walk','歩行（8コマ）'],['carry','運搬'],['carry-walk','運搬歩行（8コマ）'],...art.actions.map(a=>[a.id,a.label+'（'+a.tool+'）'])].map(([id,n])=>'<option value="'+id+'" '+(previewPose===id?'selected':'')+'>'+n+'</option>').join('')+'</select></label><button data-action="reset-look">元の顔に戻す</button><button data-action="reset-all">全員を元に戻す</button></div>'+
    '<section class="dev-section"><h2>現在の人物・個体差</h2><p class="dev-muted">同じ縮尺で比較できます。下の向き・動作の設定は全身表示に共通です。</p><div class="dev-individual-grid">'+people.map(a=>{
      const p=a.profile;if(!p)return '';
      const d=art.getDesign(p.faceId);
      return '<article class="dev-card dev-individual"><h3>'+esc(a.name)+'</h3><div class="dev-individual-visual"><canvas width="'+FW+'" height="'+FH+'" data-person="'+esc(a.id)+'" aria-label="'+esc(a.name)+'の全身"></canvas><span class="dev-muted">'+esc(p.heightPx)+'px</span></div><p>'+esc(p.faceId)+' · '+esc(d?.name||'')+'</p><p>'+esc(p.heightLabel)+' / '+esc(p.buildLabel)+' / '+esc(p.hairLabel)+'</p></article>';
    }).join('')+'</div></section>'+
    '<section class="dev-section"><h2>8方向・動作アニメーション</h2><p class="dev-muted">選択人物の8方向と、選択動作の8位相を比較。食事・飲水・休息は同じ絵を一部保持して自然に動かします。</p><div class="dev-motion-grid">'+dirs.map(([id,n])=>'<figure><canvas width="'+FW+'" height="'+FH+'" data-direction="'+id+'"></canvas><figcaption>'+n+'</figcaption></figure>').join('')+'</div><div class="dev-motion-grid">'+Array.from({length:8},(_,i)=>'<figure><canvas width="'+FW+'" height="'+FH+'" data-walk-frame="'+i+'"></canvas><figcaption>コマ '+(i+1)+'</figcaption></figure>').join('')+'</div></section>'+
    '<section class="dev-section"><h2>生活・作業モーション一覧</h2><p class="dev-muted">実Job連動の15動作。道具・姿勢は表示専用で、資源・装備・作業速度を変更しません。</p><div class="dev-individual-grid">'+art.actions.map(a=>'<article class="dev-card dev-individual"><h3>'+esc(a.label)+'</h3><div class="dev-individual-visual"><canvas width="'+FW+'" height="'+FH+'" data-life-action="'+a.id+'" aria-label="'+esc(a.label)+'"></canvas></div><p>'+esc(a.tool)+'</p><button data-action="preview-life" data-id="'+a.id+'">8コマを確認</button></article>').join('')+'</div></section>'+
    wardrobeHTML()+animalHTML()+
    '<section class="dev-section"><h2>採用済みの顔 F01–F10</h2><p class="dev-muted">顔の拡大と全身実サイズを比較。試着は一時的な顔変更のみで、体型・髪色・能力・セーブは変わりません。</p><div class="dev-face-grid">'+art.designs.map(d=>
      '<article class="dev-card dev-face-card"><h3><span class="dev-chip">'+d.id+'</span>'+esc(d.name)+'</h3><div class="dev-face-visual"><figure>'+frameCanvas(d,true)+'<figcaption>顔の拡大 6×</figcaption></figure><figure>'+frameCanvas(d)+'<figcaption>全身 1×</figcaption></figure></div><p>'+esc(d.description)+'</p><div class="dev-try"><button data-action="try-look" data-id="'+d.id+'">この顔をゲームで試す</button><span class="dev-applied" data-applied="'+d.id+'"></span></div></article>'
    ).join('')+'</div></section><section class="dev-section"><h2>現在の人物・行動</h2><div data-character-live></div></section>';
  }
  function environmentHTML(){
    return '<section class="dev-section"><h2>夜間照明の比較</h2><p class="dev-muted">同じ木壁・同じ人物を、実ゲームの照明描画器で比較します。光源の強さは比較用の固定値。現在の時刻・天候やゲーム状態を変更しません。</p><div class="dev-light-grid">'+LIGHT_STUDIES.map(([id,n])=>'<article class="dev-card"><h3>'+esc(n)+'</h3><div class="dev-light-pair"><figure><canvas width="120" height="112" data-light-preview="'+id+'" data-light-kind="wall" aria-label="'+esc(n)+'の木壁"></canvas><figcaption>木壁</figcaption></figure><figure><canvas width="120" height="112" data-light-preview="'+id+'" data-light-kind="person" aria-label="'+esc(n)+'の人物"></canvas><figcaption>人物</figcaption></figure></div></article>').join('')+'</div><h3>季節のデザイン試作（ゲーム未連動）</h3><p class="dev-muted">同じ縮尺の4期の色・植生・積雪案です。現時点で暦・気温・作物・健康には接続しません。</p><div class="dev-building-grid">'+SEASON_STUDIES.map(([id,n])=>'<article class="dev-card dev-season-card"><canvas width="220" height="184" data-season-study="'+id+'" aria-label="'+esc(n)+'"></canvas><h3>'+esc(n)+'</h3><p>開発専用・試作</p></article>').join('')+'</div></section>';
  }
  function itemHTML(){
    const cell=(attr,id,w,h,label)=>'<canvas width="'+w+'" height="'+h+'" '+attr+'="'+esc(id)+'" aria-label="'+esc(label)+'"></canvas>';
    return '<section class="dev-section" id="item-studies"><h2>物資・道具・装備の統一グラフィック</h2><p class="dev-muted">実物資6種はHUD・地面・在庫・運搬で共通の16×16px原画を使用。作業道具は既存の作業モーションと比較するアイコン案。装備・食品・素材の追加案はゲーム未連動です。</p><div class="dev-item-grid">'+runtime.ITEM_ART.map(s=>'<article class="dev-card"><h3>'+esc(s.name)+' · 実物資</h3><div class="dev-item-pair"><figure>'+cell('data-item-icon',s.id,16,16,s.name+' アイコン')+'<figcaption>アイコン</figcaption></figure><figure>'+cell('data-item-stack',s.id,72,64,s.name+' 地面')+'<figcaption>地面（数量6）</figcaption></figure><figure>'+cell('data-item-carry',s.id,48,56,s.name+' 運搬')+'<figcaption>運搬</figcaption></figure></div></article>').join('')+'</div><h3>作業道具・装備・食品・素材の候補</h3><div class="dev-item-grid">'+itemCatalog.map(s=>'<article class="dev-card"><h3>'+esc(s.name)+'</h3><p>'+esc(s.category)+' · '+(s.category==='作業道具'?'アイコン案／作業描画あり':'未実装')+'</p><div class="dev-item-pair"><figure>'+cell('data-item-study',s.id,16,16,s.name+' 試作アイコン')+'<figcaption>アイコン4倍</figcaption></figure><figure>'+cell('data-item-study-ground',s.id,32,24,s.name+' 現物試作')+'<figcaption>現物試作</figcaption></figure>'+(s.pose?'<figure>'+cell('data-item-pose',s.id,48,56,s.name+' 描画比較')+'<figcaption>人物表示</figcaption></figure>':'')+'</div></article>').join('')+'</div></section>';
  }
  function drawItemStudies(){
    if(active!=='buildings')return;
    const p=art.appearanceFor('player');
    for(const c of panel.querySelectorAll('canvas[data-item-icon]')){const g=c.getContext('2d');g.clearRect(0,0,16,16);itemArt.draw(g,c.dataset.itemIcon,0,0);}
    for(const c of panel.querySelectorAll('canvas[data-item-stack]'))game.renderDeveloperBuilding(c.dataset.itemStack+'-stack',c);
    for(const c of panel.querySelectorAll('canvas[data-item-carry]')){const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);art.draw(g,p.faceId,ANCHOR_X,ANCHOR_Y,'front-right','carry-2','#f4efd7',c.dataset.itemCarry,p.bodyId,p);}
    for(const c of panel.querySelectorAll('canvas[data-item-study]')){const s=itemCatalog.find(s=>s.id===c.dataset.itemStudy),g=c.getContext('2d');g.clearRect(0,0,16,16);runtime.paintItem(g,s.spec);}
    for(const c of panel.querySelectorAll('canvas[data-item-study-ground]')){const s=itemCatalog.find(s=>s.id===c.dataset.itemStudyGround),g=c.getContext('2d');g.clearRect(0,0,32,24);runtime.paintItem(g,s.spec,8,4);}
    for(const c of panel.querySelectorAll('canvas[data-item-pose]')){const s=itemCatalog.find(s=>s.id===c.dataset.itemPose),g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);
      if(s.pose.startsWith('wardrobe:'))wardrobeArt.draw(g,p.faceId,ANCHOR_X,ANCHOR_Y,'front-right','idle','#f4efd7',null,p.bodyId,p,s.pose.slice(9));
      else art.draw(g,p.faceId,ANCHOR_X,ANCHOR_Y,'front-right',s.pose,'#f4efd7',null,p.bodyId,p);
    }
  }
  function buildingHTML(){
    return top('建物','現行ゲームの描画関数をそのまま使用したグラフィック一覧。設計図・完成状態と現在の建築状況を確認できます。')+
      '<div class="dev-controls"><button data-action="refresh-buildings">グラフィックを再描画</button><span class="dev-muted">現在の時間帯パレットを使用 / カタログの画像は配置や資材を変更しません</span></div>'+itemHTML()+environmentHTML()+'<section class="dev-section"><h2>グラフィック一覧</h2><div class="dev-building-grid">'+BUILDINGS.map(([id,n,k])=>'<article class="dev-card dev-building-card"><canvas width="168" height="156" data-building="'+id+'" aria-label="'+esc(n)+'"></canvas><h3>'+esc(n)+'</h3><p>'+esc(k)+'</p></article>').join('')+'</div></section><section class="dev-section"><h2>建築の尺度・室内視認性</h2><div data-architecture-live></div></section><section class="dev-section"><h2>室内・家具のデザイン試作（ゲーム機能未実装）</h2><p class="dev-muted">比較専用の配置例です。既存設備は現在パレット、試作部品は固定昼色。屋根・窓・テーブル・椅子・収納棚は建築指示、室温、屋内判定、保管容量を持ちません。</p><div class="dev-interior-rooms">'+INTERIOR_STUDIES.filter(s=>s[0].startsWith('room-')).map(([id,n,k])=>'<article class="dev-card dev-interior-room"><h3>'+esc(n)+'</h3><canvas width="360" height="264" data-interior-study="'+id+'" aria-label="'+esc(n)+'"></canvas><p>'+esc(k)+'・5×5タイルの配置例</p></article>').join('')+'</div><div class="dev-building-grid">'+INTERIOR_STUDIES.filter(s=>!s[0].startsWith('room-')).map(([id,n,k])=>'<article class="dev-card dev-building-card"><canvas width="168" height="156" data-interior-study="'+id+'" aria-label="'+esc(n)+'"></canvas><h3>'+esc(n)+'</h3><p>'+esc(k)+'・未実装</p></article>').join('')+'</div></section><section class="dev-section"><h2>実際の建築区画・必要資材</h2><div data-building-live></div></section><section class="dev-section"><h2>農地・作物の状態</h2><div data-farm-live></div></section><section class="dev-section"><h2>食品生産・加工指示</h2><div data-production-live></div></section>';
  }
  function infoHTML(){
    return top('各種情報','シミュレーションの現在値を読み取り専用で確認できます。画面を切り替えてもゲームを再起動しません。')+
      '<section class="dev-section"><div data-info-metrics></div></section><div class="dev-info-cols"><section class="dev-section"><h2>資源・予約</h2><div data-info-stock></div></section><section class="dev-section"><h2>世界・表示</h2><div data-info-world></div></section></div><section class="dev-section"><h2>光源・人物への照明</h2><div data-info-lighting></div></section><section class="dev-section"><h2>資源採集地点</h2><div data-info-sites></div></section><section class="dev-section"><h2>作業予約</h2><div data-info-reservations></div></section><section class="dev-section"><h2>ランドマーク</h2><div data-info-landmarks></div></section><section class="dev-section"><h2>開発版と公開版</h2><p class="dev-muted">このタブは開発専用です。<a class="dev-release-link" href="?release=1">タブなしの表示を開く</a>（表示確認用。実際の配布では専用ビルドを使用）。</p></section>';
  }
  function drawCharacters(){
    if(active!=='characters')return;
    const phase=animTick%art.walkFrames;
    const animated=art.actions.some(a=>a.id===previewPose);
    const actionPhase=previewPose==='sleep'||previewPose==='rest'?Math.floor(animTick/3)%8:phase;
    const pose=previewPose==='walk'?'walk-'+phase:previewPose==='carry-walk'?'carry-'+phase:animated?previewPose+'-'+actionPhase:previewPose;
    const info=game.developerInfo(),people=info.actors;
    const target=people.find(p=>p.id===targetId)||people[0];
    function drawPerson(c,person,direction,p){
      const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.imageSmoothingEnabled=false;
      const profile=person?.profile;if(!profile)return;
      art.draw(g,info.appearance[person.id]||profile.faceId,ANCHOR_X,ANCHOR_Y,direction,p,'#f4efd7',null,profile.bodyId,profile);
    }
    for(const c of panel.querySelectorAll('canvas[data-person]'))drawPerson(c,people.find(p=>p.id===c.dataset.person),face,pose);
    for(const c of panel.querySelectorAll('canvas[data-direction]'))drawPerson(c,target,c.dataset.direction,pose);
    for(const c of panel.querySelectorAll('canvas[data-walk-frame]'))drawPerson(c,target,face,(animated?previewPose:previewPose==='carry-walk'?'carry':'walk')+'-'+c.dataset.walkFrame);
    for(const c of panel.querySelectorAll('canvas[data-life-action]')){const a=c.dataset.lifeAction;drawPerson(c,target,face,a+'-'+(['sleep','rest'].includes(a)?Math.floor(animTick/3)%8:phase));}
    for(const c of panel.querySelectorAll('canvas[data-sprite]')){
      const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.imageSmoothingEnabled=false;
      if(c.hasAttribute('data-head')){
        const img=art.frame(c.dataset.sprite,face,'idle');
        g.drawImage(img,14,23,21,16,0,0,21,16);
      }else art.draw(g,c.dataset.sprite,ANCHOR_X,ANCHOR_Y,face,pose);
    }
    drawAnimalStudies();drawWardrobe();
  }
  function drawBuildings(){
    if(active!=='buildings')return;
    drawItemStudies();
    for(const c of panel.querySelectorAll('canvas[data-building]'))game.renderDeveloperBuilding(c.dataset.building,c);
    for(const c of panel.querySelectorAll('canvas[data-light-preview]'))game.renderDeveloperBuilding(c.dataset.lightKind,c,c.dataset.lightPreview);
    for(const c of panel.querySelectorAll('canvas[data-season-study]'))renderSeasonStudy(c.getContext('2d'),c.dataset.seasonStudy,c.width,c.height);
    const assets=new Map();
    function asset(id){
      if(assets.has(id))return assets.get(id);
      const c=doc.createElement('canvas');c.width=168;c.height=156;
      if(!game.renderDeveloperBuilding(id,c))return null;
      assets.set(id,c);return c;
    }
    for(const c of panel.querySelectorAll('canvas[data-interior-study]')){
      const g=c.getContext('2d');
      renderInteriorStudy(g,c.dataset.interiorStudy,c.width,c.height,(id,x,y)=>{
        if(id==='person'){const p=art.appearanceFor('player');art.draw(g,p.faceId,x,y,'front','idle','#f4efd7',null,p.bodyId,p);return;}
        const a=asset(id);if(a)g.drawImage(a,Math.round(x-84),Math.round(y-132));
      });
    }
  }
  function update(selector,html){const el=panel.querySelector(selector);if(el)el.innerHTML=html;}
  function refresh(){
    if(active==='game')return;
    const state=game.getState(),d=game.developerInfo(),c=state.colony;
    const status=panel.querySelector('[data-run-status]');
    if(status)status.textContent=!d.started?'ゲーム開始前':live?(state.simSpeed===0?'ゲーム本体が停止中':'ゲーム進行中'):'確認中は一時停止';
    if(active==='characters'){
      const byId=Object.fromEntries(c.pawns.map(p=>[p.id,p]));
      update('[data-character-live]',table(['人物','デザイン','座標','行動','食事','飲水','休息','担当'],d.actors.map(a=>{
        const p=byId[a.id],look=d.appearance[a.id];
        return tr([a.name,(look||a.profile?.faceId||'—')+' / '+(a.profile?.heightLabel||'—')+' / '+(a.profile?.buildLabel||'—'),pos(a),a.action,p?pct(p.food):'—',p?pct(p.thirst):'—',p?pct(p.rest):'—',p?(labels[p.priority]||p.priority):'探索']);
      })));
      for(const e of panel.querySelectorAll('[data-applied]'))e.textContent=d.appearance[targetId]===e.dataset.applied?'この人物に適用中':'';
    }else if(active==='buildings'){
      if(d.architecture){const a=d.architecture.scale;update('[data-architecture-live]',table(['項目','描画値'],[['タイル','48×24px（2:1）'],['人物','28 / 32 / 36px'],['壁',a.wallHeight+'px'],['扉の上端開口',a.doorClear+'px'],['寝具面',a.mattressTop+'px'],['透過表示中の壁・扉',fmt(d.architecture.cutaways.length)]].map(tr)));}
      const farm=d.farming;
      if(farm){const labels={empty:'未播種・収穫後',growing:'生育中',mature:'成熟',dead:'枯死'},names=Object.fromEntries(d.actors.map(a=>[a.id,a.name]));
        update('[data-farm-live]','<p class="dev-muted">気温 '+esc(farm.temperature)+'℃　農地 '+farm.tiles.length+'　備蓄小麦 '+esc(c.stock.grain||0)+'</p>'+table(['座標','状態','生育','担当'],farm.tiles.map(f=>tr([pos(f),labels[f.stage]||f.stage,pct(f.percent),names[f.reservedBy]||'—']))));}
      if(d.production){
        const v=d.production,byId=Object.fromEntries(v.stations.map(p=>[p.id,p])),names=Object.fromEntries(d.actors.map(a=>[a.id,a.name]));
        const head=new Set();
        update('[data-production-live]','<p class="dev-muted">小麦 '+fmt(c.stock.grain)+' / 小麦粉 '+fmt(c.stock.flour)+' / 食料 '+fmt(c.stock.food)+'　製粉 '+v.completed.mill+'回 / 製パン '+v.completed.bake+'回</p>'+table(['設備','指示','状態','材料','進捗','担当'],v.batches.map(b=>{
          const first=!head.has(b.plotId);head.add(b.plotId);
          const mode=d.productionArt?.[b.plotId]?.mode;
          const status=!first?'順番待ち':({materials:'材料待ち',active:'加工中',paused:'中断・再開待ち',ready:'準備完了'})[mode]||'待機';
          return tr([labels[byId[b.plotId]?.kind]||b.plotId,b.label,status,Object.entries(b.required).map(([k,n])=>(labels[k]||k)+' '+(b.delivered[k]||0)+'/'+n).join(' / '),pct(b.progress/b.seconds*100),names[b.reservedBy]||'—']);
        })));
      }
      update('[data-building-live]',table(['区画ID','種類','座標','状態','資材','施工'],d.plots.map(p=>tr([p.id,p.label||p.kind,pos(p),({empty:'未指定',planned:'設計図・施工中',built:'完成'})[p.status]||p.status,p.materials+'/'+p.cost,pct(p.progress/p.seconds*100)]))));
    }else{
      const metrics=[['シミュレーションTick',fmt(state.simTick)],['速度',state.simSpeed===0?'停止':state.simSpeed+'倍'],['住民',fmt(c.pawns.length)],['探索',pct(state.exploration)],['発見',state.discovered.length+'/'+state.reachable.length],['直近ゲーム画面FPS',Number.isFinite(state.fps)?Math.round(state.fps):'—']];
      update('[data-info-metrics]','<div class="dev-metrics">'+metrics.map(([k,v])=>'<div class="dev-metric"><span>'+esc(k)+'</span><strong>'+esc(v)+'</strong></div>').join('')+'</div>');
      update('[data-info-stock]',table(['資源','在庫','予約'],Object.entries(c.stock).map(([k,v])=>tr([labels[k]||k,fmt(v),k==='wood'?fmt(c.woodReserved):k==='food'?fmt(c.mealsReserved):k==='water'?fmt(c.drinksReserved):'—']))));
      const minute=Math.floor(state.dayClock*6)%1440,h=String(Math.floor(minute/60)).padStart(2,'0'),m=String(minute%60).padStart(2,'0');
      update('[data-info-world]',table(['項目','値'],[['場所',state.area],['ゲーム内時刻',h+':'+m],['時間モード',state.timeMode],['天候',state.weather],['マップ',game.map.width+' × '+game.map.height],['探索済みセル',fmt(d.exploredCount)+' / '+fmt(d.worldCells)],['オブジェクト総数',fmt(Object.values(d.objects).reduce((a,b)=>a+b,0))],['視点倍率',pct(state.camera.zoom*100)],['旅人座標',pos(state.player)],['カメラ座標',pos(state.camera)],['移動経路長',fmt(state.player.pathLength)],['選択対象',state.selected.join(', ')||'なし'],['音声',state.muted?'OFF':'ON']].map(tr)));
      if(d.lighting){
        const l=d.lighting,names=Object.fromEntries(d.actors.map(a=>[a.id,a.name])),sources={camp:'焚き火',lantern:'ランタン',crystal:'水晶',oven:'かまど'};
        update('[data-info-lighting]','<p class="dev-muted">描画範囲の光源 '+l.sources.length+' / 遮光タイル '+l.blockers+' / 一時的な足跡 '+l.footprints+'/'+l.trailLimit+' / 季節：未連動</p>'+table(['光源','座標','半径','強さ'],l.sources.map(s=>tr([sources[s.kind]||s.kind,pos(s),s.radius+'タイル',pct(s.strength*100)])))+table(['人物','暖色光','寒色光','描画色'],l.actors.map(a=>tr([names[a.id]||a.id,pct(a.warm*100),pct(a.cool*100),a.tone]))));
      }
      update('[data-info-sites]',table(['地点ID','種類','座標','残量','最大'],d.sites.map(s=>tr([s.id,labels[s.kind]||s.kind,pos(s),fmt(s.amount),fmt(s.max)]))));
      const names=Object.fromEntries(d.actors.map(a=>[a.id,a.name]));
      update('[data-info-reservations]',table(['対象ID','住民'],c.reservations.map(r=>tr([r.siteId,names[r.pawnId]||r.pawnId]))));
      const discovered=new Set(state.discovered);
      update('[data-info-landmarks]',table(['名称','座標','発見','初期到達性'],game.map.landmarks.map(l=>tr([l.name,pos(l),discovered.has(l.id)?'済':'未',state.reachable.find(r=>r.id===l.id)?.reachable?'可':'不可']))));
    }
  }
  function setTab(id){
    if(!TABS.some(t=>t[0]===id))return false;
    active=id;syncLayout();
    for(const b of root.querySelectorAll('[data-tab]')){const on=b.dataset.tab===id;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;}
    panel.hidden=id==='game';panel.setAttribute('aria-labelledby','dev-tab-'+id);
    panel.innerHTML=id==='game'?'':'<div class="dev-content">'+(id==='characters'?characterHTML():id==='buildings'?buildingHTML():infoHTML())+'</div>';
    panel.scrollTop=0;refresh();drawCharacters();drawBuildings();return true;
  }
  root.addEventListener('click',e=>{
    const tab=e.target.closest?.('[data-tab]');if(tab){setTab(tab.dataset.tab);if(tab.dataset.tab==='game')tab.blur?.();return;}
    const b=e.target.closest?.('[data-action]');if(!b)return;
    if(b.dataset.action==='try-look'){if(game.setDeveloperAppearance(targetId,b.dataset.id))setTab('game');return;}
    if(b.dataset.action==='reset-look')game.setDeveloperAppearance(targetId,null);
    if(b.dataset.action==='reset-all')for(const a of game.developerInfo().actors)game.setDeveloperAppearance(a.id,null);
    if(b.dataset.action==='reset-all'||b.dataset.action==='reset-look')drawCharacters();
    if(b.dataset.action==='preview-life'&&art.actions.some(a=>a.id===b.dataset.id)){previewPose=b.dataset.id;const select=panel.querySelector('[data-preview-pose]');if(select)select.value=previewPose;drawCharacters();}
    if(b.dataset.action==='animal-select'){selectAnimal(b.dataset.id);panel.querySelector('#animal-studies')?.scrollIntoView?.({block:'start'});}
    if(b.dataset.action==='wardrobe-reset'){wardrobeBody=wardrobeHead=wardrobeArmor=wardrobeCloak='none';for(const slot of ['body','head','armor','cloak']){const el=panel.querySelector('[data-wardrobe-'+slot+']');if(el)el.value='none';}drawWardrobe();}
    if(b.dataset.action==='refresh-buildings')drawBuildings();
    refresh();
  });
  root.addEventListener('change',e=>{
    const el=e.target;
    if(el.hasAttribute('data-live-run')){live=el.checked;syncLayout();refresh();}
    else if(el.hasAttribute('data-actor')){if(game.developerInfo().actors.some(a=>a.id===el.value))targetId=el.value;refresh();drawCharacters();}
    else if(el.hasAttribute('data-face')){face=el.value;drawCharacters();}
    else if(el.hasAttribute('data-preview-pose')){previewPose=el.value;drawCharacters();}
    else if(el.hasAttribute('data-wardrobe-body')&&WARDROBE_BODIES.some(s=>s.id===el.value)){wardrobeBody=el.value;drawWardrobe();}
    else if(el.hasAttribute('data-wardrobe-head')&&WARDROBE_HEADS.some(s=>s.id===el.value)){wardrobeHead=el.value;drawWardrobe();}
    else if(el.hasAttribute('data-wardrobe-armor')&&WARDROBE_ARMORS.some(s=>s.id===el.value)){wardrobeArmor=el.value;drawWardrobe();}
    else if(el.hasAttribute('data-wardrobe-cloak')&&WARDROBE_CLOAKS.some(s=>s.id===el.value)){wardrobeCloak=el.value;drawWardrobe();}
    else if(el.hasAttribute('data-wardrobe-dir')&&ANIMAL_DIRECTIONS.some(s=>s[0]===el.value)){wardrobeDir=el.value;drawWardrobe();}
    else if(el.hasAttribute('data-wardrobe-motion')&&WARDROBE_MOTIONS.some(s=>s[0]===el.value)){wardrobeMotion=el.value;drawWardrobe();}
    else if(el.hasAttribute('data-animal-choice'))selectAnimal(el.value);
    else if(el.hasAttribute('data-animal-direction-select')&&ANIMAL_DIRECTIONS.some(r=>r[0]===el.value)){animalDirection=el.value;drawAnimalStudies();}
    else if(el.hasAttribute('data-animal-action')&&animalSpec(animalId).actions.includes(el.value)){animalAction=el.value;drawAnimalStudies();}
  });
  root.addEventListener('keydown',e=>{
    const b=e.target.closest?.('[data-tab]');if(!b||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();const i=TABS.findIndex(t=>t[0]===b.dataset.tab),n=e.key==='Home'?0:e.key==='End'?TABS.length-1:(i+(e.key==='ArrowRight'?1:-1)+TABS.length)%TABS.length;
    setTab(TABS[n][0]);root.querySelector('#dev-tab-'+TABS[n][0])?.focus();
  });
  win.addEventListener('resize',syncLayout);
  if(typeof win.ResizeObserver==='function')new win.ResizeObserver(syncLayout).observe(header);
  win.setInterval(()=>{if(active!=='game')refresh();},500);
  win.setInterval(()=>{if(active==='characters'){animTick++;drawCharacters();}},100);
  setTab('game');
  return {setTab,refresh,drawCharacters,drawBuildings,get active(){return active;}};
}
const exported={ITEM_STUDIES,itemStudies,createCharacterArt,createWorkspace,TABS,BUILDINGS,INTERIOR_STUDIES,renderInteriorStudy,LIGHT_STUDIES,SEASON_STUDIES,renderSeasonStudy,ANIMAL_STUDIES,ANIMAL_DIRECTIONS,ANIMAL_ACTIONS,ANIMAL_W,ANIMAL_H,ANIMAL_X,ANIMAL_Y,animalPixels,renderAnimalStudy,createAnimalArt,WARDROBE_BODIES,WARDROBE_HEADS,WARDROBE_ARMORS,WARDROBE_CLOAKS,WARDROBE_MOTIONS,wardrobeKey,wardrobeLayer,wardrobePose,createWardrobeArt};
if(typeof module==='object'&&module.exports)module.exports=exported;
else if(global?.document&&global.GritCharacterArt&&!new URLSearchParams(global.location.search).has('release')){
  global.__devWorkspace=createWorkspace(global.__game,global.document,global);
}
})(typeof window==='undefined'?null:window);
