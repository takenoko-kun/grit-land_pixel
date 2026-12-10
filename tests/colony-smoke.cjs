// Grit-Land colony smoke and regression tests. Run: node tests/colony-smoke.cjs
// No third-party packages required. Canvas and DOM are mocked; this does not replace a real browser test.
'use strict';
function runTests(html, log){
  const source=html.split('<script>')[1].split('</script>')[0];
  let count=0;
  function check(ok,label){if(!ok)throw Error('FAIL: '+label);count++;log('PASS: '+label);}
  const core=new Function(source.slice(source.indexOf('function createColony('),source.indexOf('// Settlement placement'))+'\nreturn createColony;')();
  const fixture={camp:{x:.5,y:.5},starts:Array.from({length:3},()=>({x:.5,y:.5})),sites:[{id:'wood-1',kind:'wood',x:1.5,y:.5},{id:'stone-1',kind:'stone',x:2.5,y:.5},{id:'food-1',kind:'food',x:3.5,y:.5}]};
  const route=(x,y,tx,ty)=>[{x:Math.floor(tx),y:Math.floor(ty)}], sim=()=>core(fixture,route,()=>true);
  const run=(s,seconds)=>{for(let i=0;i<seconds*60;i++)s.update(1/60);};
  let s=sim();run(s,12);check(s.stock.wood>0&&s.stock.stone>0&&s.stock.food>8,'gather / carry / deliver');
  s=sim();s.setPriority('settler-2','wood');s.setPriority('settler-3','off');run(s,1);
  check(s.state().reservations.filter(r=>r.siteId==='wood-1').length===1&&s.pawns.filter(p=>p.job?.type==='gather').length===1,'exclusive reservation');
  s.setPriority(s.state().reservations[0].pawnId,'off');check(s.state().reservations.length===0,'cancellation releases reservation');
  s=sim();run(s,4);const before=s.snapshot();check(before.pawns[0].cargo?.kind==='wood','cargo exists before delivery');
  const restored=sim();check(restored.restore(before),'restore snapshot');restored.pawns.forEach(p=>restored.setPriority(p.id,'off'));run(restored,8);
  const expected=before.stock.wood+before.pawns[0].cargo.amount;check(restored.stock.wood===expected,'saved cargo delivered once');run(restored,8);check(restored.stock.wood===expected,'no duplicate delivery');
  s=sim();const hungry=s.snapshot();hungry.stock.food=1;hungry.pawns.forEach(p=>{p.food=25;p.priority='off';});s.restore(hungry);run(s,1);
  check(s.state().mealsReserved===1&&s.stock.food===1,'reserve last meal without consuming');run(s,3);check(s.stock.food===0&&s.pawns.filter(p=>p.food>35).length===1,'consume last meal once');
  s=sim();const tired=s.snapshot();tired.pawns.forEach(p=>{p.rest=15;p.priority='off';});s.restore(tired);run(s,8);check(s.pawns.every(p=>p.rest>=90),'rest recovery');
  s=core(fixture,()=>[],()=>true);run(s,2);check(s.state().reservations.length===0&&s.stock.wood===0,'unreachable job reserves nothing');
  // Clock, drinking and material conservation (M2 subset).
  const fixture2={...fixture,plots:[{id:'wall-1',kind:'wall',x:4.5,y:2.5},{id:'bed-1',kind:'bed',x:6.5,y:2.5}]};
  function construction(wood=0,workers=1){
    const walls=new Set(),key=(x,y)=>Math.floor(x)+','+Math.floor(y);
    let allow=true;
    const c=core(fixture2,route,(x,y)=>!walls.has(key(x,y)),()=>{},
      {setWall:(p,on)=>on?walls.add(key(p.x,p.y)):walls.delete(key(p.x,p.y)),canBlock:()=>allow});
    const snap=c.snapshot();snap.stock.wood=wood;snap.pawns.forEach((p,i)=>p.priority=i<workers?'build':'off');
    if(!c.restore(snap))throw Error('fixture restore failed');
    return {c,walls,allow:v=>{allow=v;}};
  }
  function until(c,pred,seconds=90){for(let i=0;i<seconds*60;i++){if(pred())return true;c.update(1/60);}return !!pred();}
  const totalWood=c=>c.stock.wood+c.pawns.reduce((n,p)=>n+(p.cargo?.kind==='wood'?p.cargo.amount:0),0)+c.plots.reduce((n,p)=>n+p.materials+(p.status==='built'?c.defs[p.kind].wood:0),0);
  let a2=construction(),c=a2.c;
  check(c.planBuild('wall-1')&&!c.planBuild('wall-1')&&!c.planBuild('missing'),'construction orders are idempotent / invalid ids rejected');
  run(c,5);check(c.plots[0].status==='planned'&&c.plots[0].materials===0&&c.state().woodReserved===0,'no construction without materials');
  check(c.cancelBuild('wall-1')&&!c.cancelBuild('wall-1'),'empty blueprint cancellation');
  a2=construction(4,3);c=a2.c;c.planBuild('wall-1');c.planBuild('bed-1');run(c,.4);
  check(c.state().woodReserved===4&&c.state().reservations.filter(r=>r.siteId.startsWith('wall')).length===1&&c.stock.wood===4,'quantity reservation and exclusive construction target');
  check(c.cancelBuild('wall-1')&&c.state().woodReserved===0&&totalWood(c)===4,'cancel before pickup releases all reserved wood');
  c.cancelBuild('bed-1');
  a2=construction(4);c=a2.c;c.planBuild('wall-1');
  check(until(c,()=>c.pawns[0].job?.type==='buildDeliver'),'materials picked up from shared stock');
  check(c.stock.wood===0&&c.pawns[0].cargo.amount===4&&c.plots[0].materials===0&&totalWood(c)===4,'pickup transfers ownership exactly once');
  const carrySave=c.snapshot(),copy=construction().c;
  check(copy.restore(carrySave)&&copy.pawns[0].cargo.amount===4&&copy.state().reservations.some(r=>r.siteId==='wall-1'),'restore in-transit construction cargo and reservation');
  check(until(copy,()=>copy.plots[0].status==='built')&&totalWood(copy)===4&&copy.stock.wood===0,'loaded cargo builds wall without duplication');
  check(c.cancelBuild('wall-1')&&c.pawns[0].cargo.amount===4&&!c.pawns[0].cargo.buildId,'cancel in-transit job retains physical cargo');
  check(until(c,()=>!c.pawns[0].cargo)&&c.stock.wood===4&&totalWood(c)===4,'cancelled cargo returns to stock once');
  a2=construction(4);c=a2.c;c.planBuild('wall-1');
  check(until(c,()=>c.plots[0].progress>2),'construction begins only after delivery');
  const mid=c.snapshot(),progress=c.plots[0].progress;
  check(c.plots[0].materials===4&&c.stock.wood===0&&totalWood(c)===4,'delivered wood held on site while working');
  c.setPriority('settler-1','off');run(c,4);
  check(c.plots[0].progress===progress&&c.state().reservations.length===0,'priority OFF releases job but retains delivered materials and progress');
  const resumed=construction().c;check(resumed.restore(mid)&&Math.abs(resumed.plots[0].progress-progress)<1e-8,'restore construction progress');
  check(until(resumed,()=>resumed.plots[0].status==='built')&&totalWood(resumed)===4,'construction completes after mid-work restore');
  c.cancelBuild('wall-1');check(c.stock.wood===4&&c.plots[0].materials===0&&totalWood(c)===4,'cancel after delivery refunds site materials once');
  a2=construction(4);c=a2.c;c.planBuild('wall-1');a2.allow(false);
  check(until(c,()=>c.plots[0].progress===10)&&c.plots[0].status==='planned'&&a2.walls.size===0,'wall waits when completion would be unsafe');
  a2.allow(true);run(c,1);
  check(c.plots[0].status==='built'&&a2.walls.has('4,2')&&c.stock.wood===0&&totalWood(c)===4,'completed wall activates collision and consumes materials');
  run(c,8);check(!c.cancelBuild('wall-1')&&totalWood(c)===4,'completed wall cannot refund materials twice');
  const builtSave=c.snapshot(),builtCopy=construction();check(builtCopy.c.restore(builtSave)&&builtCopy.walls.has('4,2')&&builtCopy.c.plots[0].status==='built','wall collision restored on load');
  const malformed=c.snapshot();malformed.stock.wood=-1;const old=JSON.stringify(c.snapshot());check(!c.restore(malformed)&&JSON.stringify(c.snapshot())===old,'invalid stock save rejected without changing colony');
  a2=construction(6);c=a2.c;c.planBuild('bed-1');check(until(c,()=>c.plots[1].status==='built')&&totalWood(c)===6,'bed requires six wood, including split deliveries');
  const sleepy=c.snapshot();sleepy.pawns.forEach(p=>{p.rest=15;p.priority='off';p.job=null;p.path=[];});check(c.restore(sleepy),'restore tired residents');
  run(c,.2);check(c.pawns.filter(p=>p.job?.siteId==='bed-1').length===1&&c.pawns.filter(p=>p.job?.type==='rest').length===3,'one resident reserves bed; others rest on ground');
  check(until(c,()=>c.pawns.every(p=>p.rest>=90),20),'all residents recover rest');
  a2=construction();c=a2.c;const thirsty=c.snapshot();thirsty.stock.water=1;thirsty.pawns.forEach(p=>{p.thirst=20;p.priority='off';});
  check(c.restore(thirsty),'restore thirsty residents');run(c,1);
  check(c.state().drinksReserved===1&&c.stock.water===1,'reserve last drink exactly once');
  const drinking=c.snapshot(),drinkCopy=construction().c;check(drinkCopy.restore(drinking)&&drinkCopy.state().drinksReserved===1,'drink reservation reconstituted on reload');
  run(drinkCopy,4);check(drinkCopy.stock.water===0&&drinkCopy.pawns.filter(p=>p.thirst>35).length===1,'last drink consumed once after reload');
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function btoa(raw){let out='';for(let i=0;i<raw.length;i+=3){const n=(raw.charCodeAt(i)<<16)|((i+1<raw.length?raw.charCodeAt(i+1):0)<<8)|(i+2<raw.length?raw.charCodeAt(i+2):0);out+=alphabet[n>>18]+alphabet[(n>>12)&63]+(i+1<raw.length?alphabet[(n>>6)&63]:'=')+(i+2<raw.length?alphabet[n&63]:'=');}return out;}
  function atob(raw){let out='';for(let i=0;i<raw.length;i+=4){const n=(alphabet.indexOf(raw[i])<<18)|(alphabet.indexOf(raw[i+1])<<12)|(Math.max(0,alphabet.indexOf(raw[i+2]))<<6)|Math.max(0,alphabet.indexOf(raw[i+3]));out+=String.fromCharCode(n>>16);if(raw[i+2]!=='=')out+=String.fromCharCode((n>>8)&255);if(raw[i+3]!=='=')out+=String.fromCharCode(n&255);}return out;}
  const store=new Map();
  function boot(){
    const events={},nodes={};
    function canvas(){
      const handlers={};
      const ctx=new Proxy({measureText(t){return {width:String(t).length*8};},createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};}},{get(t,k){return k in t?t[k]:()=>{};},set(t,k,v){t[k]=v;return true;}});
      return {width:1280,height:720,style:{},handlers,getContext(){return ctx;},getBoundingClientRect(){return {left:0,top:0,width:1280,height:720};},addEventListener(k,f){handlers[k]=f;}};
    }
    const doc={getElementById(k){return nodes[k]??=canvas();},createElement(){return canvas();}},win={};
    new Function('document','window','innerWidth','innerHeight','addEventListener','requestAnimationFrame','localStorage','performance','btoa','atob',source)(doc,win,960,540,(k,f)=>events[k]=f,()=>{},{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},{now:()=>0},btoa,atob);
    return {game:win.__game,doc,events};
  }
  const a=boot(),g=a.game;check(g.getState().colony.pawns.length===3,'full game starts with three residents');
  check(g.getState().reachable.every(l=>l.reachable),'all seven landmarks remain reachable');
  const first=g.step(35*60);check(first.colony.stock.wood>0&&first.colony.stock.stone>0&&first.colony.stock.food>8,'real generated terrain and pathfinding: delivery');
  check(first.colony.pawns.every(p=>p.food>=0&&p.food<=100&&p.rest>=0&&p.rest<=100),'need values bounded');
  const key=k=>a.events.keydown({key:k,repeat:false,preventDefault(){}});
  key('c');check(g.getState().colonyOpen,'C opens settlement management');g.step(1);
  a.doc.getElementById('game').handlers.pointerdown({button:0,clientX:800,clientY:270,shiftKey:false});
  check(g.colonyState().pawns[0].priority==='stone','work priority UI click');
  key('m');check(g.getState().mapOpen&&!g.getState().colonyOpen,'map and settlement overlays are exclusive');
  check(g.save(),'save succeeds');const savedState=g.colonyState();
  const b=boot().game;check(JSON.stringify(b.colonyState().stock)===JSON.stringify(savedState.stock),'reload preserves stock');check(b.colonyState().pawns[0].priority==='stone','reload preserves priorities');
  const legacy=JSON.parse(store.get('grit-land-pixel-save'));delete legacy.colony;store.set('grit-land-pixel-save',JSON.stringify(legacy));
  check(boot().game.colonyState().stock.food===8,'legacy save receives initial colony');
  check(a.doc.getElementById('stage').style.transform.includes('scale(0.75)'),'stage fits a 960x540 viewport');
  store.clear();const live=boot(),m=live.game;
  const initial=m.getState();check(m.setSpeed(0),'pause command accepted');
  const paused=m.step(60);check(paused.simTick===initial.simTick&&paused.dayClock===initial.dayClock&&JSON.stringify(paused.colony.stock)===JSON.stringify(initial.colony.stock),'pause freezes logical clock and colony');
  m.input('w');const pan=m.step(60);m.input([]);check(pan.camera.x!==paused.camera.x&&pan.simTick===paused.simTick,'camera moves while simulation paused');
  check(m.setSpeed(2),'2x speed accepted');const x2=m.step(60);check(x2.simTick-paused.simTick===120,'2x executes 120 fixed ticks per second');
  check(m.setSpeed(6),'6x speed accepted');const x6=m.step(60);check(x6.simTick-x2.simTick===360,'6x executes 360 fixed ticks per second');
  check(!m.setSpeed(3),'invalid speed rejected');
  const keys2=k=>live.events.keydown({key:k,repeat:false,preventDefault(){}});
  keys2(' ');check(m.getState().simSpeed===0,'Space pauses');
  keys2(' ');check(m.getState().simSpeed===6,'Space resumes prior speed');
  keys2('c');m.step(1);
  const click=(x,y)=>live.doc.getElementById('game').handlers.pointerdown({button:0,clientX:x,clientY:y,shiftKey:false});
  click(450,565);m.step(1);check(m.getState().buildTab,'build management accessible from colony UI');
  const plot=m.colonyState().plots[0];
  check(m.isWalkable(plot.x,plot.y),'blueprint tile initially walkable');
  click(800,286);m.step(1);check(m.colonyState().plots[0].status==='planned','UI places wall blueprint');
  click(800,396);m.step(1);check(m.colonyState().plots[1].status==='planned','UI places bed blueprint');
  for(let i=0;i<6&&!m.colonyState().plots.every(p=>p.status==='built');i++)m.step(600);
  check(m.colonyState().plots.every(p=>p.status==='built'),'generated map: gather wood, carry, build wall and bed');
  check(!m.isWalkable(plot.x,plot.y),'generated map: wall blocks path');
  m.setSpeed(0);check(m.save(),'save completed buildings and paused clock');
  const reload=boot().game;
  check(reload.getState().simSpeed===0&&reload.getState().simTick===m.getState().simTick&&reload.colonyState().plots.every(p=>p.status==='built')&&!reload.isWalkable(plot.x,plot.y),'reload clock, buildings and map collision');
  log(count+' checks passed (Canvas/DOM mocked; no visual or audio validation).');
  return count;
}
const fs = require('node:fs');
const path = require('node:path');
runTests(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),console.log);
