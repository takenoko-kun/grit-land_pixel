/* Grit-Land runtime character art. Adopted stick limbs, hand-authored head/torso masks.
   Shared by the game and developer face trials. No external images. */
(function(global){
'use strict';
const DESIGNS=Object.freeze([
 {id:'A',name:'絵本風・細い手足',tone:'苔緑・栗色・はちみつ',description:'丸い髪型と短いケープ。1pxの手足と小さな革靴。',silhouette:'約30px高 / 手足1px / 標準のバランス',colors:['#3c5742','#7b9c61','#e9bc8a','#b27f50'],bodyHeight:30,halfWidth:13,leg:8,arm:1,shin:1,shoulder:5},
 {id:'B',name:'箱庭ミニチュア',tone:'青緑・黄土・革',description:'大きめの帽子、小さな胴体、短い棒状の手足。',silhouette:'約23px高 / 手足1px / 小型住民',colors:['#38565b','#80a6a0','#d2a45d','#e6c798'],bodyHeight:23,halfWidth:13,leg:6,arm:1,shin:1,shoulder:5},
 {id:'C',name:'すらっとした旅人',tone:'深い赤・亜麻・焦茶',description:'少し長い手足と細い胴体。靴の先で方向と歩幅を表現。',silhouette:'約35px高 / 腕1px・脚2px / 長めの手足',colors:['#6f3e43','#bf6655','#decda1','#815844'],bodyHeight:35,halfWidth:13,leg:13,arm:1,shin:2,shoulder:5},
 {id:'D',name:'ほのぼの・小さなケープ',tone:'青紫・クリーム・金茶',description:'頭巾と広がる短い服。裾から細い脚と丸い靴がのぞく。',silhouette:'約32px高 / 手足1px / 柔らかな輪郭',colors:['#50586d','#9394b5','#e2d7b8','#bf9861'],bodyHeight:32,halfWidth:14,leg:8,arm:1,shin:1,shoulder:5}
]);
const designById=Object.fromEntries(DESIGNS.map(d=>[d.id,d]));
const FW=48,FH=56,ANCHOR_X=24,ANCHOR_Y=54;

const common={o:'#29342f',h:'#49392f',H:'#805337',j:'#b38051',s:'#bd8865',S:'#e7b88b',t:'#f8d5a6',e:'#3c3830',r:'#d89a79',b:'#694b38',B:'#b38355',g:'#efd08b',p:'#41483e',P:'#686c53',k:'#42362e',K:'#8d6a48',l:'#b2a783',L:'#e8dbb2',m:'#805b39',M:'#c89c64',N:'#e8c98a'};
const palettes={
 A:{...common,c:'#57794d',C:'#9bb875',v:'#3d5942',h:'#4a382e',H:'#845434',j:'#bd8a56',o:'#304135'},
 B:{...common,c:'#527d7b',C:'#95b5a6',v:'#35555d',h:'#92693c',H:'#c79a55',j:'#e6c27a',o:'#2c4142',p:'#465a51',P:'#70816a'},
 C:{...common,c:'#a84f48',C:'#d77b60',v:'#763d43',h:'#513b31',H:'#87593a',j:'#c48c52',o:'#353039',p:'#4b4546',P:'#73625a',l:'#ae9875',L:'#ecdaae'},
 D:{...common,c:'#777c99',C:'#aaa9c5',v:'#515b75',h:'#62453b',H:'#9e704d',j:'#c59a6d',o:'#384052',p:'#55545f',P:'#888598',l:'#bdb397',L:'#f0e3c1'}
};
const mask=src=>src.trim().split(/\s+/);
// Rows are deliberately asymmetric in the side views; front and back are independent drawings.
// Unlike the previous attempts, no procedural face geometry is stretched or reprojected.
const heads={
 A:{
 front:mask(
 '.....ooooo..... ...oHHHHHHo.... ..oHjHHHHHhho.. .oHjjHHHHHhhho. .oHHHHHHHhhhho. ohHHHhHHhhhsso ohHHhSttSSShho ohHhtStSSSSsho ohhStSeSSeSsho .ohsSSSSSSSso. .oohSrSSSrSho. ..oosSSSSsoo.. ....osssso.... .....oooo.....'),
 right:mask(
 '....oooooo..... ..oHHHHHHHo.... .oHjHHHHHhho... oHjjHHHHHHhho.. oHHHHHHHHhhho.. ohHHHHHhHHhsso. ohHHHHhSttSSso. ohHHHhStSSSSso. ohHHhsSSSSeSto. .ohhhSrSSSSso.. .oohhsSSSSso... ..oohssSso..... ....osssso..... .....oooo......'),
 back:mask(
 '.....ooooo..... ...oHHHHHHo.... ..oHjHHHHHhho.. .oHjjHHHHHhhho. .oHHHHHHHhhhho. ohHHHHHHHHhhho ohHHHhHHHHhhho ohHHHhHHhHhhho ohhHHhHhhhHhho .ohhHHHHhhhho. .oohhhhHhhhho. ..oohhhhhhoo.. ....ohhhho.... .....oooo.....')
 },
 B:{
 front:mask(
 '.....ooooo..... ...oHHjjHHHo... ..oHjjjjHHHHo.. .oHjjHHHHHHHHo. oHHHHHHHHHHHHHo oHHHHHHHHHHHHHo .ooooooooooooo. ..ossSttSSso... ..osSSSeSSso... ...osSSSSso.... ....oooooo.....'),
 right:mask(
 '....oooooo..... ..oHHjjHHHHo... .oHjjjjHHHHHo.. oHjjHHHHHHHHHo. oHHHHHHHHHHHHHo .oHHHHHHHHHHHHoo ..oooooooooooo.. ...ossSttSSso... ...osSSSSeSso... ....osSSSSso.... .....oooooo.....'),
 back:mask(
 '.....ooooo..... ...oHHjjHHHo... ..oHjjjjHHHHo.. .oHjjHHHHHHHHo. oHHHHHHHHHHHHHo oHHHHHHHHHHHHHo .ooooooooooooo. ..ohhhhhhhho... ..ohHhhhhHho... ...ohhhhhho.... ....oooooo.....')
 },
 C:{
 front:mask(
 '....oooooo.... ...oHHHHHHo... ..oHjjHHHhho.. .oHjHHHHHhhho. .oHHHHHHHhhho. ohHHhHHhhStso ohHhtttSSSSho ohhtSSeSSeSho .ohsSSSSSSso. .oosSSSSSsoo. ..oosSSSsoo.. ....osssso.... .....ooo......'),
 right:mask(
 '....oooooo.... ..oHHHHHHHo... .oHjjHHHHhho.. oHjjHHHHHhhho. oHHHHHHHHhhho. ohHHHHhSttSSo. ohHHHhStSSSSso ohHhhSSSSeSto. .ohhsSSSSSSso. .oohssSSSSso.. ..oohssSsoo... ....osssso.... .....ooo......'),
 back:mask(
 '....oooooo.... ...oHHHHHHo... ..oHjjHHHhho.. .oHjHHHHHhhho. .oHHHHHHHhhho. ohHHHHHHHHhho ohHHhHHHHHhho ohhHhHHHHhhho .ohhhHHHHhho. .oohhhhhhhoo. ..oohhhhhoo.. ....ohhhho.... .....ooo......')
 },
 D:{
 front:mask(
 '.....oooooo..... ...oCCCCCCCo.... ..oCCCCCcccco... .oCCCCccccccco.. .oCCCccccccccco. oCCCcccHHHcccvo oCCccHHHHHhccvo oCccHSttSShcvoo oCchStSeSSeScvo oCchsSSSSSScvvo .occhsSSSSscvo. ..occhsssscvvo. ...ovvvvvvvvo.. .....oooooo.....'),
 right:mask(
 '.....ooooooo.... ...oCCCCCCCCo... ..oCCCCCccccco.. .oCCCCcccccccco. .oCCCccccccccco. oCCCcccHHHcccvo oCCccHHHHHhccvo oCccHHSttSSscvo oCchhStSSSeScvo oCchhsSSSSSSsvo .occhhsSSSSsvo. ..occhhssssvvo. ...ovvvvvvvvo.. .....oooooo.....'),
 back:mask(
 '.....oooooo..... ...oCCCCCCCo.... ..oCCCCCcccco... .oCCCCccccccco.. .oCCCccccccccco. oCCCcccccccccvvo oCCcccccccccvvvo oCccccccccccvvvo oCccccccccccvvvo oCcccccccccvvvvo .occccccccvvvvo. ..occccccvvvvo.. ...ovvvvvvvvo... .....oooooo.....')
 }
};
// Torso masks omit the former full-width sleeves and trousers. Only the clothes are filled.
const bodies={
 A:{
 front:mask('...ooooo... ..oCCCCCco. .oCCcccccv. oCCcLllccvo oCcvLLlccvo .ocvLbBcvvo .ocvLbbcvvo .ocvLgbcvvo ..obbbbbo.. ..ovccvvo.. ...ooooo...'),
 right:mask('...ooooo... ..oCCCCCco. .oCCccccvo. oCCccLlcvo. oCccvLLcvo. .ocvvLbBvo. .ocvvLbbvo. .ocvvLgbvo. ..obbbbbo.. ..ovccvo... ...oooo....'),
 back:mask('...ooooo... ..oCCCCCco. .oCCcccccv. oCCccccccvo oCcccccccvo .occcBbcvvo .occcBbcvvo .occcbbcvvo ..ovvvvvo.. ..ovccvvo.. ...ooooo...')
 },
 B:{
 front:mask('..ooooooo.. .oCCCCCCco. oCCcccccvoo oCccBbbcvvo oCcvBBbcvvo oCcvBgbcvvo .ocvbbbcvo. ..ovvvvvo.. ...ooooo...'),
 right:mask('..ooooooo.. .oCCCCCCco. oCCccccvvo. oCccccBbvvo oCcccvBBvvo oCcccvBgvvo .occcvbbvo. ..ovvvvvo.. ...ooooo...'),
 back:mask('..ooooooo.. .oCCCCCCco. oCCcccccvoo oCccBbbcvvo oCccBBbcvvo oCccBbbcvvo .ocvbbbcvo. ..ovvvvvo.. ...ooooo...')
 },
 C:{
 front:mask('...ooooo... ..oCCLLCco. .oCCllLccvo oCccLllcvvo oCcvLllcvvo .ocvLlbBvvo .ocvLlbBvvo .ocvLlgBvvo ..obbbbbo.. ..ovccvvo.. ..ovccvvo.. ...ooooo...'),
 right:mask('...ooooo... ..oCCLLCco. .oCCllLccvo oCCcvLlcvvo oCccvLlcvvo .ocvvLbBvvo .ocvvLbBvvo .ocvvLgBvvo ..obbbbbo.. ..ovccvo... ..ovccvo... ...oooo....'),
 back:mask('...ooooo... ..oCCCCcco. .oCCcccccv. oCcccccccvo oCccBbbcvvo .occBbbcvvo .occBbbcvvo .occbbbcvvo ..obbbbbo.. ..ovccvvo.. ..ovccvvo.. ...ooooo...')
 },
 D:{
 front:mask('....ooooo.... ...oCCLLCco.. ..oCCLLllcvo. .oCCLLLllccvo .oCcLLLllccvo ..ocLLLllcvo. ..obbbgbbvo.. ..oLLLllLvo.. .oLLLLllLLvo. .oLLLLllLLvvo oLLLLLllLLvvo oLLLllllLLvvo .ooooooooooo.'),
 right:mask('....ooooo.... ...oCCLLCco.. ..oCCLLllcvo. .oCCLLLllccvo .oCcLLLllccvo ..ocLLLllcvo. ..obbbgbbvo.. ..oLLLllLvo.. .oLLLLllLLvo. .oLLLLllLLvo. oLLLLLllLLvvo oLLLllllLLvvo .ooooooooooo.'),
 back:mask('....ooooo.... ...oCCCCcco.. ..oCCccccvvo. .oCCccccccvvo .oCcccccccvvo ..occBbbcvvo. ..ovvbbbvvo.. ..ovvccvvvo.. .ovvvccvvvvo. .ovvvccvvvvvo ovvvccccvvvvo ovvccccvvvvvo .ooooooooooo.')
 }
};
const handTip=mask('.s. sSS .s.');
const shoeFront=mask('oKo ooo');
const shoeSide=mask('oKKo oooo');
const cargoFront=mask('....ooooo.... ..oMMMMMMMo.. .oMNNNNNNMMo. oMMMMMMMMMMMo oMbMbMbMbMbMo oMMMMMMMMMMMo oMbMbMbMbMbMo .oMMMMMMMMMo. ..ooooooooo..');
const cargoSide=mask('...ooooo..... .oMMMMMMo.... oMNNNNMMMo... oMMMMMMMbo... oMbMbMMMbo... oMMMMMMMbo... oMbMbMMMbo... .oMMMMMbo.... ..oooooo.....');
const cargoBack=mask('..oooooo.. .oMNNMMMo. oMMMMMMMo oMbMbMbMo oMMMMMMMo .ooooooo.');
function toneOf(light){
 if(!/^#[0-9a-f]{6}$/i.test(light||''))return [1,1,1];
 return [1,3,5].map((i,k)=>Math.round(Math.max(.55,Math.min(1.05,parseInt(light.slice(i,i+2),16)/[244,239,215][k]))*16)/16);
}
function tint(c,t){return '#'+[1,3,5].map((i,k)=>Math.round(Math.min(255,parseInt(c.slice(i,i+2),16)*t[k])).toString(16).padStart(2,'0')).join('');}
function makeFrame(doc,cache,faceById,id,face='front',pose='idle',light='#f4efd7',cargo=null,bodyId='A'){
 const faceDesign=Object.hasOwn(faceById,id)?faceById[id]:null;
 if(!Object.hasOwn(designById,id)&&!faceDesign)return null;
 const requested=id;if(faceDesign)id=Object.hasOwn(designById,bodyId)?bodyId:'A';
 if(!['front','right','left','back'].includes(face))face='front';
 if(!['idle','walk-a','walk-b','carry','carry-a','carry-b'].includes(pose))pose='idle';
 const side=face==='right'||face==='left',back=face==='back',mirror=face==='left',view=side?'right':face;
 const step=pose.endsWith('-a')?1:pose.endsWith('-b')?-1:0,carrying=pose.startsWith('carry'),kind=['wood','stone','food','water'].includes(cargo)?cargo:'wood';
 const t=toneOf(light),key=[requested,id,face,pose,t.join(','),carrying?kind:''].join('|');
 if(cache.has(key))return cache.get(key);
 const d=designById[id],p={...palettes[id],a:'#303b32',q:'#232d29'};
 if(carrying){
  if(kind==='stone')Object.assign(p,{m:'#687778',M:'#a4b2a9',N:'#c9d1c4'});
  if(kind==='food')Object.assign(p,{m:'#587144',M:'#95aa5c',N:'#d9c67c'});
  if(kind==='water')Object.assign(p,{m:'#3d6a79',M:'#75a9b7',N:'#b0d7d6'});
 }
 const px=new Array(FW*FH).fill(null);
 function dot(x,y,k,override=null){const ink=override?.[k]??p[k];if(!ink)throw Error('unknown pixel symbol '+k);x=Math.round(x)+ANCHOR_X;y=Math.round(y)+ANCHOR_Y;if(mirror)x=2*ANCHOR_X-x;
  if(x<0||x>=FW||y<0||y>=FH)throw Error('character pixel outside frame');px[y*FW+x]=ink;
 }
 function stamp(rows,x,y,shade=false,override=null){
  const width=Math.max(...rows.map(r=>r.length));
  for(let i=0;i<rows.length;i++){const row=rows[i],left=x-Math.floor(width/2)+Math.floor((width-row.length)/2);for(let j=0;j<row.length;j++)if(row[j]!=='.')dot(left+j,y+i,shade?({P:'p',K:'k',B:'b'}[row[j]]||row[j]):row[j],override);}
 }
 // Integer line limbs. Endpoints are separate hand/foot stamps, never full sleeves or boots.
 function stick(x0,y0,x1,y1,k,w=1){
  x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);
  const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let err=dx+dy;
  for(;;){dot(x0,y0,k);if(w===2)dot(x0+1,y0,k);if(x0===x1&&y0===y1)break;const e=2*err;if(e>=dy){err+=dy;x0+=sx;}if(e<=dx){err+=dx;y0+=sy;}}
 }
 const body=bodies[id][view],head=faceDesign?faceDesign.heads[view]:heads[id][view],bob=step?-1:0;
 const bottom=-d.leg+bob,bodyY=bottom-body.length,headY=bodyY-head.length+3;
 const feet=side?
  [{x:step?-step*4:-2,lift:step===1?2:0},{x:step?step*4:2,lift:step===-1?2:0}]:
  [{x:-3-step,lift:step===1?2:0},{x:3+step,lift:step===-1?2:0}];
 // Draw far leg first, then near leg. At least one shoe remains planted at the anchor.
 for(const [i,f] of feet.entries()){
  const sign=i===0?-1:1,hipX=side?(i===0?-1:1):sign*2,ankleY=-2-f.lift;
  stick(hipX,bottom-1,f.x,ankleY,i===0?'q':'a',d.shin);
  stamp(side?shoeSide:shoeFront,f.x+(side?1:0),-2-f.lift,i===0);
 }
 const armY=bodyY+4,reachY=bottom-1,spread=id==='D'?9:8;
 const arms=[{x:-spread+(side?step*2:0),y:reachY+(step===1?-2:0)},{x:spread+(side?-step*2:0),y:reachY+(step===-1?-2:0)}];
 if(side){arms[0].x=-4-step*4;arms[1].x=5+step*4;arms[0].y=reachY+(step===1?-2:0);arms[1].y=reachY+(step===-1?-2:0);}
 const loadX=side?7:0,loadY=bodyY+4;
 if(carrying){arms[0]={x:loadX-5,y:loadY+5};arms[1]={x:loadX+5,y:loadY+5};}
 const arm=(i,tip=true)=>{
  const sign=i===0?-1:1,f=arms[i],sx=side?(i===0?-2:3):sign*d.shoulder;
  const elbowX=Math.round((sx+f.x)/2)+(side?0:sign),elbowY=Math.round((armY+f.y)/2);
  stick(sx,armY,elbowX,elbowY,i===0?'q':'a',d.arm);
  stick(elbowX,elbowY,f.x,f.y,i===0?'q':'a',d.arm);
  if(tip)stamp(handTip,f.x,f.y-1,i===0);
 };
 // Far arm underneath clothing. Front and back both keep their arm tips visible.
 arm(0,!carrying);
 if(carrying&&back)stamp(cargoBack,loadX+4,loadY);
 stamp(body,0,bodyY);
 if(!carrying)arm(1);
 else{
  arm(1,false);
  if(!back){stamp(side?cargoSide:cargoFront,loadX,loadY);stamp(handTip,arms[0].x,arms[0].y-1);stamp(handTip,arms[1].x,arms[1].y-1);}
  else{stamp(handTip,arms[0].x,arms[0].y-1);stamp(handTip,arms[1].x,arms[1].y-1);}
 }
 stamp(head,side?2:0,headY,false,faceDesign?palettes.A:null);
 // Colored seams, clasps and a single hair accessory distinguish each silhouette.
 if(!faceDesign&&id==='D'&&!back){const x=side?-3:-5,y=headY+4;dot(x,y,'L');dot(x-1,y+1,'L');dot(x+1,y+1,'L');dot(x,y+2,'L');dot(x,y+1,'g');}
 if(!faceDesign&&id==='B')dot(side?3:0,headY+6,'g');
 if(id==='A'&&!back)dot(side?4:2,bodyY+4,'g');
 if(id==='C'&&!back){dot(side?5:3,bodyY+2,'g');dot(side?5:3,bodyY+3,'g');}
 const c=doc.createElement('canvas');c.width=FW;c.height=FH;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
 const colors=new Map();
 for(let y=0;y<FH;y++)for(let x=0;x<FW;){const col=px[y*FW+x];if(!col){x++;continue;}let end=x+1;while(end<FW&&px[y*FW+end]===col)end++;
  if(!colors.has(col))colors.set(col,tint(col,t));g.fillStyle=colors.get(col);g.fillRect(x,y,end-x,1);x=end;
 }
 if(cache.size>=512)cache.clear();cache.set(key,c);return c;
}
function createCharacterArt(doc,faceDesigns=[]){
 const cache=new Map(),faceById=Object.create(null);
 for(const f of faceDesigns){
  if(!/^F\d\d$/.test(f.id)||Object.hasOwn(faceById,f.id))throw Error('invalid face design '+f.id);
  for(const v of ['front','right','back'])if(!Array.isArray(f.heads?.[v])||f.heads[v].length!==14||f.heads[v].some(r=>typeof r!=='string'||r.length>17||/[^.ohHjsStre]/.test(r)))throw Error('invalid head mask '+f.id+'/'+v);
  faceById[f.id]=f;
 }
 const getDesign=id=>Object.hasOwn(faceById,id)?faceById[id]:Object.hasOwn(designById,id)?designById[id]:null;
 const frame=(id,face='front',pose='idle',light='#f4efd7',cargo=null,bodyId='A')=>makeFrame(doc,cache,faceById,id,face,pose,light,cargo,bodyId);
 return {designs:faceDesigns.length?faceDesigns:DESIGNS,bodyDesigns:DESIGNS,width:FW,height:FH,anchor:{x:ANCHOR_X,y:ANCHOR_Y},
  getDesign,has:id=>!!getDesign(id),
  bounds(id,bodyId='A'){
   const d=getDesign(id);if(!d)return null;
   const b=Object.hasOwn(faceById,id)?(Object.hasOwn(designById,bodyId)?designById[bodyId]:designById.A):d;
   return {halfWidth:Math.max(b.halfWidth+3,10),height:b.bodyHeight+5};
  },
  frame,
  draw(ctx,id,x,y,face='front',pose='idle',light='#f4efd7',cargo=null,bodyId='A'){
   const sprite=frame(id,face,pose,light,cargo,bodyId);if(!sprite)return false;
   ctx.imageSmoothingEnabled=false;ctx.drawImage(sprite,Math.round(x-ANCHOR_X),Math.round(y-ANCHOR_Y));return true;
  }
 };
}
const exported={createCharacterArt,DESIGNS};
if(global?.document)global.GritCharacterArt=exported;
else if(typeof module==='object'&&module.exports)module.exports=exported;
})(typeof window==='undefined'?null:window);
