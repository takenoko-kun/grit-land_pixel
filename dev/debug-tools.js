/* Developer-only workspace. This script is excluded from release builds.
   It is deliberately separate from the game's Canvas HUD and saved data. */
(function(global){
'use strict';
// Four intentionally different rendering approaches. No external image assets.
// Integer rasterization: pixel coordinates, transparent background, stable foot anchor.
// Third iteration: hand-authored indexed pixel stamps, not generated polygons or mesh.
// Each character uses its own head, clothes and boots. "." denotes transparency.
// Native art is intentionally compact, with restrained two-dot facial features.
const DESIGNS=Object.freeze([
 {id:'A',name:'絵本風ミニキャラ',tone:'苔緑・栗色・はちみつ',description:'丸い髪型、小さな目、短いマント。表情と輪郭をやわらかく。',silhouette:'約30px高 / 2.5〜3頭身 / 親しみやすさ重視',colors:['#3c5742','#7b9c61','#e9bc8a','#b27f50'],bodyHeight:30,halfWidth:12},
 {id:'B',name:'見下ろしミニチュア',tone:'青緑・黄土・革',description:'斜め上から見た帽子と肩を主役に。顔を描き込みすぎない。',silhouette:'約24px高 / 小さな箱庭の住民 / 視認性重視',colors:['#38565b','#80a6a0','#d2a45d','#e6c798'],bodyHeight:24,halfWidth:13},
 {id:'C',name:'王道16bit RPG',tone:'深い赤・亜麻・焦茶',description:'明快な髪型、丈の短い上着とブーツ。くっきりした色面と素直な横顔。',silhouette:'約35px高 / 3.5頭身 / メリハリ重視',colors:['#6f3e43','#bf6655','#decda1','#815844'],bodyHeight:35,halfWidth:12},
 {id:'D',name:'ほのぼのファンタジー',tone:'青紫・クリーム・金茶',description:'柔らかい頭巾、丸みのあるケープと裾。落ち着いた色で優しい雰囲気。',silhouette:'約32px高 / やや丸いシルエット / 温かみ重視',colors:['#50586d','#9394b5','#e2d7b8','#bf9861'],bodyHeight:32,halfWidth:13}
]);
const designById=Object.fromEntries(DESIGNS.map(d=>[d.id,d]));
const FW=48,FH=56,ANCHOR_X=24,ANCHOR_Y=54;
const cacheByDocument=new WeakMap();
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
const bodies={
 A:{
 front:mask(
 '......oooooo...... ....oCCCCCCCco.... ...oCCCCcccccvo... ..oCCcccccCccvvo.. .oCCccLllcccvvvo. .oCccLLLllccvvoo. oCCcLLbBllccvvbo. oCcvLLbbllcvvvoo. oCcvLlbBllcvvvoo. .osvLLbbllcvvso. .oSvLLgbllcvvSo. ..oobbbbbboooo.. ...oPPpPPppo.... ...ooooooooo....'),
 right:mask(
 '......oooooo...... ....oCCCCCCco..... ...oCCCCccccvo.... ..oCCcccccccvo.... .oCCccccLllcvvo... .oCcccvLLLlcvoo... oCCccvLbBllcvoo... oCccvvLbbllcvbo... oCcvvvLbBllcvbo... .oCvvvLbbllcvso... .oCvvvLgbllcvSo... ..oovbbbbbbooo.... ...oPPppPppo...... ...ooooooooo......'),
 back:mask(
 '......oooooo...... ....oCCCCCCCco.... ...oCCCCcccccvo... ..oCCCcccccccvvo.. .oCCCccccccccvvo. .oCCcccccccccvvo. oCCcccccccccvvvo. oCccccccccccvvvo. oCcccvBbbcccvvvo. .osccvBbbcccvso. .oSccvbbbcccvSo. ..oocvvvvvvvoo.. ...oPPpPPppo.... ...ooooooooo....')
 },
 B:{
 front:mask(
 '.....oooooooo..... ...oCCCCCCCCcco... ..oCCCCCccccccvo.. .oCCCCccccccccvvo. oCCCcccBbbccccvvo oCCcccBBbbccccvvo oCcccvBBgbcccvvvo oCcccvbbbbcccvvvo .oScvvBbbcccvvSo. .ossovbbbbvvvsoo. ..oooovvvvvooo... ....oPPPPppo..... ....oooooooo.....'),
 right:mask(
 '.....oooooooo..... ...oCCCCCCCCco.... ..oCCCCCcccccvo... .oCCCCcccccccvvo.. oCCCccccccBbbvvo. oCCcccccccBBbvvo. oCccccvvccBBgvvo. oCccccvvccbbbvvo. .oCcccvvccBbbvSo. .osccovvvvvvvsoo. ..oooovvvvvooo... ....oPPPPppo..... ....oooooooo.....'),
 back:mask(
 '.....oooooooo..... ...oCCCCCCCCcco... ..oCCCCCccccccvo.. .oCCCCccccccccvvo. oCCCcccBbbccccvvo oCCcccBBbbccccvvo oCccccBBbbcccvvvo oCccccbbbbcccvvvo .oScvcBbbcccvvSo. .osccobbbbvvvsoo. ..oooovvvvvooo... ....oPPPPppo..... ....oooooooo.....')
 },
 C:{
 front:mask(
 '......oooooo...... ....oCCCLLCCCo.... ...oCCCllLcccco... ..oCCcLllLcccvvo.. .oCCccLlllcccvvo. .oCccLLlllcccvvo. oCCcvLlllbBccvvvo oCcvvLlllbbccvvvo oCcvvLlllbbccvvvo oCcvvLlllbBccvvvo .osvvLllLgbccvso. .oSvvbbbbbbccvSo. ..oobbbgbbbvoo... ...ovvcccvvvo.... ...ovvcccvvvo.... ...ovvcccvvvo.... ....oooooooo.....'),
 right:mask(
 '......oooooo...... ....oCCCLLCCo..... ...oCCCllLccco.... ..oCCcLllLcccvo... .oCCccLlllcccvvo.. .oCccvLlllcccvvo.. oCCcvvLlllbBcvvo. oCcvvvLlllbbcvvo. oCcvvvLlllbbcvvo. oCcvvvLlllbBcvvo. .oCvvvLllLgbcvso. .oSvvvbbbbbbcvSo. ..oobbbgbbbvoo... ...ovvcccvvvo.... ...ovvcccvvvo.... ...ovvcccvvvo.... ....oooooooo.....'),
 back:mask(
 '......oooooo...... ....oCCCCCCCo..... ...oCCCCcccco..... ..oCCCccccccvo.... .oCCcccccccccvvo. .oCccccccccccvvo. oCCcccBbbcccvvvo. oCccccBbbcccvvvo. oCccccBbbcccvvvo. oCccccbbbcccvvvo. .oScccBbbcccvSo. .oscccbbbcccvso. ..oobbbbbbbvoo... ...ovvcccvvvo.... ...ovvcccvvvo.... ...ovvcccvvvo.... ....oooooooo.....')
 },
 D:{
 front:mask(
 '......ooooooo...... ....oCCLLLCCCo..... ...oCCLLLllccco.... ..oCCLLLllccccvo... .oCCCLLLllcccvvvo. .oCCLLLLllcccvvvo. oCCcLLLllLccvvvvo oCccLLLllLccvvvvo oCcvLLLllLccvvvvo .osvLLLllLccvvso. .oSvLLLllLccvvSo. ..oobbbgbbbvooo.. ...oLLLllLllvo... ...oLLLllLllvo... ..oLLLllLLllvvo.. ..oLLLllLLllvvo.. .oLLLLllLLllvvvo. .oLLLllllLllvvvo. ..ooooooooooooo..'),
 right:mask(
 '......ooooooo...... ....oCCLLLCCo...... ...oCCLLLllcco..... ..oCCLLLllcccvo.... .oCCCLLLllccccvo.. .oCCLLLLllccccvo.. oCCcLLLllLcccvvo. oCccLLLllLcccvvo. oCcvLLLllLcccvvo. .oCvLLLllLccvvso. .oSvLLLllLccvvSo. ..oobbbgbbbvooo.. ...oLLLllLllvo... ...oLLLllLllvo... ..oLLLllLLllvvo.. ..oLLLllLLllvvo.. .oLLLLllLLllvvvo. .oLLLllllLllvvvo. ..ooooooooooooo..'),
 back:mask(
 '......ooooooo...... ....oCCCCCCCCo..... ...oCCCCcccccco.... ..oCCCccccccccvo... .oCCCccccccccvvvo. .oCCcccccccccvvvo. oCCcccccccccvvvvo oCccccBbbcccvvvvo oCccccBbbcccvvvvo .oScccBbbcccvvSo. .oscccbbbcccvvso. ..oocvvvvvvvooo.. ...ovvvccvvvvo... ...ovvvccvvvvo... ..ovvvcccvvvvvo.. ..ovvvcccvvvvvo.. .ovvvccccvvvvvvo. .ovvvccccvvvvvvo. ..ooooooooooooo..')
 }
};
const boots={
 A:mask('oPPpo oPPpo oPppo opPpo obBbo oBBbo oKkko ooooo'),
 B:mask('oPppo oPppo obBbo oKkko ooooo'),
 C:mask('oPPpo oPPpo oPppo oPppo opPpo opPpo obBbo obBbo oKkko oKkko ooooo'),
 D:mask('oPpo obbo oKko oooo')
};
const sideBoots={
 A:mask('oPPpo oPPpo oPppo opPpo obBbo oBBbo oKKkko oooooo'),
 B:mask('oPppo oPppo obBbo oKKkko oooooo'),
 C:mask('oPPpo oPPpo oPppo oPppo opPpo opPpo obBbo obBbo oKKkko oKKkko oooooo'),
 D:mask('oPpo obbo oKKko ooooo')
};
const cargoFront=mask('....ooooo.... ..oMMMMMMMo.. .oMNNNNNNMMo. oMMMMMMMMMMMo oMbMbMbMbMbMo oMMMMMMMMMMMo oMbMbMbMbMbMo .oMMMMMMMMMo. ..ooooooooo..');
const cargoSide=mask('...ooooo..... .oMMMMMMo.... oMNNNNMMMo... oMMMMMMMbo... oMbMbMMMbo... oMMMMMMMbo... oMbMbMMMbo... .oMMMMMbo.... ..oooooo.....');
const cargoBack=mask('..oooooo.. .oMNNMMMo. oMMMMMMMo oMbMbMbMo oMMMMMMMo .ooooooo.');
function toneOf(light){
 if(!/^#[0-9a-f]{6}$/i.test(light||''))return [1,1,1];
 return [1,3,5].map((i,k)=>Math.round(Math.max(.55,Math.min(1.05,parseInt(light.slice(i,i+2),16)/[244,239,215][k]))*16)/16);
}
function tint(c,t){return '#'+[1,3,5].map((i,k)=>Math.round(Math.min(255,parseInt(c.slice(i,i+2),16)*t[k])).toString(16).padStart(2,'0')).join('');}
function makeFrame(doc,id,face='front',pose='idle',light='#f4efd7',cargo=null){
 if(!designById[id])return null;
 if(!['front','right','left','back'].includes(face))face='front';
 if(!['idle','walk-a','walk-b','carry','carry-a','carry-b'].includes(pose))pose='idle';
 const side=face==='right'||face==='left',back=face==='back',mirror=face==='left',view=side?'right':face;
 const step=pose.endsWith('-a')?1:pose.endsWith('-b')?-1:0,carrying=pose.startsWith('carry'),kind=['wood','stone','food','water'].includes(cargo)?cargo:'wood';
 const t=toneOf(light),key=[id,face,pose,t.join(','),carrying?kind:''].join('|');
 let cache=cacheByDocument.get(doc);if(!cache){cache=new Map();cacheByDocument.set(doc,cache);}
 if(cache.has(key))return cache.get(key);
 const p={...palettes[id]};
 if(carrying){
  if(kind==='stone')Object.assign(p,{m:'#687778',M:'#a4b2a9',N:'#c9d1c4'});
  if(kind==='food')Object.assign(p,{m:'#587144',M:'#95aa5c',N:'#d9c67c'});
  if(kind==='water')Object.assign(p,{m:'#3d6a79',M:'#75a9b7',N:'#b0d7d6'});
 }
 const px=new Array(FW*FH).fill(null);
 function dot(x,y,k){if(!p[k])throw Error('unknown pixel symbol '+k);x=Math.round(x)+ANCHOR_X;y=Math.round(y)+ANCHOR_Y;if(mirror)x=2*ANCHOR_X-x;
  if(x<0||x>=FW||y<0||y>=FH)throw Error('character pixel outside frame');px[y*FW+x]=p[k];
 }
 function stamp(rows,x,y,shade=false){
  const width=Math.max(...rows.map(r=>r.length));
  for(let i=0;i<rows.length;i++){const row=rows[i],left=x-Math.floor(width/2)+Math.floor((width-row.length)/2);for(let j=0;j<row.length;j++)if(row[j]!=='.')dot(left+j,y+i,shade?({P:'p',K:'k',B:'b'}[row[j]]||row[j]):row[j]);}
 }
 // The two contact poses alternate the planted foot. Top layers bob by one pixel.
 const shoe=side?sideBoots[id]:boots[id],stride=1,spread=id==='C'?4:3;
 const feet=[{x:-spread-step*stride,lift:step===1?2:0},{x:spread+step*stride,lift:step===-1?2:0}];
 if(side){feet[0].x=step?-step*4:-2;feet[1].x=step?step*4:2;}
 for(const [i,f] of feet.entries())stamp(shoe,f.x,-shoe.length-f.lift,side&&i===0);
 const body=bodies[id][view],head=heads[id][view],bodyBottom=-shoe.length+(id==='D'?2:id==='B'?2:3),bob=step?-1:0;
 const bodyY=bodyBottom-body.length+bob;
 // Hidden-in-front load is layered before body; frontal load is held between the hands.
 if(carrying&&back)stamp(cargoBack,6,bodyY+5);
 stamp(body,0,bodyY);
 const headY=bodyY-head.length+3;
 stamp(head,side?2:0,headY);
 if(carrying&&!back){
  const x=side?6:0,y=bodyY+(id==='D'?7:5);
  stamp(side?cargoSide:cargoFront,x,y);
  stamp(mask('oss. oSSo .oo.'),x-5,y+4);
  stamp(mask('.sso oSSo .oo.'),x+5,y+4);
 }
 // Colored seams, clasps and a single hair accessory distinguish each silhouette.
 if(id==='D'&&!back){const x=side?-3:-5,y=headY+4;dot(x,y,'L');dot(x-1,y+1,'L');dot(x+1,y+1,'L');dot(x,y+2,'L');dot(x,y+1,'g');}
 if(id==='B')dot(side?3:0,headY+6,'g');
 if(id==='A'&&!back)dot(side?4:2,bodyY+4,'g');
 if(id==='C'&&!back){dot(side?5:3,bodyY+2,'g');dot(side?5:3,bodyY+3,'g');}
 const c=doc.createElement('canvas');c.width=FW;c.height=FH;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
 const colors=new Map();
 for(let y=0;y<FH;y++)for(let x=0;x<FW;){const col=px[y*FW+x];if(!col){x++;continue;}let end=x+1;while(end<FW&&px[y*FW+end]===col)end++;
  if(!colors.has(col))colors.set(col,tint(col,t));g.fillStyle=colors.get(col);g.fillRect(x,y,end-x,1);x=end;
 }
 if(cache.size>=512)cache.clear();cache.set(key,c);return c;
}
function createCharacterArt(doc){
 return {designs:DESIGNS,width:FW,height:FH,anchor:{x:ANCHOR_X,y:ANCHOR_Y},
  bounds(id){const d=designById[id];return d?{halfWidth:d.halfWidth+3,height:d.bodyHeight+4}:null;},
  frame:(...args)=>makeFrame(doc,...args),
  draw(ctx,id,x,y,face='front',pose='idle',light='#f4efd7',cargo=null){
   const sprite=makeFrame(doc,id,face,pose,light,cargo);if(!sprite)return false;
   ctx.imageSmoothingEnabled=false;ctx.drawImage(sprite,Math.round(x-ANCHOR_X),Math.round(y-ANCHOR_Y));return true;
  }
 };
}
const TABS=[['game','ゲーム'],['characters','キャラクター'],['buildings','建物'],['info','各種情報']];
const BUILDINGS=[
 ['camp','野営地','集落'],['wall','木壁','建築'],['bed','寝床','家具'],['wall-plan','木壁・設計図','建築'],['bed-plan','寝床・設計図','家具'],['water','飲水地点','資源'],
 ['temple','古代神殿','遺跡'],['ruins','崩壊した回廊','遺跡'],['shrine','森の祠','遺跡'],['plaza','石像の広場','遺跡'],['statue','石像','遺跡'],['stone','石柱','遺跡'],['bridge','木製の橋','地物'],['crystalGarden','水晶の庭園','地物'],['waterfall','白霧の滝','地物']
];
const esc=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number.isFinite(n)?n.toLocaleString('ja-JP'):'—';
const pct=n=>Number.isFinite(n)?Math.round(n)+'%':'—';
const pos=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)?Math.floor(p.x)+', '+Math.floor(p.y):'—';
const labels={wood:'木材',stone:'石材',food:'食料',water:'飲水',off:'休業',build:'建築',camp:'野営地',gather:'採集',deliver:'運搬',eat:'食事',drink:'飲水',rest:'休息',buildDeliver:'資材運搬',buildWork:'施工'};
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
 '.dev-building-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(178px,1fr));gap:10px}.dev-building-card canvas{width:168px;height:156px;max-width:100%;object-fit:contain;background:#273c2e;border:1px solid #455e4b;border-radius:4px;image-rendering:pixelated;cursor:default;margin:0 auto 8px}.dev-building-card h3{font-size:14px}.dev-building-card p{font-size:11px;margin:3px 0}',
 '.dev-table-wrap{overflow:auto;border:1px solid var(--line);border-radius:5px}.dev-table-wrap table{width:100%;border-collapse:collapse;text-align:left;font-size:13px;white-space:nowrap}.dev-table-wrap th{background:#293d32;color:#d6e0cb;font-weight:600}.dev-table-wrap td,.dev-table-wrap th{padding:8px 10px;border-bottom:1px solid #354b40}.dev-table-wrap tr:last-child td{border-bottom:0}.dev-table-wrap tbody tr:nth-child(even){background:#1c2c26}',
 '.dev-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px}.dev-metric{background:var(--panel);border:1px solid var(--line);padding:12px;border-radius:5px}.dev-metric span{font-size:12px;color:var(--muted);display:block}.dev-metric strong{font-size:23px;color:#f1e4b9;font-weight:600;font-variant-numeric:tabular-nums}.dev-info-cols{display:grid;grid-template-columns:1fr 1fr;gap:16px}.dev-release-link{color:#d5bd84;text-decoration:underline}',
 '@media(max-width:900px){.dev-head-note{display:none}.dev-character-grid{grid-template-columns:1fr}#dev-panel{padding:14px}.dev-info-cols{grid-template-columns:1fr}.dev-tab{padding:8px 12px}}',
 '@media(max-width:600px){#dev-header{padding:5px 6px 0;gap:4px}.dev-brand{font-size:11px}#dev-tabs{flex:0 0 100%;gap:3px}.dev-tab{flex:1;padding:7px 4px;font-size:12px;text-align:center}.dev-title h1{font-size:20px}.dev-char-row{grid-template-columns: minmax(0,1fr)}.dev-sprite-field{gap:4px}.dev-frames{gap:5px}.dev-frames canvas{width:72px;height:84px}.dev-building-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.dev-info-cols{display:block}}'
].join('\n');
function createWorkspace(game,doc,win){
  if(!game?.developerInfo?.()||doc.getElementById('developer-tools'))return null;
  const art=createCharacterArt(doc);win.__devCharacterArt=art;
  let active='game',live=false,targetId='player',face='front',previewPose='idle',animTick=0,headerHeight=52;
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
  function frameCanvas(d,pose,large=false,anim=false){
    return '<canvas width="'+FW+'" height="'+FH+'" data-sprite="'+d.id+'" data-pose="'+pose+'" '+(large?'data-large ':'')+(anim?'data-anim ':'')+'aria-label="'+esc(d.name)+' '+esc(pose)+'"></canvas>';
  }
  function characterHTML(){
    return top('キャラクター','前の4案を撤回し、手でドットを指定して描き直した第3版。小さな人物の見た目を比較できます。能力・役割・セーブは変更しません。')+
    '<div class="dev-controls"><label>試着する人物 <select data-actor>'+actorOptions()+'</select></label><label>向き <select data-face>'+[['front','正面'],['right','右向き'],['left','左向き'],['back','背面']].map(([id,n])=>'<option value="'+id+'" '+(face===id?'selected':'')+'>'+n+'</option>').join('')+'</select></label><label>拡大プレビュー <select data-preview-pose>'+[['idle','待機'],['walk','歩行アニメーション'],['carry','運搬']].map(([id,n])=>'<option value="'+id+'" '+(previewPose===id?'selected':'')+'>'+n+'</option>').join('')+'</select></label><button data-action="reset-look">元の外見に戻す</button><button data-action="reset-all">全員を元に戻す</button></div>'+
    '<section class="dev-section"><h2>キャラクター新案 A–D（第3版）</h2><p class="dev-muted">48×56 pxの透明セル内に手描きドットを配置。実サイズは案ごとに異なります。4方向・6ポーズ・資源別運搬。</p><div class="dev-character-grid">'+DESIGNS.map(d=>
      '<article class="dev-card"><div class="dev-char-row"><div class="dev-sprite-field"><figure>'+frameCanvas(d,'idle',true,true)+'<figcaption>4×</figcaption></figure><figure>'+frameCanvas(d,'idle',false,true)+'<figcaption>1×</figcaption></figure></div><div><h3><span class="dev-chip">案 '+d.id+'</span>'+esc(d.name)+'</h3><p>'+esc(d.description)+'</p><p>'+esc(d.silhouette)+'</p><p>'+d.colors.map(c=>'<span class="dev-swatch" style="background:'+c+'"></span>').join('')+esc(d.tone)+'</p></div></div><div class="dev-frames">'+[['idle','待機'],['walk-a','歩行1'],['walk-b','歩行2'],['carry','運搬']].map(([p,n])=>'<figure>'+frameCanvas(d,p)+'<figcaption>'+n+'</figcaption></figure>').join('')+'</div><div class="dev-try"><button data-action="try-look" data-id="'+d.id+'">この案をゲームで試す</button><span class="dev-applied" data-applied="'+d.id+'"></span></div></article>'
    ).join('')+'</div></section><section class="dev-section"><h2>現在の人物・行動</h2><div data-character-live></div></section>';
  }
  function buildingHTML(){
    return top('建物','現行ゲームの描画関数をそのまま使用したグラフィック一覧。設計図・完成状態と現在の建築状況を確認できます。')+
      '<div class="dev-controls"><button data-action="refresh-buildings">グラフィックを再描画</button><span class="dev-muted">現在の時間帯パレットを使用 / カタログの画像は配置や資材を変更しません</span></div><section class="dev-section"><h2>グラフィック一覧</h2><div class="dev-building-grid">'+BUILDINGS.map(([id,n,k])=>'<article class="dev-card dev-building-card"><canvas width="168" height="156" data-building="'+id+'" aria-label="'+esc(n)+'"></canvas><h3>'+esc(n)+'</h3><p>'+esc(k)+'</p></article>').join('')+'</div></section><section class="dev-section"><h2>実際の建築区画・必要資材</h2><div data-building-live></div></section>';
  }
  function infoHTML(){
    return top('各種情報','シミュレーションの現在値を読み取り専用で確認できます。画面を切り替えてもゲームを再起動しません。')+
      '<section class="dev-section"><div data-info-metrics></div></section><div class="dev-info-cols"><section class="dev-section"><h2>資源・予約</h2><div data-info-stock></div></section><section class="dev-section"><h2>世界・表示</h2><div data-info-world></div></section></div><section class="dev-section"><h2>資源採集地点</h2><div data-info-sites></div></section><section class="dev-section"><h2>作業予約</h2><div data-info-reservations></div></section><section class="dev-section"><h2>ランドマーク</h2><div data-info-landmarks></div></section><section class="dev-section"><h2>開発版と公開版</h2><p class="dev-muted">このタブは開発専用です。<a class="dev-release-link" href="?release=1">タブなしの表示を開く</a>（表示確認用。実際の配布では専用ビルドを使用）。</p></section>';
  }
  function drawCharacters(){
    if(active!=='characters')return;
    for(const c of panel.querySelectorAll('canvas[data-sprite]')){
      const g=c.getContext('2d');g.clearRect(0,0,FW,FH);
      const p=c.hasAttribute('data-anim')?(previewPose==='walk'?(animTick%2===0?'walk-a':'walk-b'):previewPose):c.dataset.pose;
      art.draw(g,c.dataset.sprite,ANCHOR_X,ANCHOR_Y,face,p);
    }
  }
  function drawBuildings(){
    if(active!=='buildings')return;
    for(const c of panel.querySelectorAll('canvas[data-building]'))game.renderDeveloperBuilding(c.dataset.building,c);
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
        return tr([a.name,look?look+' '+designById[look].name:'現行',pos(a),a.action,p?pct(p.food):'—',p?pct(p.thirst):'—',p?pct(p.rest):'—',p?(labels[p.priority]||p.priority):'探索']);
      })));
      for(const e of panel.querySelectorAll('[data-applied]'))e.textContent=d.appearance[targetId]===e.dataset.applied?'この人物に適用中':'';
    }else if(active==='buildings'){
      update('[data-building-live]',table(['区画ID','種類','座標','状態','資材','施工'],d.plots.map(p=>tr([p.id,p.label||p.kind,pos(p),({empty:'未指定',planned:'設計図・施工中',built:'完成'})[p.status]||p.status,p.materials+'/'+p.cost,pct(p.progress/p.seconds*100)]))));
    }else{
      const metrics=[['シミュレーションTick',fmt(state.simTick)],['速度',state.simSpeed===0?'停止':state.simSpeed+'倍'],['住民',fmt(c.pawns.length)],['探索',pct(state.exploration)],['発見',state.discovered.length+'/'+state.reachable.length],['直近ゲーム画面FPS',Number.isFinite(state.fps)?Math.round(state.fps):'—']];
      update('[data-info-metrics]','<div class="dev-metrics">'+metrics.map(([k,v])=>'<div class="dev-metric"><span>'+esc(k)+'</span><strong>'+esc(v)+'</strong></div>').join('')+'</div>');
      update('[data-info-stock]',table(['資源','在庫','予約'],Object.entries(c.stock).map(([k,v])=>tr([labels[k]||k,fmt(v),k==='wood'?fmt(c.woodReserved):k==='food'?fmt(c.mealsReserved):k==='water'?fmt(c.drinksReserved):'—']))));
      const minute=Math.floor(state.dayClock*6)%1440,h=String(Math.floor(minute/60)).padStart(2,'0'),m=String(minute%60).padStart(2,'0');
      update('[data-info-world]',table(['項目','値'],[['場所',state.area],['ゲーム内時刻',h+':'+m],['時間モード',state.timeMode],['天候',state.weather],['マップ',game.map.width+' × '+game.map.height],['探索済みセル',fmt(d.exploredCount)+' / '+fmt(d.worldCells)],['オブジェクト総数',fmt(Object.values(d.objects).reduce((a,b)=>a+b,0))],['視点倍率',pct(state.camera.zoom*100)],['旅人座標',pos(state.player)],['カメラ座標',pos(state.camera)],['移動経路長',fmt(state.player.pathLength)],['選択対象',state.selected.join(', ')||'なし'],['音声',state.muted?'OFF':'ON']].map(tr)));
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
    if(b.dataset.action==='try-look'){game.setDeveloperAppearance(targetId,b.dataset.id);setTab('game');return;}
    if(b.dataset.action==='reset-look')game.setDeveloperAppearance(targetId,null);
    if(b.dataset.action==='reset-all')for(const a of game.developerInfo().actors)game.setDeveloperAppearance(a.id,null);
    if(b.dataset.action==='refresh-buildings')drawBuildings();
    refresh();
  });
  root.addEventListener('change',e=>{
    const el=e.target;
    if(el.hasAttribute('data-live-run')){live=el.checked;syncLayout();refresh();}
    else if(el.hasAttribute('data-actor')){if(game.developerInfo().actors.some(a=>a.id===el.value))targetId=el.value;refresh();}
    else if(el.hasAttribute('data-face')){face=el.value;drawCharacters();}
    else if(el.hasAttribute('data-preview-pose')){previewPose=el.value;drawCharacters();}
  });
  root.addEventListener('keydown',e=>{
    const b=e.target.closest?.('[data-tab]');if(!b||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();const i=TABS.findIndex(t=>t[0]===b.dataset.tab),n=e.key==='Home'?0:e.key==='End'?TABS.length-1:(i+(e.key==='ArrowRight'?1:-1)+TABS.length)%TABS.length;
    setTab(TABS[n][0]);root.querySelector('#dev-tab-'+TABS[n][0])?.focus();
  });
  win.addEventListener('resize',syncLayout);
  if(typeof win.ResizeObserver==='function')new win.ResizeObserver(syncLayout).observe(header);
  win.setInterval(()=>{if(active!=='game')refresh();},500);
  win.setInterval(()=>{if(active==='characters'&&previewPose==='walk'){animTick++;drawCharacters();}},180);
  setTab('game');
  return {setTab,refresh,drawCharacters,drawBuildings,get active(){return active;}};
}
const exported={createCharacterArt,createWorkspace,DESIGNS,TABS,BUILDINGS};
if(typeof module==='object'&&module.exports)module.exports=exported;
else if(global?.document&&!new URLSearchParams(global.location.search).has('release')){
  global.__devWorkspace=createWorkspace(global.__game,global.document,global);
}
})(typeof window==='undefined'?null:window);
