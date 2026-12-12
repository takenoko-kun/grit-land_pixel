// Run with node tests/population-smoke.cjs. Synthetic rows only exercise the UI.
// No ticks, saves, or changes to game source files are required.
'use strict';
const {readFileSync}=require('node:fs'),{join}=require('node:path');
const html=readFileSync(join(__dirname,'../index.html'),'utf8');
const code=html.split('<script>')[1].split('</script>')[0];
const events={},nodes={},paint=[];
const listen=(type,fn)=>(events[type]??=[]).push(fn);
function canvas(){
  const ctx=new Proxy({
    measureText:t=>({width:String(t).length*8}),
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    fillText:(text,x,y)=>paint.push({text,x,y})
  },{get:(obj,k)=>obj[k]??(()=>{})});
  return {width:1280,height:720,style:{},getContext:()=>ctx,addEventListener(){},
    getBoundingClientRect:()=>({left:0,top:0,width:1280,height:720})};
}
const document={getElementById:k=>nodes[k]??=canvas(),createElement:canvas},win={document};
// Expose the real draw and input functions within this test instance only.
const instrumented=code.replace('window.__game={',`
  window.test={colony,moveNotices,pointer,paintHud,rosterY,rosterPitch,select:id=>{selected=[id];},drawUI,selectOrMove,setBuildMode,hitTargets,hudRegions,
    state:()=>({residentPage,relationPage,medicalSelected,cleanWorkerId})};
  window.__game={`);
new Function('document','window','innerWidth','innerHeight','addEventListener','requestAnimationFrame','localStorage','performance',instrumented)(
  document,win,1280,720,listen,()=>{},{getItem:()=>null,setItem(){}},{now:()=>0});
const {colony,drawUI,selectOrMove,setBuildMode,hitTargets,hudRegions,state}=win.test;
let checks=0;
function check(ok,label){
  if(!ok)throw Error('FAIL: '+label);
  checks++;
}
const shown=action=>hitTargets.some(t=>t.action===action);
const printed=label=>paint.some(p=>p.text.includes(label));
function render(){
  paint.length=0;
  drawUI();
  if(hitTargets.some(t=>t.x<0||t.x+t.w>1280||t.y<0||t.y+t.h>720))throw Error('Button outside viewport');
}
function click(action){
  const h=hitTargets.find(t=>t.action===action);
  if(!h)throw Error('Button missing: '+action);
  selectOrMove({x:h.x+h.w/2,y:h.y+h.h/2});
  render();
}
function key(key,options={}){
  let intercepted=false;
  events.keydown.forEach(fn=>fn({key,preventDefault(){intercepted=true;},...options}));
  render();
  return intercepted;
}
render();
check(!shown('residents:1'),'initial roster has no paging controls');
const rows=colony.pawns;
while(rows.length<48){
  const n=rows.length+1;
  rows.push({...structuredClone(rows[0]),id:'settler-'+n,name:'住民'+n});
}
// Use deterministic presentation inputs independent of migration, travel and aging.
const reason=colony.controlReason,mood=colony.moodView;
colony.atHome=p=>p.id!=='settler-5';
colony.child=p=>p.id==='settler-6';
colony.controlReason=p=>!colony.atHome(p)?'AWAY':colony.child(p)?'CHILD':reason(p);
colony.moodView=p=>({...mood(p),relationships:rows.filter(q=>p!==q).map(q=>({id:q.id,name:q.name,label:'普通',value:0}))});
const before=JSON.stringify(rows);
render();
check(hudRegions.some(h=>h.x===16&&h.y>435&&h.y+h.h===636),'roster clear of defense and bottom bar');
check(printed('1 / 12')&&!printed('住民48'),'first page of 48 records');
check(!key('PageDown',{target:{closest:()=>true}})&&state().residentPage===0,'focused controls retain keyboard navigation');
const {pointer,paintHud,rosterY,rosterPitch}=win.test;
paintHud(true,0);
check(key('PageUp')&&printed('住民48')&&printed('12 / 12'),'previous wraps to final page');
paint.length=0;paintHud(false,1);
check(printed('住民48'),'paging redraws cached HUD immediately while paused');
pointer.x=50;pointer.y=rosterY()+32+3*rosterPitch()+5;render();
check(paint.some(t=>t.x===294&&t.text.startsWith('住民48 ')),'hover hint identifies last resident on final page');
pointer.x=pointer.y=-999;
click('residents:1');
check(state().residentPage===0,'next wraps to first page');
check(key('PageDown')&&printed('住民5')&&printed('拠点外')&&printed('子ども'),'away and child visible on second page');
const {select,moveNotices}=win.test;
select('settler-1');
for(let i=1;i<=12;i++)moveNotices.record(i,[{id:'settler-5',reason:'AWAY'},{id:'settler-6',reason:'CHILD'}]);
render();
check(moveNotices.state().length===12&&printed('拠点外：1人 / 子ども：1人'),'simultaneous notices retain all orders and reasons');
check(hitTargets.filter(h=>h.action.startsWith('move-notice:')||h.action.startsWith('notice-page:')).every(h=>h.y+h.h<255),'notice list stays above defense controls');
click('notice-page:1');
check(!shown('move-notice:12')&&moveNotices.state().length===12,'notice paging preserves ledger');
select('player');render();
check(hitTargets.filter(t=>t.action.startsWith('move-notice:')||t.action.startsWith('notice-page:')).every(t=>t.y+t.h<rosterY()),'notice buttons clear roster with no defense selection');
click('集落');
check(hitTargets.filter(h=>h.action.startsWith('move-notice:')).every(h=>h.x+h.w<260),'notice list stays clear of management panels');
moveNotices.advance(5);render();
check(!hitTargets.some(h=>h.action.startsWith('notice-page:'))&&moveNotices.state().length===0,'all notices expire after five seconds');
check(printed('住民8')&&!printed('住民9'),'settlement retains visible rows');
click('仕事管理');
check(shown('work-cell:settler-7:stone')&&!shown('work-cell:settler-5:stone')&&!shown('clean-enabled:settler-6'),'only eligible work targets');
click('人物管理');
check(!shown('welcome-migrant'),'initial migrant shortcut hidden after other arrivals');
check(printed('住民6・子ども')&&printed('住民5・拠点外'),'person details use the same page');
click('心情管理');
check(printed('1 / 16')&&paint.filter(t=>t.x===1000&&t.y>260).length===12,'three relationship rows per resident');
click('relations:-1');
check(printed('16 / 16')&&printed('住民48')&&state().residentPage===1,'last relationship page independent of residents');
check(key('PageDown',{shiftKey:true})&&state().relationPage===0,'keyboard relationship navigation');
click('relations:1');
click('residents:1');
check(state().relationPage===0&&state().residentPage===2,'new residents reset relationship page');
click('residents:-1');
click('人物管理');
click('medical');
check(state().medicalSelected==='settler-5'&&!shown('medical-rest:settler-5')&&shown('medical-select:settler-8'),'away patient read-only, fourth selector retained');
click('medical-select:settler-8');
check(shown('medical-rest:settler-8'),'patient action uses selected ID');
click('residents:-1');
click('residents:-1');
click('medical-select:settler-48');
check(state().medicalSelected==='settler-48'&&shown('medical-rest:settler-48'),'last resident reachable in medical panel');
click('仕事管理');
check(shown('work-cell:settler-48:stone')&&!shown('work-cell:settler-1:stone'),'final work row keeps identity');
check(before===JSON.stringify(rows),'reading and paging do not change simulation records');
const old=rows[47].priorities.stone;
click('work-cell:settler-48:stone');
check(rows[47].priorities.stone!==old&&rows[0].priorities.stone===old,'only target changes after priority click');
setBuildMode('clean-manual');render();
click('clean-worker:settler-48');
check(state().cleanWorkerId==='settler-48','manual cleaning selects last resident');
click('residents:1');click('residents:1');
check(!shown('clean-worker:settler-5')&&!shown('clean-worker:settler-6')&&state().cleanWorkerId==='settler-7','cleaning ignores absent and underage residents');
rows.splice(5);render();
check(state().cleanWorkerId===''&&printed('2 / 2'),'partial page with no available worker');
rows.splice(3);render();
check(state().residentPage===0&&!shown('residents:1')&&state().cleanWorkerId==='settler-1','smaller roster clamps stale page');
console.log('Population UI smoke passed ('+checks+' checks).');
