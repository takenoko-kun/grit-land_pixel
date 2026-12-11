/* v0.17.2: native wardrobe preview directly from the real renderer.
 * Run: node scripts/export-wardrobe-preview.cjs [--check]
 */
'use strict';
function exportWardrobePreview(dev,runtime){
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const W=920,H=970,svg=['<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img"><title>Grit-Land v0.17.2 wardrobe studies</title><desc>Four clothing and three headwear designs, plus original appearance and combined examples. Actual native renderer; not gameplay equipment.</desc>','<rect width="'+W+'" height="'+H+'" fill="#172720"/>'];
 const label=(x,y,s,size=13,color='#e9e4cc',align='start')=>svg.push('<text x="'+x+'" y="'+y+'" text-anchor="'+align+'" font-family="Noto Sans JP, Yu Gothic, Meiryo, sans-serif" font-size="'+size+'" fill="'+color+'">'+esc(s)+'</text>');
 function canvas(){const ops=[],g={fillStyle:'#000',fillRect(x,y,w,h){ops.push([x,y,w,h,this.fillStyle]);}};return {width:0,height:0,ops,getContext(){return g;}};}
 const art=dev.createWardrobeArt({createElement:canvas},runtime);
 function emit(p,key,dir,pose,x,y,scale=2){
  const c=art.frame(p.faceId,dir,pose,'#f4efd7','wood',p.bodyId,p,key),groups=new Map();
  for(const [px,py,w,h,col] of c.ops){if(!groups.has(col))groups.set(col,[]);groups.get(col).push('M'+px+' '+py+'h'+w+'v'+h+'h-'+w+'Z');}
  svg.push('<g transform="translate('+x+' '+y+') scale('+scale+')" shape-rendering="crispEdges">');
  for(const [ink,paths] of groups)svg.push('<path fill="'+esc(ink)+'" d="'+paths.join('')+'"/>');
  svg.push('</g>');
 }
 const p=art.appearanceFor('player');
 label(24,34,'GRIT-LAND / WARDROBE STUDIES v0.17.2',22);
 label(24,59,'実描画コード出力 · 4衣服 + 3帽子/兜 + 胴防具2 + 外套2 · 元の顔と手足',14,'#c3d3b9');
 label(24,80,'開発専用・試作 / 防御・保温・在庫・装備ルール未実装',13,'#c9b484');
 const items=[['none/none','元の服'],...dev.WARDROBE_BODIES.filter(s=>s.id!=='none').map(s=>[s.id+'/none',s.name]),...dev.WARDROBE_HEADS.filter(s=>s.id!=='none').map(s=>['none/'+s.id,s.name])];
 for(const [i,[key,name]] of items.entries()){
  const x=20+(i%4)*222,y=100+Math.floor(i/4)*174;
  svg.push('<rect x="'+x+'" y="'+y+'" width="212" height="164" rx="5" fill="#263d30" stroke="#526b50"/>');
  label(x+10,y+22,name,14);emit(p,key,'front-right','idle',x+9,y+32);emit(p,key,'back-left','idle',x+107,y+32);
  label(x+57,y+157,'前斜め',11,'#c3d3b9','middle');label(x+155,y+157,'後斜め',11,'#c3d3b9','middle');
 }
 label(24,475,'組み合わせ・人物個体差（同じ縮尺）',16);
 const sets=[['player','linen/brim'],['settler-1','wool/cap'],['settler-2','leather/cap'],['settler-3','mail/helmet']];
 for(const [i,[id,key]] of sets.entries()){
  const x=20+i*222,y=490,prof=art.appearanceFor(id);
  svg.push('<rect x="'+x+'" y="'+y+'" width="212" height="170" rx="5" fill="#263d30" stroke="#526b50"/>');
  label(x+10,y+21,id+' / '+prof.heightPx+'px',13);emit(prof,'none/none','front-right','walk-2',x+8,y+28);emit(prof,key,'front-right','walk-2',x+108,y+28);
  label(x+56,y+153,'元の服',11,'#c3d3b9','middle');label(x+156,y+153,'試着',11,'#c3d3b9','middle');
 }
 label(24,684,'鎖帷子＋開放型鉄兜 · 8方向（歩行位相2）',14);
 for(const [i,dir] of runtime.DIRECTIONS.entries())emit(p,'mail/helmet',dir,'walk-2',26+i*109,681,1.7);
 label(24,795,'独立レイヤーの比較（亜麻の作業着に重ねる）',15);
 const layers=[['linen/none/quilt/none','布の胸当て'],['linen/none/plate/none','鉄の胸甲'],['linen/none/none/mantle','短い肩掛け'],['linen/helmet/plate/travel','胸甲＋兜＋旅の外套']];
 for(const [i,[key,name]] of layers.entries()){
  const x=20+i*222,y=804;svg.push('<rect x="'+x+'" y="'+y+'" width="212" height="140" rx="5" fill="#263d30" stroke="#526b50"/>');label(x+10,y+19,name,13);
  emit(p,key,'front-right','idle',x+9,y+24);emit(p,key,'back-left','idle',x+107,y+24);
 }
 label(24,959,'48×56px透明セル / 足元(24,54) / 独立4レイヤー / 実ゲーム未連動',12,'#b9c8b3');
 svg.push('</svg>');return svg.join('\n')+'\n';
}
module.exports={exportWardrobePreview};
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'..'),file=path.join(root,'docs','images','wardrobe-studies.svg');
 const svg=exportWardrobePreview(require('../dev/debug-tools.js'),require('../art/character-art.js'));
 if(process.argv.includes('--check')){if(fs.readFileSync(file,'utf8')!==svg)throw Error('Wardrobe study sheet is out of date');console.log('Wardrobe study sheet matches source');}
 else{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,svg,'utf8');console.log('Wardrobe study sheet: '+file);}
}
