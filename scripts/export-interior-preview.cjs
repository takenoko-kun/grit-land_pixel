/* Native game geometry and developer-only design studies, not screenshots.
 * Run: node scripts/export-interior-preview.cjs
 */
'use strict';
function exportPreview(review,developer,runtime){
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const W=1280,H=1000,out=['<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img"><title>Grit-Land v0.14 building and interior studies</title><desc>Actual runtime building geometry above; developer-only mock furniture and roof below. Not game screenshots.</desc>','<rect width="'+W+'" height="'+H+'" fill="#172720"/>'];
 const label=(x,y,s,size=13,color='#e9e4cc',align='start')=>out.push('<text x="'+x+'" y="'+y+'" text-anchor="'+align+'" font-family="Noto Sans JP, Yu Gothic, Meiryo, sans-serif" font-size="'+size+'" fill="'+color+'">'+esc(s)+'</text>');
 const box=(x,y,w,h)=>out.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="5" fill="#263c30" stroke="#536b53"/>');
 function emit(o){
  const attrs=o.fill?' fill="'+esc(o.fill)+'"':' fill="none" stroke="'+esc(o.stroke)+'" stroke-width="'+o.width+'"';
  return o.tag==='rect'?'<rect x="'+o.x+'" y="'+o.y+'" width="'+o.w+'" height="'+o.h+'"'+attrs+' opacity="'+o.alpha+'"/>':'<path d="'+o.d+'"'+attrs+' opacity="'+o.alpha+'"/>';
 }
 const assetCache=new Map();
 function asset(id){
  if(!assetCache.has(id)){const r=review.capture(id,'day','晴れ');if(!r.ok)throw Error('missing runtime asset '+id);assetCache.set(id,r.ops.map(emit).join(''));}
  return assetCache.get(id);
 }
 const doc={createElement(){const c={ops:[],getContext(){let col='';return {set fillStyle(v){col=v},fillRect(x,y,w,h){c.ops.push([x,y,w,h,col]);}}}};return c;}};
 const art=runtime.createCharacterArt(doc),p=runtime.appearanceFor('player');
 function person(x,y){
  const c=art.frame(p.faceId,'front','idle','#f4efd7',null,p.bodyId,p);
  return '<g transform="translate('+(x-24)+' '+(y-54)+')">'+c.ops.map(([x,y,w,h,col])=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+col+'"/>').join('')+'</g>';
 }
 function study(id,w,h){
  const chunks=[];let path=[];
  const g={fillStyle:'#000',strokeStyle:'#000',lineWidth:1,
   clearRect(){chunks.length=0;},beginPath(){path=[];},moveTo(x,y){path.push('M'+x+' '+y);},lineTo(x,y){path.push('L'+x+' '+y);},closePath(){path.push('Z');},
   fill(){chunks.push('<path d="'+path.join(' ')+'" fill="'+esc(this.fillStyle)+'"/>');},
   stroke(){chunks.push('<path d="'+path.join(' ')+'" fill="none" stroke="'+esc(this.strokeStyle)+'" stroke-width="'+this.lineWidth+'"/>');}
  };
  if(!developer.renderInteriorStudy(g,id,w,h,(id,x,y)=>{
   if(id==='person'){chunks.push(person(x,y));return;}
   chunks.push('<svg x="'+(x-84)+'" y="'+(y-132)+'" width="168" height="156" viewBox="0 0 168 156" overflow="hidden">'+asset(id)+'</svg>');
  }))throw Error('unknown study '+id);
  return chunks.join('');
 }
 label(24,35,'GRIT-LAND / BUILDINGS & INTERIORS v0.14',22);
 label(24,58,'Actual runtime art · 48 × 24px tile · 28/32/36px character heights · wall 42px',13,'#b9c8b3');
 const chosen=[['wall','木壁 42px'],['wall-cutaway','木壁・透過'],['door-closed','閉扉'],['door','開扉'],['floor','木床'],['bed','木製ベッド']];
 for(const [i,[id,n]] of chosen.entries()){
  const x=24+i*207,y=82;box(x,y,199,180);label(x+99.5,y+23,n,14,'#e9e4cc','middle');
  out.push('<svg x="'+(x+9)+'" y="'+(y+31)+'" width="181" height="141" viewBox="44 72 80 78" overflow="hidden"><rect x="44" y="72" width="80" height="78" fill="#405d43"/><g shape-rendering="crispEdges">'+asset(id)+'</g></svg>');
 }
 label(24,294,'DESIGN STUDIES / 開発専用・未実装',19);
 label(24,315,'Furniture, window and roof shown for design review only; not placeable game objects.',13,'#b9c8b3');
 for(const [i,[id,n]] of developer.INTERIOR_STUDIES.filter(s=>!s[0].startsWith('room-')).entries()){
  const x=24+i*309,y=330;box(x,y,301,186);label(x+150.5,y+23,n+'（試作）',14,'#e9e4cc','middle');
  out.push('<svg x="'+(x+16)+'" y="'+(y+32)+'" width="269" height="146" viewBox="44 72 80 78" overflow="hidden"><rect x="44" y="72" width="80" height="78" fill="#405d43"/><g shape-rendering="crispEdges">'+study(id,168,156)+'</g></svg>');
 }
 for(const [i,[id,n]] of developer.INTERIOR_STUDIES.filter(s=>s[0].startsWith('room-')).entries()){
  const x=24+i*618,y=540;box(x,y,608,430);
  label(x+304,y+24,n+'（試作）',15,'#e9e4cc','middle');
  out.push('<svg x="'+(x+12)+'" y="'+(y+40)+'" width="584" height="378" viewBox="0 0 360 264"><rect width="360" height="264" fill="#405d43"/><g shape-rendering="crispEdges">'+study(id,360,264)+'</g></svg>');
 }
 out.push('</svg>');return out.join('\n');
}
module.exports={exportPreview};
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),world=require('./export-world-preview.cjs'),runtime=require('../art/character-art.js'),developer=require('../dev/debug-tools.js');
 const review=world.createReview(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'));
 const output=path.resolve(process.argv[2]||path.join(__dirname,'..','docs','images','interior-graphics.svg'));
 fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,exportPreview(review,developer,runtime),'utf8');console.log(output);
}
