/* Record the actual world renderer's Canvas vector commands.
 * This is a code-output asset sheet, not a browser screenshot or a new illustration.
 * Run: node scripts/export-world-preview.cjs
 * Check: node scripts/export-world-preview.cjs --check
 */
'use strict';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
function createReview(html,artSource=''){
 const nodes={};
 function canvas(record=false){
  const artOps=[];
  const g=new Proxy({globalAlpha:1,fillStyle:'#000',fillRect(x,y,w,h){if(record&&artOps.length<20000)artOps.push([x,y,w,h,this.fillStyle]);},measureText(t){return {width:String(t).length*8}},createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}}},{get(t,k){return k in t?t[k]:()=>{}},set(t,k,v){t[k]=v;return true}});
  return {width:1280,height:720,style:{},artOps,getContext(){return g},getBoundingClientRect(){return {left:0,top:0,width:1280,height:720}},addEventListener(){}};
 }
 const document={getElementById(id){return nodes[id]??=canvas()},createElement(){return canvas(true)}},window={document};
 if(artSource)new Function('window','module',artSource)(window,undefined);
 new Function('document','window','innerWidth','innerHeight','addEventListener','requestAnimationFrame','localStorage','performance','btoa','atob',html.split('<script>')[1].split('</script>')[0])(document,window,1280,720,()=>{},()=>{},{getItem(){return null},setItem(){}},{now:()=>0},s=>s,s=>s);
 const game=window.__game;
 function capture(kind,time='day',weather='晴れ',previewLight=null){
  if(time!==null)game.setTime(time);if(weather!==null)game.setWeather(weather);
  let tx=0,ty=0,path=[],ops=[],stack=[];
  const n=v=>{if(!Number.isFinite(v))throw Error('non-finite art geometry');return Math.round(v*100)/100;};
  const g={globalAlpha:1,fillStyle:'#000',strokeStyle:'#000',lineWidth:1,
   save(){stack.push({tx,ty,alpha:this.globalAlpha,fill:this.fillStyle,stroke:this.strokeStyle,width:this.lineWidth});},
   restore(){const s=stack.pop();if(!s)throw Error('unbalanced canvas restore');tx=s.tx;ty=s.ty;this.globalAlpha=s.alpha;this.fillStyle=s.fill;this.strokeStyle=s.stroke;this.lineWidth=s.width;},
   setTransform(a,b,c,d,e,f){if(a!==1||b||c||d!==1)throw Error('unexpected asset transform');tx=e;ty=f;},
   translate(x,y){tx+=x;ty+=y;},clearRect(){ops=[];},
   beginPath(){path=[];},moveTo(x,y){path.push('M'+n(x+tx)+' '+n(y+ty));},lineTo(x,y){path.push('L'+n(x+tx)+' '+n(y+ty));},closePath(){path.push('Z');},
   fill(){ops.push({tag:'path',d:path.join(' '),fill:this.fillStyle,alpha:this.globalAlpha});},
   stroke(){ops.push({tag:'path',d:path.join(' '),stroke:this.strokeStyle,width:this.lineWidth,alpha:this.globalAlpha});},
   fillRect(x,y,w,h){ops.push({tag:'rect',x:n(x+tx),y:n(y+ty),w:n(w),h:n(h),fill:this.fillStyle,alpha:this.globalAlpha});},
   drawImage(sprite,x,y){if(!sprite?.artOps)throw Error('unrecorded sprite');const old=this.fillStyle;for(const [px,py,w,h,color] of sprite.artOps){this.fillStyle=color;this.fillRect(x+px,y+py,w,h);}this.fillStyle=old;}
  };
  const target={width:168,height:156,getContext(){return g}};
  const ok=game.renderDeveloperBuilding(kind,target,previewLight);
  if(stack.length)throw Error('unbalanced asset save');
  if(ops.some(o=>!Number.isFinite(o.alpha)||o.alpha<0||o.alpha>1))throw Error('invalid asset opacity');
  return {ok,ops};
 }
 return {game,capture};
}
function runWorldArtChecks(review,buildings,log=console.log){
 let count=0;
 const check=(ok,label)=>{if(!ok)throw Error('FAIL '+label);count++;log('PASS: '+label)};
 const {game,capture}=review;
 const initial=JSON.stringify(game.colonyState()),ids=buildings.map(x=>x[0]),captured={};
 check(ids.length===61&&new Set(ids).size===61,'61 individually labelled world graphics');
 const cutaways=['wall-cutaway','wall-v-cutaway','door-cutaway'];
 for(const id of ids){const r=capture(id);if(!r.ok||!r.ops.length||r.ops.some(o=>o.tag==='rect'&&(o.w<=0||o.h<=0)))throw Error('missing or invalid art '+id);captured[id]=r.ops;}
 check(true,'all 61 assets emit game-renderer drawing operations');
 const sig=id=>JSON.stringify(captured[id]);
 check(sig('wall')!==sig('wall-corner'),'wall junction geometry differs from standalone wall');
 check(sig('wall')!==sig('wall-v'),'two wall axes have distinct geometry');
 check(sig('wall')!==sig('wall-cutaway')&&sig('wall-v')!==sig('wall-v-cutaway'),'both wall axes support cutaway geometry');
 check(cutaways.every(id=>captured[id].some(o=>o.alpha===1)&&!captured[id].some(o=>o.alpha===.24)),'both wall axes and door retain opaque bases without ghosted upper panels');
 check(sig('door-cutaway')!==sig('door-closed')&&sig('door-v')!==sig('door-closed'),'door orientation and cutaway are distinct');
 const a=game.developerInfo().architecture.scale;
 check(a.cutawayHeight===8&&a.wallHeight===42&&a.doorClear>=36&&a.doorClear<a.wallHeight&&a.mattressTop===10,'native architecture proportions match character scale');
 check(sig('door')!==sig('door-closed'),'open and closed door geometry differs');
 check(new Set(['wall-plan','wall-materials','wall-progress','wall','wall-demolish'].map(sig)).size===5,'five construction states are distinct');
 check(captured['wall-materials'].length>captured['wall-plan'].length&&captured['wall-progress'].length>captured['wall-plan'].length,'materials and construction add visible geometry');
 check(sig('floor')!==sig('bed')&&captured['bed'].length>captured['floor'].length,'floor and raised furniture have distinct geometry');
 check(new Set(['wood-stack','stone-stack','food-stack','water-stack'].map(sig)).size===4,'four resource stack shapes differ');
 check(new Set(['wood-site','stone-site','food-site','water'].map(sig)).size===4,'four gathering sites differ');
 check(new Set(['farm-empty','farm-sown','farm-sprout','farm-growing','farm-ripening','farm-mature','farm-dead'].map(sig)).size===7,'seven farm art stages differ');
 check(captured['farm-sprout'].length<captured['farm-mature'].length,'mature wheat adds ears and taller stalks');
 check(new Set(['wood-stack','grain-stack','food-stack','water-stack','stone-stack'].map(sig)).size===5,'grain bundles are distinct from other resources');
 check(JSON.stringify(capture('farm-mature','day').ops)!==JSON.stringify(capture('farm-mature','night').ops),'wheat responds to day/night palette');
 for(const k of ['mill','oven'])check(new Set(['','-plan','-materials','-ready','-active','-paused'].map(s=>sig(k+s))).size===6,k+' idle, plan and four production states differ');
 check(sig('mill')!==sig('oven'),'mill and oven silhouettes differ');
 check(sig('flour-stack')!==sig('grain-stack')&&sig('flour-stack')!==sig('food-stack'),'flour sack has its own graphic');
 check(sig('food-risk')!==sig('food-stack'),'actual positive food risk gets a distinct warning mark');
 check(JSON.stringify(capture('oven','day').ops)!==JSON.stringify(capture('oven','night').ops),'station uses time palette');
 check(captured.crystalGarden.filter(o=>o.tag==='path').length>40,'crystal garden contains detailed facets and stonework');
 check(captured.bridge.filter(o=>o.tag==='path').length>30,'bridge has boards, supports and rails');
 check(captured.waterfall.filter(o=>o.tag==='rect').length>20,'waterfall has layered flow and spray');
 const day=capture('wall','day'),night=capture('wall','night'),dawn=capture('wall','morning'),dusk=capture('wall','dusk'),rain=capture('wall','day','雨'),mist=capture('wall','day','霧');
 check(JSON.stringify(day.ops)!==JSON.stringify(night.ops),'day and night alter asset palette');
 check(dawn.ops[0].d!==dusk.ops[0].d,'morning and evening cast shadows in distinct directions');
 check(rain.ops[0].alpha<day.ops[0].alpha,'rain softens cast shadows');
 check(new Set([day,rain,mist].map(x=>JSON.stringify(x.ops))).size===3,'clear rain and mist have distinct palettes');
 const beforeLight=capture('wall','day','晴れ'),beforeState=game.getState();
 const samples=['night','camp','lantern','crystal','oven'].map(mode=>capture('wall',null,null,mode));
 check(samples.every(s=>s.ok&&s.ops.length>0),'all five lighting previews render actual architecture geometry');
 check(new Set(samples.map(s=>JSON.stringify(s.ops.filter(o=>o.fill).map(o=>o.fill)))).size===5,'local lighting palettes distinguish all five conditions');
 check(JSON.stringify(samples[0].ops)!==JSON.stringify(samples[1].ops)&&JSON.stringify(samples[1].ops)!==JSON.stringify(samples[3].ops),'camp and crystal light change night wall colours');
 const afterLight=capture('wall',null,null),afterState=game.getState();
 check(JSON.stringify(beforeLight.ops)===JSON.stringify(afterLight.ops)&&beforeState.timeMode===afterState.timeMode&&beforeState.weather===afterState.weather,'comparison lighting restores current palette and weather');
 check(!capture('wall',null,null,'invalid').ok,'invalid preview lighting rejected');
 check(!capture('invalid').ok,'unsupported asset rejected');
 check(JSON.stringify(game.colonyState())===initial,'all asset and palette reviews preserve colony state');
 check(game.getState().simTick===0,'asset reviews never advance simulation time');
 log(count+' world art checks passed (recorded Canvas operations, not browser visual validation).');
 return count;
}
function exportPreview(review,buildings){
 const chosen=['camp','wall','wall-corner','floor','door','door-closed','bed','wall-plan','wall-materials','wall-progress','wall-demolish','water','wood-stack','stone-stack','food-stack','water-stack','bridge','crystalGarden','waterfall','fern','reed','wood-site','stone-site','food-site','lantern'];
 const labels=Object.fromEntries(buildings.map(([id,n,k])=>[id,[n,k]])),W=1180,H=1100;
 let out=['<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'">','<title>Grit-Land v0.11 world asset review</title>','<desc>Actual game Canvas geometry exported as SVG. Not a browser screenshot.</desc>','<rect width="'+W+'" height="'+H+'" fill="#172720"/>','<g font-family="Noto Sans JP, Yu Gothic, Meiryo, sans-serif"><text x="24" y="35" font-size="22" fill="#f0e5c0" font-weight="bold">GRIT-LAND / WORLD GRAPHICS v0.11</text><text x="24" y="58" font-size="13" fill="#b7c6b0">Actual game drawing commands · daylight · 1× game geometry</text></g>'];
 function emit(o){
  const color=o.fill?' fill="'+esc(o.fill)+'"':' fill="none" stroke="'+esc(o.stroke)+'" stroke-width="'+o.width+'"';
  return o.tag==='rect'?'<rect x="'+o.x+'" y="'+o.y+'" width="'+o.w+'" height="'+o.h+'"'+color+' opacity="'+o.alpha+'"/>':'<path d="'+o.d+'"'+color+' opacity="'+o.alpha+'"/>';
 }
 for(const [i,id] of chosen.entries()){
  const x=20+(i%5)*232,y=76+Math.floor(i/5)*202;
  const [label,category]=labels[id],{ops}=review.capture(id,'day','晴れ');
  out.push('<rect x="'+x+'" y="'+y+'" width="224" height="194" rx="5" fill="#263b30" stroke="#526b54"/>');
  out.push('<svg x="'+(x+28)+'" y="'+(y+5)+'" width="168" height="156" viewBox="0 0 168 156" overflow="hidden"><rect width="168" height="156" fill="#405e43"/><g shape-rendering="crispEdges">'+ops.map(emit).join('')+'</g></svg>');
  out.push('<text x="'+(x+112)+'" y="'+(y+180)+'" font-family="Noto Sans JP, Yu Gothic, Meiryo, sans-serif" font-size="13" text-anchor="middle" fill="#f0e5c0">'+esc(label)+'</text>');
 }
 out.push('</svg>');return out.join('\n');
}
module.exports={createReview,runWorldArtChecks,exportPreview};
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),{BUILDINGS}=require('../dev/debug-tools.js');
 const review=createReview(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'));
 runWorldArtChecks(review,BUILDINGS);
 if(!process.argv.includes('--check')){
  const output=path.resolve(process.argv[2]||path.join(__dirname,'..','docs','images','world-graphics.svg'));
  fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,exportPreview(review,BUILDINGS),'utf8');console.log(output);
 }
}
