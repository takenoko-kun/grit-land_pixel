/* Developer-only workspace. This script is excluded from release builds.
   It is deliberately separate from the game's Canvas HUD and saved data. */
(function(global){
'use strict';
const DESIGNS=Object.freeze([
  {id:'A',name:'森人',tone:'オリーブ・革茶',description:'深いフード、短い肩マント、斜め掛けの革鞄。',silhouette:'丸い頭部と裾広がりのマント',colors:['#3c5140','#657c50','#b5b38a','#8c6043']},
  {id:'B',name:'職人',tone:'藍青・革茶',description:'結い髪、作業着、厚手の革前掛けと工具入れ。',silhouette:'肩幅のある安定した姿',colors:['#3c5260','#66879b','#835d46','#c1a17b']},
  {id:'C',name:'斥候',tone:'暗灰・えんじ',description:'赤いスカーフ、肩当て、背負い袋と留め金。',silhouette:'細身の装備と長めのスカーフ',colors:['#45484a','#747c7a','#843f3e','#c5a66b']},
  {id:'D',name:'薬師',tone:'生成り・セージ',description:'花飾り、緑の肩布、生成りの衣服と薬草袋。',silhouette:'柔らかな裾とまとめ髪',colors:['#536c5b','#8b9e77','#cfc5a2','#95604d']}
]);
const designById=Object.fromEntries(DESIGNS.map(d=>[d.id,d]));
const FW=32,FH=48,ANCHOR_X=16,ANCHOR_Y=46;
const base={ink:'#20292b',skin:'#d4ae87',skinHi:'#e9c69b',skinShade:'#9b755c',hair:'#463b35',hairHi:'#6c5544',pants:'#41423a',pantsHi:'#5e5a4b',boot:'#38332d',bootHi:'#8b7051',leather:'#624535',leatherHi:'#ad8053',gold:'#d7bc77',cream:'#ddd3af',metal:'#8e9a98',metalHi:'#c5cec0'};
const outfits={
 A:{dark:'#35493a',mid:'#526c48',hi:'#7c925f',body:'#b2b494',bodyDark:'#858b69',trim:'#d2c393'},
 B:{dark:'#354c5c',mid:'#4f7189',hi:'#83a0af',body:'#835c43',bodyDark:'#624735',trim:'#d1b18c'},
 C:{dark:'#303c3d',mid:'#4b5655',hi:'#717d7a',body:'#4c4d43',bodyDark:'#353b37',trim:'#a65851'},
 D:{dark:'#435e50',mid:'#66816a',hi:'#93a689',body:'#d2c8a7',bodyDark:'#9c967e',trim:'#a26551'}
};
const cache=new Map();
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
function toneOf(light){
  if(!/^#[0-9a-f]{6}$/i.test(light||''))return [1,1,1];
  return hex(light).map((n,i)=>Math.round(Math.max(.55,Math.min(1.05,n/[244,239,215][i]))*12)/12);
}
function makeFrame(doc,id,face='front',pose='idle',light='#f4efd7',cargo=null){
  if(!designById[id])return null;
  if(!['front','right','left','back'].includes(face))face='front';
  if(!['idle','walk-a','walk-b','carry','carry-a','carry-b'].includes(pose))pose='idle';
  const carrying=pose.startsWith('carry');
  const tones=toneOf(light),kind=['wood','stone','food','water'].includes(cargo)?cargo:'wood';
  const key=[id,face,pose,tones.join(','),carrying?kind:''].join('|');
  if(cache.has(key))return cache.get(key);
  const canvas=doc.createElement('canvas');canvas.width=FW;canvas.height=FH;
  const g=canvas.getContext('2d');g.imageSmoothingEnabled=false;
  const p={...base,...outfits[id]},palette={};
  const paintColor=k=>palette[k]||(palette[k]='#'+hex(p[k]||k).map((n,i)=>Math.round(Math.min(255,n*tones[i])).toString(16).padStart(2,'0')).join(''));
  const side=face==='right'||face==='left',back=face==='back',flip=face==='left';
  const stride=pose.endsWith('-a')?1:pose.endsWith('-b')?-1:0,bodyY=stride?1:0,hx=side?2:0;
  function r(x,y,w,h,k){if(w<=0||h<=0)return;g.fillStyle=paintColor(k);g.fillRect(flip?FW-x-w:x,y,w,h);}
  function rows(x,y,pattern,key){for(let j=0;j<pattern.length;j++){const row=pattern[j];let a=0;while(a<row.length){if(row[a]==='.'){a++;continue;}let b=a+1;while(b<row.length&&row[b]===row[a])b++;r(x+a,y+j,b-a,1,key[row[a]]);a=b;}}}
  // Feet: alternation keeps the lower foot at the common y=46 world anchor.
  const farX=side?10-stride*2:9,nearX=side?17+stride*2:17;
  const fy=stride===1?2:0,ny=stride===-1?2:0;
  for(const [x,lift,near] of [[farX,fy,false],[nearX,ny,true]]){
    r(x,34-lift,7,10,'ink');r(x+1,34-lift,5,7,near?'pantsHi':'pants');
    r(x-1,41-lift,9,5,'ink');r(x,42-lift,7,3,'boot');r(x+1,42-lift,5,1,'bootHi');
    if(side)r(x+5,43-lift,3,2,'bootHi');
  }
  // Distinct back silhouettes and equipment.
  if(id==='A'){
    r(6,20+bodyY,20,13,'ink');r(7,20+bodyY,18,11,'dark');r(5,27+bodyY,22,8,'ink');r(6,27+bodyY,20,6,'mid');r(7,31+bodyY,4,2,'hi');
  }else if(id==='C'){
    r(side?4:5,13+bodyY,7,20,'ink');r(side?5:6,14+bodyY,5,17,'leather');r(side?5:6,15+bodyY,2,14,'leatherHi');
    r(side?4:5,10+bodyY,2,5,'cream');r(side?7:8,8+bodyY,2,7,'cream');r(side?9:10,11+bodyY,2,4,'gold');
    r(6,22+bodyY,5,16,'trim');r(6,30+bodyY,2,8,'ink');
  }else if(id==='D'){
    r(7,25+bodyY,18,12,'ink');r(8,26+bodyY,16,10,'bodyDark');
    r(6,35+bodyY,20,6,'ink');r(7,35+bodyY,18,4,'body');r(8,37+bodyY,14,2,'cream');
  }
  // Far arm, core torso and near arm.
  const armY=23+bodyY+(stride===1?-2:0);
  r(side?7:5,armY,6,12,'ink');r(side?8:6,armY+1,4,7,'dark');r(side?8:6,armY+8,4,3,'skinShade');
  rows(8,19+bodyY,[
    '..iiiiiiiiii..',
    '.iddddddddddi.',
    'idmmmmmmmmmmmi',
    'idmmmmmmmmmmmi',
    'idmbbbbbbbbmdi',
    'idmbbbbbbbbmdi',
    'idmbbbbbbbbmdi',
    'idmbbbbbbbbmdi',
    'idmbbbbbbbbmdi',
    'idmbbbbbbbbmdi',
    'idmbbbbbbbbmdi',
    'idmbbbbbbbbmdi',
    'idmbbbbbbbbmdi',
    'idmbbbbbbbbmdi',
    'idmbbbbbbbbmdi',
    '.iddddddddddi.'
  ],{i:'ink',d:'dark',m:'mid',b:back?'mid':'body'});
  if(!back){
    r(11,23+bodyY,3,9,'bodyDark');r(14,24+bodyY,5,7,'body');r(13,24+bodyY,5,1,'hi');
  }else{
    r(12,24+bodyY,7,8,'mid');r(12,24+bodyY,6,1,'hi');r(20,22+bodyY,1,11,'dark');
  }
  const nx=side?21:22,ay=23+bodyY+(stride===-1?-2:0);
  if(!carrying){
    r(nx,ay,6,12,'ink');r(nx+1,ay+1,4,7,'mid');r(nx+1,ay+1,2,5,'hi');
    r(nx+1,ay+8,4,3,'skinShade');r(nx+1,ay+8,3,2,'skin');
  }
  // Role-specific clothing details, not gameplay assignments.
  if(id==='A'){
    r(7,20+bodyY,18,4,'dark');r(9,20+bodyY,14,2,'hi');r(6,24+bodyY,6,5,'mid');r(20,24+bodyY,6,5,'mid');
    if(!back){for(let i=0;i<8;i++)r(11+i,23+bodyY+i,2,2,'leather');r(15,25+bodyY,2,2,'gold');}
    r(19,30+bodyY,7,7,'ink');r(20,31+bodyY,5,5,'leather');r(20,31+bodyY,5,2,'leatherHi');r(22,33+bodyY,1,1,'gold');
  }else if(id==='B'){
    if(!back){r(11,21+bodyY,2,8,'leatherHi');r(19,21+bodyY,2,8,'leather');r(10,26+bodyY,12,12,'ink');r(11,27+bodyY,10,10,'body');r(11,28+bodyY,2,8,'leatherHi');r(13,31+bodyY,6,5,'leather');r(13,31+bodyY,6,1,'leatherHi');r(13,28+bodyY,2,4,'metalHi');r(17,29+bodyY,2,3,'cream');}
    else{r(11,23+bodyY,10,2,'leather');r(11,30+bodyY,10,2,'leather');}
  }else if(id==='C'){
    r(8,20+bodyY,16,5,'ink');r(9,20+bodyY,14,3,'trim');r(10,20+bodyY,10,1,'#ba7770');
    r(21,24+bodyY,6,5,'ink');r(22,24+bodyY,4,4,'metal');r(22,24+bodyY,3,1,'metalHi');
    if(!back){r(10,30+bodyY,12,3,'leather');r(14,30+bodyY,5,4,'gold');r(15,31+bodyY,3,2,'ink');}
  }else{
    r(7,20+bodyY,18,4,'dark');r(9,20+bodyY,14,2,'hi');
    r(10,30+bodyY,12,3,'trim');r(18,32+bodyY,2,7,'trim');r(8,31+bodyY,6,6,'ink');r(9,32+bodyY,4,4,'leatherHi');
    r(9,29+bodyY,2,4,'mid');r(11,28+bodyY,2,4,'hi');r(9,28+bodyY,2,1,'cream');
  }
  // Head: a shared, compact pixel scale, different hair/headgear.
  const H=hx,Y=bodyY;
  rows(8+H,4+Y,[
    '...iiiiiiii...',
    '..ihhhhhhhhi..',
    '.ihhhhhhhhhhi.',
    'ihhhhhhhhhhhhi',
    'ihhssssssssshi',
    'ihsssssssssshi',
    'ihsssssssssshi',
    'ihsssssssssshi',
    'ihsssssssssshi',
    'ihsssssssssshi',
    '.issssssssssi.',
    '.issssssssssi.',
    '..issssssssi..',
    '...iiiiiiii...'
  ],{i:'ink',h:'hair',s:back?'hair':'skin'});
  if(back){
    r(11+H,9+Y,9,7,'hair');r(12+H,8+Y,6,2,'hairHi');r(12+H,12+Y,3,2,'hairHi');r(12+H,16+Y,7,2,'skinShade');
  }else{
    r(11+H,8+Y,9,3,'skinHi');r(18+H,11+Y,2,5,'skinShade');
    if(side){r(17+H,10+Y,2,2,'ink');r(20+H,12+Y,2,2,'skinHi');}
    else{r(11+H,10+Y,2,2,'ink');r(18+H,10+Y,2,2,'ink');r(14+H,14+Y,3,1,'skinShade');}
    r(12+H,17+Y,7,2,'skinShade');
  }
  if(id==='A'){
    r(9+H,2+Y,12,3,'ink');r(7+H,4+Y,16,4,'ink');r(8+H,4+Y,14,3,'mid');r(10+H,3+Y,9,2,'hi');
    r(7+H,7+Y,4,10,'ink');r(8+H,7+Y,3,9,'mid');r(21+H,7+Y,3,9,'ink');r(21+H,7+Y,2,7,'dark');
    r(9+H,17+Y,14,3,'dark');r(12+H,17+Y,8,1,'hi');
    if(back){r(11+H,8+Y,10,9,'mid');r(11+H,8+Y,7,2,'hi');}
  }else if(id==='B'){
    r(5+H,5+Y,7,8,'ink');r(6+H,6+Y,5,6,'hair');r(6+H,6+Y,3,2,'hairHi');r(8+H,7+Y,14,2,'metal');r(10+H,7+Y,8,1,'metalHi');
  }else if(id==='C'){
    r(9+H,3+Y,11,3,'ink');r(10+H,4+Y,9,2,'hairHi');r(9+H,7+Y,13,2,'hair');r(11+H,8+Y,10,1,'metal');
  }else{
    r(6+H,3+Y,7,7,'ink');r(7+H,4+Y,5,5,'hair');r(8+H,4+Y,3,1,'hairHi');r(8+H,8+Y,4,3,'mid');
    r(9+H,7+Y,2,5,'cream');r(7+H,9+Y,6,2,'cream');r(9+H,9+Y,2,2,'gold');
  }
  if(carrying){
    // Cargo belongs to the actual actor; this sprite does not create inventory.
    const x=side?16:9,y=26+bodyY;
    r(x-1,y-1,15,11,'ink');r(x,y,13,9,'leather');r(x,y,13,2,'leatherHi');
    const ck=kind==='stone'?'metal':kind==='food'?'hi':kind==='water'?'#5790a0':'leatherHi';
    for(let j=0;j<3;j++)r(x+1+j*4,y+2,3,5,ck);
    r(x+1,y+7,11,1,'gold');r(x-2,y+4,3,3,'skin');r(x+12,y+4,3,3,'skinShade');
  }
  if(cache.size>=240)cache.clear();
  cache.set(key,canvas);return canvas;
}
function createCharacterArt(doc){
  return {designs:DESIGNS,width:FW,height:FH,anchor:{x:ANCHOR_X,y:ANCHOR_Y},
    frame:(...args)=>makeFrame(doc,...args),
    draw(ctx,id,x,y,face='front',pose='idle',light='#f4efd7',cargo=null){
      const sprite=makeFrame(doc,id,face,pose,light,cargo);if(!sprite)return false;
      ctx.imageSmoothingEnabled=false;ctx.drawImage(sprite,Math.round(x-ANCHOR_X),Math.round(y-ANCHOR_Y));return true;
    }
  };
}
const TABS=[['game','ゲーム'],['characters','キャラクター'],['buildings','建物'],['info','各種情報']];
const BUILDINGS=[
 ['camp','野営地','集落'],['wall','木壁','建築'],['bed','寝床','家具'],['wall-plan','木壁・設計図','建築'],['bed-plan','寝床・設計図','家具'],['water','飲水地点','資源'],
 ['temple','古代神殿','遺跡'],['ruins','崩壊した回廊','遺跡'],['shrine','森の祠','遺跡'],['plaza','石像の広場','遺跡'],['statue','石像','遺跡'],['stone','石柱','遺跡'],['bridge','木製の橋','地物'],['crystalGarden','水晶の庭園','地物'],['waterfall','白霧の滝','地物']
];
const esc=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number.isFinite(n)?n.toLocaleString('ja-JP'):'—';
const pct=n=>Number.isFinite(n)?Math.round(n)+'%':'—';
const pos=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)?Math.floor(p.x)+', '+Math.floor(p.y):'—';
const labels={wood:'木材',stone:'石材',food:'食料',water:'飲水',off:'休業',build:'建築',camp:'野営地',gather:'採集',deliver:'運搬',eat:'食事',drink:'飲水',rest:'休息',buildDeliver:'資材運搬',buildWork:'施工'};
const tr=values=>'<tr>'+values.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>';
function table(headers,rows){return '<div class="dev-table-wrap"><table><thead><tr>'+headers.map(x=>'<th scope="col">'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+(rows.length?rows.join(''):'<tr><td colspan="'+headers.length+'">該当データなし</td></tr>')+'</tbody></table></div>';}
const css=[
 '#developer-tools{--bg:#152321;--panel:#1e302b;--line:#41564b;--accent:#d5bb80;--text:#e8e9db;--muted:#a8baad;position:fixed;inset:0 0 auto;z-index:20;background:var(--bg);color:var(--text);font-family:"Yu Gothic",Meiryo,"Noto Sans JP",system-ui,sans-serif;font-size:14px;line-height:1.5;box-shadow:0 2px 10px #0006;}',
 '#developer-tools *{box-sizing:border-box} #developer-tools [hidden]{display:none!important}',
 '#dev-header{min-height:52px;display:flex;align-items:end;gap:12px;padding:8px 14px 0;border-bottom:1px solid var(--line);background:var(--bg);flex-wrap:wrap;}',
 '.dev-brand{align-self:center;display:flex;align-items:center;gap:8px;margin-right:3px;font-weight:700;letter-spacing:.04em;white-space:nowrap}.dev-brand small{font-size:10px;color:var(--accent);border:1px solid #766848;padding:1px 5px;border-radius:3px}',
 '#dev-tabs{display:flex;gap:4px;align-items:end;flex:1;min-width:0}.dev-tab{border:1px solid var(--line);border-bottom:0;background:#25362f;color:#c5d0c3;border-radius:5px 5px 0 0;padding:8px 18px;font:inherit;white-space:nowrap;cursor:pointer}.dev-tab[aria-selected="true"]{background:#394b38;color:#f6e3ae;border-color:#8c996d;box-shadow:inset 0 2px var(--accent);font-weight:700}.dev-tab:hover{background:#405148}.dev-head-note{align-self:center;color:var(--muted);font-size:11px;padding-bottom:3px;white-space:nowrap}',
 '#dev-panel{position:fixed;inset:var(--dev-header,52px) 0 0;background:#12201d;overflow:auto;overscroll-behavior:contain;padding:20px 24px 32px;scrollbar-color:#516758 #172522;}',
 '.dev-content{max-width:1500px;margin:auto}.dev-title{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:18px}.dev-title h1{font-size:25px;margin:0 0 5px;color:#f3e5bd}.dev-title p{margin:0;color:var(--muted);font-size:13px}.dev-controls{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.dev-controls label{display:flex;align-items:center;gap:6px;color:#c6d3c7;white-space:nowrap}',
 '#developer-tools button:not(.dev-tab),#developer-tools select{font:inherit;color:var(--text);background:#31463a;border:1px solid #64765f;padding:7px 10px;border-radius:4px;cursor:pointer}#developer-tools button:not(.dev-tab):hover{background:#435740}#developer-tools button:focus-visible,#developer-tools select:focus-visible,#developer-tools input:focus-visible{outline:2px solid #e6cd8d;outline-offset:2px}',
 '.dev-status{color:#cdd8c7;font-size:12px;white-space:nowrap}.dev-section{margin-top:24px}.dev-section h2{font-size:17px;margin:0 0 10px;color:#eadbb1}.dev-muted{font-size:12px;color:var(--muted)}',
 '.dev-card{background:var(--panel);border:1px solid var(--line);border-radius:7px;padding:13px;min-width:0}.dev-card h2,.dev-card h3{margin:0 0 6px;color:#f2e5c2;font-size:16px}.dev-card p{font-size:13px;color:#b8c9ba;margin:6px 0}.dev-chip{display:inline-block;border:1px solid #71815c;color:#e1cd97;padding:2px 6px;border-radius:3px;font-size:12px;margin-right:6px}',
 '.dev-character-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.dev-char-row{display:grid;grid-template-columns:132px minmax(0,1fr);gap:12px}.dev-sprite-field{height:130px;background:repeating-linear-gradient(135deg,#253b2c 0 14px,#293f30 14px 28px);border:1px solid #4c6250;border-radius:4px;display:flex;align-items:center;justify-content:center;gap:12px}.dev-sprite-field figure,.dev-frames figure{margin:0;text-align:center}.dev-sprite-field figcaption,.dev-frames figcaption{font-size:10px;color:#c6d4c3}.dev-sprite-field canvas,.dev-frames canvas{display:block;width:32px;height:48px;image-rendering:pixelated;cursor:default;margin:auto}.dev-sprite-field canvas[data-large]{width:64px;height:96px}.dev-frames{display:flex;gap:12px;align-items:center;justify-content:space-around;padding:7px 4px;margin:9px 0;background:#182a23;border-radius:4px;flex-wrap:wrap}.dev-swatch{display:inline-block;width:16px;height:16px;margin-right:4px;border:1px solid #ffffff28;border-radius:2px;vertical-align:middle}.dev-try{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px}.dev-try button{font-weight:600}.dev-applied{font-size:12px;color:#dfcc96}',
 '.dev-building-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(178px,1fr));gap:10px}.dev-building-card canvas{width:168px;height:156px;max-width:100%;object-fit:contain;background:#273c2e;border:1px solid #455e4b;border-radius:4px;image-rendering:pixelated;cursor:default;margin:0 auto 8px}.dev-building-card h3{font-size:14px}.dev-building-card p{font-size:11px;margin:3px 0}',
 '.dev-table-wrap{overflow:auto;border:1px solid var(--line);border-radius:5px}.dev-table-wrap table{width:100%;border-collapse:collapse;text-align:left;font-size:13px;white-space:nowrap}.dev-table-wrap th{background:#293d32;color:#d6e0cb;font-weight:600}.dev-table-wrap td,.dev-table-wrap th{padding:8px 10px;border-bottom:1px solid #354b40}.dev-table-wrap tr:last-child td{border-bottom:0}.dev-table-wrap tbody tr:nth-child(even){background:#1c2c26}',
 '.dev-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px}.dev-metric{background:var(--panel);border:1px solid var(--line);padding:12px;border-radius:5px}.dev-metric span{font-size:12px;color:var(--muted);display:block}.dev-metric strong{font-size:23px;color:#f1e4b9;font-weight:600;font-variant-numeric:tabular-nums}.dev-info-cols{display:grid;grid-template-columns:1fr 1fr;gap:16px}.dev-release-link{color:#d5bd84;text-decoration:underline}',
 '@media(max-width:900px){.dev-head-note{display:none}.dev-character-grid{grid-template-columns:1fr}#dev-panel{padding:14px}.dev-info-cols{grid-template-columns:1fr}.dev-tab{padding:8px 12px}}',
 '@media(max-width:600px){#dev-header{padding:5px 6px 0;gap:4px}.dev-brand{font-size:11px}#dev-tabs{flex:0 0 100%;gap:3px}.dev-tab{flex:1;padding:7px 4px;font-size:12px;text-align:center}.dev-title h1{font-size:20px}.dev-char-row{grid-template-columns:116px minmax(0,1fr)}.dev-sprite-field{gap:4px}.dev-building-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.dev-info-cols{display:block}}'
].join('\n');
function createWorkspace(game,doc,win){
  if(!game?.developerInfo?.()||doc.getElementById('developer-tools'))return null;
  const art=createCharacterArt(doc);win.__devCharacterArt=art;
  let active='game',live=false,targetId='player',face='front',previewPose='idle',animTick=0,headerHeight=52;
  const root=doc.createElement('div');root.id='developer-tools';
  const style=doc.createElement('style');style.textContent=css;doc.head.appendChild(style);
  root.innerHTML='<header id="dev-header"><div class="dev-brand">GRIT-LAND <small>DEV</small></div><nav id="dev-tabs" role="tablist" aria-label="開発専用タブ">'+TABS.map(([id,label])=>'<button id="dev-tab-'+id+'" class="dev-tab" type="button" data-tab="'+id+'" role="tab" aria-controls="dev-panel" aria-selected="'+(id==='game')+'" tabindex="'+(id==='game'?'0':'-1')+'">'+label+'</button>').join('')+'</nav><span class="dev-head-note">開発専用 · 製品版では非表示</span></header><section id="dev-panel" role="tabpanel" aria-label="開発情報" hidden></section>';
  doc.body.appendChild(root);
  const header=root.querySelector('#dev-header'),panel=root.querySelector('#dev-panel');
  function syncLayout(){
    headerHeight=Math.ceil(header.getBoundingClientRect().height)||52;
    root.style.setProperty('--dev-header',headerHeight+'px');
    game.configureDeveloperView(active,headerHeight,live);
  }
  function controls(){
    return '<div class="dev-controls"><label><input type="checkbox" data-live-run '+(live?'checked':'')+'> ゲーム進行を続ける</label><span class="dev-status" data-run-status></span></div>';
  }
  function top(title,description){return '<div class="dev-title"><div><h1>'+title+'</h1><p>'+description+'</p></div>'+controls()+'</div>';}
  function actorOptions(){
    return game.developerInfo().actors.map(a=>'<option value="'+esc(a.id)+'" '+(a.id===targetId?'selected':'')+'>'+esc(a.name)+'</option>').join('');
  }
  function frameCanvas(d,pose,large=false,anim=false){
    return '<canvas width="'+FW+'" height="'+FH+'" data-sprite="'+d.id+'" data-pose="'+pose+'" '+(large?'data-large ':'')+(anim?'data-anim ':'')+'aria-label="'+esc(d.name)+' '+esc(pose)+'"></canvas>';
  }
  function characterHTML(){
    return top('キャラクター','候補のグラフィックと実際の住民状態を比較できます。試着は見た目のみ。役割・能力・セーブには影響しません。')+
    '<div class="dev-controls"><label>試着する人物 <select data-actor>'+actorOptions()+'</select></label><label>向き <select data-face>'+[['front','正面'],['right','右向き'],['left','左向き'],['back','背面']].map(([id,n])=>'<option value="'+id+'" '+(face===id?'selected':'')+'>'+n+'</option>').join('')+'</select></label><label>拡大プレビュー <select data-preview-pose>'+[['idle','待機'],['walk','歩行アニメーション'],['carry','運搬']].map(([id,n])=>'<option value="'+id+'" '+(previewPose===id?'selected':'')+'>'+n+'</option>').join('')+'</select></label><button data-action="reset-look">元の外見に戻す</button><button data-action="reset-all">全員を元に戻す</button></div>'+
    '<section class="dev-section"><h2>デザイン候補 A–D</h2><p class="dev-muted">32×48 px / 足元アンカー共通 / 左右・正面・背面 / 待機・歩行2フレーム・運搬。実際のゲーム用レンダラーと共通です。</p><div class="dev-character-grid">'+DESIGNS.map(d=>
      '<article class="dev-card"><div class="dev-char-row"><div class="dev-sprite-field"><figure>'+frameCanvas(d,'idle',true,true)+'<figcaption>2×</figcaption></figure><figure>'+frameCanvas(d,'idle',false,true)+'<figcaption>1×</figcaption></figure></div><div><h3><span class="dev-chip">案 '+d.id+'</span>'+esc(d.name)+'</h3><p>'+esc(d.description)+'</p><p>'+esc(d.silhouette)+'</p><p>'+d.colors.map(c=>'<span class="dev-swatch" style="background:'+c+'"></span>').join('')+esc(d.tone)+'</p></div></div><div class="dev-frames">'+[['idle','待機'],['walk-a','歩行1'],['walk-b','歩行2'],['carry','運搬']].map(([p,n])=>'<figure>'+frameCanvas(d,p)+'<figcaption>'+n+'</figcaption></figure>').join('')+'</div><div class="dev-try"><button data-action="try-look" data-id="'+d.id+'">この案をゲームで試す</button><span class="dev-applied" data-applied="'+d.id+'"></span></div></article>'
    ).join('')+'</div></section><section class="dev-section"><h2>現在の人物・行動</h2><div data-character-live></div></section>';
  }
  function buildingHTML(){
    return top('建物','現行ゲームの描画関数をそのまま使用したグラフィック一覧。設計図・完成状態と現在の建築状況を確認できます。')+
      '<div class="dev-controls"><button data-action="refresh-buildings">グラフィックを再描画</button><span class="dev-muted">現在の時間帯パレットを使用 / カタログの画像は配置や資材を変更しません</span></div><section class="dev-section"><h2>グラフィック一覧</h2><div class="dev-building-grid">'+BUILDINGS.map(([id,n,k])=>'<article class="dev-card dev-building-card"><canvas width="168" height="156" data-building="'+id+'" aria-label="'+esc(n)+'"></canvas><h3>'+esc(n)+'</h3><p>'+esc(k)+'</p></article>').join('')+'</div></section><section class="dev-section"><h2>実際の建築区画・必要資材</h2><div data-building-live></div></section>';
  }
  function infoHTML(){
    return top('各種情報','シミュレーションの現在値を読み取り専用で確認できます。画面を切り替えてもゲームを再起動しません。')+
      '<section class="dev-section"><div data-info-metrics></div></section><div class="dev-info-cols"><section class="dev-section"><h2>資源・予約</h2><div data-info-stock></div></section><section class="dev-section"><h2>世界・表示</h2><div data-info-world></div></section></div><section class="dev-section"><h2>資源採集地点</h2><div data-info-sites></div></section><section class="dev-section"><h2>作業予約</h2><div data-info-reservations></div></section><section class="dev-section"><h2>ランドマーク</h2><div data-info-landmarks></div></section><section class="dev-section"><h2>開発版と公開版</h2><p class="dev-muted">このタブは開発専用です。<a class="dev-release-link" href="?release=1">タブなしの表示を開く</a>（表示確認用。実際の配布では専用ビルドを使用）。</p></section>';
  }
  function drawCharacters(){
    if(active!=='characters')return;
    for(const c of panel.querySelectorAll('canvas[data-sprite]')){
      const g=c.getContext('2d');g.clearRect(0,0,FW,FH);
      const p=c.hasAttribute('data-anim')?(previewPose==='walk'?(animTick%2===0?'walk-a':'walk-b'):previewPose):c.dataset.pose;
      art.draw(g,c.dataset.sprite,ANCHOR_X,ANCHOR_Y,face,p);
    }
  }
  function drawBuildings(){
    if(active!=='buildings')return;
    for(const c of panel.querySelectorAll('canvas[data-building]'))game.renderDeveloperBuilding(c.dataset.building,c);
  }
  function update(selector,html){const el=panel.querySelector(selector);if(el)el.innerHTML=html;}
  function refresh(){
    if(active==='game')return;
    const state=game.getState(),d=game.developerInfo(),c=state.colony;
    const status=panel.querySelector('[data-run-status]');
    if(status)status.textContent=!d.started?'ゲーム開始前':live?(state.simSpeed===0?'ゲーム本体が停止中':'ゲーム進行中'):'確認中は一時停止';
    if(active==='characters'){
      const byId=Object.fromEntries(c.pawns.map(p=>[p.id,p]));
      update('[data-character-live]',table(['人物','デザイン','座標','行動','食事','飲水','休息','担当'],d.actors.map(a=>{
        const p=byId[a.id],look=d.appearance[a.id];
        return tr([a.name,look?look+' '+designById[look].name:'現行',pos(a),a.action,p?pct(p.food):'—',p?pct(p.thirst):'—',p?pct(p.rest):'—',p?(labels[p.priority]||p.priority):'探索']);
      })));
      for(const e of panel.querySelectorAll('[data-applied]'))e.textContent=d.appearance[targetId]===e.dataset.applied?'この人物に適用中':'';
    }else if(active==='buildings'){
      update('[data-building-live]',table(['区画ID','種類','座標','状態','資材','施工'],d.plots.map(p=>tr([p.id,p.label||p.kind,pos(p),({empty:'未指定',planned:'設計図・施工中',built:'完成'})[p.status]||p.status,p.materials+'/'+p.cost,pct(p.progress/p.seconds*100)]))));
    }else{
      const metrics=[['シミュレーションTick',fmt(state.simTick)],['速度',state.simSpeed===0?'停止':state.simSpeed+'倍'],['住民',fmt(c.pawns.length)],['探索',pct(state.exploration)],['発見',state.discovered.length+'/'+state.reachable.length],['直近ゲーム画面FPS',Number.isFinite(state.fps)?Math.round(state.fps):'—']];
      update('[data-info-metrics]','<div class="dev-metrics">'+metrics.map(([k,v])=>'<div class="dev-metric"><span>'+esc(k)+'</span><strong>'+esc(v)+'</strong></div>').join('')+'</div>');
      update('[data-info-stock]',table(['資源','在庫','予約'],Object.entries(c.stock).map(([k,v])=>tr([labels[k]||k,fmt(v),k==='wood'?fmt(c.woodReserved):k==='food'?fmt(c.mealsReserved):k==='water'?fmt(c.drinksReserved):'—']))));
      const minute=Math.floor(state.dayClock*6)%1440,h=String(Math.floor(minute/60)).padStart(2,'0'),m=String(minute%60).padStart(2,'0');
      update('[data-info-world]',table(['項目','値'],[['場所',state.area],['ゲーム内時刻',h+':'+m],['時間モード',state.timeMode],['天候',state.weather],['マップ',game.map.width+' × '+game.map.height],['探索済みセル',fmt(d.exploredCount)+' / '+fmt(d.worldCells)],['オブジェクト総数',fmt(Object.values(d.objects).reduce((a,b)=>a+b,0))],['視点倍率',pct(state.camera.zoom*100)],['旅人座標',pos(state.player)],['カメラ座標',pos(state.camera)],['移動経路長',fmt(state.player.pathLength)],['選択対象',state.selected.join(', ')||'なし'],['音声',state.muted?'OFF':'ON']].map(tr)));
      update('[data-info-sites]',table(['地点ID','種類','座標','残量','最大'],d.sites.map(s=>tr([s.id,labels[s.kind]||s.kind,pos(s),fmt(s.amount),fmt(s.max)]))));
      const names=Object.fromEntries(d.actors.map(a=>[a.id,a.name]));
      update('[data-info-reservations]',table(['対象ID','住民'],c.reservations.map(r=>tr([r.siteId,names[r.pawnId]||r.pawnId]))));
      const discovered=new Set(state.discovered);
      update('[data-info-landmarks]',table(['名称','座標','発見','初期到達性'],game.map.landmarks.map(l=>tr([l.name,pos(l),discovered.has(l.id)?'済':'未',state.reachable.find(r=>r.id===l.id)?.reachable?'可':'不可']))));
    }
  }
  function setTab(id){
    if(!TABS.some(t=>t[0]===id))return false;
    active=id;syncLayout();
    for(const b of root.querySelectorAll('[data-tab]')){const on=b.dataset.tab===id;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;}
    panel.hidden=id==='game';panel.setAttribute('aria-labelledby','dev-tab-'+id);
    panel.innerHTML=id==='game'?'':'<div class="dev-content">'+(id==='characters'?characterHTML():id==='buildings'?buildingHTML():infoHTML())+'</div>';
    panel.scrollTop=0;refresh();drawCharacters();drawBuildings();return true;
  }
  root.addEventListener('click',e=>{
    const tab=e.target.closest?.('[data-tab]');if(tab){setTab(tab.dataset.tab);if(tab.dataset.tab==='game')tab.blur?.();return;}
    const b=e.target.closest?.('[data-action]');if(!b)return;
    if(b.dataset.action==='try-look'){game.setDeveloperAppearance(targetId,b.dataset.id);setTab('game');return;}
    if(b.dataset.action==='reset-look')game.setDeveloperAppearance(targetId,null);
    if(b.dataset.action==='reset-all')for(const a of game.developerInfo().actors)game.setDeveloperAppearance(a.id,null);
    if(b.dataset.action==='refresh-buildings')drawBuildings();
    refresh();
  });
  root.addEventListener('change',e=>{
    const el=e.target;
    if(el.hasAttribute('data-live-run')){live=el.checked;syncLayout();refresh();}
    else if(el.hasAttribute('data-actor')){if(game.developerInfo().actors.some(a=>a.id===el.value))targetId=el.value;refresh();}
    else if(el.hasAttribute('data-face')){face=el.value;drawCharacters();}
    else if(el.hasAttribute('data-preview-pose')){previewPose=el.value;drawCharacters();}
  });
  root.addEventListener('keydown',e=>{
    const b=e.target.closest?.('[data-tab]');if(!b||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();const i=TABS.findIndex(t=>t[0]===b.dataset.tab),n=e.key==='Home'?0:e.key==='End'?TABS.length-1:(i+(e.key==='ArrowRight'?1:-1)+TABS.length)%TABS.length;
    setTab(TABS[n][0]);root.querySelector('#dev-tab-'+TABS[n][0])?.focus();
  });
  win.addEventListener('resize',syncLayout);
  if(typeof win.ResizeObserver==='function')new win.ResizeObserver(syncLayout).observe(header);
  win.setInterval(()=>{if(active!=='game')refresh();},500);
  win.setInterval(()=>{if(active==='characters'&&previewPose==='walk'){animTick++;drawCharacters();}},180);
  setTab('game');
  return {setTab,refresh,drawCharacters,drawBuildings,get active(){return active;}};
}
const exported={createCharacterArt,createWorkspace,DESIGNS,TABS,BUILDINGS};
if(typeof module==='object'&&module.exports)module.exports=exported;
else if(global?.document&&!new URLSearchParams(global.location.search).has('release')){
  global.__devWorkspace=createWorkspace(global.__game,global.document,global);
}
})(typeof window==='undefined'?null:window);
