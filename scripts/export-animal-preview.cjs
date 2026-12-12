/* v0.17.1: developer-only study sheet from the actual pixel renderers.
 * Run: node scripts/export-animal-preview.cjs [--check]
 * No external images or gameplay animals are included.
 */
'use strict';
function exportAnimalPreview(dev,runtime){
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const W=976,H=1158,out=['<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img"><title>Grit-Land v0.17.1 animal design studies</title><desc>Ten provisional real-animal candidates, directly rendered from integer pixel code; same scale as the approved human sprites. These studies are not gameplay animals.</desc>','<rect width="'+W+'" height="'+H+'" fill="#172720"/>'];
 const label=(x,y,s,size=13,color='#e9e4cc',align='start')=>out.push('<text x="'+x+'" y="'+y+'" text-anchor="'+align+'" font-family="Noto Sans JP, Yu Gothic, Meiryo, sans-serif" font-size="'+size+'" fill="'+color+'">'+esc(s)+'</text>');
 function recordCanvas(){
  const ops=[],g={fillStyle:'#000',clearRect(){ops.length=0;},fillRect(x,y,w,h){ops.push([x,y,w,h,this.fillStyle]);}};
  return {width:0,height:0,ops,getContext(){return g;}};
 }
 function emit(ops,x,y,offsetX=0,offsetY=0){
  const groups=new Map();
  for(const [px,py,w,h,ink] of ops){if(!groups.has(ink))groups.set(ink,[]);groups.get(ink).push('M'+(px+offsetX)+' '+(py+offsetY)+'h'+w+'v'+h+'h-'+w+'Z');}
  out.push('<g transform="translate('+x+' '+y+') scale(2)" shape-rendering="crispEdges">');
  for(const [ink,paths] of groups)out.push('<path fill="'+esc(ink)+'" d="'+paths.join('')+'"/>');
  out.push('</g>');
 }
 const art=runtime.createCharacterArt({createElement:recordCanvas}),p=art.appearanceFor('player');
 const person=art.frame(p.faceId,'front-right','idle','#f4efd7',null,p.bodyId,p);
 label(24,36,'GRIT-LAND / ANIMAL STUDIES v0.17.1',22);
 label(24,61,'実描画コード出力 · 現実の動物10候補 · 全素材2倍表示',14,'#c3d3b9');
 label(24,83,'開発専用・試作 / 種・能力・出現・飼育・戦闘等は未確定',13,'#c9b484');
 label(862,22,'旅人 32px / 2×',12,'#e5d6ac','middle');
 emit(person.ops,790,25,dev.ANIMAL_X-art.anchor.x,dev.ANIMAL_Y-art.anchor.y-14);
 for(const [i,s] of dev.ANIMAL_STUDIES.entries()){
  const x=20+(i%2)*472,y=126+Math.floor(i/2)*202;
  out.push('<rect x="'+x+'" y="'+y+'" width="464" height="194" rx="5" fill="#22372c" stroke="#526b50"/>');
  label(x+12,y+21,s.name+' / '+s.group,15);label(x+12,y+39,s.description,11,'#b9c8b3');
  const frames=[['front-right','idle',0],['right',s.actions.includes('move')?'move':'fly',4],['back-left',s.actions.includes('fly')?'fly':s.actions.includes('feed')?'feed':'rest',3]];
  for(const [j,[dir,act,phase]] of frames.entries()){
   const xx=x+7+j*150,yy=y+44;out.push('<rect x="'+xx+'" y="'+yy+'" width="144" height="128" rx="3" fill="#354b38"/>');
   out.push('<path d="M'+(xx+9)+' '+(yy+104)+'h126" stroke="#4f6a50" stroke-width="1"/>');
   const c=recordCanvas();if(!dev.renderAnimalStudy(c.getContext('2d'),s.id,dir,act,phase))throw Error('missing art '+s.id);
   emit(c.ops,xx,yy);
   label(xx+72,y+187,dev.ANIMAL_DIRECTIONS.find(d=>d[0]===dir)[1]+' · '+dev.ANIMAL_ACTIONS[act],11,'#c7d5bf','middle');
  }
 }
 label(24,H-12,'72×64px透明セル / 足元アンカー (36,52) / 8方向・各動作8位相 / ゲーム未連動',12,'#b9c8b3');
 out.push('</svg>');return out.join('\n')+'\n';
}
module.exports={exportAnimalPreview};
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'..');
 const output=path.join(root,'docs','images','animal-studies.svg');
 const svg=exportAnimalPreview(require('../dev/debug-tools.js'),require('../art/character-art.js'));
 if(process.argv.includes('--check')){if(fs.readFileSync(output,'utf8')!==svg)throw Error('Animal study sheet is out of date');console.log('Animal study sheet matches source');}
 else{fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,svg,'utf8');console.log('Animal study sheet: '+output);}
}
