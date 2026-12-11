/* Actual renderer output: food production station states, food resources and motions.
 * Run: node scripts/export-production-preview.cjs
 */
'use strict';
function exportPreview(review,buildings,runtime){
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const labels=Object.fromEntries(buildings.map(([id,n])=>[id,n]));
 const chosen=['mill-plan','mill','mill-materials','mill-ready','mill-active','mill-paused','oven-plan','oven','oven-materials','oven-ready','oven-active','oven-paused','grain-stack','flour-stack','food-stack','food-risk'];
 const W=1240,H=1090,out=['<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img"><title>Grit-Land v0.13.1 food production graphics</title><desc>Exact game-renderer drawing commands for station states, resource stacks and work gestures; synthetic preview states, not a screenshot.</desc>','<rect width="'+W+'" height="'+H+'" fill="#172720"/>'];
 function label(x,y,v,size=13,color='#e9e4cc',anchor='start'){out.push('<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+size+'" font-family="Noto Sans JP, Yu Gothic, Meiryo, sans-serif" fill="'+color+'">'+esc(v)+'</text>');}
 function emit(o){const ink=o.fill?' fill="'+esc(o.fill)+'"':' fill="none" stroke="'+esc(o.stroke)+'" stroke-width="'+o.width+'"';return o.tag==='rect'?'<rect x="'+o.x+'" y="'+o.y+'" width="'+o.w+'" height="'+o.h+'"'+ink+' opacity="'+o.alpha+'"/>':'<path d="'+o.d+'"'+ink+' opacity="'+o.alpha+'"/>';}
 label(24,35,'GRIT-LAND / FOOD PRODUCTION v0.13.1',22);
 label(24,58,'Actual runtime geometry · daylight · 6 station states each / shared food inventory',13,'#b9c8b3');
 chosen.forEach((id,i)=>{
  const cols=i<12?6:4,row=i<12?Math.floor(i/6):2,col=i<12?i%6:i-12,w=cols===6?194:294,x=24+col*(w+6),y=78+row*211;
  const {ops}=review.capture(id,'day','晴れ');
  out.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="201" rx="5" fill="#263c30" stroke="#536b53"/>');
  label(x+w/2,y+24,labels[id],13,'#e9e4cc','middle');
  out.push('<svg x="'+(x+6)+'" y="'+(y+35)+'" width="'+(w-12)+'" height="155" viewBox="44 69 80 78" overflow="hidden"><rect x="44" y="69" width="80" height="78" fill="#405d43"/><g shape-rendering="crispEdges">'+ops.map(emit).join('')+'</g></svg>');
 });
 const doc={createElement(){const c={ops:[],getContext(){let col='';return {set fillStyle(v){col=v},fillRect(x,y,w,h){c.ops.push([x,y,w,h,col]);}}}};return c;}};
 const art=runtime.createCharacterArt(doc),p=runtime.appearanceFor('settler-1');
 label(24,750,'MILL & BAKE / 8 PHASES',19);
 for(const [row,action] of ['mill','bake'].entries()){
  const y=770+row*146;label(25,y+26,action==='mill'?'製粉':'製パン',16);
  label(25,y+49,action==='mill'?'石臼の取っ手':'木のへら',12,'#b9c8b3');
  for(let i=0;i<8;i++){
   const x=132+i*134,c=art.frame(p.faceId,'front-right',action+'-'+i,'#f4efd7',null,p.bodyId,p),groups=new Map();
   out.push('<rect x="'+x+'" y="'+y+'" width="126" height="134" rx="4" fill="#304936" stroke="#536b53"/>');
   label(x+6,y+15,String(i+1),11);
   for(const [px,py,w,h,col] of c.ops){if(!groups.has(col))groups.set(col,[]);groups.get(col).push('M'+px+' '+py+'h'+w+'v'+h+'h-'+w+'z');}
   out.push('<g transform="translate('+(x+15)+' '+(y+11)+') scale(2)" shape-rendering="crispEdges">');
   for(const [col,paths] of groups)out.push('<path fill="'+col+'" d="'+paths.join('')+'"/>');out.push('</g>');
  }
 }
 out.push('</svg>');return out.join('\n');
}
module.exports={exportPreview};
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),world=require('./export-world-preview.cjs'),runtime=require('../art/character-art.js'),{BUILDINGS}=require('../dev/debug-tools.js');
 const review=world.createReview(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'));
 const output=path.resolve(process.argv[2]||path.join(__dirname,'..','docs','images','production-graphics.svg'));
 fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,exportPreview(review,BUILDINGS,runtime),'utf8');console.log(output);
}
