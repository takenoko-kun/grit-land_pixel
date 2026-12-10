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
  s=core({...fixture,starts:[{x:-5.5,y:.5},{x:-5.5,y:1.5},{x:-5.5,y:2.5}]},()=>[],()=>true);run(s,2);check(s.state().reservations.length===0&&s.stock.wood===0,'unreachable job reserves nothing, including adjacent work tiles');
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
  // SYS-110: stop reservations are exclusive; transit is not.
  function gridSim(options={}){
    const w=options.width||16,h=options.height||16,solid=new Set(options.blocks||[]);
    const key=(x,y)=>Math.floor(x)+','+Math.floor(y);
    const bounds=(x,y)=>x>=0&&x<w&&y>=0&&y<h;
    const valid=(x,y)=>bounds(x,y)&&!solid.has(key(x,y));
    const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
    function route(sx,sy,tx,ty){
      const a={x:Math.floor(sx),y:Math.floor(sy)},b={x:Math.floor(tx),y:Math.floor(ty)};
      if(!valid(a.x,a.y)||!valid(b.x,b.y))return [];
      const q=[a],seen=new Map([[key(a.x,a.y),null]]),end=key(b.x,b.y);
      for(let i=0;i<q.length;i++){
        const p=q[i],k=key(p.x,p.y);if(k===end){let v=p,path=[];while(seen.get(key(v.x,v.y))){path.push(v);v=seen.get(key(v.x,v.y));}return path.reverse();}
        for(const [dx,dy] of dirs){
          const x=p.x+dx,y=p.y+dy,k=key(x,y);
          if(!valid(x,y)||seen.has(k)||(dx&&dy&&(!valid(x,p.y)||!valid(p.x,y))))continue;
          seen.set(k,p);q.push({x,y});
        }
      }
      return [];
    }
    const layout={camp:options.camp||{x:8.5,y:8.5},starts:options.starts||[{x:2.5,y:3.5},{x:2.5,y:4.5},{x:2.5,y:5.5}],sites:options.sites||[],plots:options.plots||[]};
    const g=core(layout,route,valid,()=>{},{inBounds:bounds,setWall:(p,on)=>on?solid.add(key(p.x,p.y)):solid.delete(key(p.x,p.y))});
    g.pawns.forEach(p=>g.setPriority(p.id,'off'));
    return {g,solid,valid,layout};
  }
  const cellKey=p=>Math.floor(p.x)+','+Math.floor(p.y);
  function stopInvariant(g,valid){
    const s=g.state(),claims=new Map(),ps=new Map(s.pawns.map(p=>[p.id,p]));
    for(const t of [...s.stopReservations,...s.stopOccupancy]){
      const k=cellKey(t);if(claims.has(k)&&claims.get(k)!==t.pawnId)return false;
      if(!valid(t.x,t.y)||!ps.has(t.pawnId))return false;claims.set(k,t.pawnId);
    }
    return s.pawns.every(p=>{
      if(p.reservedStop&&(p.job?.phase!=='moving'||cellKey(p.reservedStop)!==cellKey(p.job.target)))return false;
      if(p.occupiedStop&&cellKey(p)!==cellKey(p.occupiedStop))return false;
      if(p.job?.phase==='moving'&&!p.reservedStop)return false;
      if(p.job?.phase!=='moving'&&!p.waitingStop&&!p.occupiedStop)return false;
      if(p.waitingStop&&(p.job||p.occupiedStop||p.reservedStop))return false;
      return true;
    });
  }
  function walkUntil(f,pred,seconds=25){
    for(let i=0;i<seconds*60;i++){
      if(!stopInvariant(f.g,f.valid))throw Error('stop invariant violated at tick '+i);
      if(pred())return true;f.g.update(1/60);
    }
    return stopInvariant(f.g,f.valid)&&pred();
  }
  const id1='settler-1',id2='settler-2',id3='settler-3';
  let z=gridSim(),r1=z.g.pawns[0],r2=z.g.pawns[1],r3=z.g.pawns[2];
  check(z.g.state().stopOccupancy.length===3&&stopInvariant(z.g,z.valid),'initial resident stop cells are unique');
  const origin=cellKey(r1),startX=r1.x,startY=r1.y;
  check(z.g.moveResidents([id1],10.5,10.5)[0].accepted&&cellKey(r1.occupiedStop)===origin&&cellKey(r1.reservedStop)==='10,10','admitted order reserves destination while resident still occupies origin');
  z.g.update(1/60);
  check(!r1.occupiedStop&&cellKey(r1)===origin&&(r1.x!==startX||r1.y!==startY)&&cellKey(r1.reservedStop)==='10,10','first actual movement releases origin before crossing cell boundary');
  check(z.g.moveResidents([id2],2.5,3.5)[0].accepted&&cellKey(r2.reservedStop)==='2,3','released departure cell can be reserved by another resident');
  check(walkUntil(z,()=>!r1.job&&!r2.job)&&stopInvariant(z.g,z.valid)&&cellKey(r1.occupiedStop)==='10,10','arrival converts reservation into exclusive occupancy');
  check(z.g.state().stopReservations.length===0,'completed movement leaves no stop reservation');
  z=gridSim();z.g.pawns.reverse();const group=z.g.moveResidents([id3,id2,id1,id1],8.5,8.5);
  check(group.length===3&&group[0].id===id1&&cellKey(group[0].target)==='8,8','batch contention resolved by fixed resident ID independent of request and storage order');
  check(new Set(group.map(v=>cellKey(v.target))).size===3&&group.every(v=>v.accepted),'other residents get distinct reachable alternatives');
  check(group.slice(1).every(v=>Math.hypot(v.target.x-8.5,v.target.y-8.5)===1),'normal alternatives use nearest original destination, not nearest to mover');
  const beforeDeparture=z.g.snapshot(),restoreGroup=gridSim();
  check(restoreGroup.g.restore(beforeDeparture)&&JSON.stringify(restoreGroup.g.state().stopReservations)===JSON.stringify(z.g.state().stopReservations)&&JSON.stringify(restoreGroup.g.state().stopOccupancy)===JSON.stringify(z.g.state().stopOccupancy),'predeparture save restores origin occupancy and destination reservations');
  check(walkUntil(restoreGroup,()=>restoreGroup.g.pawns.every(p=>!p.job))&&restoreGroup.g.state().stopOccupancy.length===3,'restored group reaches distinct destinations');
  z=gridSim();r1=z.g.pawns[0];r2=z.g.pawns[1];r3=z.g.pawns[2];
  const firstOrder=z.g.moveResidents([id2],11.5,10.5)[0],alt=z.g.moveResidents([id1],11.5,10.5)[0];
  check(firstOrder.accepted&&alt.accepted&&cellKey(firstOrder.target)!==cellKey(alt.target)&&cellKey(r2.reservedStop)==='11,10','later lower ID cannot steal an existing stop reservation');
  z.g.update(1/60);
  check(z.g.cancelMove(id2)&&!r2.reservedStop,'cancelling movement releases old destination immediately');
  check(cellKey(r1.reservedStop)===cellKey(alt.target),'freeing original target does not reselect a valid alternative');
  check(z.g.moveResidents([id1],11.5,10.5)[0].accepted&&cellKey(r1.reservedStop)===cellKey(alt.target),'repeating same order preserves valid alternate reservation');
  check(walkUntil(z,()=>!r1.job)&&cellKey(r1.occupiedStop)===cellKey(alt.target),'alternative arrival completes manual order');
  run(z.g,3);check(!r1.job&&cellKey(r1.occupiedStop)===cellKey(alt.target),'original target staying free does not restart completed order');
  z=gridSim({starts:[{x:1.5,y:5.5},{x:4.5,y:5.5},{x:1.5,y:6.5}]});
  r1=z.g.pawns[0];r2=z.g.pawns[1];
  check(z.g.moveResidents(id1,10.5,5.5)[0].accepted,'manual path can cross another resident stop');
  check(walkUntil(z,()=>cellKey(r1)===cellKey(r2),8)&&r1.job?.phase==='moving'&&r2.occupiedStop&&stopInvariant(z.g,z.valid),'resident can pass through occupied tile without blocking or double occupation');
  const inTransit=z.g.snapshot(),copyTransit=gridSim({starts:z.layout.starts});
  check(copyTransit.g.restore(inTransit)&&cellKey(copyTransit.g.pawns[0])===cellKey(copyTransit.g.pawns[1])&&!copyTransit.g.pawns[0].occupiedStop&&cellKey(copyTransit.g.pawns[0].reservedStop)==='10,5','mid-transit save restores pass-through body and reservation without creating duplicate occupation');
  check(z.g.cancelMove(id1)&&!z.g.state().stopReservations.some(p=>cellKey(p)==='10,5')&&r1.job?.type==='settle'&&cellKey(r2.occupiedStop)==='4,5','cancellation while overlapping schedules safe relocation without evicting stopped resident');
  check(walkUntil(z,()=>!r1.job)&&cellKey(r1.occupiedStop)!==cellKey(r2.occupiedStop)&&stopInvariant(z.g,z.valid),'interrupted mover stops on a different free tile');
  check(walkUntil(copyTransit,()=>!copyTransit.g.pawns[0].job)&&cellKey(copyTransit.g.pawns[0].occupiedStop)==='10,5','loaded passing resident finishes original route');
  z=gridSim();r1=z.g.pawns[0];z.g.moveResidents(id1,12.5,10.5);z.g.update(1/60);z.solid.add('12,10');z.g.update(1/60);
  check(r1.reservedStop&&cellKey(r1.reservedStop)!=='12,10'&&!z.g.state().stopReservations.some(v=>cellKey(v)==='12,10'),'invalidated destination releases obsolete stop and reserves reachable alternative');
  check(walkUntil(z,()=>!r1.job)&&stopInvariant(z.g,z.valid),'replanned mover arrives safely after terrain change');
  z=gridSim();r1=z.g.pawns[0];z.g.moveResidents(id1,12.5,10.5);z.g.update(1/60);
  const targetKey=cellKey(r1.reservedStop),nextKey=cellKey(r1.path[0]);
  if(nextKey===cellKey(r1))throw Error('fixture path not usable');
  z.solid.add(nextKey);z.g.update(1/60);
  check(r1.job?.type==='move'&&cellKey(r1.reservedStop)===targetKey&&!r1.path.some(v=>cellKey(v)===nextKey),'obstructed route recomputes path while preserving reachable destination');
  check(walkUntil(z,()=>!r1.job),'route change still reaches preserved destination');
  z=gridSim({width:24,height:5,camp:{x:2.5,y:2.5},starts:[{x:1.5,y:1.5},{x:1.5,y:2.5},{x:1.5,y:3.5}],blocks:Array.from({length:5},(_,y)=>'3,'+y)});
  r1=z.g.pawns[0];const failure=z.g.moveResidents(id1,22.5,2.5)[0];
  check(!failure.accepted&&failure.reason==='NO_STOP'&&!r1.job&&cellKey(r1.occupiedStop)==='1,1','unreachable expanded search fails without releasing departure occupancy');
  z.solid.clear();run(z.g,3);
  check(!r1.job&&cellKey(r1.occupiedStop)==='1,1','failed manual order is not restarted when route opens');
  check(!z.g.moveResidents(id1,-1,2)[0].accepted&&!z.g.moveResidents('unknown',2,2)[0].accepted,'invalid coordinate and unknown resident commands rejected');
  z=gridSim({camp:{x:8.5,y:8.5},blocks:['7,7','8,7','9,7','7,8','9,8','7,9','8,9','9,9'],starts:[{x:2.5,y:3.5},{x:8.5,y:8.5},{x:2.5,y:5.5}]});
  let hungryGrid=z.g.snapshot();hungryGrid.stock.food=1;hungryGrid.pawns[0].food=20;
  check(z.g.restore(hungryGrid),'load work-position restriction fixture');run(z.g,3);
  check(z.g.state().mealsReserved===0&&z.g.stock.food===1&&!z.g.pawns[0].job,'no meal consumed from outside legal camp work area');
  z=gridSim();hungryGrid=z.g.snapshot();hungryGrid.stock.food=3;hungryGrid.pawns.forEach(p=>p.food=20);
  check(z.g.restore(hungryGrid),'load simultaneous meal fixture');z.g.update(1/60);
  check(z.g.state().mealsReserved===3&&stopInvariant(z.g,z.valid)&&new Set(z.g.pawns.map(p=>cellKey(p.job.target))).size===3,'three simultaneous camp jobs reserve separate legal work stops');
  check(walkUntil(z,()=>z.g.stock.food===0,15)&&z.g.pawns.every(p=>p.food>35),'three legal food jobs consume three meals exactly once');
  const legacyStops=z.g.snapshot();legacyStops.version=2;legacyStops.pawns.forEach(p=>{p.job=null;p.path=[];p.x=8.5;p.y=8.5;delete p.occupiedStop;delete p.reservedStop;delete p.waitingStop;});
  const legacyGrid=gridSim();check(legacyGrid.g.restore(legacyStops)&&legacyGrid.g.state().stopOccupancy.length===3&&stopInvariant(legacyGrid.g,legacyGrid.valid),'legacy overlapping idle residents are assigned distinct legal stops during restore');
  z=gridSim();z.g.moveResidents(id1,8.5,8.5);z.g.update(1/60);const canceledOld=cellKey(z.g.pawns[0].reservedStop);
  check(z.g.moveResidents(id1,12.5,12.5)[0].accepted&&!z.g.state().stopReservations.some(v=>cellKey(v)===canceledOld),'destination change releases obsolete reservation atomically');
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
  store.clear();const integrated=boot(),sg=integrated.game;
  const s0=sg.getState();check(s0.colony.stopOccupancy.length===3,'generated world starts with exclusive resident occupancy');
  const allIds=s0.colony.pawns.map(p=>p.id);allIds.forEach(id=>sg.setColonyPriority(id,'off'));
  sg.setSpeed(0);
  const dest=s0.colony.pawns[0];const assigned=sg.moveResidents(allIds,dest.x+3,dest.y+3);
  check(assigned.every(v=>v.accepted)&&new Set(assigned.map(v=>cellKey(v.target))).size===3,'generated world group order reserves three separate tiles');
  check(sg.step(60).colony.stopOccupancy.length===3,'paused movement retains departure occupancy until actual departure');
  sg.setSpeed(1);sg.step(1);
  check(sg.colonyState().stopReservations.length>0,'generated world moves with stop reservations');
  sg.save();const sgCopy=boot().game;
  check(JSON.stringify(sgCopy.colonyState().stopReservations)===JSON.stringify(sg.colonyState().stopReservations),'generated world saves and reloads moving stop reservations');
  sgCopy.setSpeed(6);
  for(let i=0;i<10&&sgCopy.colonyState().pawns.some(p=>p.job?.type==='move');i++)sgCopy.step(60);
  check(sgCopy.colonyState().pawns.every(p=>p.job?.type!=='move')&&sgCopy.colonyState().stopOccupancy.length===3,'generated world residents reach distinct stops after reload');
  const liveStops=sgCopy.colonyState();check(new Set(liveStops.stopOccupancy.map(cellKey)).size===3&&liveStops.stopReservations.length===0,'no duplicate or leaked destination slots in integrated world');

  // Actual HUD/input handlers in the latest zoom/touch integration (mocked DOM).
  store.clear();const ui=boot(),ug=ui.game,canvasNode=ui.doc.getElementById('game');
  ug.setSpeed(0);ug.setZoom(1.5);ug.step(0);
  const residents=ug.colonyState().pawns,idsUi=residents.map(p=>p.id);
  const centers=residents.map(p=>{const q=ug.worldToScreen(p.x,p.y);return {id:p.id,x:q.x,y:q.y-36};});
  const left=Math.min(...centers.map(p=>p.x))-20,right=Math.max(...centers.map(p=>p.x))+20,top=Math.min(...centers.map(p=>p.y))-20,bottom=Math.max(...centers.map(p=>p.y))+20;
  const mouse=(type,x,y,button=0,shiftKey=false,buttons=type==='pointerup'?0:1)=>canvasNode.handlers[type]({pointerType:'mouse',pointerId:31,clientX:x,clientY:y,button,buttons,shiftKey,preventDefault(){}});
  mouse('pointerdown',right,bottom);mouse('pointermove',left,top);ug.step(0);mouse('pointerup',left,top);
  check(idsUi.every(id=>ug.getState().selected.includes(id))&&ug.getState().selected.length===3,'reverse drag selects all three residents at 150% zoom');
  const selectedBefore=ug.getState().selected;
  mouse('pointerdown',left-10,top-10);mouse('pointermove',right+10,bottom+10);
  ui.events.keydown({key:'Escape',repeat:false,preventDefault(){}});
  mouse('pointerup',right+10,bottom+10);
  check(JSON.stringify(ug.getState().selected)===JSON.stringify(selectedBefore),'Escape cancels drag and preserves prior selection');
  mouse('pointerdown',left-10,top-10);mouse('pointermove',right+10,bottom+10);mouse('pointercancel',right+10,bottom+10);
  check(JSON.stringify(ug.getState().selected)===JSON.stringify(selectedBefore),'pointer cancellation restores prior selection');
  // Choose an actual visible walkable destination several tiles away.
  const rp=residents[0],targetUi=[[rp.x+5,rp.y+1],[rp.x+2,rp.y+5],[rp.x-5,rp.y-1]].find(([x,y])=>{const q=ug.worldToScreen(x,y);return ug.isWalkable(x,y)&&q.x>300&&q.x<1050&&q.y>125&&q.y<510;});
  check(!!targetUi,'visible group movement target exists');
  const qUi=ug.worldToScreen(...targetUi);
  mouse('pointerdown',qUi.x,qUi.y,2,false,2);
  const assignedUi=ug.colonyState();
  check(assignedUi.pawns.every(p=>p.job?.type==='move')&&new Set(assignedUi.pawns.map(p=>cellKey(p.job.target))).size===3,'right click orders selected residents to three exclusive destinations');
  check(ug.getState().player.pathLength===0,'resident command does not move the separate traveller');
  ui.events.keydown({key:'x',repeat:false,preventDefault(){}});
  check(ug.colonyState().stopReservations.length===0&&ug.colonyState().stopOccupancy.length===3,'X cancels selected moves while paused and retains origin occupancy');
  ug.step(0);
  mouse('pointerdown',1180,300);mouse('pointerup',1180,300);
  check(ug.getState().camera.touchMoveMode,'touch movement mode remains accessible');
  const touchUi=(type,x,y)=>canvasNode.handlers[type]({pointerType:'touch',pointerId:51,button:0,clientX:x,clientY:y});
  touchUi('pointerdown',qUi.x,qUi.y);touchUi('pointerup',qUi.x,qUi.y);
  check(ug.colonyState().pawns.every(p=>p.job?.type==='move'),'touch move orders selected residents using shared input path');
  ug.input('x');
  check(ug.colonyState().stopReservations.length===0,'debug X path cancels same resident orders');
  ug.setSpeed(0);ug.step(0);
  mouse('pointerdown',left,top);mouse('pointermove',right,bottom);
  check(ug.configureDeveloperView('characters',48,false),'developer tab accepts switch during drag');
  check(ug.getState().selected.length===3,'developer tab switch cancels drag and preserves selection');
  const oldSpeed=ug.getState().simSpeed;
  ui.events.keydown({key:'6',repeat:false,preventDefault(){}});
  check(ug.getState().simSpeed===oldSpeed,'hidden game ignores keyboard from developer view');
  mouse('pointerdown',qUi.x,qUi.y,2,false,2);
  check(ug.colonyState().stopReservations.length===0,'hidden game does not accept canvas movement orders');
  check(ug.configureDeveloperView('game',48,false)&&ug.developerInfo().actors.length===4,'return to game preserves developer read-only actor view');
  log(count+' checks passed (Canvas/DOM mocked; no visual or audio validation).');
  return count;
}
const fs = require('node:fs');
const path = require('node:path');
runTests(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),console.log);
