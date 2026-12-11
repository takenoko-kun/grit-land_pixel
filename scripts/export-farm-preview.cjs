/* Exact v0.13 wheat-stage and farming motion review from the runtime renderers.
 * Run: node scripts/export-farm-preview.cjs
 */
'use strict';
function exportPreview(review,buildings,runtime){
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const labels=Object.fromEntries(buildings.map(([id,n])=>[id,n]));
 const chosen=['farm-empty','farm-sown','farm-sprout','farm-growing','farm-ripening','farm-mature','farm-dead','grain-stack'];
 const W=1200,H=860,out=['<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img"><title>Grit-Land v0.13 farming graphics</title><desc>Seven wheat appearance stages and sheaves, plus two eight-phase farming motions. Actual runtime drawing commands, not concept art.</desc>','<rect width="'+W+'" height="'+H+'" fill="#172720"/>'];
 const label=(x,y,v,size=13,color='#e9e4cc')=>out.push('<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-family="Noto Sans JP, Yu Gothic, Meiryo, sans-serif" fill="'+color+'">'+esc(v)+'</text>');
 function emit(o){
  const ink=o.fill?' fill="'+esc(o.fill)+'"':' fill="none" stroke="'+esc(o.stroke)+'" stroke-width="'+o.width+'"';
  return o.tag==='rect'?'<rect x="'+o.x+'" y="'+o.y+'" width="'+o.w+'" height="'+o.h+'"'+ink+' opacity="'+o.alpha+'"/>':'<path d="'+o.d+'"'+ink+' opacity="'+o.alpha+'"/>';
 }
 label(24,35,'GRIT-LAND / WHEAT & FARMING  v0.13',22);
 label(24,59,'実描画コード出力 · 耕地 / 播種 / 生育 / 出穂 / 成熟 / 枯死 / 麦束',13,'#b9c8b3');
 chosen.forEach((id,i)=>{
  const x=24+(i%4)*290,y=76+Math.floor(i/4)*218;
  const {ops}=review.capture(id,'day','晴れ');
  out.push('<rect x="'+x+'" y="'+y+'" width="278" height="206" rx="5" fill="#263c30" stroke="#536b53"/>');
  label(x+12,y+24,labels[id],14);
  out.push('<svg x="'+(x+22)+'" y="'+(y+35)+'" width="234" height="155" viewBox="50 91 68 54" overflow="hidden"><rect x="50" y="91" width="68" height="54" fill="#405d43"/><g shape-rendering="crispEdges">'+ops.map(emit).join('')+'</g></svg>');
 });
 const doc={createElement(){const c={ops:[],getContext(){let col='';return {set fillStyle(v){col=v},fillRect(x,y,w,h){c.ops.push([x,y,w,h,col]);}}}};return c;}};
 const art=runtime.createCharacterArt(doc),p=runtime.appearanceFor('settler-1');
 label(24,544,'FARMING MOTIONS / 8 PHASES',19);
 for(const [row,action] of ['sow','harvest'].entries()){
  const y=566+row*140;label(25,y+26,action==='sow'?'種まき':'小麦収穫',16);
  label(25,y+49,action==='sow'?'種袋・手':'鎌・麦束',12,'#b9c8b3');
  for(let i=0;i<8;i++){
   const x=132+i*130,c=art.frame(p.faceId,'front-right',action+'-'+i,'#f4efd7',null,p.bodyId,p),groups=new Map();
   out.push('<rect x="'+x+'" y="'+y+'" width="122" height="126" rx="4" fill="#304936" stroke="#536b53"/>');
   label(x+6,y+15,String(i+1),11);
   for(const [px,py,w,h,col] of c.ops){if(!groups.has(col))groups.set(col,[]);groups.get(col).push('M'+px+' '+py+'h'+w+'v'+h+'h-'+w+'z');}
   out.push('<g transform="translate('+(x+13)+' '+(y+7)+') scale(2)" shape-rendering="crispEdges">');
   for(const [col,paths] of groups)out.push('<path fill="'+col+'" d="'+paths.join('')+'"/>');
   out.push('</g>');
  }
 }
 out.push('</svg>');return out.join('\n');
}
module.exports={exportPreview};
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),world=require('./export-world-preview.cjs'),runtime=require('../art/character-art.js'),{BUILDINGS}=require('../dev/debug-tools.js');
 const review=world.createReview(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'));
 const output=path.resolve(process.argv[2]||path.join(__dirname,'..','docs','images','farm-graphics.svg'));
 fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,exportPreview(review,BUILDINGS,runtime),'utf8');console.log(output);
}
