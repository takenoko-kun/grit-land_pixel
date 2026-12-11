/* Exact v0.15 environment renderer output. Seasonal samples are developer-only studies.
 * Run: node scripts/export-environment-preview.cjs
 */
'use strict';
function exportPreview(review,developer){
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const W=1240,H=650,out=['<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img"><title>Grit-Land v0.15 lighting and season design</title><desc>Actual game wall and resident rendering under fixed night lighting conditions, and four developer-only seasonal design studies. Not a screenshot.</desc>','<rect width="'+W+'" height="'+H+'" fill="#172720"/>'];
 const label=(x,y,s,size=13,color='#e9e4cc',align='start')=>out.push('<text x="'+x+'" y="'+y+'" text-anchor="'+align+'" font-family="Noto Sans JP, Yu Gothic, Meiryo, sans-serif" font-size="'+size+'" fill="'+color+'">'+esc(s)+'</text>');
 const box=(x,y,w,h)=>out.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="5" fill="#263c30" stroke="#536b53"/>');
 function emit(o){
  const attrs=o.fill?' fill="'+esc(o.fill)+'"':' fill="none" stroke="'+esc(o.stroke)+'" stroke-width="'+o.width+'"';
  return o.tag==='rect'?'<rect x="'+o.x+'" y="'+o.y+'" width="'+o.w+'" height="'+o.h+'"'+attrs+' opacity="'+o.alpha+'"/>':'<path d="'+o.d+'"'+attrs+' opacity="'+o.alpha+'"/>';
 }
 function season(id){
  const chunks=[];let path=[];
  const g={fillStyle:'#000',strokeStyle:'#000',lineWidth:1,
   clearRect(){chunks.length=0;},beginPath(){path=[];},moveTo(x,y){path.push('M'+x+' '+y);},lineTo(x,y){path.push('L'+x+' '+y);},closePath(){path.push('Z');},
   fill(){chunks.push('<path d="'+path.join(' ')+'" fill="'+esc(this.fillStyle)+'"/>');},
   stroke(){chunks.push('<path d="'+path.join(' ')+'" fill="none" stroke="'+esc(this.strokeStyle)+'" stroke-width="'+this.lineWidth+'"/>');},
   fillRect(x,y,w,h){chunks.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+esc(this.fillStyle)+'"/>');}
  };
  if(!developer.renderSeasonStudy(g,id,220,184))throw Error('unknown season '+id);
  return chunks.join('');
 }
 label(24,35,'GRIT-LAND / LIGHTING & ENVIRONMENT v0.15',22);
 label(24,58,'実描画コード出力 · 同じ木壁と人物 · 夜間の局所光5条件（固定の比較値）',13,'#b9c8b3');
 developer.LIGHT_STUDIES.forEach(([mode,name],i)=>{
  const x=24+i*239,y=78,w=229;box(x,y,w,212);label(x+w/2,y+24,name,14,'#e9e4cc','middle');
  for(const [j,kind] of ['wall','person'].entries()){
   const r=review.capture(kind,'night','晴れ',mode);
   if(!r.ok||!r.ops.length)throw Error('missing lighting preview '+mode+'/'+kind);
   out.push('<svg x="'+(x+7+j*108)+'" y="'+(y+36)+'" width="107" height="148" viewBox="44 62 80 94" overflow="hidden"><rect x="44" y="62" width="80" height="94" fill="#182b35"/><g shape-rendering="crispEdges">'+r.ops.map(emit).join('')+'</g></svg>');
   label(x+60+j*108,y+202,kind==='wall'?'木壁':'人物',12,'#b9c8b3','middle');
  }
 });
 label(24,326,'SEASON DESIGN STUDIES / 四季の試作',19);
 label(24,348,'開発専用・ゲームの暦／気温／作物／健康に未連動。同じ2:1タイル尺度の比較案。',13,'#b9c8b3');
 developer.SEASON_STUDIES.forEach(([id,name],i)=>{
  const x=24+i*299,y=367,w=289;box(x,y,w,255);
  label(x+w/2,y+25,name+'（試作）',15,'#e9e4cc','middle');
  out.push('<svg x="'+(x+12)+'" y="'+(y+36)+'" width="265" height="210" viewBox="0 0 220 184"><rect width="220" height="184" fill="'+({spring:'#496747',summer:'#304c3a',autumn:'#5d5238',winter:'#657b80'}[id])+'"/><g shape-rendering="crispEdges">'+season(id)+'</g></svg>');
 });
 out.push('</svg>');return out.join('\n');
}
module.exports={exportPreview};
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),world=require('./export-world-preview.cjs'),developer=require('../dev/debug-tools.js');
 const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),art=fs.readFileSync(path.join(root,'art','character-art.js'),'utf8');
 const review=world.createReview(html,art),output=path.resolve(process.argv[2]||path.join(root,'docs','images','environment-graphics.svg'));
 fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,exportPreview(review,developer),'utf8');console.log(output);
}
