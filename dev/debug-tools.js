/* Developer-only workspace. This script is excluded from release builds.
   It is deliberately separate from the game's Canvas HUD and saved data. */
(function(global){
'use strict';
// Face selection studies use the approved shared stick-limb renderer.
// Ten face studies: five hand-authored head silhouettes, two facial treatments each.
// All use the same hair and skin palette; the body stays identical during comparison.
const FW=48,FH=56,ANCHOR_X=24,ANCHOR_Y=54;
const mask=src=>src.trim().split(/\s+/);
const shapes={
 round:{
  hair:mask('.....ooooo..... ...oHHHHHHHo... ..oHjjHHHHHho.. .oHjjHHHHHHhho. oHHHHHHHHHHhhho oHHHHHHHHHHhhho oHHHhHHHHHHhhho oHHHhHHHHHHhhho oHHhhHHHHHHhhho .ohhHHHHHHhho. .ohhhHHHHhhho. ..ohhhhhhhho.. ...ohhhhhho... .....ooooo.....'),
  side:mask('....oooooo..... ..oHHHHHHHHo... .oHjjHHHHHHhho. oHjjHHHHHHHhhho oHHHHHHHHHHhhho oHHHHHHHHHHhhho oHHHhHHHHHHhhho oHHHhHHHHHHhhho oHHhhHHHHHHhhho .ohhhHHHHHhhho. ..ohhhHHHhhho.. ...ohhhhhhoo... ....ohhhhho.... .....ooooo.....'),
  skin:mask('..StttSS... .sStttSSSs. sSSSSSSSSSs sSSSSSSSSSs sSSSSSSSSSs .sSSSSSSSs. ..sSSSSSs.. ...sssss... ....ooo....'),
  profile:mask('..StttSS.. .sStttSSs. sSSSSSSSSs sSSSSSSSSs .sSSSSSSSt .sSSSSSSs. ..sSSSSs.. ...ssss... ....oo....')
 },
 neat:{
  hair:mask('....ooooooo.... ...oHHHHHHHho.. ..oHjjHHHHHhho. .oHHjHHHHHHhhho .oHHHHHHHHHhhho .oHHHHHHHHHhhho .oHHHHHHHHHhhho .oHHHHHHHHHhhho .ohhHHHHHHHhhho ..ohhHHHHhhho.. ..ohhhhhhhhho.. ...ohhhhhhho... ....ohhhhho.... .....ooooo.....'),
  side:mask('...oooooooo.... ..oHHHHHHHHo... .oHjjHHHHHHhho. .oHHjHHHHHHhhho .oHHHHHHHHHhhho .oHHHHHHHHHhhho .oHHHHHHHHHhhho .ohhHHHHHHHhhho .ohhHHHHHHHhhho ..ohhhHHHHhho.. ...ohhhhhhhho.. ...ohhhhhhho... ....ohhhhho.... .....ooooo.....'),
  skin:mask('..StttSSS.. .sStttSSSs. sSSSSSSSSSs sSSSSSSSSSs sSSSSSSSSSs .sSSSSSSSs. .sSSSSSSSs. ..sssssss.. ...ooooo...'),
  profile:mask('..StttSSS. .sStttSSSs sSSSSSSSSs sSSSSSSSSs .sSSSSSSSt .sSSSSSSs. ..sSSSSs.. ..sssss... ...ooo....')
 },
 bob:{
  hair:mask('....ooooooo.... ..oHHHHHHHHHHo.. .oHjjHHHHHHHHho. oHjjHHHHHHHHHhho oHHHHHHHHHHHHhho oHHHHHHHHHHHHhho oHHHHHHHHHHHHhho oHHhHHHHHHHHHhho oHHhHHHHHHHHHhho oHhhHHHHHHHHHhho oHhhHHHHHHHHHhho .ohhhHHHHHHHhho. .ohhhHHHHHHhhho. ..ooooooooooo..'),
  side:mask('....ooooooo.... ..oHHHHHHHHHHo.. .oHjjHHHHHHHHho. oHjjHHHHHHHHHhho oHHHHHHHHHHHHhho oHHHHHHHHHHHHhho oHHHHHHHHHHHHhho oHHhHHHHHHHHHhho oHHhHHHHHHHHHhho oHhhHHHHHHHHHhho oHhhHHHHHHHHHhho .ohhhHHHHHHHhho. .ohhhHHHHHHhhho. ..ooooooooooo..'),
  skin:mask('...SttSS... ..sSttSSSs. .sSSSSSSSs. .sSSSSSSSs. .sSSSSSSSs. ..sSSSSSs.. ...sSSSs... ....sss.... ....ooo....'),
  profile:mask('...SttSS.. ..sSttSSs. .sSSSSSSSs .sSSSSSSSs .sSSSSSSSt ..sSSSSSs. ...sSSSs.. ....sss... ....ooo...')
 },
 swept:{
  hair:mask('...ooo..ooo.... ..oHHHooHHHo... .oHjjHHHHHHHho. oHjjHHHHHHHHhho oHHjHHHHHHHHhho oHHHHHHHHHHHhho oHHHHHHHHHHHhho oHHhHHHHHHHHhho .ohhHHHHHHHhho. .ohhHHHHHHHhho. ..ohhhHHHHhho.. ...ohhhhhho... ....ohhhhho.... .....ooooo.....'),
  side:mask('...oooo........ ..oHHHooooo.... .oHjjHHHHHHo... oHjjHHHHHHHHho. oHHjHHHHHHHHhho oHHHHHHHHHHHhho oHHHHHHHHHHHhho oHHhHHHHHHHHhho .ohhHHHHHHHhho. .ohhHHHHHHHhho. ..ohhhHHHHhho.. ...ohhhhhho... ....ohhhhho.... .....ooooo.....'),
  skin:mask('....ttSS... ...SttSSSs. .sStSSSSSSs .sSSSSSSSSs .sSSSSSSSSs ..sSSSSSSs. ...sSSSSs.. ....ssss... ....ooo....'),
  profile:mask('...SttSS.. ..sSttSSs. .sSSSSSSSs .sSSSSSSSs .sSSSSSSSt ..sSSSSSs. ...sSSSs.. ....sss... ....ooo...')
 },
 curls:{
  hair:mask('....oo.ooo..... ..ooHHoHHHoo... .oHjHHHHHHHHo.. ooHjjHHjHHHHhoo oHjHHHHHHHHHHho oHHHHHhHHHHHHho oHHHhHHHHHHHHho oHHHHHHhHHHHHho oHHhhHHHHHHhhho .oHhHHhHHHHhho. .ohhHHHHHHhhho. ..ohhhhhhhhho.. ...ohhhhhho... .....ooooo.....'),
  side:mask('...ooo.ooo..... ..oHHHoHHHoo... .oHjHHHHHHHHo.. ooHjjHHjHHHHhoo oHjHHHHHHHHHHho oHHHHHhHHHHHHho oHHHhHHHHHHHHho oHHHHHHhHHHHHho oHHhhHHHHHHhhho .oHhHHhHHHHhho. .ohhHHHHHHhhho. ..ohhhhhhhhho.. ...ohhhhhho... .....ooooo.....'),
  skin:mask('..StttSS... .sStttSSSs. sSSSSSSSSSs sSSSSSSSSSs sSSSSSSSSSs .sSSSSSSSs. ..sSSSSSs.. ...sssss... ....ooo....'),
  profile:mask('..StttSS.. .sStttSSs. sSSSSSSSSs sSSSSSSSSs .sSSSSSSSt .sSSSSSSs. ..sSSSSs.. ...ssss... ....oo....')
 }
};
const featureSets=[
 {id:'F01',name:'ベーシック',description:'小さな点の目と自然な丸顔。',shape:'round',front:[[-2,8,'e'],[2,8,'e']],right:[[3,8,'e']]},
 {id:'F02',name:'にっこり',description:'頬の色と小さな口で優しい印象。',shape:'round',front:[[-3,8,'e'],[3,8,'e'],[-4,10,'r'],[4,10,'r'],[-1,10,'s'],[0,11,'e'],[1,10,'s']],right:[[4,8,'e'],[3,10,'r'],[4,11,'s']]},
 {id:'F03',name:'きりっとした目',description:'細い横長の目、整った短髪。',shape:'neat',front:[[-3,8,'e'],[-2,8,'e'],[2,8,'e'],[3,8,'e'],[0,11,'s']],right:[[3,8,'e'],[4,8,'e'],[4,11,'s']]},
 {id:'F04',name:'おだやかな大人',description:'短髪と眉、顎を少し引き締めた顔。',shape:'neat',front:[[-3,7,'h'],[-2,7,'h'],[2,7,'h'],[3,7,'h'],[-2,9,'e'],[2,9,'e'],[-2,11,'s'],[-1,11,'h'],[0,11,'s'],[1,11,'h'],[2,11,'s']],right:[[3,7,'h'],[4,7,'h'],[4,9,'e'],[3,11,'h']]},
 {id:'F05',name:'やわらかい目',description:'丸い髪の輪郭と縦長の小さな目。',shape:'bob',front:[[-2,7,'e'],[-2,8,'e'],[2,7,'e'],[2,8,'e']],right:[[4,7,'e'],[4,8,'e']]},
 {id:'F06',name:'眠たげ',description:'前髪と目の位置を低くして穏やかに。',shape:'bob',front:[[-3,9,'e'],[-2,9,'e'],[2,9,'e'],[3,9,'e'],[0,11,'s']],right:[[3,9,'e'],[4,9,'e'],[4,11,'s']]},
 {id:'F07',name:'明るい表情',description:'動きのある前髪と、縦に長い目。',shape:'swept',front:[[-2,7,'e'],[-2,8,'e'],[2,7,'e'],[2,8,'e'],[0,11,'e']],right:[[4,7,'e'],[4,8,'e'],[4,11,'e']]},
 {id:'F08',name:'すっきり顔',description:'横に流した髪と控えめな目・口。',shape:'swept',front:[[-2,9,'e'],[2,9,'e'],[0,11,'s']],right:[[4,9,'e'],[4,11,'s']]},
 {id:'F09',name:'元気な丸顔',description:'ふんわりした髪、少し離れた目と頬。',shape:'curls',front:[[-3,8,'e'],[3,8,'e'],[-4,10,'r'],[4,10,'r'],[0,10,'s']],right:[[4,8,'e'],[2,10,'r']]},
 {id:'F10',name:'ミニマル',description:'ふんわりした輪郭に目だけを描いた顔。',shape:'curls',front:[[-2,9,'e'],[2,9,'e']],right:[[4,9,'e']]}
];
// Centered 17x14 head pixels. Foreground face windows have separate front/profile shapes.
function buildHead(shape,view,features){
 const g=Array.from({length:14},()=>Array(17).fill('.'));
 function stamp(rows,cx,top){
  const width=Math.max(...rows.map(r=>r.length));
  rows.forEach((r,i)=>{const left=8+cx-Math.floor(width/2)+Math.floor((width-r.length)/2);
   for(let j=0;j<r.length;j++)if(r[j]!=='.'){
    if(top+i<0||top+i>=14||left+j<0||left+j>=17)throw Error('face mask exceeds 17x14');
    g[top+i][left+j]=r[j];
   }
  });
 }
 stamp(view==='right'?shape.side:shape.hair,0,0);
 if(view!=='back'){
  stamp(view==='right'?shape.profile:shape.skin,view==='right'?2:0,5);
  for(const [x,y,k] of features){
   const i=x+8;
   if(!'sStr'.includes(g[y]?.[i]||''))throw Error('face feature not on skin '+view+'/'+x+','+y+' '+g[y]?.[i]);
   g[y][i]=k;
  }
 }
 return g.map(row=>row.join(''));
}
const FACE_DESIGNS=Object.freeze(featureSets.map(f=>{
 const sh=shapes[f.shape];
 return Object.freeze({id:f.id,name:f.name,description:f.description,heads:{front:buildHead(sh,'front',f.front),right:buildHead(sh,'right',f.right),back:buildHead(sh,'back',[])}});
}));
function createCharacterArt(doc,runtime){
 if(!runtime?.createCharacterArt)throw Error('runtime character renderer unavailable');
 return runtime.createCharacterArt(doc,FACE_DESIGNS);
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
 '.dev-character-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.dev-char-row{display:grid;grid-template-columns:260px minmax(0,1fr);gap:12px}.dev-sprite-field{height:248px;background:repeating-linear-gradient(135deg,#253b2c 0 14px,#293f30 14px 28px);border:1px solid #4c6250;border-radius:4px;display:flex;align-items:center;justify-content:center;gap:12px}.dev-sprite-field figure,.dev-frames figure{margin:0;text-align:center}.dev-sprite-field figcaption,.dev-frames figcaption{font-size:10px;color:#c6d4c3}.dev-sprite-field canvas,.dev-frames canvas{display:block;width:48px;height:56px;image-rendering:pixelated;cursor:default;margin:auto}.dev-sprite-field canvas[data-large]{width:192px;height:224px}.dev-frames canvas{width:96px;height:112px}.dev-frames{display:flex;gap:12px;align-items:center;justify-content:space-around;padding:7px 4px;margin:9px 0;background:#182a23;border-radius:4px;flex-wrap:wrap}.dev-swatch{display:inline-block;width:16px;height:16px;margin-right:4px;border:1px solid #ffffff28;border-radius:2px;vertical-align:middle}.dev-try{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px}.dev-try button{font-weight:600}.dev-applied{font-size:12px;color:#dfcc96}',
 '.dev-face-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(235px,1fr));gap:12px}.dev-face-card{display:flex;flex-direction:column}.dev-face-card p{flex:1;min-height:39px}.dev-face-visual{height:130px;display:flex;align-items:center;justify-content:center;gap:12px;background:#2c4534;border:1px solid #4b6651;border-radius:4px;margin-top:5px}.dev-face-visual figure{margin:0;text-align:center}.dev-face-visual canvas{display:block;width:48px;height:56px;margin:auto;image-rendering:pixelated;cursor:default}.dev-face-visual canvas[data-head]{width:126px;height:96px}.dev-face-visual figcaption{font-size:11px;color:#c6d4c3;margin-top:4px}.dev-face-card .dev-try{margin-top:4px}.dev-face-card .dev-try button{width:100%;font-size:12px}',
 '.dev-building-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(178px,1fr));gap:10px}.dev-building-card canvas{width:168px;height:156px;max-width:100%;object-fit:contain;background:#273c2e;border:1px solid #455e4b;border-radius:4px;image-rendering:pixelated;cursor:default;margin:0 auto 8px}.dev-building-card h3{font-size:14px}.dev-building-card p{font-size:11px;margin:3px 0}',
 '.dev-table-wrap{overflow:auto;border:1px solid var(--line);border-radius:5px}.dev-table-wrap table{width:100%;border-collapse:collapse;text-align:left;font-size:13px;white-space:nowrap}.dev-table-wrap th{background:#293d32;color:#d6e0cb;font-weight:600}.dev-table-wrap td,.dev-table-wrap th{padding:8px 10px;border-bottom:1px solid #354b40}.dev-table-wrap tr:last-child td{border-bottom:0}.dev-table-wrap tbody tr:nth-child(even){background:#1c2c26}',
 '.dev-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px}.dev-metric{background:var(--panel);border:1px solid var(--line);padding:12px;border-radius:5px}.dev-metric span{font-size:12px;color:var(--muted);display:block}.dev-metric strong{font-size:23px;color:#f1e4b9;font-weight:600;font-variant-numeric:tabular-nums}.dev-info-cols{display:grid;grid-template-columns:1fr 1fr;gap:16px}.dev-release-link{color:#d5bd84;text-decoration:underline}',
 '@media(max-width:900px){.dev-head-note{display:none}.dev-character-grid{grid-template-columns:1fr}#dev-panel{padding:14px}.dev-info-cols{grid-template-columns:1fr}.dev-tab{padding:8px 12px}}',
 '@media(max-width:600px){#dev-header{padding:5px 6px 0;gap:4px}.dev-brand{font-size:11px}#dev-tabs{flex:0 0 100%;gap:3px}.dev-tab{flex:1;padding:7px 4px;font-size:12px;text-align:center}.dev-title h1{font-size:20px}.dev-char-row{grid-template-columns: minmax(0,1fr)}.dev-sprite-field{gap:4px}.dev-frames{gap:5px}.dev-frames canvas{width:72px;height:84px}.dev-building-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.dev-info-cols{display:block}}'
].join('\n');
function createWorkspace(game,doc,win){
  if(!game?.developerInfo?.()||doc.getElementById('developer-tools'))return null;
  const art=createCharacterArt(doc,win.GritCharacterArt);win.__devCharacterArt=art;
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
  function frameCanvas(d,head=false){
    return '<canvas width="'+(head?21:FW)+'" height="'+(head?16:FH)+'" data-sprite="'+d.id+'" '+(head?'data-head':'data-anim')+' aria-label="'+esc(d.name)+(head?' 顔の拡大':' ゲーム実サイズ')+'"></canvas>';
  }
  function characterHTML(){
    return top('キャラクター','棒状の手足は採用済み。今回は同じ体・服・色で顔の表現だけを比較します。試着時は対象人物の服と体格を維持します。')+
    '<div class="dev-controls"><label>試着する人物 <select data-actor>'+actorOptions()+'</select></label><label>向き <select data-face>'+[['front','正面'],['right','右向き'],['left','左向き'],['back','背面']].map(([id,n])=>'<option value="'+id+'" '+(face===id?'selected':'')+'>'+n+'</option>').join('')+'</select></label><label>全身プレビュー <select data-preview-pose>'+[['idle','待機'],['walk','歩行アニメーション'],['carry','運搬']].map(([id,n])=>'<option value="'+id+'" '+(previewPose===id?'selected':'')+'>'+n+'</option>').join('')+'</select></label><button data-action="reset-look">元の顔に戻す</button><button data-action="reset-all">全員を元に戻す</button></div>'+
    '<section class="dev-section"><h2>顔のデザイン候補 F01–F10</h2><p class="dev-muted">顔は同じ色で手描きドット比較。顔の拡大とゲーム実サイズを横並びで確認できます。基準体型は従来案A（棒状の手足・約30px高）。</p><div class="dev-face-grid">'+FACE_DESIGNS.map(d=>
      '<article class="dev-card dev-face-card"><h3><span class="dev-chip">'+d.id+'</span>'+esc(d.name)+'</h3><div class="dev-face-visual"><figure>'+frameCanvas(d,true)+'<figcaption>顔の拡大 6×</figcaption></figure><figure>'+frameCanvas(d)+'<figcaption>全身 1×</figcaption></figure></div><p>'+esc(d.description)+'</p><div class="dev-try"><button data-action="try-look" data-id="'+d.id+'">この顔をゲームで試す</button><span class="dev-applied" data-applied="'+d.id+'"></span></div></article>'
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
      const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.imageSmoothingEnabled=false;
      if(c.hasAttribute('data-head')){
        // Crop the actual A-body idle sprite: head begins at native y=24.
        const img=art.frame(c.dataset.sprite,face,'idle');
        g.drawImage(img,14,23,21,16,0,0,21,16);
      }else{
        const p=previewPose==='walk'?(animTick%2===0?'walk-a':'walk-b'):previewPose;
        art.draw(g,c.dataset.sprite,ANCHOR_X,ANCHOR_Y,face,p);
      }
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
        return tr([a.name,look?look+' '+(art.getDesign(look)?.name||'試着'):'標準（棒状の手足）',pos(a),a.action,p?pct(p.food):'—',p?pct(p.thirst):'—',p?pct(p.rest):'—',p?(labels[p.priority]||p.priority):'探索']);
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
    if(b.dataset.action==='try-look'){if(game.setDeveloperAppearance(targetId,b.dataset.id))setTab('game');return;}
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
const exported={createCharacterArt,createWorkspace,FACE_DESIGNS,TABS,BUILDINGS};
if(typeof module==='object'&&module.exports)module.exports=exported;
else if(global?.document&&global.GritCharacterArt&&!new URLSearchParams(global.location.search).has('release')){
  global.__devWorkspace=createWorkspace(global.__game,global.document,global);
}
})(typeof window==='undefined'?null:window);
