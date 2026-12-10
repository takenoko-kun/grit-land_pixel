/* Export the exact runtime pixel output as a review sheet.
 * This is a deterministic preview of code-generated sprites, not concept art.
 * Run: node scripts/export-character-preview.cjs
 */
'use strict';
function exportPreview(artModule){
 const doc={createElement(){
  const c={ops:[],getContext(){let color='';return {set fillStyle(v){color=v},fillRect(x,y,w,h){c.ops.push([x,y,w,h,color]);}}}};return c;
 }};
 const art=artModule.createCharacterArt(doc,[]),width=1120,height=1020;
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 let out=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'" width="'+width+'" height="'+height+'" role="img" aria-labelledby="title desc">','<title id="title">Grit-Land — character renderer comparison</title>','<desc id="desc">Exact runtime pixels of the four procedural character designs, enlarged nearest-neighbor. No generated concept images.</desc>','<rect width="1120" height="1020" fill="#172720"/>','<g font-family="system-ui,sans-serif" fill="#f1e3c0"><text x="28" y="36" font-size="23" font-weight="bold">GRIT-LAND / CHARACTER RENDERERS</text><text x="28" y="60" font-size="13" fill="#b9c6b4">Fourth iteration · line limbs + hand and shoe tips · 48 × 56 px cells</text></g>'];
 function sprite(id,face,pose,x,y,zoom){
  const img=art.frame(id,face,pose);if(!img)throw Error('missing sprite');
  const groups=new Map();for(const [px,py,w,h,c] of img.ops){if(!groups.has(c))groups.set(c,[]);groups.get(c).push('M'+px+' '+py+'h'+w+'v'+h+'h-'+w+'z');}
  out.push('<g shape-rendering="crispEdges" transform="translate('+x+' '+y+') scale('+zoom+')">');
  for(const [col,paths] of groups)out.push('<path fill="'+col+'" d="'+paths.join('')+'"/>');out.push('</g>');
 }
 for(let i=0;i<art.designs.length;i++){
  const d=art.designs[i],x=20+(i%2)*550,y=80+Math.floor(i/2)*462;
  out.push('<rect x="'+x+'" y="'+y+'" width="540" height="450" rx="6" fill="#22372d" stroke="#536b53"/>');
  const titles=['A / Storybook stick limbs','B / Tiny settlement resident','C / Long-legged traveler','D / Soft cape'];
  const desc=['30px tall · one-pixel limbs','23px tall · short one-pixel limbs','35px tall · one-pixel arms, two-pixel legs','32px tall · one-pixel limbs, short dress'];
  out.push('<g font-family="system-ui,sans-serif" fill="#eee3bf"><text x="'+(x+16)+'" y="'+(y+27)+'" font-size="20" font-weight="bold">'+esc(titles[i])+'</text><text x="'+(x+16)+'" y="'+(y+48)+'" font-size="12" fill="#b9c6b4">'+esc(desc[i])+'</text></g>');
  out.push('<rect x="'+(x+16)+'" y="'+(y+62)+'" width="206" height="242" fill="#2c4534"/><rect x="'+(x+236)+'" y="'+(y+62)+'" width="288" height="242" fill="#293f31"/>');
  sprite(d.id,'front','idle',x+22,y+66,4);
  sprite(d.id,'front','idle',x+247,y+78,1);
  sprite(d.id,'right','idle',x+305,y+76,2);
  sprite(d.id,'back','idle',x+419,y+76,2);
  sprite(d.id,'left','idle',x+368,y+202,1);
  out.push('<g font-family="system-ui,sans-serif" font-size="12" fill="#e7d5ac" text-anchor="middle"><text x="'+(x+119)+'" y="'+(y+300)+'">4×</text><text x="'+(x+271)+'" y="'+(y+147)+'">1×</text><text x="'+(x+353)+'" y="'+(y+201)+'">Right 2×</text><text x="'+(x+467)+'" y="'+(y+201)+'">Back 2×</text><text x="'+(x+392)+'" y="'+(y+271)+'">Left 1×</text></g>');
  for(const [j,pose] of ['idle','walk-a','walk-b','carry'].entries()){
   const xx=x+12+j*132;
   out.push('<rect x="'+xx+'" y="'+(y+320)+'" width="120" height="112" rx="3" fill="#1b3026"/>');
   sprite(d.id,'right',pose,xx+12,y+320,2);
   // Labels are separate from the pixel sprite, placed below the row.
   out.push('<text x="'+(xx+60)+'" y="'+(y+445)+'" font-family="system-ui,sans-serif" font-size="11" fill="#d9d5b9" text-anchor="middle">'+['Idle','Walk 1','Walk 2','Carry'][j]+'</text>');
  }
 }
 out.push('</svg>');return out.join('\n');
}
module.exports={exportPreview};
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),art=require('../art/character-art.js');
 const output=path.resolve(process.argv[2]||path.join(__dirname,'..','docs','images','character-renderers.svg'));
 fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,exportPreview(art),'utf8');console.log(output);
}
