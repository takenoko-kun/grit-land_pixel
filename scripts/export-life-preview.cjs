/* Exact runtime pixel review of life/work animations. Run: node scripts/export-life-preview.cjs */
'use strict';
function exportPreview(runtime){
 const doc={createElement(){const c={ops:[],getContext(){let col='';return {set fillStyle(v){col=v},fillRect(x,y,w,h){c.ops.push([x,y,w,h,col]);}}}};return c;}};
 const art=runtime.createCharacterArt(doc),person=runtime.appearanceFor('settler-1'),W=1220,H=80+runtime.ACTIONS.length*118+20;
 const escape=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const out=['<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img"><title>Grit-Land v0.12 life action review</title><desc>Actual game-renderer pixels. Eleven action rows, eight sampled animation phases. Rest poses use two breathing states.</desc>','<rect width="'+W+'" height="'+H+'" fill="#172720"/>'];
 const label=(x,y,s,size=13,color='#e8e1c5')=>out.push('<text x="'+x+'" y="'+y+'" font-family="Noto Sans JP, Yu Gothic, Meiryo, sans-serif" font-size="'+size+'" fill="'+color+'">'+escape(s)+'</text>');
 label(24,35,'GRIT-LAND / LIFE ANIMATIONS v0.12',23);
 label(24,59,'実描画コード出力 · 11 actions / 8 phases / 2× · rest: breathing hold',13,'#b8c7b4');
 function sprite(action,i,x,y){
  const face=action==='sleep'||action==='rest'?'front':'front-right',img=art.frame(person.faceId,face,action+'-'+i,'#f4efd7',null,person.bodyId,person);
  const groups=new Map();for(const [px,py,w,h,col] of img.ops){if(!groups.has(col))groups.set(col,[]);groups.get(col).push('M'+px+' '+py+'h'+w+'v'+h+'h-'+w+'z');}
  out.push('<g transform="translate('+x+' '+y+') scale(2)" shape-rendering="crispEdges">');
  for(const [col,paths] of groups)out.push('<path fill="'+col+'" d="'+paths.join('')+'"/>');out.push('</g>');
 }
 runtime.ACTIONS.forEach((a,row)=>{
  const y=78+row*118;
  out.push('<rect x="20" y="'+y+'" width="1180" height="112" rx="4" fill="#22372d" stroke="#415747"/>');
  label(31,y+29,a.label,16);label(31,y+49,a.tool,12,'#b8c7b4');label(31,y+71,a.id,11,'#a1b8a4');
  for(let i=0;i<8;i++){const x=186+i*125;out.push('<rect x="'+x+'" y="'+(y+3)+'" width="119" height="106" fill="#314a37"/><text x="'+(x+5)+'" y="'+(y+15)+'" font-family="sans-serif" font-size="10" fill="#d5d9bd">'+(i+1)+'</text>');sprite(a.id,i,x+11,y-7);}
 });
 out.push('</svg>');return out.join('\n');
}
module.exports={exportPreview};
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),runtime=require('../art/character-art.js');
 const output=path.resolve(process.argv[2]||path.join(__dirname,'..','docs','images','life-animations.svg'));
 fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,exportPreview(runtime),'utf8');console.log(output);
}
