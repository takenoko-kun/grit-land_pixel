/* Exact game-renderer output: initial characters, eight directions and eight walking frames.
 * Run: node scripts/export-individual-preview.cjs
 */
'use strict';
function exportPreview(runtime){
 const document={createElement(){const c={ops:[],getContext(){let col='';return {set fillStyle(v){col=v},fillRect(x,y,w,h){c.ops.push([x,y,w,h,col]);}}}};return c;}};
 const art=runtime.createCharacterArt(document);
 const profiles=[['player','旅人'],['settler-1','リナ'],['settler-2','ガルド'],['settler-3','ミラ']].map(([id,name])=>({id,name,...runtime.appearanceFor(id)}));
 const W=1200,H=880;
 const out=['<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img" aria-labelledby="title desc">','<title id="title">Grit-Land / Individual character and motion study</title><desc id="desc">Actual runtime pixels of the four starting characters, eight directions and eight walking frames. All comparison sprites share the same scale and foot baseline.</desc>','<rect width="1200" height="880" fill="#172720"/>'];
 function label(x,y,value,size=13,color='#e5e4ce',anchor='start',bold=false){out.push('<text x="'+x+'" y="'+y+'" font-family="Noto Sans JP, Yu Gothic, Meiryo, sans-serif" font-size="'+size+'" fill="'+color+'" text-anchor="'+anchor+'" font-weight="'+(bold?'bold':'normal')+'">'+value+'</text>');}
 function sprite(p,dir,pose,x,y,z){
  const c=art.frame(p.faceId,dir,pose,'#f4efd7',null,p.bodyId,p),groups=new Map();
  for(const [px,py,w,h,col] of c.ops){if(!groups.has(col))groups.set(col,[]);groups.get(col).push('M'+px+' '+py+'h'+w+'v'+h+'h-'+w+'z');}
  out.push('<g transform="translate('+x+' '+y+') scale('+z+')" shape-rendering="crispEdges">');
  for(const [col,d] of groups)out.push('<path fill="'+col+'" d="'+d.join('')+'"/>');out.push('</g>');
 }
 label(24,36,'GRIT-LAND / INDIVIDUAL CHARACTERS',24,'#f1e3c0','start',true);
 label(24,59,'Actual game-renderer pixels · same scale · 8 directions · 8-frame walk',13,'#b9c6b4');
 profiles.forEach((p,i)=>{
  const x=24+i*290;out.push('<rect x="'+x+'" y="78" width="278" height="260" rx="5" fill="#22372d" stroke="#536b53"/>');
  label(x+14,105,p.name+' / '+p.faceId,17,'#f1e3c0','start',true);
  label(x+14,126,p.heightLabel+' · '+p.buildLabel+' · '+p.hairLabel,13);
  out.push('<rect x="'+(x+12)+'" y="138" width="254" height="171" fill="#304936"/><line x1="'+(x+12)+'" x2="'+(x+266)+'" y1="300" y2="300" stroke="#698062" stroke-dasharray="3 3"/>');
  sprite(p,'front','idle',x+43,138,3);
  sprite(p,'front','idle',x+202,246,1);
  label(x+14,326,p.heightPx+'px standing height / 3× and 1×',11,'#c1cfba');
 });
 const p=profiles[0],labels=['Down','Down-right','Right','Up-right','Up','Up-left','Left','Down-left'];
 label(24,377,'8 DIRECTIONS',19,'#f1e3c0','start',true);
 label(24,398,'Same character, distinct views. Each cell uses the game renderer.',12,'#b9c6b4');
 runtime.DIRECTIONS.forEach((dir,i)=>{
  const x=24+i*145;out.push('<rect x="'+x+'" y="410" width="136" height="182" rx="4" fill="#2b4232" stroke="#536b53"/>');
  sprite(p,dir,'idle',x+20,427,2);label(x+68,579,labels[i],11,'#e5e4ce','middle');
 });
 label(24,633,'8-FRAME WALK CYCLE',19,'#f1e3c0','start',true);
 label(24,654,'Right-facing walk, step 1 to 8, then loop. The planted foot stays on the common baseline.',12,'#b9c6b4');
 for(let i=0;i<8;i++){
  const x=24+i*145;out.push('<rect x="'+x+'" y="666" width="136" height="182" rx="4" fill="#2b4232" stroke="#536b53"/>');
  sprite(p,'right','walk-'+i,x+20,683,2);label(x+68,835,'Frame '+(i+1),11,'#e5e4ce','middle');
 }
 out.push('</svg>');return out.join('\n');
}
module.exports={exportPreview};
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),runtime=require('../art/character-art.js');
 const output=path.resolve(process.argv[2]||path.join(__dirname,'..','docs','images','individual-characters.svg'));
 fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,exportPreview(runtime),'utf8');console.log(output);
}
