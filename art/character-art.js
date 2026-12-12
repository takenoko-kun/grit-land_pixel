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
const shapes={
 round:{
  hair:mask('.....ooooo..... ...oHHHHHHHo... ..oHjjHHHHHho.. .oHjjHHHHHHhho. oHHHHHHHHHHhhho oHHHHHHHHHHhhho oHHHhHHHHHHhhho oHHHhHHHHHHhhho oHHhhHHHHHHhhho .ohhHHHHHHhho. .ohhhHHHHhhho. ..ohhhhhhhho.. ...ohhhhhho... .....ooooo.....'),
  side:mask('....oooooo..... ..oHHHHHHHHo... .oHjjHHHHHHhho. oHjjHHHHHHHhhho oHHHHHHHHHHhhho oHHHHHHHHHHhhho oHHHhHHHHHHhhho oHHHhHHHHHHhhho oHHhhHHHHHHhhho .ohhhHHHHHhhho. ..ohhhHHHhhho.. ...ohhhhhhoo... ....ohhhhho.... .....ooooo.....'),
  skin:mask('..StttSS... .sStttSSSs. sSSSSSSSSSs sSSSSSSSSSs sSSSSSSSSSs .sSSSSSSSs. ..sSSSSSs.. ...sssss... ....ooo....'),
  profile:mask('..StttSS.. .sStttSSs. sSSSSSSSSs sSSSSSSSSs .sSSSSSSSt .sSSSSSSs. ..sSSSSs.. ...ssss... ....oo....')
 },
 neat:{
  hair:mask('....ooooooo.... ...oHHHHHHHho.. ..oHjjHHHHHhho. .oHHjHHHHHHhhho .oHHHHHHHHHhhho .oHHHHHHHHHhhho .oHHHHHHHHHhhho .oHHHHHHHHHhhho .ohhHHHHHHHhhho ..ohhHHHHhhho.. ..ohhhhhhhhho.. ...ohhhhhhho... ....ohhhhho.... .....ooooo.....'),
  side:mask('...oooooooo.... ..oHHHHHHHHo... .oHjjHHHHHHhho. .oHHjHHHHHHhhho .oHHHHHHHHHhhho .oHHHHHHHHHhhho .oHHHHHHHHHhhho .ohhHHHHHHHhhho .ohhHHHHHHHhhho ..ohhhHHHHhho.. ...ohhhhhhhho.. ...ohhhhhhho... ....ohhhhho.... .....ooooo.....'),
  skin:mask('..StttSSS.. .sStttSSSs. sSSSSSSSSSs sSSSSSSSSSs sSSSSSSSSSs .sSSSSSSSs. .sSSSSSSSs. ..sssssss.. ...ooooo...'),
  profile:mask('..StttSSS. .sStttSSSs sSSSSSSSSs sSSSSSSSSs .sSSSSSSSt .sSSSSSSs. ..sSSSSs.. ..sssss... ...ooo....')
 },
 bob:{
  hair:mask('....ooooooo.... ..oHHHHHHHHHHo.. .oHjjHHHHHHHHho. oHjjHHHHHHHHHhho oHHHHHHHHHHHHhho oHHHHHHHHHHHHhho oHHHHHHHHHHHHhho oHHhHHHHHHHHHhho oHHhHHHHHHHHHhho oHhhHHHHHHHHHhho oHhhHHHHHHHHHhho .ohhhHHHHHHHhho. .ohhhHHHHHHhhho. ..ooooooooooo..'),
  side:mask('....ooooooo.... ..oHHHHHHHHHHo.. .oHjjHHHHHHHHho. oHjjHHHHHHHHHhho oHHHHHHHHHHHHhho oHHHHHHHHHHHHhho oHHHHHHHHHHHHhho oHHhHHHHHHHHHhho oHHhHHHHHHHHHhho oHhhHHHHHHHHHhho oHhhHHHHHHHHHhho .ohhhHHHHHHHhho. .ohhhHHHHHHhhho. ..ooooooooooo..'),
  skin:mask('...SttSS... ..sSttSSSs. .sSSSSSSSs. .sSSSSSSSs. .sSSSSSSSs. ..sSSSSSs.. ...sSSSs... ....sss.... ....ooo....'),
  profile:mask('...SttSS.. ..sSttSSs. .sSSSSSSSs .sSSSSSSSs .sSSSSSSSt ..sSSSSSs. ...sSSSs.. ....sss... ....ooo...')
 },
 swept:{
  hair:mask('...ooo..ooo.... ..oHHHooHHHo... .oHjjHHHHHHHho. oHjjHHHHHHHHhho oHHjHHHHHHHHhho oHHHHHHHHHHHhho oHHHHHHHHHHHhho oHHhHHHHHHHHhho .ohhHHHHHHHhho. .ohhHHHHHHHhho. ..ohhhHHHHhho.. ...ohhhhhho... ....ohhhhho.... .....ooooo.....'),
  side:mask('...oooo........ ..oHHHooooo.... .oHjjHHHHHHo... oHjjHHHHHHHHho. oHHjHHHHHHHHhho oHHHHHHHHHHHhho oHHHHHHHHHHHhho oHHhHHHHHHHHhho .ohhHHHHHHHhho. .ohhHHHHHHHhho. ..ohhhHHHHhho.. ...ohhhhhho... ....ohhhhho.... .....ooooo.....'),
  skin:mask('....ttSS... ...SttSSSs. .sStSSSSSSs .sSSSSSSSSs .sSSSSSSSSs ..sSSSSSSs. ...sSSSSs.. ....ssss... ....ooo....'),
  profile:mask('...SttSS.. ..sSttSSs. .sSSSSSSSs .sSSSSSSSs .sSSSSSSSt ..sSSSSSs. ...sSSSs.. ....sss... ....ooo...')
 },
 curls:{
  hair:mask('....oo.ooo..... ..ooHHoHHHoo... .oHjHHHHHHHHo.. ooHjjHHjHHHHhoo oHjHHHHHHHHHHho oHHHHHhHHHHHHho oHHHhHHHHHHHHho oHHHHHHhHHHHHho oHHhhHHHHHHhhho .oHhHHhHHHHhho. .ohhHHHHHHhhho. ..ohhhhhhhhho.. ...ohhhhhho... .....ooooo.....'),
  side:mask('...ooo.ooo..... ..oHHHoHHHoo... .oHjHHHHHHHHo.. ooHjjHHjHHHHhoo oHjHHHHHHHHHHho oHHHHHhHHHHHHho oHHHhHHHHHHHHho oHHHHHHhHHHHHho oHHhhHHHHHHhhho .oHhHHhHHHHhho. .ohhHHHHHHhhho. ..ohhhhhhhhho.. ...ohhhhhho... .....ooooo.....'),
  skin:mask('..StttSS... .sStttSSSs. sSSSSSSSSSs sSSSSSSSSSs sSSSSSSSSSs .sSSSSSSSs. ..sSSSSSs.. ...sssss... ....ooo....'),
  profile:mask('..StttSS.. .sStttSSs. sSSSSSSSSs sSSSSSSSSs .sSSSSSSSt .sSSSSSSs. ..sSSSSs.. ...ssss... ....oo....')
 }
};
const featureSets=[
 {id:'F01',name:'ベーシック',description:'小さな点の目と自然な丸顔。',shape:'round',front:[[-2,8,'e'],[2,8,'e']],right:[[3,8,'e']]},
 {id:'F02',name:'にっこり',description:'頬の色と小さな口で優しい印象。',shape:'round',front:[[-3,8,'e'],[3,8,'e'],[-4,10,'r'],[4,10,'r'],[-1,10,'s'],[0,11,'e'],[1,10,'s']],right:[[4,8,'e'],[3,10,'r'],[4,11,'s']]},
 {id:'F03',name:'きりっとした目',description:'細い横長の目、整った短髪。',shape:'neat',front:[[-3,8,'e'],[-2,8,'e'],[2,8,'e'],[3,8,'e'],[0,11,'s']],right:[[3,8,'e'],[4,8,'e'],[4,11,'s']]},
 {id:'F04',name:'おだやかな大人',description:'短髪と眉、顎を少し引き締めた顔。',shape:'neat',front:[[-3,7,'h'],[-2,7,'h'],[2,7,'h'],[3,7,'h'],[-2,9,'e'],[2,9,'e'],[-2,11,'s'],[-1,11,'h'],[0,11,'s'],[1,11,'h'],[2,11,'s']],right:[[3,7,'h'],[4,7,'h'],[4,9,'e'],[3,11,'h']]},
 {id:'F05',name:'やわらかい目',description:'丸い髪の輪郭と縦長の小さな目。',shape:'bob',front:[[-2,7,'e'],[-2,8,'e'],[2,7,'e'],[2,8,'e']],right:[[4,7,'e'],[4,8,'e']]},
 {id:'F06',name:'眠たげ',description:'前髪と目の位置を低くして穏やかに。',shape:'bob',front:[[-3,9,'e'],[-2,9,'e'],[2,9,'e'],[3,9,'e'],[0,11,'s']],right:[[3,9,'e'],[4,9,'e'],[4,11,'s']]},
 {id:'F07',name:'明るい表情',description:'動きのある前髪と、縦に長い目。',shape:'swept',front:[[-2,7,'e'],[-2,8,'e'],[2,7,'e'],[2,8,'e'],[0,11,'e']],right:[[4,7,'e'],[4,8,'e'],[4,11,'e']]},
 {id:'F08',name:'すっきり顔',description:'横に流した髪と控えめな目・口。',shape:'swept',front:[[-2,9,'e'],[2,9,'e'],[0,11,'s']],right:[[4,9,'e'],[4,11,'s']]},
 {id:'F09',name:'元気な丸顔',description:'ふんわりした髪、少し離れた目と頬。',shape:'curls',front:[[-3,8,'e'],[3,8,'e'],[-4,10,'r'],[4,10,'r'],[0,10,'s']],right:[[4,8,'e'],[2,10,'r']]},
 {id:'F10',name:'ミニマル',description:'ふんわりした輪郭に目だけを描いた顔。',shape:'curls',front:[[-2,9,'e'],[2,9,'e']],right:[[4,9,'e']]}
];
// Centered 17x14 head pixels. Foreground face windows have separate front/profile shapes.
function buildHead(shape,view,features){
 const g=Array.from({length:14},()=>Array(17).fill('.'));
 function stamp(rows,cx,top){
  const width=Math.max(...rows.map(r=>r.length));
  rows.forEach((r,i)=>{const left=8+cx-Math.floor(width/2)+Math.floor((width-r.length)/2);
   for(let j=0;j<r.length;j++)if(r[j]!=='.'){
    if(top+i<0||top+i>=14||left+j<0||left+j>=17)throw Error('face mask exceeds 17x14');
    g[top+i][left+j]=r[j];
   }
  });
 }
 stamp(view==='right'?shape.side:shape.hair,0,0);
 if(view!=='back'){
  stamp(view==='right'?shape.profile:shape.skin,view==='right'?2:0,5);
  for(const [x,y,k] of features){
   const i=x+8;
   if(!'sStr'.includes(g[y]?.[i]||''))throw Error('face feature not on skin '+view+'/'+x+','+y+' '+g[y]?.[i]);
   g[y][i]=k;
  }
 }
 return g.map(row=>row.join(''));
}
const FACE_DESIGNS=Object.freeze(featureSets.map(f=>{
 const sh=shapes[f.shape];
 return Object.freeze({id:f.id,name:f.name,description:f.description,heads:{front:buildHead(sh,'front',f.front),right:buildHead(sh,'right',f.right),back:buildHead(sh,'back',[])}});
}));
// Appearance v1: deterministic from the existing persistent actor ID.
// Do not change the v1 mapping; no simulation RNG or save-schema change.
const HEIGHTS=Object.freeze({short:{label:'小柄',pixels:28},average:{label:'標準',pixels:32},tall:{label:'長身',pixels:36}});
const BUILDS=Object.freeze({slim:{label:'細身',width:9},regular:{label:'標準',width:12},broad:{label:'がっしり',width:16}});
const HAIR=Object.freeze({
 chestnut:{label:'栗色',h:'#4a382e',H:'#845434',j:'#bd8a56'},
 dark:{label:'黒褐色',h:'#303136',H:'#4c4544',j:'#77645a'},
 ash:{label:'灰褐色',h:'#494440',H:'#81796b',j:'#b5a890'},
 auburn:{label:'赤茶',h:'#53382e',H:'#a05d3e',j:'#ce9464'}
});
const initialAppearance=Object.freeze({
 player:{faceId:'F01',bodyId:'A',height:'average',build:'regular',hair:'chestnut'},
 'settler-1':{faceId:'F05',bodyId:'C',height:'tall',build:'slim',hair:'dark'},
 'settler-2':{faceId:'F04',bodyId:'B',height:'average',build:'broad',hair:'ash'},
 'settler-3':{faceId:'F09',bodyId:'D',height:'short',build:'regular',hair:'auburn'}
});
function identityHash(id){let h=2166136261;for(const ch of String(id))h=Math.imul(h^ch.codePointAt(0),16777619);return h>>>0;}
function appearanceFor(id){
 if(typeof id!=='string'||!id)return null;
 let p=Object.hasOwn(initialAppearance,id)?initialAppearance[id]:null;
 if(!p){
  const h=identityHash('grit-appearance-v1:'+id);
  p={faceId:FACE_DESIGNS[h%10].id,bodyId:'ABCD'[(h>>>8)%4],height:Object.keys(HEIGHTS)[(h>>>12)%3],build:Object.keys(BUILDS)[(h>>>17)%3],hair:Object.keys(HAIR)[(h>>>23)%4]};
 }
 return {...p,heightPx:HEIGHTS[p.height].pixels,bodyWidth:BUILDS[p.build].width,heightLabel:HEIGHTS[p.height].label,buildLabel:BUILDS[p.build].label,hairLabel:HAIR[p.hair].label};
}
const DIRECTIONS=Object.freeze(['front','front-right','right','back-right','back','back-left','left','front-left']);
const DIR_BY_WORLD=Object.freeze(['back-left','back','back-right','right','front-right','front','front-left','left']);
function directionFor(dir){return DIR_BY_WORLD[((Number.isInteger(dir)?dir:5)%8+8)%8];}
const WALK_FRAMES=8;
const ACTIONS=Object.freeze([
 {id:'chop',label:'木材採集',tool:'斧'},
 {id:'mine',label:'石材採集',tool:'つるはし'},
 {id:'forage',label:'食料採集',tool:'手・草実'},
 {id:'draw-water',label:'水採集',tool:'水容器'},
 {id:'hammer',label:'施工',tool:'ハンマー'},
 {id:'demolish',label:'解体',tool:'木槌'},
 {id:'sweep',label:'清掃',tool:'ほうき'},
 {id:'eat',label:'食事',tool:'食べ物'},
 {id:'drink',label:'飲水',tool:'コップ'},
 {id:'sleep',label:'寝床で睡眠',tool:'寝具'},
 {id:'rest',label:'地面で休息',tool:'なし'},
 {id:'sow',label:'種まき',tool:'種袋・手'},
 {id:'harvest',label:'小麦収穫',tool:'鎌・麦束'},
 {id:'mill',label:'製粉',tool:'石臼の取っ手'},
 {id:'bake',label:'製パン',tool:'木のパン窯用へら'}
]);
const ACTION_IDS=new Set(ACTIONS.map(a=>a.id));
function actionFor(job,siteKind){
 if(job?.phase!=='working')return null;
 if(job.type==='gather')return ({wood:'chop',stone:'mine',food:'forage',water:'draw-water'})[siteKind]||null;
 if(job.type==='construct')return Object.hasOwn(job,'cleanWork')?'sweep':'hammer';
 if(job.type==='produce')return siteKind==='mill'?'mill':siteKind==='oven'?'bake':null;
 return ({demolish:'demolish',clean:'sweep',eat:'eat',drink:'drink',rest:job.siteId?'sleep':'rest',sow:'sow',harvest:'harvest'})[job.type]||null;
}
function activityPose(actor,siteKind,now){
 if(actor?.walking)return animationPose(true,actor.step,!!actor.cargo);
 const action=actionFor(actor?.job,siteKind);
 if(!action)return animationPose(false,0,!!actor?.cargo);
 const f=action==='sleep'||action==='rest'?4:8;
 const clock=Number.isFinite(now)?Math.max(0,now):0;
 return action+'-'+Math.floor(clock*f)%8;
}
function isReclining(pose){return /^(sleep|rest)-[0-7]$/.test(pose);}

function animationPose(walking,phase,carrying=false){
 if(!walking)return carrying?'carry':'idle';
 const n=Number.isFinite(phase)?phase:0,tau=Math.PI*2;
 return (carrying?'carry-':'walk-')+Math.floor(((n%tau+tau)%tau)/tau*WALK_FRAMES);
}
function normalizePose(p){
 if(p==='walk-a')return 'walk-0';if(p==='walk-b')return 'walk-4';
 if(p==='carry-a')return 'carry-0';if(p==='carry-b')return 'carry-4';
 return typeof p==='string'&&(p==='idle'||p==='carry'||/^(walk|carry)-[0-7]$/.test(p)||ACTION_IDS.has(p.slice(0,-2))&&/-[0-7]$/.test(p))?p:'idle';
}
function fitRows(rows,width){
 const w=Math.max(...rows.map(r=>r.length));
 return rows.map(r=>{
  const left=Math.floor((w-r.length)/2),full='.'.repeat(left)+r+'.'.repeat(w-left-r.length);
  return Array.from({length:width},(_,x)=>full[Math.min(w-1,Math.floor((x+.5)*w/width))]).join('');
 });
}
// Three-quarter views: a distinct turned face window plus foreshortened torso.
// Forward diagonal retains both eyes (far eye may be partly covered by hair).
// Rear diagonal uses back hair and a small side ear, not a forward-facing face.
function diagonalHead(head,back){
 const src=fitRows(back?head.back:head.front,17);
 return src.map((row,y)=>{
  const out=Array(17).fill('.');
  for(let x=0;x<17;x++){
   const v=row[x];if(v==='.')continue;
   const skin='sStre'.includes(v);
   let nx=8+Math.round((x-8)*.86)+(skin&&!back?1:0);
   nx=Math.max(0,Math.min(16,nx));
   if(out[nx]==='e'&&v!=='e')continue;
   out[nx]=v;
  }
  if(back&&y>=7&&y<=9){const i=out.findLastIndex(v=>v!=='.');if(i>=2)out[i-1]=y===8?'S':'s';}
  return out.join('');
 });
}
const handTip=mask('.s. sSS .s.');
const shoeFront=mask('oKo ooo');
const shoeSide=mask('oKKo oooo');
// Shared item artwork, independent of quantities, quality and inventory rules.
// 16x16 transparent native cell. The small carry view samples the same mask.
const ITEM_SIZE=16;
function itemSpec(id,name,ink,rows){
 const palette=Object.freeze(Object.fromEntries(['o','s','m','h','a','b'].map((k,i)=>[k,ink[i]||ink[2]])));
 const mask=rows.trim().split(/\s+/);
 if(mask.length>16||mask.some(r=>r.length>16||/[^.osmhab]/.test(r))||ink.some(c=>!/^#[0-9a-f]{6}$/i.test(c)))throw Error('invalid item art '+id);
 return Object.freeze({id,name,palette,rows:Object.freeze(mask)});
}
const ITEM_ART=Object.freeze([
 itemSpec('wood','木材',['#473529','#80563b','#ae7f4d','#d7b37b','#b99060','#704a31'],`
 ...............
 ...............
 ...hhhhhhho....
 ..hmmmmmmmha...
 .osssssssomha..
 .ommmmmmmomaa..
 ..ossssssohao..
 ...oooooooao...
 .....hhhhhhho..
 ...hhmmmmmmhma.
 ..osssssssomaa.
 ..ommmmmmmomaa.
 ...ossssssohao.
 ....oooooooao..
 ...............
 `),
 itemSpec('stone','石材',['#394743','#677774','#96a39a','#c2ccba','#7f9087','#acb9ac'],`
 ...............
 ......ooo......
 ....oohhhoo....
 ...ohhhhmmao...
 ..ohhmmmaaaso..
 .ohhmmmmaaasso.
 .ommmmaaasssso.
 ..omaaassssso..
 ...ooooooosso..
 .......oooo....
 .......ohhho...
 .....ohhmmaao..
 .....ommaassso.
 ......ooooooo..
 ...............
 `),
 itemSpec('food','食料',['#543e2d','#92643d','#c6975b','#edc990','#b56a54','#819955'],`
 ...............
 ......b.b......
 ....bhhhha.....
 ...ohhhhhhao...
 ..ohmhhmhaaoo..
 ..ohmmmhmaaao..
 .ooohhhhooaaoo.
 .ohhhhhhhhhhao.
 .ommmmmmmmmmao.
 .osmsmsmsmsmso.
 ..ommmmmmmmmo..
 ..osmsmsmsmso..
 ...ossssssso...
 ....ooooooo....
 ...............
 `),
 itemSpec('water','飲水',['#30454a','#477685','#73a9b6','#b7dada','#bc9962','#706044'],`
 ...............
 ......oooo.....
 .....oaaaao....
 .....oabbbo....
 .....ohhmmo....
 ....ohhhmmso...
 ...ohhhmmmmsso.
 ..ohhmmmmmmmsso
 ..ohmmmmmmmmsso
 ..ohmmmmmmmmsso
 ..ommmmmmmssso.
 ...ommmmmssso..
 ....ossssso....
 .....ooooo.....
 ...............
 `),
 itemSpec('grain','小麦',['#634a2d','#a77d39','#cfaa52','#eed28a','#765338','#d5bf81'],`
 ....h...h...h..
 ...hmh.hmh.hmh.
 ...mhm.mhm.mhm.
 ....hm..hm..hm.
 ...hmh.hmh.hmh.
 ....m...m...m..
 ....m...m...m..
 .....m..m..m...
 .....m..m..m...
 .....aaaaaa....
 .....ohhhho....
 ......mmm......
 ......sms......
 .....s.m.s.....
 ...............
 `),
 itemSpec('flour','小麦粉',['#675c48','#a79a7b','#d5c5a1','#f1e5c8','#926d43','#b8ac8f'],`
 ...............
 .....ohhho.....
 .....ohhmo.....
 ......oao......
 ....ooaaaoo....
 ...ohhhhhmmo...
 ..ohhhmmmmmsso.
 .ohhhmmmmmmssso
 .ohhmmmmmmmssso
 .ohhmmmmmmmssso
 .ohmmmmmmmmssso
 ..ommmmmmmssso.
 ...osssssssso..
 ....oooooooo...
 ...............
 `)
]);
const itemById=new Map(ITEM_ART.map(s=>[s.id,s]));
function itemPixels(spec,w=ITEM_SIZE,h=ITEM_SIZE){
 if(!spec||!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>16||h>16)return null;
 const full=Array(256).fill(null),mw=Math.max(...spec.rows.map(r=>r.length)),left=Math.floor((16-mw)/2),top=16-spec.rows.length;
 for(let y=0;y<spec.rows.length;y++){const row=spec.rows[y];for(let x=0;x<row.length;x++)if(row[x]!=='.')full[(top+y)*16+left+x]=spec.palette[row[x]];}
 if(w===16&&h===16)return full;
 return Array.from({length:w*h},(_,i)=>full[Math.floor((Math.floor(i/w)+.5)*16/h)*16+Math.floor((i%w+.5)*16/w)]);
}
function paintItem(g,spec,x=0,y=0,light='#f4efd7'){
 const px=itemPixels(spec);if(!px)return false;const tone=toneOf(light),colors=new Map();
 for(let j=0;j<16;j++)for(let i=0;i<16;){const col=px[j*16+i];if(!col){i++;continue;}let e=i+1;while(e<16&&px[j*16+e]===col)e++;
  if(!colors.has(col))colors.set(col,tint(col,tone));g.fillStyle=colors.get(col);g.fillRect(Math.round(x)+i,Math.round(y)+j,e-i,1);i=e;
 }return true;
}
function createItemArt(doc){
 const cache=new Map(),limit=96;
 return {has:id=>itemById.has(id),limit,get size(){return cache.size;},
  frame(id,light='#f4efd7'){const spec=itemById.get(id);if(!spec)return null;const key=id+'|'+toneOf(light).join(',');if(cache.has(key))return cache.get(key);
   const c=doc.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d');g.imageSmoothingEnabled=false;paintItem(g,spec,0,0,light);
   if(cache.size>=limit)cache.delete(cache.keys().next().value);cache.set(key,c);return c;},
  draw(g,id,x,y,light='#f4efd7'){const c=this.frame(id,light);if(!c)return false;g.imageSmoothingEnabled=false;g.drawImage(c,Math.round(x),Math.round(y));return true;}
 };
}
function toneOf(light){
 if(!/^#[0-9a-f]{6}$/i.test(light||''))return [1,1,1];
 return [1,3,5].map((i,k)=>Math.round(Math.max(.55,Math.min(1.05,parseInt(light.slice(i,i+2),16)/[244,239,215][k]))*16)/16);
}
function tint(c,t){return '#'+[1,3,5].map((i,k)=>Math.round(Math.min(255,parseInt(c.slice(i,i+2),16)*t[k])).toString(16).padStart(2,'0')).join('');}
function makeFrame(doc,cache,faceById,id,face='front',pose='idle',light='#f4efd7',cargo=null,bodyId='A',profile=null,layer=null,layerId=''){
 const faceDesign=Object.hasOwn(faceById,id)?faceById[id]:null;
 if(!Object.hasOwn(designById,id)&&!faceDesign)return null;
 const requested=id;if(faceDesign)id=Object.hasOwn(designById,bodyId)?bodyId:'A';
 if(!DIRECTIONS.includes(face))face='front';
 pose=normalizePose(pose);
 const side=face==='right'||face==='left',diagonal=face.includes('-'),back=face.startsWith('back'),mirror=face.endsWith('left'),view=side?'right':back?'back':'front';
 const moving=/^(walk|carry)-[0-7]$/.test(pose),action=ACTION_IDS.has(pose.slice(0,-2))?pose.slice(0,-2):null,phase=moving||action?Number(pose.at(-1)):0,step=moving?Math.cos(phase*Math.PI/4):0,carrying=pose.startsWith('carry'),kind=['wood','stone','food','water','grain','flour'].includes(cargo)?cargo:'wood';
 const height=Object.hasOwn(HEIGHTS,profile?.height)?profile.height:null,build=Object.hasOwn(BUILDS,profile?.build)?profile.build:null,hair=Object.hasOwn(HAIR,profile?.hair)?profile.hair:null;
 const t=toneOf(light),baseKey=[requested,id,face,pose,height,build,hair,t.join(','),carrying?kind:''].join('|'),key=layer?baseKey+'|layer:'+layerId:baseKey;
 if(cache.has(key))return cache.get(key);
 const d=designById[id],p={...palettes[id],a:'#303b32',q:'#232d29',T:'#b4bdb5',U:'#e0dfc4',V:'#7b8682',W:'#b99a5d',X:'#d9be80',Y:'#527e8d',Z:'#a8d2d3',J:'#b9824c',E:'#e1b974',G:'#7d9b60'},headPalette={...(faceDesign?palettes.A:p),...(hair?HAIR[hair]:{})};
 if(carrying){
  if(kind==='stone')Object.assign(p,{m:'#687778',M:'#a4b2a9',N:'#c9d1c4'});
  if(kind==='food')Object.assign(p,{m:'#587144',M:'#95aa5c',N:'#d9c67c'});
  if(kind==='water')Object.assign(p,{m:'#3d6a79',M:'#75a9b7',N:'#b0d7d6'});
  if(kind==='grain')Object.assign(p,{m:'#956b36',M:'#cfa254',N:'#efd28a'});
  if(kind==='flour')Object.assign(p,{m:'#938972',M:'#d5c6a5',N:'#f0e5c6'});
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
 let body=bodies[id][view],head=faceDesign?faceDesign.heads[view]:heads[id][view];
 if(diagonal){
  const set=faceDesign?faceDesign.heads:heads[id];
  head=diagonalHead(set,back);
  body=fitRows(body,Math.max(8,Math.max(...body.map(r=>r.length))-1));
 }
 if(build)body=fitRows(body,BUILDS[build].width-(side?2:diagonal?1:0));
 const width=build?BUILDS[build].width:Math.max(...body.map(r=>r.length));
 // Height changes leg length, not head size or pixel scaling. Keep at least five leg pixels.
 let leg=height?HEIGHTS[height].pixels-body.length-head.length+3:d.leg;
 if(leg<5&&height){const n=5-leg;body=body.filter((_,i)=>i<body.length-2-n||i>=body.length-2);leg=5;}
 const bend=['forage','draw-water','sow','harvest'].includes(action)?2:action==='sweep'?1:0;
 const bob=moving?([0,0,-1,-1,0,0,-1,-1][phase]):action&&!isReclining(pose)?bend+(action==='hammer'||action==='chop'||action==='mine'||action==='demolish'?[0,0,0,1,2,1,0,0][phase]:0):0;
 const bottom=-leg+bob,bodyY=bottom-body.length,headY=bodyY-head.length+3;
 // Optional rear art layer, before the original limbs and torso.
 if(layer?.behind)layer.behind({bodyY,bottom,bodyWidth:Math.max(...body.map(r=>r.length)),side,back,diagonal,phase,moving,reclining:isReclining(pose),paint:(x,y,color)=>dot(x,y,'o',{o:color})});
 const lift=moving?[0,1,2,1,0,1,2,1][phase]:0;
 const spread=build?Math.max(2,Math.round(width/4)):3;
 const stride=moving?Math.round(step*(side?5:diagonal?4:1)):0;
 const feet=side||diagonal?
  [{x:-2-stride,lift:phase<4?lift:0},{x:2+stride,lift:phase>=4?lift:0}]:
  [{x:-spread-Math.round(step),lift:phase<4?lift:0},{x:spread+Math.round(step),lift:phase>=4?lift:0}];
 // Far leg first; one foot remains planted for all eight frames.
 for(const [i,f] of feet.entries()){
  const sign=i===0?-1:1,hipX=(side?sign:sign*Math.max(2,Math.round(width/5))),ankleY=-2-f.lift;
  const kneeY=Math.round((bottom+ankleY)/2),kneeX=Math.round((hipX+f.x)/2)+(f.lift?(side||diagonal?1:sign):0);
  stick(hipX,bottom-1,kneeX,kneeY,i===0?'q':'a',d.shin);
  stick(kneeX,kneeY,f.x,ankleY,i===0?'q':'a',d.shin);
  stamp(side||diagonal?shoeSide:shoeFront,f.x+(side||diagonal?1:0),-2-f.lift,i===0);
 }
 const armY=bodyY+Math.min(4,body.length-2),reachY=bottom-1,armSpread=build?Math.round(width/2)+3:id==='D'?9:8;
 const arms=[{x:-armSpread,y:reachY+(moving?Math.round(Math.sin(phase*Math.PI/4)*2):0)},{x:armSpread,y:reachY-(moving?Math.round(Math.sin(phase*Math.PI/4)*2):0)}];
 if(side||diagonal){arms[0].x=-4+Math.round(step*4);arms[1].x=5-Math.round(step*4);}
 const loadX=side?7:diagonal?4:0,loadY=bodyY+Math.min(4,body.length-2);
 function stampCargo(x,y){const w=back?10:side?11:13,h=back?7:9,px=itemPixels(itemById.get(kind),w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const col=px[j*w+i];if(col)dot(x-Math.floor(w/2)+i,y+j,'o',{o:col});}}
 if(carrying){arms[0]={x:loadX-5,y:loadY+5};arms[1]={x:loadX+5,y:loadY+5};}
 // Work gestures use independently articulated one-pixel arms.
 // The tool handle starts at the moving hand; the object never becomes inventory.
 const striking=['chop','mine','hammer','demolish'].includes(action);
 const near=side?5:diagonal?7:Math.round(width/2)+1;
 const swingX=[2,3,5,6,7,6,4,2][phase],swingY=[-6,-9,-11,-5,5,7,3,-2][phase];
 if(striking){
  arms[1]={x:Math.min(15,near+swingX-2),y:armY+swingY};
  arms[0]={x:Math.max(-8,arms[1].x-4),y:arms[1].y+3};
 }else if(action==='sweep'){
  arms[1]={x:near+[0,1,3,4,3,1,-1,-2][phase],y:bottom-3+[0,0,1,1,2,1,0,-1][phase]};
  arms[0]={x:arms[1].x-4,y:arms[1].y-4};
 }else if(action==='forage'||action==='draw-water'){
  arms[1]={x:near+[0,2,3,3,2,1,0,-1][phase],y:Math.min(-5,bottom+[-1,0,1,2,1,-1,-3,-2][phase])};
  arms[0]={x:arms[1].x-5,y:arms[1].y-1};
 }else if(action==='sow'){
  arms[0]={x:near-5,y:bottom-4};
  arms[1]={x:near+[0,2,4,5,4,2,0,-1][phase],y:bottom-3+[0,1,2,3,3,1,-1,-2][phase]};
 }else if(action==='harvest'){
  arms[0]={x:near-3,y:bottom-4-[0,0,1,2,3,3,2,1][phase]};
  arms[1]={x:near+[-1,1,4,6,4,1,-1,-2][phase],y:bottom-3+[-2,-1,0,1,2,1,0,-1][phase]};
 }else if(action==='mill'){
  // Hands circle a mill crank; no extra equipment is stored on the pawn.
  arms[1]={x:near+[1,3,4,3,1,-1,-2,-1][phase],y:armY+6+[0,-2,-3,-2,0,2,3,2][phase]};
  arms[0]={x:arms[1].x-4,y:arms[1].y+2};
 }else if(action==='bake'){
  arms[1]={x:near+[0,2,4,6,5,3,1,-1][phase],y:armY+6+[0,0,-1,-2,-2,0,1,1][phase]};
  arms[0]={x:arms[1].x-5,y:arms[1].y+1};
 }else if(action==='eat'||action==='drink'){
  const rise=[0,3,6,8,8,6,3,1][phase];
  arms[1]={x:side?7:back?near:4+(phase===0?2:0),y:armY+5-rise};
 }
 function toolDot(x,y,k){if(x>=-23&&x<=23&&y>=-54&&y<=-1)dot(x,y,k);}
 function toolLine(x0,y0,x1,y1,k){ // integer raster, clipped to the sprite bounds
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(x1-x0),Math.abs(y1-y0))));
  for(let i=0;i<=n;i++)toolDot(Math.round(x0+(x1-x0)*i/n),Math.round(y0+(y1-y0)*i/n),k);
 }
 function drawTool(){
  const hand=arms[1],x=hand.x,y=hand.y;
  if(striking){
   const ax=[-3,-1,3,6,6,5,2,-2][phase],ay=[-7,-9,-8,-4,2,5,5,0][phase];
   const tx=Math.min(19,x+ax),ty=Math.min(-4,y+ay);
   toolLine(x,y,tx,ty,'b');toolLine(x,y-1,tx,ty-1,'B');
   const n=Math.hypot(ax,ay)||1,ux=ax/n,uy=ay/n,vx=-uy,vy=ux;
   const pt=(u,v,k)=>toolDot(Math.round(tx+u*ux+v*vx),Math.round(ty+u*uy+v*vy),k);
   if(action==='mine'){for(let i=-3;i<=3;i++){pt(-Math.abs(i)*.5,i,'T');if(Math.abs(i)<2)pt(1,i,'V');}pt(-2,3,'U');}
   else if(action==='chop'){for(let i=-2;i<=2;i++){pt(0,i,'V');pt(1,i,'T');if(i>=-1)pt(2,i,'U');}}
   else{for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++)pt(j,i,action==='demolish'?(j===1?'B':'b'):(j===1?'T':'V'));pt(0,-2,action==='demolish'?'W':'U');}
  }else if(action==='sweep'){
   const tx=Math.min(20,x+[-5,-3,0,4,6,3,0,-4][phase]),ty=-3;
   toolLine(x,y,tx,ty,'B');toolLine(x,y-1,tx,ty-1,'b');
   for(let i=-2;i<=2;i++){toolDot(tx+i,-3,'W');toolDot(tx+i,-2,'X');}
  }else if(action==='eat'){
   for(let j=-1;j<=1;j++)for(let i=0;i<=3;i++)toolDot(x+i,y+j-1,j===-1?'E':'J');
   toolDot(x+3,y-1,'E');
  }else if(action==='drink'||action==='draw-water'){
   const w=action==='drink'?3:4,hh=action==='drink'?4:5;
   for(let j=0;j<hh;j++)for(let i=0;i<w;i++)toolDot(x+i,y+j-2,j===0?'Z':i===0?'V':'Y');
   toolDot(x+w,y-1,'T');toolDot(x+w,y+1,'T');
  }else if(action==='sow'){
   // A small seed pouch in the far hand; individual seeds fall from the near hand.
   const a=arms[0];for(let j=0;j<4;j++)for(let i=-1;i<=2;i++)toolDot(a.x+i,a.y+j-1,j===0?'X':i===-1?'b':'J');
   if(phase>=2&&phase<=5){toolDot(x+2,y+1,'E');toolDot(x+3,y+3,'E');toolDot(x+1,y+5,'W');}
  }else if(action==='harvest'){
   const tx=Math.min(18,x+3),ty=Math.max(-53,y-3);
   toolLine(x,y,tx,ty,'B');
   for(const [dx,dy,k] of [[0,-1,'T'],[1,-2,'T'],[2,-2,'U'],[3,-1,'U'],[3,0,'V'],[2,1,'V'],[1,1,'T']])toolDot(tx+dx,ty+dy,k);
   if(phase>=4){const a=arms[0];for(let j=0;j<3;j++){toolLine(a.x+j-1,a.y+2,a.x+j-2,a.y-5,'W');toolDot(a.x+j-2,a.y-6,'X');}toolDot(a.x,a.y-1,'b');}
  }else if(action==='mill'){
   toolLine(x-2,y+1,x+3,y-1,'B');toolLine(x+3,y-1,x+3,y-4,'b');
   toolDot(x+3,y-4,'W');toolDot(x+4,y-4,'W');
   if(phase===2||phase===5){toolDot(x+5,y-2,'U');toolDot(x+7,y,'U');}
  }else if(action==='bake'){
   // Wooden peel, with a flattened dough shape during insertion/removal.
   const tx=Math.min(18,x+5),ty=y-1;
   toolLine(x-4,y+1,tx,ty,'b');toolLine(x-3,y,tx,ty-1,'B');
   for(let j=-1;j<=1;j++)for(let i=0;i<4;i++)toolDot(tx+i,ty+j,j===-1?'W':'J');
   if(phase<4){toolDot(tx+1,ty-1,'U');toolDot(tx+2,ty-1,'U');}
  }else if(action==='forage'&&phase>=3){
   toolDot(x+2,y-2,'G');toolDot(x+1,y-3,'G');toolDot(x+3,y-3,'G');toolDot(x+2,y-4,'r');
  }
 }

 const arm=(i,tip=true)=>{
  const sign=i===0?-1:1,f=arms[i],sx=side?(i===0?-2:3):sign*Math.max(3,Math.round(width/2)-1);
  const elbowX=Math.round((sx+f.x)/2)+(side?0:sign),elbowY=Math.round((armY+f.y)/2);
  stick(sx,armY,elbowX,elbowY,i===0?'q':'a',d.arm);
  stick(elbowX,elbowY,f.x,f.y,i===0?'q':'a',d.arm);
  if(tip)stamp(handTip,f.x,f.y-1,i===0);
 };
 // Far arm underneath clothing. Front and back both keep their arm tips visible.
 arm(0,!carrying);
 if(carrying&&back)stampCargo(loadX+4,loadY);
 // Optional renderer-only decoration is applied at the same depth as the body.
 // The regular game never supplies a layer resolver. The original mask and limbs
 // stay untouched, and the near arm, carried item and tools are still drawn over it.
 if(layer?.bodyColor){
  const w=Math.max(...body.map(row=>row.length));
  for(let i=0;i<body.length;i++){
   const row=body[i],left=-Math.floor(w/2)+Math.floor((w-row.length)/2);
   for(let j=0;j<row.length;j++){
    const k=row[j];if(k==='.')continue;
    const color=layer.bodyColor(k,i,j,row.length,body.length,{side,back,diagonal,view,bodyId:id});
    dot(left+j,bodyY+i,k,color?{[k]:color}:null);
   }
  }
 }else stamp(body,0,bodyY);
 if(!carrying)arm(1);
 else{
  arm(1,false);
  if(!back){stampCargo(loadX,loadY);stamp(handTip,arms[0].x,arms[0].y-1);stamp(handTip,arms[1].x,arms[1].y-1);}
  else{stamp(handTip,arms[0].x,arms[0].y-1);stamp(handTip,arms[1].x,arms[1].y-1);}
 }
 const headX=side?2:diagonal?1:0;
 stamp(head,headX,headY,false,headPalette);
 // Head decoration shares the original pose, mirror, lighting and reclining transform.
 if(layer?.head){
  // Protect the actual face mask, even where individual hairlines differ.
  const protectedFace=new Set(),w=Math.max(...head.map(r=>r.length));
  for(let i=0;i<head.length;i++){const row=head[i],left=headX-Math.floor(w/2)+Math.floor((w-row.length)/2);
   for(let j=0;j<row.length;j++)if('sStre'.includes(row[j]))protectedFace.add((left+j)+','+(headY+i));
  }
  layer.head({headX,headY,side,back,diagonal,view,paint:(x,y,color)=>{if(!protectedFace.has(Math.round(x)+','+Math.round(y)))dot(x,y,'o',{o:color});}});
 }
 // Colored seams, clasps and a single hair accessory distinguish each silhouette.
 if(!faceDesign&&id==='D'&&!back){const x=side?-3:-5,y=headY+4;dot(x,y,'L');dot(x-1,y+1,'L');dot(x+1,y+1,'L');dot(x,y+2,'L');dot(x,y+1,'g');}
 if(!faceDesign&&id==='B')dot(side?3:0,headY+6,'g');
 if(!layer?.bodyColor&&id==='A'&&!back)dot(side?4:2,bodyY+4,'g');
 if(!layer?.bodyColor&&id==='C'&&!back){dot(side?5:3,bodyY+2,'g');dot(side?5:3,bodyY+3,'g');}
 if(action&&!isReclining(pose))drawTool();
 if(isReclining(pose)){
  // Reproject the approved head/body pixels onto an isometric reclining axis.
  // The center, rather than the standing foot, is the resting anchor.
  const src=px.slice();px.fill(null);
  const minY=headY,mid=minY/2,breath=phase===2||phase===3||phase===6||phase===7?1:0;
  for(let yy=0;yy<FH;yy++)for(let xx=0;xx<FW;xx++){
   const ink=src[yy*FW+xx];if(!ink)continue;
   const rx=xx-ANCHOR_X,ry=yy-ANCHOR_Y;
   const u=(ry-mid)*.59,v=rx*.72;
   const x=Math.round(u-v)+ANCHOR_X,y=Math.round((u+v)*.5-10-(ry>headY+head.length?breath:0))+ANCHOR_Y;
   if(x>=0&&x<FW&&y>=0&&y<FH)px[y*FW+x]=ink;
  }
  // Sleep has a blanket over the body, retaining the original visible face.
  if(action==='sleep'){
   for(let u=-3;u<=9;u++)for(let v=-4;v<=4;v++){
    const xx=Math.round(u-v)+ANCHOR_X,yy=Math.round((u+v)*.5-11-breath)+ANCHOR_Y;
    if(xx>=0&&xx<FW&&yy>=0&&yy<FH)px[yy*FW+xx]=p[v===-4?'C':v===4?'v':u===-3?'C':'c'];
   }
  }
 }
 const c=doc.createElement('canvas');c.width=FW;c.height=FH;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
 const colors=new Map();
 for(let y=0;y<FH;y++)for(let x=0;x<FW;){const col=px[y*FW+x];if(!col){x++;continue;}let end=x+1;while(end<FW&&px[y*FW+end]===col)end++;
  if(!colors.has(col))colors.set(col,tint(col,t));g.fillStyle=colors.get(col);g.fillRect(x,y,end-x,1);x=end;
 }
 if(cache.size>=1024)cache.delete(cache.keys().next().value);cache.set(key,c);return c;
}
function createCharacterArt(doc,faceDesigns=FACE_DESIGNS,resolveLayer=null){
 const cache=new Map(),portraitCache=new Map(),faceById=Object.create(null);
 for(const f of faceDesigns){
  if(!/^F\d\d$/.test(f.id)||Object.hasOwn(faceById,f.id))throw Error('invalid face design '+f.id);
  for(const v of ['front','right','back'])if(!Array.isArray(f.heads?.[v])||f.heads[v].length!==14||f.heads[v].some(r=>typeof r!=='string'||r.length>17||/[^.ohHjsStre]/.test(r)))throw Error('invalid head mask '+f.id+'/'+v);
  faceById[f.id]=f;
 }
 const getDesign=id=>Object.hasOwn(faceById,id)?faceById[id]:Object.hasOwn(designById,id)?designById[id]:null;
 // Layers are optional display input supplied by an independent renderer instance.
 // Unknown keys are rejected. No prototype assets or equipment rules live here.
 const frame=(id,face='front',pose='idle',light='#f4efd7',cargo=null,bodyId='A',profile=null,layerId=null)=>{
  const layer=layerId===null?null:resolveLayer?.(layerId);
  if(layerId!==null&&!layer)return null;
  return makeFrame(doc,cache,faceById,id,face,pose,light,cargo,bodyId,profile,layer,layerId);
 };
 // Stable UI portrait, using the very same approved head mask and hair palette.
 // Native head pixels (no scene illumination, limb pose or simulation state).
 function portrait(id,profile=null){
  const d=getDesign(id);if(!d)return null;
  const approved=Object.hasOwn(faceById,id),hair=Object.hasOwn(HAIR,profile?.hair)?profile.hair:null,key=id+'|'+(hair||'');
  if(portraitCache.has(key))return portraitCache.get(key);
  const rows=approved?d.heads.front:heads[id].front;
  const ink={...(approved?palettes.A:palettes[id]),...(hair?HAIR[hair]:{})};
  const c=doc.createElement('canvas');c.width=17;c.height=14;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
  const width=Math.max(...rows.map(r=>r.length)),top=Math.floor((14-rows.length)/2);
  for(let y=0;y<rows.length;y++){const row=rows[y],left=Math.floor((17-width)/2)+Math.floor((width-row.length)/2);
   for(let x=0;x<row.length;x++){const k=row[x];if(k!=='.'){g.fillStyle=ink[k];g.fillRect(left+x,top+y,1,1);}}
  }
  if(portraitCache.size>=64)portraitCache.delete(portraitCache.keys().next().value);
  portraitCache.set(key,c);return c;
 }
 return {designs:faceDesigns.length?faceDesigns:DESIGNS,bodyDesigns:DESIGNS,width:FW,height:FH,anchor:{x:ANCHOR_X,y:ANCHOR_Y},
  getDesign,has:id=>!!getDesign(id),appearanceFor,directions:DIRECTIONS,walkFrames:WALK_FRAMES,actions:ACTIONS,
  bounds(id,bodyId='A',profile=null,pose='idle'){
   const d=getDesign(id);if(!d)return null;
   const b=Object.hasOwn(faceById,id)?(Object.hasOwn(designById,bodyId)?designById[bodyId]:designById.A):d;
   if(isReclining(pose))return {halfWidth:20,height:22,bottom:1};
   return {halfWidth:Math.max(b.halfWidth+3,profile?.bodyWidth?Math.ceil(profile.bodyWidth/2)+5:10,ACTION_IDS.has(pose.slice(0,-2))?22:0),height:(HEIGHTS[profile?.height]?.pixels??b.bodyHeight)+(ACTION_IDS.has(pose.slice(0,-2))?12:5),bottom:5};
  },
  frame,portrait,
  draw(ctx,id,x,y,face='front',pose='idle',light='#f4efd7',cargo=null,bodyId='A',profile=null,layerId=null){
   const sprite=frame(id,face,pose,light,cargo,bodyId,profile,layerId);if(!sprite)return false;
   ctx.imageSmoothingEnabled=false;ctx.drawImage(sprite,Math.round(x-ANCHOR_X),Math.round(y-ANCHOR_Y));return true;
  }
 };
}
const exported={ITEM_SIZE,ITEM_ART,itemSpec,itemPixels,paintItem,createItemArt,createCharacterArt,DESIGNS,FACE_DESIGNS,HEIGHTS,BUILDS,HAIR,DIRECTIONS,WALK_FRAMES,appearanceFor,directionFor,animationPose,ACTIONS,actionFor,activityPose,isReclining};
if(global?.document)global.GritCharacterArt=exported;
else if(typeof module==='object'&&module.exports)module.exports=exported;
})(typeof window==='undefined'?null:window);
