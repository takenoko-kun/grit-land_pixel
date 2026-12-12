/* Native item comparison, from the real renderers, not a screenshot. */
'use strict';
function exportItemPreview(runtime,dev,review){
 const studies=dev.itemStudies(runtime),W=920,H=520+Math.ceil(studies.length/4)*150+34,out=['<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img"><title>Grit-Land v0.17.3 item artwork</title><rect width="'+W+'" height="'+H+'" fill="#172720"/>'];
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const label=(x,y,s,size=13,color='#e9e4cc',align='start')=>out.push('<text x="'+x+'" y="'+y+'" text-anchor="'+align+'" font-family="Noto Sans JP, Yu Gothic, Meiryo, sans-serif" font-size="'+size+'" fill="'+color+'">'+esc(s)+'</text>');
 function canvas(){const ops=[],g={fillStyle:'#000',fillRect(x,y,w,h){ops.push([x,y,w,h,this.fillStyle]);}};return {width:0,height:0,ops,getContext(){return g;}};}
 const art=runtime.createCharacterArt({createElement:canvas}),wardrobe=dev.createWardrobeArt({createElement:canvas},runtime),p=art.appearanceFor('player');
 function emit(ops,x,y,scale=1){out.push('<g transform="translate('+x+' '+y+') scale('+scale+')" shape-rendering="crispEdges">');for(const [a,b,w,h,c] of ops)out.push('<rect x="'+a+'" y="'+b+'" width="'+w+'" height="'+h+'" fill="'+esc(c)+'"/>');out.push('</g>');}
 const icon=spec=>{const c=canvas();runtime.paintItem(c.getContext('2d'),spec);return c.ops;};
 label(24,36,'GRIT-LAND / ITEM ART v0.17.3',22);label(24,60,'実物資6種 · 原画16px・地面・運搬を共通化',14,'#c3d3b9');
 for(const [i,s] of runtime.ITEM_ART.entries()){
  const x=20+(i%3)*296,y=80+Math.floor(i/3)*196;
  out.push('<rect x="'+x+'" y="'+y+'" width="286" height="186" rx="6" fill="#263d30" stroke="#526b50"/>');label(x+10,y+23,s.name+' · 実物資',15);
  emit(icon(s),x+10,y+50,4);
  const c=art.frame(p.faceId,'front-right','carry-2','#f4efd7',s.id,p.bodyId,p);emit(c.ops,x+184,y+32,2);
  const pile=review.capture(s.id+'-stack','day','晴れ');
  out.push('<svg x="'+(x+86)+'" y="'+(y+37)+'" width="90" height="124" viewBox="60 92 48 54" overflow="hidden"><g shape-rendering="crispEdges">');
  for(const q of pile.ops){const color=q.fill?' fill="'+esc(q.fill)+'"':' fill="none" stroke="'+esc(q.stroke)+'" stroke-width="'+q.width+'"';out.push(q.tag==='rect'?'<rect x="'+q.x+'" y="'+q.y+'" width="'+q.w+'" height="'+q.h+'"'+color+' opacity="'+q.alpha+'"/>':'<path d="'+q.d+'"'+color+' opacity="'+q.alpha+'"/>');}out.push('</g></svg>');
  label(x+42,y+173,'HUD',11,'#c3d3b9','middle');label(x+132,y+173,'地面',11,'#c3d3b9','middle');label(x+232,y+173,'運搬',11,'#c3d3b9','middle');
 }
 label(24,500,'作業道具・装備・食品・素材の候補（ゲームの物品データではない）',16);
 for(const [i,s] of studies.entries()){
  const x=20+(i%4)*222,y=520+Math.floor(i/4)*150;
  out.push('<rect x="'+x+'" y="'+y+'" width="212" height="140" rx="5" fill="#263d30" stroke="#526b50"/>');
  label(x+10,y+20,s.name,14);label(x+10,y+37,s.category+' · 試作',11,'#c3d3b9');
  emit(icon(s.spec),x+8,y+48,3);
  emit(icon(s.spec),x+68,y+64,2);
  if(s.pose){
   const c=s.pose.startsWith('wardrobe:')?wardrobe.frame(p.faceId,'front-right','idle','#f4efd7',null,p.bodyId,p,s.pose.slice(9)):art.frame(p.faceId,'front-right',s.pose,'#f4efd7',null,p.bodyId,p);
   emit(c.ops,x+113,y+25,1.7);
  }
  label(x+32,y+128,'アイコン',10,'#c3d3b9','middle');label(x+84,y+128,'現物',10,'#c3d3b9','middle');if(s.pose)label(x+153,y+128,'人物',10,'#c3d3b9','middle');
 }
 label(24,H-14,'実描画コード出力 / 16×16px透明セル / 数量・所有・品質・装備ルールは不変',12,'#b9c8b3');out.push('</svg>');return out.join('\n')+'\n';
}
module.exports={exportItemPreview};
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'..'),rt=require('../art/character-art.js'),dev=require('../dev/debug-tools.js'),world=require('./export-world-preview.cjs');
 const review=world.createReview(fs.readFileSync(path.join(root,'index.html'),'utf8'),fs.readFileSync(path.join(root,'art','character-art.js'),'utf8'));
 const svg=exportItemPreview(rt,dev,review),file=path.join(root,'docs','images','item-studies.svg');
 if(process.argv.includes('--check')){if(fs.readFileSync(file,'utf8')!==svg)throw Error('Item study sheet is out of date');console.log('Item study sheet matches source');}
 else{fs.writeFileSync(file,svg,'utf8');console.log(file);}
}
