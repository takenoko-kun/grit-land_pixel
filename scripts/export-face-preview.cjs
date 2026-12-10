/* Exact pixel output of the ten developer face trials. Run: node scripts/export-face-preview.cjs */
'use strict';
function exportPreview(runtime,developer){
 const document={createElement(){
  const c={ops:[],getContext(){let color='';return {set fillStyle(v){color=v},fillRect(x,y,w,h){c.ops.push([x,y,w,h,color]);}}}};return c;
 }};
 const art=developer.createCharacterArt(document,runtime);
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const W=1280,H=690;
 const out=['<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img" aria-labelledby="title desc">','<title id="title">Grit-Land / 顔のデザイン10案</title><desc id="desc">実際の描画コードで生成した顔10案。正面・横向きの拡大表示と同じ体型の全身実サイズを比較。</desc>','<rect width="'+W+'" height="'+H+'" fill="#172720"/>','<g font-family="Noto Sans JP, Yu Gothic, Meiryo, sans-serif" fill="#eee3bf"><text x="24" y="37" font-size="22" font-weight="bold">GRIT-LAND / FACE STUDIES 01–10</text><text x="24" y="60" font-size="13" fill="#b9c6b4">Same body and palette · exact runtime pixels · front, profile and 1× game size</text></g>'];
 function sprite(id,face,x,y,zoom,crop){
  const img=art.frame(id,face,'idle');
  const groups=new Map();
  const [cx,cy,cw,ch]=crop||[0,0,48,56];
  for(const [px,py,w,h,c] of img.ops){const l=Math.max(cx,px),t=Math.max(cy,py),r=Math.min(cx+cw,px+w),b=Math.min(cy+ch,py+h);if(l>=r||t>=b)continue;if(!groups.has(c))groups.set(c,[]);groups.get(c).push('M'+(l-cx)+' '+(t-cy)+'h'+(r-l)+'v'+(b-t)+'h-'+(r-l)+'z');}
  out.push('<g shape-rendering="crispEdges" transform="translate('+x+' '+y+') scale('+zoom+')">');
  for(const [col,paths] of groups)out.push('<path fill="'+col+'" d="'+paths.join('')+'"/>');out.push('</g>');
 }
 art.designs.forEach((d,i)=>{
  const x=20+(i%5)*250,y=80+Math.floor(i/5)*300;
  out.push('<rect x="'+x+'" y="'+y+'" width="240" height="290" rx="5" fill="#22372d" stroke="#536b53"/>');
  out.push('<g font-family="Noto Sans JP, Yu Gothic, Meiryo, sans-serif" fill="#eee3bf"><text x="'+(x+12)+'" y="'+(y+23)+'" font-size="13" font-weight="bold">'+esc(d.id)+'  '+esc(d.name)+'</text></g>');
  out.push('<rect x="'+(x+9)+'" y="'+(y+36)+'" width="222" height="125" fill="#2c4534"/><rect x="'+(x+9)+'" y="'+(y+175)+'" width="222" height="95" fill="#293f31"/>');
  sprite(d.id,'front',x+10,y+39,5,[14,23,21,16]);sprite(d.id,'right',x+123,y+39,5,[14,23,21,16]);sprite(d.id,'front',x+53,y+183,1,[0,20,48,36]);sprite(d.id,'right',x+137,y+183,1,[0,20,48,36]);
  out.push('<g font-family="system-ui,sans-serif" font-size="11" fill="#d9d5b9" text-anchor="middle"><text x="'+(x+62)+'" y="'+(y+148)+'">Front 5×</text><text x="'+(x+175)+'" y="'+(y+148)+'">Profile 5×</text><text x="'+(x+77)+'" y="'+(y+241)+'">Front 1×</text><text x="'+(x+161)+'" y="'+(y+241)+'">Profile 1×</text></g>');
 });
 out.push('</svg>');return out.join('\n');
}
module.exports={exportPreview};
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),runtime=require('../art/character-art.js'),developer=require('../dev/debug-tools.js');
 const output=path.resolve(process.argv[2]||path.join(__dirname,'..','docs','images','face-designs.svg'));
 fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,exportPreview(runtime,developer),'utf8');console.log(output);
}
