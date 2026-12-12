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
// Share the ID lookup, not the returned object. Preview callers can edit
// their copy without affecting the live roster or later requests.
const profileCache=new Map();
const buildKeys=Object.keys(BUILDS),heightKeys=Object.keys(HEIGHTS),hairKeys=Object.keys(HAIR);
function appearanceFor(id){
 if(typeof id!=='string'||!id)return null;
 const cached=profileCache.get(id);if(cached)return {...cached};
 let p=Object.hasOwn(initialAppearance,id)?initialAppearance[id]:null;
 if(!p){
  const h=identityHash('grit-appearance-v1:'+id);
  p={faceId:FACE_DESIGNS[h%10].id,bodyId:'ABCD'[(h>>>8)%4],height:heightKeys[(h>>>12)%3],build:buildKeys[(h>>>17)%3],hair:hairKeys[(h>>>23)%4]};
 }
 const profile={...p,heightPx:HEIGHTS[p.height].pixels,bodyWidth:BUILDS[p.build].width,heightLabel:HEIGHTS[p.height].label,buildLabel:BUILDS[p.build].label,hairLabel:HAIR[p.hair].label};
 if(profileCache.size>=128)profileCache.delete(profileCache.keys().next().value);
 profileCache.set(id,profile);
 return {...profile};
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
 return typeof p==='string'&&(p==='idle'||p==='carry'||/^(bow|club)-(\d|1[0-5])$/.test(p)||/^(walk|carry)-[0-7]$/.test(p)||ACTION_IDS.has(p.slice(0,-2))&&/-[0-7]$/.test(p))?p:'idle';
}
// Projection and tailoring are invariant over the entire animation cycle.
// Cache the pixel masks by source object, including custom face galleries.
const fittedRows=new WeakMap(),turnedHeads=new WeakMap();
function fitRows(rows,width){
 let variants=fittedRows.get(rows);
 if(!variants)fittedRows.set(rows,variants=[]);
 if(variants[width])return variants[width];
 const w=Math.max(...rows.map(r=>r.length));
 return variants[width]=rows.map(r=>{
  const left=Math.floor((w-r.length)/2),full='.'.repeat(left)+r+'.'.repeat(w-left-r.length);
  return Array.from({length:width},(_,x)=>full[Math.min(w-1,Math.floor((x+.5)*w/width))]).join('');
 });
}
// Three-quarter views: a distinct turned face window plus foreshortened torso.
// Forward diagonal retains both eyes (far eye may be partly covered by hair).
// Rear diagonal uses back hair and a small side ear, not a forward-facing face.
function diagonalHead(head,back){
 const rows=back?head.back:head.front;
 let variants=turnedHeads.get(rows);
 if(!variants)turnedHeads.set(rows,variants=[]);
 const i=back?1:0;
 if(variants[i])return variants[i];
 return variants[i]=fitRows(rows,17).map((row,y)=>{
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
// Harvested wheat is a tied sheaf, not a wooden crate.
const grainFront=mask('..N..N..N.. .NM.NM.NM.. .MNNMNNMN.. ..M.N.M.N.. ..MMMMMM... ..oBBBBBo.. ...MMMMM... ...mbmbm... ....mmm....');
const grainSide=mask('...N.N.N... ..NMNMNM... ..MNMNMN... ...MMMN.... ...oBBBo... ...MMMM.... ....mmm....');
const grainBack=mask('..N.N.N.. .NMNMNM.. .MMMMMM.. ..oBBBo.. ..MMMM... ...mmm...');
// Tied cloth sack with a folded lip. Distinct silhouette from grain and crates.
const flourFront=mask('...oNNo... ...oBBo... ..oNNNMo.. .oNNMMMMo. .oNNMMMMo. oNNMMmMMMo oNMMMMMMmo .oMMMMMmo. ..oooooo..');
const flourSide=mask('..oNNo.. ..oBBo.. .oNNMMo. .oNMMMo. oNNMMmMo oNMMMMmo .oMMMmo. ..oooo..');
const flourBack=mask('..oNNo.. ..oBBo.. .oNMMMo. oNMMMMMo oMMMMMmo .oMMMmo. ..oooo..');
// The eight outfits describe artwork only. They never change a resident's items or stats.
// Each ramp goes from occlusion to midtone, sunlit fold, trim and its shadow.
const wardrobeRamps={
 traveler:['#792f3c','#b3483c','#ec7960','#ffda85','#ab693c'],
 field:   ['#305745','#638c50','#9fc365','#f9dc8a','#a66a3a'],
 artisan: ['#364653','#577789','#92b9bb','#e49b59','#89442d'],
 shepherd:['#24534c','#397e6c','#78b48b','#f6dfb0','#bf8661'],
 scholar: ['#3f3a65','#695692','#a886c2','#ffda8a','#bd8553'],
 winter:  ['#2e4262','#4f779b','#819fba','#fff0d0','#ae9d8d'],
 guard:   ['#344356','#6b8796','#b4cfcc','#ffe6a3','#b18451'],
 medic:   ['#28605a','#3f9281','#87c0a4','#f9f0cb','#aeac8d']
};
const WARDROBE=Object.freeze([
 ['traveler','旅人','山吹の留め具','緋色の外套'],
 ['field','畑仕事','麦わら帽','若草の仕事着'],
 ['artisan','職人','巻き布','革の前掛け'],
 ['shepherd','羊飼い','羽根飾りの帽子','羊毛の肩掛け'],
 ['scholar','学者','ベレー帽','金糸の長衣'],
 ['winter','冬支度','毛皮の帽子','毛皮の外套'],
 ['guard','衛兵','飾り兜','鉄の胸当て'],
 ['medic','治療師','薬草の頭巾','白麻の前掛け']
].map(([id,label,hat,garment])=>Object.freeze({id,label,hat,garment,armor:id==='guard'})));
// Hat crowns fit over every individual hair mask. The lowest row of the front
// brim sits above the eyebrows, leaving each hand-drawn expression intact.
const hats={
 field:mask(`
 ........ooooooo........
 ......odnnnnnnndo......
 .....odnngnngnnndo.....
 .....ondnndnndnddo.....
 ....obbbBbbbBbbbbbo....
 ..odnnnnnngggnnnnnddo..
 ongnngnndnnnnndnndnnddo
 oddddddddndnddddddddddo
 ..ooooooooooooooooooo..`),
 artisan:mask(`
 ..oo.............
 .oCco.ooooooo....
 .oCCoocCCCCccoo..
 ..ocCccCccccccvo.
 .oCCcccccvcvcvvo.
 .oCcCccccvcccvvo.
 .ocvvcvvvccvcvvo.
 ..ooovvvvvvvvoo..
 ....ooooooooo....`),
 shepherd:mask(`
 .oooo.....ooo.....
 oInnnoo.ooCCcoo...
 .ognnnooCCccCcvo..
 ..odnngocccccccco.
 ...odonoccccvvccvo
 ..occgnoocvvvccvvo
 .occvggdddddnddddo
 oCCCCcccvccccvvvvvo
 .ooccccvvvvvvvvvvo.
 ...ooooooooooooo...`),
 scholar:mask(`
 ........oooo.....
 ......ooccoooo...
 ...oooCCCCcccvoo.
 .ooCCCccCcccccvoo
 oCCccCccccccvcvvo
 oCccccccvccvvvvo.
 .occvcvvvvvvvvo..
 ..odnnndddddddo..
 ...ovvvvvvvvvo...`),
 winter:mask(`
 .......oooo.......
 .....ooCCCCoo.....
 ...oocCCCcccco....
 ..occCcccccvcvo...
 .occccvcvvvccccoo.
 .odnnIdnnIdnnnddo.
 odInnInnnnnnInnddo
 onndnnndnndnnddddo
 .oddddddddddddddo.
 ..oooooooooooooo..`),
 guard:mask(`
 ...oooooo........
 ..oRrRRrwoooo....
 .orwwoococcooo...
 .owooCCcncCcvoo..
 ...oCICcncccccvo.
 ..oCICccncccvvvo.
 .oCcccvvdcvcvvvvo
 .ondnnnnnndnddddo
 .ovvvvvooovvvvcvo
 .oooooo...ooooooo`),
 medic:mask(`
 ...ooo..ooooo....
 ..oIIoooIInnnoo..
 .oInnIIInnnnnndo.
 .onndnnnnndnnndo.
 .ondnndnnnndnnddo
 .oCCcdddddddddddo
 .occooonnnnnnnoo.
 .oCo...ooooooo...`)
};
const roll=mask('ooooooooo onnbnnbdo oddbddbbo ooooooooo');
const apronKnot=mask('d..d .nn. .dd.');
const beltBag=mask('.oooo. ogBBbo obbndo obbbbo .oooo.');
const shieldMark=mask('.Rr. RwRr .rr. .w..');
const embroidery=mask('..n.. .nvn. nvgvn .ndn. ..d..');
const strawKnot=mask('R..R .ww. wr.r');
const coifKnot=mask('nn..nn .nddn. .dnnd. d...nd');
const ragKnot=mask('c..c .Cv. v.C. .v..');
const travelPin=mask(`.gd.. gInd. .dgg. ..b..`);
const fieldFlower=mask(`.I. IRn .n.`);
const clasp=mask(`.d. gIn .d.`);
const apron=mask(`.dnnnd. .dbbbd. .dndnd. ddndndd dbbbbBd dBdddbd dbbbbbd .ooooo.`);
const herb=mask(`C... c.cC .Gg. .cg. ..d.`);
const book=mask(`oooooo onnnno obRRwo obRngo obRRwo oooo.o`);
const pack=mask(`.ooooo. oBgggBo oBBBbbo obbbbbo oBbgBbo obBdbbo .ooooo.`);
const coat=mask(`..oCccco.. .oCcccvvo. oCCccccvvo oCcccvcvvo occvcvcvvo ocvcvcvvvo ovvcvcvvvo ocCvvCvvvo vccvcvcvvv`);
const fleece=mask(`..nInnd.. .nInnnnnd dnndnndnd .ddvvdvd.`);
const plate=mask(`.ovccvo. oCICccvo oCCccvvo ovCCcvvo ocvccvvo occvvcco .odnddo. ..oooo..`);
const shoulder=mask(`.ooo. oICco oCcvo ovdvo .ooo.`);
function toneOf(light){
 if(!/^#[0-9a-f]{6}$/i.test(light||''))return [1,1,1];
 return [1,3,5].map((i,k)=>Math.round(Math.max(.55,Math.min(1.05,parseInt(light.slice(i,i+2),16)/[244,239,215][k]))*16)/16);
}
function tint(c,t){return '#'+[1,3,5].map((i,k)=>Math.round(Math.min(255,parseInt(c.slice(i,i+2),16)*t[k])).toString(16).padStart(2,'0')).join('');}
// Light keys recur across residents. Quantize and tint each palette once.
const lights=new Map();
// One 48x56 upload, rather than a canvas command per colour run. putImageData
// copies synchronously, so the next frame can safely reuse the same scratch.
let pixels,packed;
const rgbaBytes=new Uint8Array(4),rgbaWord=new Uint32Array(rgbaBytes.buffer);
function lightPalette(light){
 const prev=lights.get(light);if(prev)return prev;
 const tone=toneOf(light),entry={tone,key:tone.join(','),colors:new Map()};
 if(lights.size>=64)lights.delete(lights.keys().next().value);
 lights.set(light,entry);return entry;
}
function makeFrame(doc,cache,faceById,px,id,face='front',pose='idle',light='#f4efd7',cargo=null,bodyId='A',profile=null,outfit=null,emotion=''){
 const faceDesign=Object.hasOwn(faceById,id)?faceById[id]:null;
 if(!Object.hasOwn(designById,id)&&!faceDesign)return null;
 const requested=id;if(faceDesign)id=Object.hasOwn(designById,bodyId)?bodyId:'A';
 if(!DIRECTIONS.includes(face))face='front';
 pose=normalizePose(pose);
 const carrying=pose.startsWith('carry'),kind=carrying&&['wood','stone','food','water','grain','flour'].includes(cargo)?cargo:'wood';
 const height=Object.hasOwn(HEIGHTS,profile?.height)?profile.height:null,build=Object.hasOwn(BUILDS,profile?.build)?profile.build:null,hair=Object.hasOwn(HAIR,profile?.hair)?profile.hair:null;
 if(typeof outfit!=='string'||!Object.hasOwn(wardrobeRamps,outfit)||isReclining(pose))outfit=null;
 const lightInfo=lightPalette(light);
 const feeling=emotion.slice(0,-2),beatLife=Number(emotion.at(-1))||0;
 const liftLife=[0,1,2,3,3,2,1,0][beatLife]||0;
 // Keep one copy of identical expressions. Walking phases already live in pose.
 const expression=feeling==='happy'||feeling==='hurt'||feeling==='blink'?feeling:
  feeling==='hungry'||feeling==='tired'?feeling+liftLife:emotion;
 const key=requested+'|'+id+'|'+face+'|'+pose+'|'+height+'|'+build+'|'+hair+'|'+lightInfo.key+'|'+(carrying?kind:'')+'|'+outfit+'|'+expression;
 const existing=cache.get(key);if(existing)return existing;
 const side=face==='right'||face==='left',diagonal=face.includes('-'),back=face.startsWith('back'),mirror=face.endsWith('left'),view=side?'right':back?'back':'front';
 const moving=/^(walk|carry)-[0-7]$/.test(pose),action=ACTION_IDS.has(pose.slice(0,-2))?pose.slice(0,-2):null,phase=moving||action?Number(pose.at(-1)):0,step=moving?Math.cos(phase*Math.PI/4):0;
 const d=designById[id],p={...palettes[id],a:'#303b32',q:'#232d29',T:'#b4bdb5',U:'#e0dfc4',V:'#7b8682',W:'#b99a5d',X:'#d9be80',Y:'#527e8d',Z:'#a8d2d3',J:'#b9824c',E:'#e1b974',G:'#7d9b60'},headPalette={...(faceDesign?palettes.A:p),...(hair?HAIR[hair]:{})};
 if(outfit){
  const [v,c,C,n,d]=wardrobeRamps[outfit];
  Object.assign(p,{v,c,C,n,d,I:'#fff5d4',R:'#d35741',w:'#873442',r:'#ab4139'});
 }
 if(carrying){
  if(kind==='stone')Object.assign(p,{m:'#687778',M:'#a4b2a9',N:'#c9d1c4'});
  if(kind==='food')Object.assign(p,{m:'#587144',M:'#95aa5c',N:'#d9c67c'});
  if(kind==='water')Object.assign(p,{m:'#3d6a79',M:'#75a9b7',N:'#b0d7d6'});
  if(kind==='grain')Object.assign(p,{m:'#956b36',M:'#cfa254',N:'#efd28a'});
  if(kind==='flour')Object.assign(p,{m:'#938972',M:'#d5c6a5',N:'#f0e5c6'});
 }
 px.fill(null);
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
 const bow=pose.startsWith('bow-'),combat=bow||pose.startsWith('club-');
 const beat=combat?Number(pose.split('-')[1]):0;
 const pull=combat?[0,.2,.4,.6,.8,.9,1,1,.5,0,0,0,0,0,0,0][beat]:0;
 const follow=combat?[0,0,0,0,0,0,0,0,.5,1,1,.9,.7,.45,.2,0][beat]:0;
 const bob=feeling==='tired'?1+Math.floor(liftLife/2):feeling==='happy'&&moving?-(phase%4===2?2:0):feeling==='hurt'&&moving?(phase>3?1:0):combat?Math.round(follow*(bow?-1:2)-pull):moving?([0,0,-1,-1,0,0,-1,-1][phase]):action&&!isReclining(pose)?bend+(action==='hammer'||action==='chop'||action==='mine'||action==='demolish'?[0,0,0,1,2,1,0,0][phase]:0):0;
 const bottom=-leg+bob,bodyY=bottom-body.length,headY=bodyY-head.length+3;
 const lift=moving?[0,1,2,1,0,1,2,1][phase]:0;
 const spread=build?Math.max(2,Math.round(width/4)):3;
 const stride=combat?Math.round(follow*3+pull):moving?Math.round(step*(side?5:diagonal?4:1)):0;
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
 if(feeling==='hurt'&&moving){feet[0].lift=0;feet[0].x=Math.round(feet[0].x*.55);}
 const loadX=side?7:diagonal?4:0,loadY=bodyY+Math.min(4,body.length-2);
 if(carrying){arms[0]={x:loadX-5,y:loadY+5};arms[1]={x:loadX+5,y:loadY+5};}
 // Work gestures use independently articulated one-pixel arms.
 // The tool handle starts at the moving hand; the object never becomes inventory.
 const striking=['chop','mine','hammer','demolish'].includes(action);
 const near=side?5:diagonal?7:Math.round(width/2)+1;
 const swingX=[2,3,5,6,7,6,4,2][phase],swingY=[-6,-9,-11,-5,5,7,3,-2][phase];
 if(pose==='idle'&&feeling==='wipe')arms[1]={x:5-liftLife*2,y:headY+7-liftLife};
 if(pose==='idle'&&feeling==='talk')arms[1]={x:armSpread+liftLife,y:armY+3-3*liftLife};
 if(pose==='idle'&&feeling==='tired')arms[1]={x:side?5:1,y:headY+13-liftLife};
 if(pose==='idle'&&feeling==='hungry'){
  arms[0]={x:-2,y:bottom-2};arms[1]={x:1+liftLife,y:bottom-3};
 }
 if(combat){
  const depth=side?0:back?-1:1;
  const x=near+Math.round((side?6:3)*(pull+follow)),y=armY+Math.round(depth*follow*3);
  if(bow){
   arms[1]={x,y:y-Math.round(3*pull+2*follow)};
   arms[0]={x:x-2-Math.round(7*pull+4*follow),y:arms[1].y+1};
  }else{
   arms[1]={x,y:y+Math.round(3*follow-9*pull)};
   arms[0]={x:-near+Math.round(4*pull-2*follow),y:armY+Math.round(4*pull-3*follow)};
  }
 }else if(striking){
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
  if(bow){
   for(const z of [-1,1]){
    toolLine(x+2,y,x+1,y+z*4,'J');toolLine(x+1,y+z*4,x-2,y+z*8,'E');
    toolLine(x-2,y+z*8,arms[0].x,y,'U');
   }
   if(beat<9){
    const tail=arms[0].x+Math.max(0,beat-8)*4;
    toolLine(tail,y,tail+10,y,'W');toolDot(tail+10,y,'U');
   }
  }else if(combat){
   const angle=-1.05-1.1*pull+1.45*follow;
   for(let j=0;j<10;j++){
    const u=x+Math.round(j*Math.cos(angle)),v=y+Math.round(j*Math.sin(angle));
    const w=j<5?0:j<8?1:2;
    toolLine(u-w,v,u+w,v,'J');toolDot(u-w,v,'E');toolDot(u+w+1,v,'q');
   }
   if(beat>=8&&beat<=11)for(let j=0;j<6;j++)toolDot(x+8+Math.round(Math.sin(j*.6)*2),y+j-6,'U');
  }else if(striking){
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
 // All clothing uses the same integer shoulder, hip and head joints as the
 // existing motion. Only the hem trails behind when a long coat moves.
 const offset=side?2:diagonal?1:0;
 const half=Math.floor((width-offset)/2),seam=bodyY+3,tail=moving?[0,-1,-1,-1,0,1,1,1][phase]:0;
 function mantle(){
  if(!['traveler','scholar','winter','shepherd'].includes(outfit))return;
  const fur=outfit==='winter',length=Math.min(-3,bottom+(outfit==='shepherd'?-2:2));
  for(let y=bodyY+2;y<=length;y++){
   const u=(y-bodyY-2)/(length-bodyY-2),wave=Math.round(u*(side||diagonal?-2+tail:tail));
   const radius=Math.max(3,half+Math.round(u*(side?1:2)));
   // Face-on, the front panels part at the belt to show the tunic below.
   for(let x=-radius;x<=radius;x++){
    if(!back&&!side&&y>bottom-1&&Math.abs(x)<u*half*.7)continue;
    if(side&&x>1&&y>armY)continue;
    // Vary the trim by one pixel where the cloth folds back.
    const edge=Math.abs(x)===radius;
    const fold=(x+radius)%4;
    const hem=length-(Math.abs(x)>radius-2?2:Math.abs(x)>radius-4?1:0)-(fold===0?1:0);
    if(y>hem)continue;
    const ink=edge||y===hem?'o':y===hem-1?(fur||fold===2?'n':'d'):
      (x>radius-3||fold===0?'v':x<0&&fold===1?'C':'c');
    dot(x+wave,y,ink);
   }
  }
 }
 function garment(){
  const h=body.length-3,front=!side&&!back;
  // A different half-width for each build keeps belts and sleeves on the
  // existing body outline while the trim remains exactly one pixel wide.
  const belt=Math.min(bottom-2,seam+Math.round(h*.58));
  if(back&&['traveler','scholar','winter','shepherd'].includes(outfit)){
   const span=Math.max(7,half*2-1);
   stamp(fitRows(coat,span).slice(0,Math.min(h+1,coat.length)),0,seam-1);
  }else{
   for(let x=1-half;x<half;x++){
    dot(x,belt,'b');
    if(x%3===0)dot(x,belt+1,'k');
   }
   dot(offset,belt,'g');dot(offset+1,belt,'d');
  }
  if(outfit==='traveler'){
   if(back){
    stamp(pack,-offset,seam);
    // A rolled sleeping mat rides above the pack.
    stamp(roll,-offset,seam-2);
   }else{
    for(let i=0;i<=belt-seam;i++){
     const x=Math.round((1-2*i/Math.max(1,belt-seam))*(half-2))+offset;
     dot(x,seam+i,'b');dot(x+1,seam+i,'B');
    }
    stamp(clasp,offset+1,seam);
    if(side)stamp(pack,-half,seam);
   }
  }else if(outfit==='field'||outfit==='artisan'||outfit==='medic'){
   const apronWidth=Math.max(5,half*2-(side?3:1));
   if(back){
    for(let i=0;i<=belt-seam;i++){
     const a=Math.round((1-2*i/Math.max(1,belt-seam))*(half-2));
     dot(a,seam+i,'d');dot(-a,seam+i,'d');
    }
    stamp(apronKnot,-offset,belt);
   }else{
    const bib=fitRows(apron,apronWidth).slice();
    if(outfit!=='artisan'){
     for(let i=0;i<bib.length-1;i++)bib[i]=bib[i].replaceAll('b','n').replaceAll('B','I');
    }
    stamp(bib,Math.min(offset,half-2),seam);
    if(outfit==='medic')stamp(herb,offset+1,seam+1);
    else if(outfit==='field'){dot(offset,seam+2,'G');dot(offset-1,seam+1,'c');}
    else{dot(offset-1,seam+3,'T');dot(offset,seam+3,'U');}
   }
   if(outfit!=='field')stamp(beltBag,side?-half:1-half,belt-1);
  }else if(outfit==='guard'){
   stamp(fitRows(plate,Math.max(6,half*2-1)),0,seam-1);
   stamp(shoulder,side?-1:1-half,seam-1);
   if(!side)stamp(shoulder,half-1,seam-1);
   if(back)stamp(shieldMark,-offset,seam);
   else stamp(clasp,offset,seam);
  }else if(outfit==='scholar'){
   if(front){
    for(let i=0;i<Math.min(5,h);i++){
     dot(offset-1-Math.floor(i/3),seam+i,'d');dot(offset+1+Math.floor(i/3),seam+i,'n');
    }
    stamp(clasp,offset,seam);
   }
   if(back)stamp(embroidery,-offset,seam+1);
   else stamp(book,side?-half+1:1-half,belt-2);
  }else{
   stamp(fitRows(fleece,Math.max(9,half*2+1)),0,seam-1);
   if(outfit==='winter'){
    // The red wool scarf hangs free behind the forward shoulder.
    const x=side?-half:1-half;
    for(let i=0;i<Math.min(7,h);i++){
     const drift=Math.round(i/6*tail);
     dot(x+drift,seam+i,'r');dot(x+drift+1,seam+i,'R');
    }
   }
   if(!back)stamp(clasp,offset+1,seam+1);
  }
 }
 function headwear(){
  const crown=hats[outfit];
  if(!crown){
   if(!back)stamp(travelPin,offset-5,headY+3);
   return;
  }
  const brim=headY+5;
  stamp(crown,offset,brim+1-crown.length);
  if(outfit==='field'){
   if(side||diagonal){
    for(let i=0;i<3;i++){dot(offset+10+i,brim-2,'d');dot(offset+10+i,brim-1,'o');}
   }
   if(back)stamp(strawKnot,-offset,brim-2);
   else stamp(fieldFlower,offset-(side?3:6),brim-4);
  }else if(outfit==='guard'){
   // Keep the turned cheek and both eyes exposed in the diagonal views.
   for(const x of side?[1]:diagonal?[-5,7]:[-6,6]){
    for(let i=0;i<5;i++){
     dot(x-1,brim+i,'v');dot(x,brim+i,i===2?'n':'c');dot(x+1,brim+i,'o');
    }
    dot(x,brim+5,'o');
   }
   if(!back)stamp(clasp,offset+(side?5:diagonal?3:0),brim-3);
  }else if(outfit==='scholar'){
   if(!back)stamp(clasp,offset+(side?0:-4),brim-3);
   else dot(-offset,brim-1,'g');
  }else if(outfit==='medic'){
   if(back)stamp(coifKnot,-offset,brim-2);
   else stamp(herb,offset-5,brim-4);
  }else if(outfit==='shepherd'){
   stamp(clasp,offset-(side?2:5),brim-4);
  }else if(outfit==='winter'){
   for(const x of side?[-1]:[-7,7]){
    for(let i=0;i<4;i++){
     dot(x-1,brim+i,'v');dot(x,brim+i,i===3?'d':'c');dot(x+1,brim+i,'o');
    }
    dot(x,brim+4,'o');
   }
  }else if(outfit==='artisan'&&back)stamp(ragKnot,-offset,brim-1);
 }
 if(outfit)mantle();
 // Far arm underneath clothing. Front and back both keep their arm tips visible.
 arm(0,!carrying);
 if(carrying&&back)stamp(kind==='grain'?grainBack:kind==='flour'?flourBack:cargoBack,loadX+4,loadY);
 stamp(body,0,bodyY);
 if(outfit)garment();
 if(!carrying)arm(1);
 else{
  arm(1,false);
  if(!back){stamp(kind==='grain'?(side?grainSide:grainFront):kind==='flour'?(side?flourSide:flourFront):(side?cargoSide:cargoFront),loadX,loadY);stamp(handTip,arms[0].x,arms[0].y-1);stamp(handTip,arms[1].x,arms[1].y-1);}
  else{stamp(handTip,arms[0].x,arms[0].y-1);stamp(handTip,arms[1].x,arms[1].y-1);}
 }
 stamp(head,side?2:diagonal?1:0,headY,false,headPalette);
 // Colored seams, clasps and a single hair accessory distinguish each silhouette.
 if(!faceDesign&&id==='D'&&!back){const x=side?-3:-5,y=headY+4;dot(x,y,'L');dot(x-1,y+1,'L');dot(x+1,y+1,'L');dot(x,y+2,'L');dot(x,y+1,'g');}
 if(!faceDesign&&id==='B')dot(side?3:0,headY+6,'g');
 if(!outfit&&id==='A'&&!back)dot(side?4:2,bodyY+4,'g');
 if(!outfit&&id==='C'&&!back){dot(side?5:3,bodyY+2,'g');dot(side?5:3,bodyY+3,'g');}
 if(outfit)headwear();
 // Locate the eye pixels on the fitted head, including diagonal masks.
 if(feeling&&!back){
  const row=head[8],left=(side?2:diagonal?1:0)-Math.floor(Math.max(...head.map(r=>r.length))/2);
  const eyes=[];for(let j=0;j<row.length;j++)if(row[j]==='e')eyes.push(left+j);
  const mouth=eyes.length?Math.round((eyes[0]+eyes.at(-1))/2):side?6:0;
  const y=headY+8;
  for(const x of eyes){
   if(['happy','sleep','tired','hurt','wipe','blink'].includes(feeling)){
    dot(x-1,y,'q');dot(x+1,y,'q');
    if(feeling==='happy'||feeling==='hurt')dot(x,y-1,'q');
    if(feeling==='happy'||feeling==='talk')dot(x,y+1,'r',headPalette);
   }else if(feeling==='fear'){
    dot(x,y-1,'U');dot(x,y+1,'q');
   }
  }
  if(feeling!=='blink'){
   dot(mouth,y+2,'q');
   if(feeling==='happy'){dot(mouth-1,y+1,'q');dot(mouth+1,y+1,'q');}
   if(feeling==='fear'||(feeling==='talk'||feeling==='tired')&&beatLife>1&&beatLife<6)dot(mouth,y+3,'q');
   if(feeling==='hurt'||feeling==='hungry')dot(mouth+1,y+3,'q');
  }
 }
 if(feeling==='fear'||feeling==='wipe'){
  const h=headY+4+beatLife;dot(10,h,'Z');dot(10,h+1,'Y');dot(11,h+1,'Z');
 }
 if(feeling==='wipe'&&!back)stamp(handTip,arms[1].x,arms[1].y-1);
 if(feeling==='talk'&&beatLife<6)for(let i=0;i<3;i++)dot(10+2*i,headY+2-(beatLife>>1===i?2:0),'U');
 if(combat||action&&!isReclining(pose))drawTool();
 if(isReclining(pose)){
  // Reproject the approved head/body pixels onto an isometric reclining axis.
  // The center, rather than the standing foot, is the resting anchor.
  const src=px.slice();px.fill(null);
  const minY=headY,mid=minY/2,breath=phase===2||phase===3||phase===6||phase===7?1:0;
  for(let yy=0;yy<FH;yy++)for(let xx=0;xx<FW;xx++){
   const ink=src[yy*FW+xx];if(!ink)continue;
   const rx=xx-ANCHOR_X,ry=yy-ANCHOR_Y;
   const u=(ry-mid)*.59,v=rx*(feeling==='sleep'&&beatLife>=4?.54:.72);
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
 const {tone,colors}=lightInfo;
 if(typeof ImageData!=='undefined'&&g.putImageData){
  if(!pixels){pixels=new ImageData(FW,FH);packed=new Uint32Array(pixels.data.buffer);}
  const inks=lightInfo.inks??=new Map();
  for(let i=0;i<px.length;i++){
   const col=px[i];if(!col){packed[i]=0;continue;}
   let ink=inks.get(col);
   if(ink===undefined){
    const rgb=parseInt(tint(col,tone).slice(1),16);
    rgbaBytes[0]=rgb>>16;rgbaBytes[1]=rgb>>8;rgbaBytes[2]=rgb;rgbaBytes[3]=255;
    ink=rgbaWord[0];inks.set(col,ink);
   }
   packed[i]=ink;
  }
  g.putImageData(pixels,0,0);
 }else for(let y=0;y<FH;y++)for(let x=0;x<FW;){const col=px[y*FW+x];if(!col){x++;continue;}let end=x+1;while(end<FW&&px[y*FW+end]===col)end++;
  let ink=colors.get(col);if(!ink){ink=tint(col,tone);colors.set(col,ink);}
  g.fillStyle=ink;g.fillRect(x,y,end-x,1);x=end;
 }
 if(cache.size>=1024)cache.delete(cache.keys().next().value);cache.set(key,c);return c;
}
// Pixel-aligned presentation shared by the field guide and the world.
// t runs from release (0) to contact (1); positive burst is age after contact.
function drawFlight(g,x0,y0,x1,y1,t,stone=false,burst=-1){
 const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy);
 const dot=(x,y,c,w=1,h=w)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h);};
 if(burst>=0){
  if(burst>=1)return;
  for(let i=0;i<(stone?10:5);i++){
   const a=i*2.4,r=(stone?22:9)*(.18+.82*burst);
   const x=x1+r*Math.cos(a),y=y1+r*.48*Math.sin(a)-(stone?10:4)*Math.sin(Math.PI*burst);
   const w=burst>.65?1:stone?4-i%3:2;
   dot(x,y,stone?['#b48253','#e0b576','#ffe3a3'][i%3]:i%2?'#ffbc54':'#fff5bd',w);
  }
  return;
 }
 if(t<0||t>=1)return;
 const arc=stone?Math.min(118,38+len*.23):Math.min(20,len*.1);
 const x=x0+dx*t,y=y0+dy*t-4*arc*t*(1-t);
 const vy=dy+4*arc*(2*t-1),n=Math.hypot(dx,vy)||1,ux=dx/n,uy=vy/n;
 const ink='#49392e',sun='#fff6c7';
 if(stone){
  for(let i=1;i<=3;i++)if(t>i*.024)dot(x-ux*i*5,y-uy*i*5+i%2,'#eed8a88c',4-i);
  dot(x-5,y-3,ink,11,7);dot(x-3,y-5,ink,7,11);
  dot(x-4,y-2,'#706968',9,5);dot(x-2,y-4,'#a19c86',5,7);
  dot(x-3,y-2,'#beb69b',5,3);dot(x-2,y-3,sun,3,1);
  dot(x+Math.cos(14*t)*2,y+Math.sin(14*t)*2,'#635653',2);
  return;
 }
 const tip=Math.min(1,len/26);
 const mark=(u,v,c,w=1)=>dot(x+ux*u*tip-uy*v,y+uy*u*tip+ux*v,c,w);
 for(let i=0;i<4&&len*t>14+i*3;i++)mark(-14-i*3,0,'#ffed9d88',i?1:2);
 for(let i=-11;i<=0;i++)mark(i,0,ink,2);
 for(let i=-10;i<=0;i++)mark(i,0,'#ffce73');
 for(const z of [-1,1]){
  mark(-11,2*z,'#e67342',2);mark(-10,z,sun);
  mark(-2,z,'#a2c4cc',2);
 }
 mark(0,0,sun,2);
}
function createCharacterArt(doc,faceDesigns=FACE_DESIGNS){
 const cache=new Map(),faceById=Object.create(null),scratch=new Array(FW*FH).fill(null);
 for(const f of faceDesigns){
  if(!/^F\d\d$/.test(f.id)||Object.hasOwn(faceById,f.id))throw Error('invalid face design '+f.id);
  for(const v of ['front','right','back'])if(!Array.isArray(f.heads?.[v])||f.heads[v].length!==14||f.heads[v].some(r=>typeof r!=='string'||r.length>17||/[^.ohHjsStre]/.test(r)))throw Error('invalid head mask '+f.id+'/'+v);
  faceById[f.id]=f;
 }
 const getDesign=id=>Object.hasOwn(faceById,id)?faceById[id]:Object.hasOwn(designById,id)?designById[id]:null;
 const frame=(id,face='front',pose='idle',light='#f4efd7',cargo=null,bodyId='A',profile=null,outfit=null,emotion='')=>makeFrame(doc,cache,faceById,scratch,id,face,pose,light,cargo,bodyId,profile,outfit,emotion);
 return {drawFlight,designs:faceDesigns.length?faceDesigns:DESIGNS,bodyDesigns:DESIGNS,width:FW,height:FH,anchor:{x:ANCHOR_X,y:ANCHOR_Y},
  getDesign,has:id=>!!getDesign(id),appearanceFor,directions:DIRECTIONS,walkFrames:WALK_FRAMES,actions:ACTIONS,
  bounds(id,bodyId='A',profile=null,pose='idle'){
   const d=getDesign(id);if(!d)return null;
   const b=Object.hasOwn(faceById,id)?(Object.hasOwn(designById,bodyId)?designById[bodyId]:designById.A):d;
   if(isReclining(pose))return {halfWidth:20,height:22,bottom:1};
   return {halfWidth:Math.max(b.halfWidth+3,profile?.bodyWidth?Math.ceil(profile.bodyWidth/2)+5:10,ACTION_IDS.has(pose.slice(0,-2))?22:0),height:(HEIGHTS[profile?.height]?.pixels??b.bodyHeight)+(ACTION_IDS.has(pose.slice(0,-2))?12:5),bottom:5};
  },
  frame,
  draw(ctx,id,x,y,face='front',pose='idle',light='#f4efd7',cargo=null,bodyId='A',profile=null,outfit=null,emotion=''){
   const sprite=frame(id,face,pose,light,cargo,bodyId,profile,outfit,emotion);if(!sprite)return false;
   ctx.imageSmoothingEnabled=false;ctx.drawImage(sprite,Math.round(x-ANCHOR_X),Math.round(y-ANCHOR_Y));return true;
  }
 };
}
const exported={createCharacterArt,WARDROBE,DESIGNS,FACE_DESIGNS,HEIGHTS,BUILDS,HAIR,DIRECTIONS,WALK_FRAMES,appearanceFor,directionFor,animationPose,ACTIONS,actionFor,activityPose,isReclining};
if(global?.document)global.GritCharacterArt=exported;
else if(typeof module==='object'&&module.exports)module.exports=exported;
})(typeof window==='undefined'?null:window);
