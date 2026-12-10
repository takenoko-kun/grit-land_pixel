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
function animationPose(walking,phase,carrying=false){
 if(!walking)return carrying?'carry':'idle';
 const n=Number.isFinite(phase)?phase:0,tau=Math.PI*2;
 return (carrying?'carry-':'walk-')+Math.floor(((n%tau+tau)%tau)/tau*WALK_FRAMES);
}
function normalizePose(p){
 if(p==='walk-a')return 'walk-0';if(p==='walk-b')return 'walk-4';
 if(p==='carry-a')return 'carry-0';if(p==='carry-b')return 'carry-4';
 return p==='idle'||p==='carry'||/^(walk|carry)-[0-7]$/.test(p)?p:'idle';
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
const cargoFront=mask('....ooooo.... ..oMMMMMMMo.. .oMNNNNNNMMo. oMMMMMMMMMMMo oMbMbMbMbMbMo oMMMMMMMMMMMo oMbMbMbMbMbMo .oMMMMMMMMMo. ..ooooooooo..');
const cargoSide=mask('...ooooo..... .oMMMMMMo.... oMNNNNMMMo... oMMMMMMMbo... oMbMbMMMbo... oMMMMMMMbo... oMbMbMMMbo... .oMMMMMbo.... ..oooooo.....');
const cargoBack=mask('..oooooo.. .oMNNMMMo. oMMMMMMMo oMbMbMbMo oMMMMMMMo .ooooooo.');
function toneOf(light){
 if(!/^#[0-9a-f]{6}$/i.test(light||''))return [1,1,1];
 return [1,3,5].map((i,k)=>Math.round(Math.max(.55,Math.min(1.05,parseInt(light.slice(i,i+2),16)/[244,239,215][k]))*16)/16);
}
function tint(c,t){return '#'+[1,3,5].map((i,k)=>Math.round(Math.min(255,parseInt(c.slice(i,i+2),16)*t[k])).toString(16).padStart(2,'0')).join('');}
function makeFrame(doc,cache,faceById,id,face='front',pose='idle',light='#f4efd7',cargo=null,bodyId='A',profile=null){
 const faceDesign=Object.hasOwn(faceById,id)?faceById[id]:null;
 if(!Object.hasOwn(designById,id)&&!faceDesign)return null;
 const requested=id;if(faceDesign)id=Object.hasOwn(designById,bodyId)?bodyId:'A';
 if(!DIRECTIONS.includes(face))face='front';
 pose=normalizePose(pose);
 const side=face==='right'||face==='left',diagonal=face.includes('-'),back=face.startsWith('back'),mirror=face.endsWith('left'),view=side?'right':back?'back':'front';
 const moving=pose.includes('-'),phase=moving?Number(pose.at(-1)):0,step=moving?Math.cos(phase*Math.PI/4):0,carrying=pose.startsWith('carry'),kind=['wood','stone','food','water'].includes(cargo)?cargo:'wood';
 const height=Object.hasOwn(HEIGHTS,profile?.height)?profile.height:null,build=Object.hasOwn(BUILDS,profile?.build)?profile.build:null,hair=Object.hasOwn(HAIR,profile?.hair)?profile.hair:null;
 const t=toneOf(light),key=[requested,id,face,pose,height,build,hair,t.join(','),carrying?kind:''].join('|');
 if(cache.has(key))return cache.get(key);
 const d=designById[id],p={...palettes[id],a:'#303b32',q:'#232d29'},headPalette={...(faceDesign?palettes.A:p),...(hair?HAIR[hair]:{})};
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
 const bob=moving?([0,0,-1,-1,0,0,-1,-1][phase]):0;
 const bottom=-leg+bob,bodyY=bottom-body.length,headY=bodyY-head.length+3;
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
 if(carrying){arms[0]={x:loadX-5,y:loadY+5};arms[1]={x:loadX+5,y:loadY+5};}
 const arm=(i,tip=true)=>{
  const sign=i===0?-1:1,f=arms[i],sx=side?(i===0?-2:3):sign*Math.max(3,Math.round(width/2)-1);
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
 stamp(head,side?2:diagonal?1:0,headY,false,headPalette);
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
 if(cache.size>=1024)cache.delete(cache.keys().next().value);cache.set(key,c);return c;
}
function createCharacterArt(doc,faceDesigns=FACE_DESIGNS){
 const cache=new Map(),faceById=Object.create(null);
 for(const f of faceDesigns){
  if(!/^F\d\d$/.test(f.id)||Object.hasOwn(faceById,f.id))throw Error('invalid face design '+f.id);
  for(const v of ['front','right','back'])if(!Array.isArray(f.heads?.[v])||f.heads[v].length!==14||f.heads[v].some(r=>typeof r!=='string'||r.length>17||/[^.ohHjsStre]/.test(r)))throw Error('invalid head mask '+f.id+'/'+v);
  faceById[f.id]=f;
 }
 const getDesign=id=>Object.hasOwn(faceById,id)?faceById[id]:Object.hasOwn(designById,id)?designById[id]:null;
 const frame=(id,face='front',pose='idle',light='#f4efd7',cargo=null,bodyId='A',profile=null)=>makeFrame(doc,cache,faceById,id,face,pose,light,cargo,bodyId,profile);
 return {designs:faceDesigns.length?faceDesigns:DESIGNS,bodyDesigns:DESIGNS,width:FW,height:FH,anchor:{x:ANCHOR_X,y:ANCHOR_Y},
  getDesign,has:id=>!!getDesign(id),appearanceFor,directions:DIRECTIONS,walkFrames:WALK_FRAMES,
  bounds(id,bodyId='A',profile=null){
   const d=getDesign(id);if(!d)return null;
   const b=Object.hasOwn(faceById,id)?(Object.hasOwn(designById,bodyId)?designById[bodyId]:designById.A):d;
   return {halfWidth:Math.max(b.halfWidth+3,profile?.bodyWidth?Math.ceil(profile.bodyWidth/2)+5:10),height:(HEIGHTS[profile?.height]?.pixels??b.bodyHeight)+5};
  },
  frame,
  draw(ctx,id,x,y,face='front',pose='idle',light='#f4efd7',cargo=null,bodyId='A',profile=null){
   const sprite=frame(id,face,pose,light,cargo,bodyId,profile);if(!sprite)return false;
   ctx.imageSmoothingEnabled=false;ctx.drawImage(sprite,Math.round(x-ANCHOR_X),Math.round(y-ANCHOR_Y));return true;
  }
 };
}
const exported={createCharacterArt,DESIGNS,FACE_DESIGNS,HEIGHTS,BUILDS,HAIR,DIRECTIONS,WALK_FRAMES,appearanceFor,directionFor,animationPose};
if(global?.document)global.GritCharacterArt=exported;
else if(typeof module==='object'&&module.exports)module.exports=exported;
})(typeof window==='undefined'?null:window);
