// Grit-Land colony smoke and regression tests. Run: node tests/colony-smoke.cjs
// No third-party packages required. Canvas and DOM are mocked; this does not replace a real browser test.
'use strict';
function runTests(html,log,artSource=''){
  const originalHtml=html;
  // Fixture: earlier feature regressions assume their technologies are learned.
  // Seed only initial knowledge/paid points in the test source. The separate
  // development-smoke suite tests the unmodified, initially locked game.
  html=html.replace('const development=emptyDevelopment();',"const development=emptyDevelopment();for(const [id,t] of Object.entries(technologies).slice(0,3)){development.unlocked.push(id);development.workEarned[t.category]=t.cost;development.spent[t.category]=t.cost;}");
  const source=html.split('<script>')[1].split('</script>')[0];
  let count=0;
  function check(ok,label){if(!ok)throw Error('FAIL: '+label);count++;log('PASS: '+label);}
  const core=new Function(source.slice(source.indexOf('function createColony('),source.indexOf('// Settlement placement'))+'\nreturn createColony;')();
  const geometry=new Function(source.slice(source.indexOf('function segmentClear('),source.indexOf('function gridAstar('))+'\nreturn {segmentClear,shortenPath,pathLength};')();
  const noticeFactory=new Function(source.slice(source.indexOf('function createMoveNotices('),source.indexOf('const moveNotices=createMoveNotices()'))+'\nreturn createMoveNotices;')();
  const fixture={camp:{x:.5,y:.5},starts:Array.from({length:3},()=>({x:.5,y:.5})),sites:[{id:'wood-1',kind:'wood',x:1.5,y:.5},{id:'stone-1',kind:'stone',x:2.5,y:.5},{id:'food-1',kind:'food',x:3.5,y:.5}]};
  const route=(x,y,tx,ty)=>[{x:Math.floor(tx),y:Math.floor(ty)}], sim=()=>core(fixture,route,()=>true);
  // Fixture-only editing helpers: update the physical ledger and its checked
  // projections together. Runtime has no arbitrary stock injection command.
  function fixtureProfile(p,role){
    p.priorities={build:0,haul:0,wood:0,stone:0,food:0,water:0,farm:0,production:0,doctor:0};
    if(role!=='off'){p.priorities.build=2;p.priorities.haul=3;if(['wood','stone','food','water'].includes(role))p.priorities[role]=4;}
  }
  function fixtureStock(s,kind,n){
    const rows=s.inventory.stacks.filter(v=>v.place==='stock'&&v.kind===kind);
    s.inventory.created[kind]+=n-s.stock[kind];s.stock[kind]=n;
    s.inventory.stacks=s.inventory.stacks.filter(v=>!rows.includes(v));
    if(n)s.inventory.stacks.push({id:rows[0]?.id||'stack-'+s.inventory.nextStackId++,kind,amount:n,place:'stock',owner:'camp',x:null,y:null});
    s.inventory.stacks.sort((a,b)=>Number(a.id.slice(6))-Number(b.id.slice(6)));
  }
  function fixtureMint(s,kind,amount,place,owner,point=null){
    const id='stack-'+s.inventory.nextStackId++;
    s.inventory.stacks.push({id,kind,amount,place,owner,x:point?.x??null,y:point?.y??null});
    s.inventory.created[kind]+=amount;
    if(place==='plot')s.plots.find(p=>p.id===owner).materials+=amount;
    if(place==='stock')s.stock[kind]+=amount;
    return id;
  }
  const run=(s,seconds)=>{for(let i=0;i<seconds*60;i++)s.update(1/60);};
  let s=sim();run(s,12);check(s.stock.wood>0&&s.stock.stone>0&&s.stock.food>8,'gather / carry / deliver');
  s=sim();s.setPriority('settler-2','wood');s.setPriority('settler-3','off');run(s,1);
  check(s.state().reservations.filter(r=>r.siteId==='wood-1').length===1&&s.pawns.filter(p=>p.job?.type==='gather').length===1,'exclusive reservation');
  s.setPriority(s.state().reservations[0].pawnId,'off');check(s.state().reservations.length===0,'cancellation releases reservation');
  s=sim();s.setPriority('settler-2','off');s.setPriority('settler-3','off');
  check(until(s,()=>s.pawns[0].job?.type==='deliver'&&s.pawns[0].cargo?.kind==='wood',20),'cargo exists before delivery');
  const before=s.snapshot(),restored=sim();check(restored.restore(before),'restore snapshot');
  const expected=before.stock.wood+before.pawns[0].cargo.amount;
  check(until(restored,()=>restored.stock.wood===expected,20),'saved cargo delivered once');
  restored.pawns.forEach(p=>restored.setPriority(p.id,'off'));run(restored,8);check(restored.stock.wood===expected,'no duplicate delivery');
  s=sim();const hungry=s.snapshot();fixtureStock(hungry,'food',1);hungry.pawns.forEach(p=>{p.food=25;fixtureProfile(p,'off');});s.restore(hungry);run(s,1);
  check(s.state().mealsReserved===1&&s.stock.food===1,'reserve last meal without consuming');run(s,3);check(s.stock.food===0&&s.pawns.filter(p=>p.food>35).length===1,'consume last meal once');
  s=sim();const tired=s.snapshot();tired.pawns.forEach(p=>{p.rest=15;fixtureProfile(p,'off');});s.restore(tired);run(s,8);check(s.pawns.every(p=>p.rest>=90),'rest recovery');
  s=core({...fixture,starts:[{x:-5.5,y:.5},{x:-5.5,y:1.5},{x:-5.5,y:2.5}]},()=>[],()=>true);run(s,2);check(s.state().reservations.length===0&&s.stock.wood===0,'unreachable job reserves nothing, including adjacent work tiles');
  // Clock, drinking and material conservation (M2 subset).
  const fixture2={...fixture,plots:[{id:'wall-1',kind:'wall',x:4.5,y:2.5},{id:'bed-1',kind:'bed',x:6.5,y:2.5}]};
  function construction(wood=0,workers=1){
    const walls=new Set(),key=(x,y)=>Math.floor(x)+','+Math.floor(y);
    let allow=true;
    const c=core(fixture2,route,(x,y)=>!walls.has(key(x,y)),()=>{},
      {setWall:(p,on)=>on?walls.add(key(p.x,p.y)):walls.delete(key(p.x,p.y)),canBlock:()=>allow});
    const snap=c.snapshot();fixtureStock(snap,'wood',wood);snap.pawns.forEach((p,i)=>fixtureProfile(p,i<workers?'build':'off'));
    if(!c.restore(snap))throw Error('fixture restore failed');
    return {c,walls,allow:v=>{allow=v;}};
  }
  function until(c,pred,seconds=90){for(let i=0;i<seconds*60;i++){if(pred())return true;c.update(1/60);}return !!pred();}
  const totalWood=c=>c.snapshot().inventory.stacks.reduce((n,s)=>n+(s.kind==='wood'?s.amount:0),0)+c.snapshot().inventory.consumed.wood;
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
  const carriedId=c.pawns[0].cargo.stackId;check(c.cancelBuild('wall-1')&&!c.pawns[0].cargo&&c.state().inventory.ground.some(v=>v.id===carriedId&&v.amount===4)&&totalWood(c)===4,'cancel in-transit job drops physical cargo at current tile');
  check(until(c,()=>c.stock.wood===4)&&totalWood(c)===4,'cancelled cargo is physically hauled back to stock once');
  a2=construction(4);c=a2.c;c.planBuild('wall-1');
  check(until(c,()=>c.plots[0].progress>2),'construction begins only after delivery');
  const mid=c.snapshot(),progress=c.plots[0].progress;
  check(c.plots[0].materials===4&&c.stock.wood===0&&totalWood(c)===4,'delivered wood held on site while working');
  c.setPriority('settler-1','off');run(c,4);
  check(c.plots[0].progress===progress&&c.state().reservations.length===0,'priority OFF releases job but retains delivered materials and progress');
  const resumed=construction().c;check(resumed.restore(mid)&&Math.abs(resumed.plots[0].progress-progress)<1e-8,'restore construction progress');
  check(until(resumed,()=>resumed.plots[0].status==='built')&&totalWood(resumed)===4,'construction completes after mid-work restore');
  c.cancelBuild('wall-1');check(c.stock.wood===0&&c.plots[0].materials===0&&totalWood(c)===4&&c.state().inventory.ground.some(s=>s.amount===4&&s.x===c.plots[0].x&&s.y===c.plots[0].y),'cancel after delivery returns materials to the actual ground once');
  a2=construction(4);c=a2.c;c.planBuild('wall-1');a2.allow(false);
  check(until(c,()=>c.plots[0].progress===10)&&c.plots[0].status==='planned'&&a2.walls.size===0,'wall waits when completion would be unsafe');
  a2.allow(true);run(c,1);
  check(c.plots[0].status==='built'&&a2.walls.has('4,2')&&c.stock.wood===0&&totalWood(c)===4,'completed wall activates collision and consumes materials');
  run(c,8);check(!c.cancelBuild('wall-1')&&totalWood(c)===4,'completed wall cannot refund materials twice');
  const builtSave=c.snapshot(),builtCopy=construction();check(builtCopy.c.restore(builtSave)&&builtCopy.walls.has('4,2')&&builtCopy.c.plots[0].status==='built','wall collision restored on load');
  const malformed=c.snapshot();malformed.stock.wood=-1;const old=JSON.stringify(c.snapshot());check(!c.restore(malformed)&&JSON.stringify(c.snapshot())===old,'invalid stock save rejected without changing colony');
  a2=construction(6);c=a2.c;c.planBuild('bed-1');check(until(c,()=>c.plots[1].status==='built')&&totalWood(c)===6,'bed requires six wood, including split deliveries');
  const sleepy=c.snapshot();sleepy.pawns.forEach(p=>{p.rest=15;fixtureProfile(p,'off');p.job=null;p.path=[];p.retry=0;p.walking=false;p.reservedStop=null;});check(c.restore(sleepy),'restore tired residents');
  run(c,.2);check(c.pawns.filter(p=>p.job?.siteId==='bed-1').length===1&&c.pawns.filter(p=>p.job?.type==='rest').length===3,'one resident reserves bed; others rest on ground');
  check(until(c,()=>c.pawns.every(p=>p.rest>=90),20),'all residents recover rest');
  a2=construction();c=a2.c;const thirsty=c.snapshot();fixtureStock(thirsty,'water',1);thirsty.pawns.forEach(p=>{p.thirst=20;fixtureProfile(p,'off');});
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
    const routed=options.continuous?(sx,sy,tx,ty)=>geometry.shortenPath(sx,sy,route(sx,sy,tx,ty),valid):route;
    const g=core(layout,routed,valid,()=>{},{inBounds:bounds,...(options.rainExposed?{rainExposed:options.rainExposed}:{}),...(options.floorMaterial?{floorMaterial:options.floorMaterial}:{}),...(options.canPlace?{canPlace:options.canPlace}:{}),setWall:(p,on)=>on?solid.add(key(p.x,p.y)):solid.delete(key(p.x,p.y)),...(options.continuous?{segmentClear:(sx,sy,ex,ey)=>geometry.segmentClear(sx,sy,ex,ey,valid),segmentCheck:geometry.segmentClear}:{}),...(options.otherMovers?{otherMovers:options.otherMovers}:{}),...(options.moveFailed?{moveFailed:options.moveFailed}:{})});
    g.pawns.forEach(p=>{g.setPriority(p.id,'off');g.setCleanEnabled(p.id,false);});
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
  check(!failure.accepted&&failure.reason==='UNREACHABLE'&&!r1.job&&cellKey(r1.occupiedStop)==='1,1','unreachable expanded search fails without releasing departure occupancy');
  z.solid.clear();run(z.g,3);
  check(!r1.job&&cellKey(r1.occupiedStop)==='1,1','failed manual order is not restarted when route opens');
  check(!z.g.moveResidents(id1,-1,2)[0].accepted&&!z.g.moveResidents('unknown',2,2)[0].accepted,'invalid coordinate and unknown resident commands rejected');
  z=gridSim({camp:{x:8.5,y:8.5},blocks:['7,7','8,7','9,7','7,8','9,8','7,9','8,9','9,9'],starts:[{x:2.5,y:3.5},{x:8.5,y:8.5},{x:2.5,y:5.5}]});
  let hungryGrid=z.g.snapshot();fixtureStock(hungryGrid,'food',1);hungryGrid.pawns[0].food=20;
  check(z.g.restore(hungryGrid),'load work-position restriction fixture');run(z.g,3);
  check(z.g.state().mealsReserved===0&&z.g.stock.food===1&&!z.g.pawns[0].job,'no meal consumed from outside legal camp work area');
  z=gridSim();hungryGrid=z.g.snapshot();fixtureStock(hungryGrid,'food',3);hungryGrid.pawns.forEach(p=>p.food=20);
  check(z.g.restore(hungryGrid),'load simultaneous meal fixture');z.g.update(1/60);
  check(z.g.state().mealsReserved===3&&stopInvariant(z.g,z.valid)&&new Set(z.g.pawns.map(p=>cellKey(p.job.target))).size===3,'three simultaneous camp jobs reserve separate legal work stops');
  check(walkUntil(z,()=>z.g.stock.food===0,15)&&z.g.pawns.every(p=>p.food>35),'three legal food jobs consume three meals exactly once');
  const legacyStops=z.g.snapshot();legacyStops.version=2;legacyStops.pawns.forEach(p=>{p.job=null;p.path=[];p.x=8.5;p.y=8.5;delete p.occupiedStop;delete p.reservedStop;delete p.waitingStop;});
  const legacyGrid=gridSim();const unchangedLegacy=JSON.stringify(legacyGrid.g.snapshot());check(!legacyGrid.g.restore(legacyStops)&&JSON.stringify(legacyGrid.g.snapshot())===unchangedLegacy,'legacy snapshot is rejected without changing current colony');
  z=gridSim();z.g.moveResidents(id1,8.5,8.5);z.g.update(1/60);const canceledOld=cellKey(z.g.pawns[0].reservedStop);
  check(z.g.moveResidents(id1,12.5,12.5)[0].accepted&&!z.g.state().stopReservations.some(v=>cellKey(v)===canceledOld),'destination change releases obsolete reservation atomically');

  // SYS-111: continuous center-line routing and hypothetical wall transactions.
  const clear=(x,y)=>x>=0&&x<20&&y>=0&&y<20;
  const segment=(a,b,valid=clear)=>geometry.segmentClear(a.x,a.y,b.x,b.y,valid);
  const openStart={x:1.5,y:1.5},openEnd={x:10.5,y:6.5};
  check(segment(openStart,openEnd)&&segment(openEnd,openStart),'non-axis-aligned open segment accepted in both directions');
  const horizontal=[{x:1.5,y:3.5},{x:12.5,y:3.5}];
  check(!segment(...horizontal,(x,y)=>clear(x,y)&&!(Math.floor(x)===6&&Math.floor(y)===3)),'line-of-sight rejects an intermediate blocked cell');
  check(!segment({x:2.5,y:2.5},{x:3.5,y:3.5},(x,y)=>clear(x,y)&&!(Math.floor(x)===3&&Math.floor(y)===2)),'line-of-sight forbids diagonal corner cutting');
  check(!segment({x:3.5,y:3.5},{x:2.5,y:2.5},(x,y)=>clear(x,y)&&!(Math.floor(x)===3&&Math.floor(y)===2)),'corner check is symmetric for reversed segment');
  check(!geometry.segmentClear(NaN,2,3,4,clear)&&!geometry.segmentClear(1,1,20,1,clear),'geometry rejects non-finite and out-of-map endpoints');
  const gridRoute=Array.from({length:9},(_,i)=>({x:i+2,y:Math.min(6,Math.floor((i+1)*5/9)+1)}));
  const short=geometry.shortenPath(openStart.x,openStart.y,gridRoute,clear);
  check(short.length===1&&Math.abs(geometry.pathLength(openStart.x,openStart.y,short)-Math.hypot(9,5))<1e-8,'open route collapses to a single Euclidean segment');
  const blockedClear=(x,y)=>clear(x,y)&&!(Math.floor(x)===5&&Math.floor(y)===5);
  const detour=[{x:2,y:5},{x:3,y:5},{x:4,y:5},{x:4,y:4},{x:5,y:4},{x:6,y:4},{x:7,y:5},{x:8,y:5}];
  // This discrete corridor deliberately avoids the obstacle and its corners.
  detour.splice(6,1,{x:7,y:4},{x:7,y:5});
  const smooth=geometry.shortenPath(1.5,5.5,detour,blockedClear);
  let prev={x:1.5,y:5.5};
  check(smooth.length>1&&smooth.length<detour.length&&smooth.every(t=>{const n={x:t.x+.5,y:t.y+.5},ok=segment(prev,n,blockedClear);prev=n;return ok;}),'smoothed detour removes waypoints without crossing blocked cells');
  check(geometry.pathLength(1.5,5.5,smooth)<=geometry.pathLength(1.5,5.5,detour)+1e-8,'smoothed detour never lengthens the input corridor');
  let wallFixture=gridSim({continuous:true,starts:[{x:2.5,y:7.5},{x:7.5,y:8.5},{x:2.5,y:9.5}],plots:[{id:'wall-1',kind:'wall',x:7.5,y:7.5}]});
  function readyWall(f){
    const v=f.g.snapshot();v.plots[0]={...v.plots[0],status:'planned',materials:0,progress:10};fixtureMint(v,'wood',4,'plot','wall-1');
    v.pawns.forEach((p,i)=>{fixtureProfile(p,i===1?'build':'off');});
    if(!f.g.restore(v))throw Error('wall fixture restore failed');
  }
  readyWall(wallFixture);
  let mover=wallFixture.g.pawns[0],goal={x:12.5,y:7.5};
  check(wallFixture.g.moveResidents(id1,goal.x,goal.y)[0].accepted&&mover.path.length===1,'moving resident initially takes one straight segment through planned wall');
  wallFixture.g.update(1/60);
  check(wallFixture.g.plots[0].status==='built'&&wallFixture.solid.has('7,7'),'wall commits if all active paths can be rerouted');
  check(cellKey(mover.reservedStop)===cellKey(goal)&&mover.path.length>1&&stopInvariant(wallFixture.g,wallFixture.valid),'wall transaction preserves reserved stop and replaces affected path before next tick');
  prev={x:mover.x,y:mover.y};
  check(mover.path.every(t=>{const n={x:t.x+.5,y:t.y+.5},ok=segment(prev,n,wallFixture.valid);prev=n;return ok;}),'all rerouted segments are immediately legal after wall completes');
  check(walkUntil(wallFixture,()=>!mover.job)&&cellKey(mover.occupiedStop)===cellKey(goal),'resident reaches unchanged destination without crossing completed wall');
  const barrier=Array.from({length:16},(_,y)=>'7,'+y).filter(v=>v!=='7,7');
  wallFixture=gridSim({continuous:true,blocks:barrier,starts:[{x:2.5,y:7.5},{x:6.5,y:7.5},{x:2.5,y:9.5}],plots:[{id:'wall-1',kind:'wall',x:7.5,y:7.5}]});
  readyWall(wallFixture);mover=wallFixture.g.pawns[0];
  check(wallFixture.g.moveResidents(id1,goal.x,goal.y)[0].accepted,'corridor route initially crosses open gateway');
  wallFixture.g.update(1/60);
  check(wallFixture.g.plots[0].status==='planned'&&wallFixture.g.plots[0].materials===4&&!wallFixture.solid.has('7,7')&&mover.path.length===1,'wall completion rolls back when it would disconnect an accepted route');
  check(walkUntil(wallFixture,()=>!mover.job)&&cellKey(mover.occupiedStop)===cellKey(goal),'resident reaches reserved goal while construction waits');
  check(walkUntil(wallFixture,()=>wallFixture.g.plots[0].status==='built')&&wallFixture.g.plots[0].materials===0,'wall completes after gateway is no longer needed');
  wallFixture=gridSim({continuous:true,starts:[{x:2.5,y:7.5},{x:7.5,y:8.5},{x:2.5,y:9.5}],plots:[{id:'wall-1',kind:'wall',x:7.5,y:7.5}]});
  readyWall(wallFixture);
  wallFixture.g.moveResidents(id1,7.5,7.5);wallFixture.g.update(1/60);
  check(wallFixture.g.plots[0].status==='planned'&&!wallFixture.solid.has('7,7')&&cellKey(wallFixture.g.pawns[0].reservedStop)==='7,7','wall cannot consume another resident reserved destination');
  const traveller={x:2.5,y:7.5,path:[{x:12,y:7}]};
  wallFixture=gridSim({continuous:true,starts:[{x:2.5,y:8.5},{x:7.5,y:8.5},{x:2.5,y:9.5}],plots:[{id:'wall-1',kind:'wall',x:7.5,y:7.5}],otherMovers:()=>[traveller]});
  readyWall(wallFixture);wallFixture.g.update(1/60);
  check(wallFixture.g.plots[0].status==='built'&&traveller.path.length>1&&cellKey(traveller.path.at(-1))==='12,7','independent traveller route participates in atomic wall update');
  // Failure ledger: per-command deduplication, real-time deadlines and independent focus.
  const notices=noticeFactory(),fail=(id,reason='NO_STOP')=>({id,accepted:false,reason});
  notices.record(1,[fail(id2),{id:id3,accepted:true},fail(id1,'OUT_OF_BOUNDS')]);
  const n0=notices.state()[0];
  check(n0.failures.length===2&&n0.text==='マップ外：1人 / 停止場所なし：1人','move notice counts actual failures in fixed reason order');
  notices.advance(2);notices.record(2,[fail(id3)]);
  check(notices.state().map(n=>n.orderId).join(',')==='2,1','separate commands create independently ordered notifications');
  notices.record(1,[fail(id2)]);check(Math.abs(notices.state()[1].remaining-3)<1e-8,'duplicate failure does not extend deadline');
  notices.record(1,[fail(id3,'UNREACHABLE')]);
  check(notices.state().map(n=>n.orderId).join(',')==='2,1'&&notices.state()[1].remaining===5&&notices.state()[1].failures.length===3,'delayed new failure updates same notice without moving it');
  check([notices.next(n0.id),notices.next(n0.id),notices.next(n0.id),notices.next(n0.id)].join(',')===[id1,id2,id3,id1].join(','),'notification camera target cycles in fixed resident ID order');
  check(notices.state()[1].remaining===5,'clicking does not extend notification deadline');
  notices.advance(5);check(notices.state().length===0,'all expired notifications removed independently');
  notices.record(1,[fail(id1),fail('settler-4')]);
  check(notices.state().length===1&&notices.state()[0].failures.length===1&&notices.state()[0].failures[0].id==='settler-4','after expiration only newly failed residents appear');
  const delayed=noticeFactory();let delayedFixture=gridSim({continuous:true,width:30,height:5,camp:{x:1.5,y:2.5},starts:[{x:1.5,y:1.5},{x:1.5,y:2.5},{x:1.5,y:3.5}],moveFailed:(orderId,id,reason)=>delayed.record(orderId,[fail(id,reason)])});
  delayedFixture.g.moveResidents(id1,28.5,2.5,10);delayedFixture.g.update(1/60);
  for(let y=0;y<5;y++)delayedFixture.solid.add('4,'+y);
  delayedFixture.g.update(1/60);
  check(delayed.state().length===1&&delayed.state()[0].orderId===10&&delayed.state()[0].failures[0].id===id1&&delayed.state()[0].failures[0].reason==='UNREACHABLE'&&!delayedFixture.g.pawns[0].job,'in-transit failure retains original order ID and does not restart command');
  // SYS-112: candidate validation never modifies the live colony, even if a
  // late failure occurs after examining the hypothetical building state.
  const cloneSave=x=>JSON.parse(JSON.stringify(x));
  const transactionFixture=gridSim({continuous:true,starts:[{x:2.5,y:7.5},{x:7.5,y:8.5},{x:2.5,y:9.5}],plots:[{id:'wall-1',kind:'wall',x:7.5,y:7.5}]});
  const atomicColony=transactionFixture.g;
  const beforeWall=atomicColony.snapshot();
  readyWall(transactionFixture);atomicColony.update(1/60);
  check(atomicColony.plots[0].status==='built'&&transactionFixture.solid.has('7,7'),'strict save fixture contains a completed wall');
  const atomicBase=atomicColony.snapshot(),atomicText=JSON.stringify(atomicBase),wallText=JSON.stringify([...transactionFixture.solid]);
  function rejectColony(label,mutate,source=atomicBase){
    const bad=cloneSave(source);mutate(bad);
    check(!atomicColony.restore(bad)&&JSON.stringify(atomicColony.snapshot())===atomicText&&JSON.stringify([...transactionFixture.solid])===wallText,label);
  }
  rejectColony('reject old colony version without changing wall or inventory',v=>v.version=3);
  rejectColony('reject duplicate resident IDs',v=>v.pawns[1].id=v.pawns[0].id);
  rejectColony('reject unknown resident ID',v=>v.pawns[1].id='missing');
  rejectColony('reject missing resident',v=>v.pawns.pop());
  rejectColony('reject negative stock',v=>v.stock.wood=-1);
  rejectColony('reject unbounded stock',v=>v.stock.wood=Number.MAX_SAFE_INTEGER);
  rejectColony('reject extra stock resource',v=>v.stock.unknown=1);
  rejectColony('reject NaN need without mutation',v=>v.pawns[0].food=NaN);
  rejectColony('reject out-of-range thirst',v=>v.pawns[0].thirst=101);
  rejectColony('reject invalid priority',v=>v.pawns[0].priorities.build='magic');
  rejectColony('reject invalid animation direction',v=>v.pawns[0].dir=8);
  rejectColony('reject invalid job retry',v=>v.pawns[0].retry=-1);
  rejectColony('reject nonexistent plot ID',v=>v.plots[0].id='bad-wall');
  rejectColony('reject completed wall with outstanding material',v=>v.plots[0].materials=1);
  rejectColony('reject impossible incomplete construction progress',v=>{v.plots[0].status='planned';v.plots[0].materials=1;v.plots[0].progress=5;});
  rejectColony('reject residents stopped on same tile',v=>{v.pawns[1].x=v.pawns[0].x;v.pawns[1].y=v.pawns[0].y;v.pawns[1].occupiedStop={...v.pawns[0].occupiedStop};});
  rejectColony('reject resident occupying a completed wall',v=>{v.pawns[0].x=7.5;v.pawns[0].y=7.5;v.pawns[0].occupiedStop={x:7.5,y:7.5};});
  rejectColony('reject off-map resident even when a prior wall would be removed',v=>{v.plots[0].status='empty';v.plots[0].progress=0;v.pawns[0].x=-1;},atomicBase);
  rejectColony('reject unowned reserved destination',v=>v.pawns[0].reservedStop={x:10.5,y:10.5});
  rejectColony('reject idle resident with no stop and no recovery state',v=>v.pawns[0].occupiedStop=null);
  rejectColony('reject oversized carried food stack',v=>v.pawns[0].cargo={kind:'food',amount:4});
  rejectColony('reject orphaned construction cargo',v=>v.pawns[0].cargo={kind:'wood',amount:1,buildId:'wall-1'});
  const validCandidate=atomicColony.prepareRestore(beforeWall);
  check(!!validCandidate&&JSON.stringify(atomicColony.snapshot())===atomicText&&transactionFixture.solid.has('7,7')&&validCandidate.canWalk(7.5,7.5),'prepare valid older world without changing current wall collision');
  check(validCandidate.apply()&&!transactionFixture.solid.has('7,7')&&JSON.stringify(atomicColony.snapshot())===JSON.stringify(beforeWall),'commit candidate replaces wall collision and colony together exactly once');
  check(!validCandidate.apply(),'prepared state cannot be applied twice');
  const strictMover=gridSim({continuous:true,blocks:['6,5'],starts:[{x:1.5,y:5.5},{x:1.5,y:6.5},{x:1.5,y:7.5}]});
  strictMover.g.moveResidents(id1,12.5,5.5,77);strictMover.g.update(1/60);
  const moveSnapshot=strictMover.g.snapshot(),moveText=JSON.stringify(moveSnapshot),strictCopy=gridSim({continuous:true,blocks:['6,5'],starts:strictMover.layout.starts});
  check(strictCopy.g.restore(moveSnapshot)&&JSON.stringify(strictCopy.g.snapshot())===moveText,'restore movement path, progress, order ID and occupancy without replanning');
  function rejectMove(label,mutate){const v=cloneSave(moveSnapshot);mutate(v);check(!strictCopy.g.restore(v)&&JSON.stringify(strictCopy.g.snapshot())===moveText,label);}
  rejectMove('reject saved path crossing blocked cell',v=>v.pawns[0].path=[{x:12,y:5}]);
  rejectMove('reject path endpoint differing from reservation',v=>v.pawns[0].path=[{x:10,y:4}]);
  rejectMove('reject moving job missing path',v=>v.pawns[0].path=[]);
  rejectMove('reject stop owned by a second resident',v=>{v.pawns[1].reservedStop={...v.pawns[0].reservedStop};});
  rejectMove('reject unknown job type',v=>v.pawns[0].job.type='unsupported');
  rejectMove('reject invalid move order ID',v=>v.pawns[0].job.orderId=-1);
  rejectMove('reject unexpected site reference on move',v=>v.pawns[0].job.siteId='missing-site');
  for(let i=0;i<300;i++){strictMover.g.update(1/60);strictCopy.g.update(1/60);}
  check(JSON.stringify(strictCopy.g.snapshot())===JSON.stringify(strictMover.g.snapshot()),'restored colony produces identical logical state after 300 more ticks');
  const reserveFixture=gridSim();const reserveSeed=reserveFixture.g.snapshot();
  fixtureStock(reserveSeed,'food',3);reserveSeed.pawns.forEach(p=>{p.food=20;p.retry=0;});check(reserveFixture.g.restore(reserveSeed),'prepare food reservation fixture');
  reserveFixture.g.update(1/60);const reserveSave=reserveFixture.g.snapshot(),reserveText=JSON.stringify(reserveSave);
  check(reserveFixture.g.state().mealsReserved===3,'three food claims exist for save validator');
  const tooFew=cloneSave(reserveSave);fixtureStock(tooFew,'food',2);
  check(!reserveFixture.g.restore(tooFew)&&JSON.stringify(reserveFixture.g.snapshot())===reserveText,'reject food reservations exceeding stock without canceling valid live jobs');
  const woodReserve=construction(4,3);woodReserve.c.planBuild('wall-1');run(woodReserve.c,.4);
  const wr=woodReserve.c.snapshot(),wrText=JSON.stringify(wr);fixtureStock(wr,'wood',3);
  check(!woodReserve.c.restore(wr)&&JSON.stringify(woodReserve.c.snapshot())===wrText,'reject reserved wood exceeding saved stock');
  // SYS-210: physical stacks, transfer identity, quantity claims and conservation.
  function ledgerOK(g){
    const v=g.state(),inv=v.inventory,ids=new Set(inv.stacks.map(s=>s.id));
    if(ids.size!==inv.stacks.length||new Set(v.pawns.filter(p=>p.job).map(p=>p.job.jobId)).size!==v.pawns.filter(p=>p.job).length)return false;
    for(const row of inv.summary){
      if(row.total!==row.stock+row.ground+row.cargo+row.plot+row.order||row.total+row.consumed!==inv.created[row.kind]||v.stock[row.kind]!==row.stock)return false;
    }
    for(const s of inv.stacks){
      const held=inv.quantityReservations.filter(r=>r.stackId===s.id).reduce((n,r)=>n+r.amount,0);
      if(!Number.isSafeInteger(s.amount)||s.amount<1||held>s.amount||held>0&&!['stock','ground'].includes(s.place))return false;
    }
    return inv.quantityReservations.every(r=>ids.has(r.stackId))&&v.pawns.every(p=>{
      const rows=inv.stacks.filter(s=>s.place==='cargo'&&s.owner===p.id);
      return rows.length<=1&&(!rows.length?!p.cargo:p.cargo?.stackId===rows[0].id&&p.cargo.amount===rows[0].amount);
    });
  }
  const sourceLayout={camp:{x:8.5,y:8.5},starts:[{x:3.5,y:4.5},{x:3.5,y:5.5},{x:4.5,y:5.5}],sites:[{id:'wood-1',kind:'wood',x:4.5,y:4.5}]};
  const extracted=gridSim(sourceLayout);extracted.g.setPriority(id1,'wood');
  const initialSource=extracted.g.sites[0].amount;
  check(until(extracted.g,()=>extracted.g.groundStacks().length>0,20),'gather creates actual ground stack');
  const mined=extracted.g.groundStacks()[0];
  check(mined.kind==='wood'&&mined.amount===4&&mined.x===4.5&&mined.y===4.5&&extracted.g.stock.wood===0&&extracted.g.sites[0].amount===initialSource-4&&ledgerOK(extracted.g),'harvest debits source once and does not credit storage');
  const groundSave=extracted.g.snapshot(),groundReload=gridSim(sourceLayout);
  check(groundReload.g.restore(groundSave)&&JSON.stringify(groundReload.g.snapshot())===JSON.stringify(groundSave),'save and reload an uncollected resource stack exactly');
  check(until(extracted.g,()=>extracted.g.pawns[0].job?.type==='haulPickup',10)&&extracted.g.state().inventory.quantityReservations.some(v=>v.stackId===mined.id),'haul pickup reserves a specific ground stack');
  const pickupSave=extracted.g.snapshot(),pickupReload=gridSim(sourceLayout);
  check(pickupReload.g.restore(pickupSave)&&JSON.stringify(pickupReload.g.snapshot())===JSON.stringify(pickupSave),'save and reload reservation before pickup exactly');
  check(until(extracted.g,()=>extracted.g.pawns[0].job?.type==='deliver',20)&&extracted.g.pawns[0].cargo.stackId===mined.id&&extracted.g.groundStacks().length===0&&extracted.g.stock.wood===0,'full pickup moves original stack ID to sole cargo owner');
  const cargoSave=extracted.g.snapshot(),cargoReload=gridSim(sourceLayout);
  check(cargoReload.g.restore(cargoSave)&&JSON.stringify(cargoReload.g.snapshot())===JSON.stringify(cargoSave),'save and reload carrying phase preserves physical owner');
  check(until(extracted.g,()=>extracted.g.stock.wood===4,20)&&extracted.g.state().inventory.stacks.some(s=>s.id===mined.id&&s.place==='stock'&&s.owner==='camp')&&ledgerOK(extracted.g),'arrival transfers same stack into storage exactly once');
  extracted.g.setPriority(id1,'off');
  const initialDone=extracted.g.snapshot();
  run(extracted.g,4);check(extracted.g.stock.wood===4&&extracted.g.sites[0].amount===initialSource-4&&extracted.g.state().inventory.created.wood===4,'no repeated credit after completed transport');

  const sharedLayout={camp:{x:9.5,y:9.5},starts:[{x:4.5,y:3.5},{x:5.5,y:3.5},{x:6.5,y:3.5}]};
  const shared=gridSim(sharedLayout),sharedSeed=shared.g.snapshot();
  const sharedId=fixtureMint(sharedSeed,'wood',10,'ground',null,{x:5.5,y:4.5});
  check(shared.g.restore(sharedSeed),'seed shared ten-unit ground stack');
  shared.g.pawns.forEach(p=>shared.g.setPriority(p.id,'build'));shared.g.update(1/60);
  let claims=shared.g.state().inventory.quantityReservations;
  check(claims.length===3&&claims.every(r=>r.stackId===sharedId)&&claims.reduce((n,r)=>n+r.amount,0)===10&&new Set(claims.map(r=>r.jobId)).size===3&&shared.g.groundStacks()[0].amount===10,'three jobs reserve disjoint quantities of one stack without moving it');
  const revoked=claims.find(r=>r.pawnId===id2).amount;
  shared.g.setPriority(id2,'off');
  check(shared.g.state().inventory.quantityReservations.reduce((n,r)=>n+r.amount,0)===10-revoked&&shared.g.groundStacks()[0].amount===10,'OFF before pickup releases only its quantity reservation');
  shared.g.setPriority(id2,'build');shared.g.update(1/60);
  check(shared.g.state().inventory.quantityReservations.reduce((n,r)=>n+r.amount,0)===10,'released quantity can be reserved by a later job');
  const multiSave=shared.g.snapshot(),multiText=JSON.stringify(multiSave),multiCopy=gridSim(sharedLayout);
  check(multiCopy.g.restore(multiSave)&&JSON.stringify(multiCopy.g.snapshot())===multiText,'multiple claims on one stack survive exact save and reload');
  const multiResult=()=>shared.g.stock.wood===10;
  for(let i=0;i<1800&&!multiResult();i++){shared.g.update(1/60);if(!ledgerOK(shared.g))throw Error('ledger invariant failed during split transfer');}
  check(multiResult()&&shared.g.state().inventory.ground.length===0&&shared.g.state().inventory.quantityReservations.length===0&&ledgerOK(shared.g),'partial pickups split unique stacks and all ten units arrive without duplication');
  check(shared.g.state().inventory.stacks.filter(v=>v.kind==='wood'&&v.place==='stock').length===3&&shared.g.state().inventory.stacks.some(v=>v.id===sharedId&&v.place==='stock'),'split assigns new IDs only to partial lots and retains original remaining ID');

  const dropped=gridSim(sharedLayout),dropSeed=dropped.g.snapshot();
  const dropId=fixtureMint(dropSeed,'stone',4,'ground',null,{x:5.5,y:4.5});
  check(dropped.g.restore(dropSeed),'seed interruption fixture');dropped.g.setPriority(id1,'build');
  check(until(dropped.g,()=>dropped.g.pawns[0].cargo?.stackId===dropId,15),'resident has actual carried ground stack');
  run(dropped.g,.2);const dropPoint={x:Math.floor(dropped.g.pawns[0].x)+.5,y:Math.floor(dropped.g.pawns[0].y)+.5};
  check(dropped.g.moveResidents(id1,2.5,2.5,99)[0].accepted&&!dropped.g.pawns[0].cargo&&dropped.g.groundStacks().some(s=>s.id===dropId&&s.x===dropPoint.x&&s.y===dropPoint.y&&s.amount===4)&&dropped.g.stock.stone===0&&ledgerOK(dropped.g),'manual move interrupts haul and drops exact cargo at current tile');
  dropped.g.setPriority(id1,'off');dropped.g.cancelMove(id1);run(dropped.g,2);
  check(dropped.g.groundStacks().some(s=>s.id===dropId)&&dropped.g.stock.stone===0,'OFF residents do not secretly teleport dropped cargo to storage');
  dropped.g.setPriority(id1,'build');
  check(until(dropped.g,()=>dropped.g.stock.stone===4,20)&&ledgerOK(dropped.g),'dropped pile can be collected later by enabled resident');

  const groundMeals=gridSim(sharedLayout),mealSeed=groundMeals.g.snapshot();
  fixtureStock(mealSeed,'food',0);const mealId=fixtureMint(mealSeed,'food',2,'ground',null,{x:5.5,y:4.5});
  mealSeed.pawns.forEach(p=>{p.food=20;p.retry=0;});check(groundMeals.g.restore(mealSeed),'seed food available only on ground');
  groundMeals.g.update(1/60);
  check(groundMeals.g.state().mealsReserved===2&&groundMeals.g.state().inventory.quantityReservations.every(r=>r.stackId===mealId)&&groundMeals.g.stock.food===0,'two OFF residents reserve available ground food without requiring storage');
  check(until(groundMeals.g,()=>groundMeals.g.state().inventory.consumed.food===2,15)&&groundMeals.g.pawns.filter(p=>p.food>35).length===2&&ledgerOK(groundMeals.g),'ground food is consumed once per claim and third resident cannot overdraw');

  const smallLots=construction(),lotSeed=smallLots.c.snapshot();
  const lots=[fixtureMint(lotSeed,'wood',1,'stock','camp'),fixtureMint(lotSeed,'wood',1,'stock','camp'),fixtureMint(lotSeed,'wood',2,'stock','camp')];
  check(smallLots.c.restore(lotSeed)&&smallLots.c.planBuild('wall-1'),'three small material stacks can supply one blueprint');
  check(until(smallLots.c,()=>smallLots.c.plots[0].status==='built',90)&&smallLots.c.state().inventory.consumed.wood===4&&smallLots.c.state().inventory.totals.wood===0&&lots.every(id=>!smallLots.c.state().inventory.stacks.some(s=>s.id===id))&&ledgerOK(smallLots.c),'construction consumes exactly four units from several small stacks on completion');
  const stockReadonly=smallLots.c.stock;try{stockReadonly.wood=99;}catch(e){}
  check(smallLots.c.stock.wood===0,'stock projection cannot create items by assignment');

  const validationCopy=gridSim(sharedLayout);check(validationCopy.g.restore(multiSave),'prepare multi-claim validation fixture');
  function rejectInventory(label,mutate,source=multiSave,fixture=validationCopy){
    const v=cloneSave(source),before=JSON.stringify(fixture.g.snapshot());mutate(v);
    check(!fixture.g.restore(v)&&JSON.stringify(fixture.g.snapshot())===before,label);
  }
  rejectInventory('reject duplicated physical stack ID',v=>v.inventory.stacks.push({...v.inventory.stacks[0]}));
  rejectInventory('reject ID counter that could reuse active stack ID',v=>v.inventory.nextStackId=1);
  rejectInventory('reject duplicated job ID',v=>v.pawns[1].job.jobId=v.pawns[0].job.jobId);
  rejectInventory('reject job ID counter that could reuse a live job ID',v=>v.inventory.nextJobId=1);
  rejectInventory('reject nonpositive physical stack quantity',v=>v.inventory.stacks.find(s=>s.id===sharedId).amount=0);
  rejectInventory('reject unknown stack owner/location kind',v=>v.inventory.stacks.find(s=>s.id===sharedId).place='other');
  rejectInventory('reject ground stack carrying a false warehouse owner',v=>v.inventory.stacks.find(s=>s.id===sharedId).owner='camp');
  rejectInventory('reject ground pile outside map',v=>v.inventory.stacks.find(s=>s.id===sharedId).x=-1.5);
  rejectInventory('reject fake stock projection even with valid ledger',v=>v.stock.wood=10);
  rejectInventory('reject resource conservation mismatch',v=>v.inventory.created.wood++);
  rejectInventory('reject over-reservation despite consistent ledger totals',v=>{v.inventory.stacks.find(s=>s.id===sharedId).amount=9;v.inventory.created.wood=9;});
  rejectInventory('reject missing claimed stack reference',v=>v.pawns[0].job.stackId='stack-999');
  rejectInventory('reject job anchor detached from claimed source',v=>v.pawns[0].job.anchor.x+=1);
  rejectInventory('reject claim on non-ground stack for haul pickup',v=>{const r=v.inventory.stacks.find(s=>s.id===sharedId);Object.assign(r,{place:'stock',owner:'camp',x:null,y:null});v.stock.wood=10;});
  rejectInventory('reject missing cargo identity despite correct quantities',v=>v.pawns[0].cargo.stackId='stack-999',cargoSave,cargoReload);
  rejectInventory('reject cargo assigned to unknown resident',v=>v.inventory.stacks.find(s=>s.id===mined.id).owner='unknown',cargoSave,cargoReload);
  rejectInventory('reject two physical cargo stacks on one resident',v=>{fixtureMint(v,'wood',1,'cargo',id1);},cargoSave,cargoReload);
  const builtLedger=smallLots.c.snapshot(),builtText=JSON.stringify(builtLedger);
  const badConsumed=cloneSave(builtLedger);badConsumed.inventory.created.wood++;badConsumed.inventory.consumed.wood++;
  check(!smallLots.c.restore(badConsumed)&&JSON.stringify(smallLots.c.snapshot())===builtText,'reject fabricated construction consumption even when ledger sums balance');
  // SYS-211: numeric work profiles, stable tie-breaks and interruption rules.
  const workLayout={camp:{x:8.5,y:8.5},starts:[{x:4.5,y:4.5},{x:5.5,y:4.5},{x:6.5,y:4.5}],
    sites:[{id:'wood-1',kind:'wood',x:4.5,y:6.5},{id:'stone-1',kind:'stone',x:6.5,y:6.5},{id:'water-1',kind:'water',x:4.5,y:7.5}],
    plots:[{id:'wall-1',kind:'wall',x:10.5,y:8.5}]};
  function workFixture(withWood=true,withPile=true,blocked=[]){
    const f=gridSim({...workLayout,blocks:blocked}),s=f.g.snapshot();
    if(withWood)fixtureStock(s,'wood',4);
    if(withPile)fixtureMint(s,'stone',4,'ground',null,{x:5.5,y:5.5});
    if(!f.g.restore(s)||!f.g.planBuild('wall-1'))throw Error('work fixture setup');
    return f;
  }
  function setProfile(g,id,values){for(const kind of ['build','haul','wood','stone','food','water','farm','production','doctor'])if(!g.setWorkPriority(id,kind,values[kind]||0))throw Error('set profile');}
  let wf=workFixture(),wg=wf.g,worker=wg.pawns[0];
  check(wg.workState().columns.map(c=>c.id).join(',')==='build,haul,wood,stone,food,water,clean,farm,production,doctor','work matrix defines one stable column order');
  setProfile(wg,id1,{build:2,haul:1,wood:3});wg.update(1/60);
  check(worker.job?.type==='haulPickup'&&wg.workState().residents[0].activeWork==='haul','priority 1 hauling outranks priority 2 construction despite column order');
  const haulJob=worker.job.jobId,haulStack=worker.job.stackId;
  const qtyBefore=JSON.stringify(wg.state().inventory.quantityReservations);
  check(wg.setWorkPriority(id1,'build',1)&&wg.setWorkPriority(id1,'haul',4)&&worker.job.jobId===haulJob&&JSON.stringify(wg.state().inventory.quantityReservations)===qtyBefore,'numeric edits including a newly superior task preserve current job and reservation');
  check(wg.setWorkPriority(id1,'wood',0)&&worker.job.jobId===haulJob,'turning an unrelated category OFF does not interrupt current work');
  check(wg.setWorkPriority(id1,'haul',0)&&!worker.job&&!wg.state().inventory.quantityReservations.length&&wg.groundStacks().some(s=>s.id===haulStack&&s.amount===4),'OFF of active category releases uncollected quantity immediately');
  wg.update(1/60);
  check(worker.job?.type==='buildFetch'&&worker.job.jobId!==haulJob,'next selection uses updated priorities and new job ID');

  wf=workFixture();wg=wf.g;worker=wg.pawns[0];setProfile(wg,id1,{build:2,haul:2,wood:2});wg.update(1/60);
  check(worker.job?.type==='buildFetch','equal numeric priorities choose construction before hauling and gathering');
  const buildJob=worker.job.jobId;
  check(wg.setWorkPriority(id1,'build',4)&&worker.job.jobId===buildJob,'lowering active construction priority does not discard it');
  check(until(wg,()=>worker.job?.type==='buildDeliver',20),'construction carries material while lower-ranked');
  const savedBuildCargo=worker.cargo,buildDrop={x:Math.floor(worker.x)+.5,y:Math.floor(worker.y)+.5};
  check(wg.setWorkPriority(id1,'build',0)&&!worker.cargo&&wg.groundStacks().some(s=>s.id===savedBuildCargo.stackId&&s.amount===savedBuildCargo.amount&&s.x===buildDrop.x&&s.y===buildDrop.y)&&!wg.state().reservations.some(r=>r.siteId==='wall-1')&&ledgerOK(wg),'turning construction OFF drops carried material and frees its exclusive site');
  check(wg.plots[0].status==='planned'&&wg.plots[0].materials===0,'turning work OFF does not cancel the blueprint');

  wf=workFixture(false,true);wg=wf.g;worker=wg.pawns[0];setProfile(wg,id1,{build:1,haul:2,stone:3});wg.update(1/60);
  check(worker.job?.type==='haulPickup','unavailable highest-priority construction falls through to executable hauling');
  wf=workFixture(false,false);wg=wf.g;worker=wg.pawns[0];setProfile(wg,id1,{build:1,haul:2,wood:4,stone:3});wg.update(1/60);
  check(worker.job?.type==='gather'&&worker.job.siteId==='stone-1','priority 3 stone gathering outranks priority 4 wood gathering');
  wf=workFixture(false,false);wg=wf.g;worker=wg.pawns[0];setProfile(wg,id1,{wood:2,stone:2});wg.update(1/60);
  check(worker.job?.siteId==='wood-1','equal gathering priorities follow left-to-right column order');
  const noChange=JSON.stringify(wg.snapshot());
  check(!wg.setWorkPriority(id1,'wood',5)&&!wg.setWorkPriority(id1,'wood',-1)&&!wg.setWorkPriority(id1,'wood',1.2)&&!wg.setWorkPriority(id1,'unknown',1)&&!wg.setWorkPriority('unknown','wood',1)&&!wg.setWorkEnabled('false')&&JSON.stringify(wg.snapshot())===noChange,'invalid work commands never change live state');

  wf=workFixture(false,true);wg=wf.g;worker=wg.pawns[0];setProfile(wg,id1,{haul:2});
  check(until(wg,()=>worker.job?.type==='deliver',20),'hauling fixture reaches carrying stage');
  const carryWork=worker.cargo,activeProfile=JSON.stringify(worker.priorities),oldJobId=worker.job.jobId;
  check(wg.setWorkEnabled(false)&&!worker.cargo&&wg.groundStacks().some(s=>s.id===carryWork.stackId)&&!wg.workState().enabled&&JSON.stringify(worker.priorities)===activeProfile&&ledgerOK(wg),'global work OFF immediately drops cargo but preserves per-resident profile');
  run(wg,5);
  check(!wg.pawns.some(p=>p.job&&['gather','haulPickup','deliver','buildFetch','buildDeliver','construct'].includes(p.job.type))&&wg.stock.stone===0,'global OFF prevents all normal work without time pause');
  const offSave=wg.snapshot(),offCopy=workFixture(false,true);
  check(offCopy.g.restore(offSave)&&JSON.stringify(offCopy.g.snapshot())===JSON.stringify(offSave)&&!offCopy.g.workState().enabled,'save restores global OFF and numeric settings exactly');
  check(wg.setWorkEnabled(true)&&until(wg,()=>worker.job?.type==='haulPickup',10)&&worker.job.jobId!==oldJobId,'global ON selects a new job rather than restoring canceled transport');
  check(until(wg,()=>wg.stock.stone===4,20)&&ledgerOK(wg),'resumed logistics recovers the same dropped resources');
  const workCopy=wg.workState();workCopy.residents[0].priorities.haul=99;workCopy.columns[0].id='bad';
  check(wg.workState().residents[0].priorities.haul===2&&wg.workState().columns[0].id==='build','work API returns detached settings and column copies');

  wf=workFixture(false,false);wg=wf.g;let ws=wg.snapshot();ws.workEnabled=false;
  ws.pawns[0].food=20;ws.pawns[1].thirst=20;ws.pawns[2].rest=15;
  ws.pawns.forEach(p=>{p.priorities={build:1,haul:1,wood:1,stone:1,food:1,water:1,farm:1,production:1,doctor:1};p.retry=0;});
  check(wg.restore(ws),'prepare hungry, thirsty and tired residents with global work OFF');
  wg.update(1/60);
  check(wg.pawns[0].job?.type==='eat'&&wg.pawns[1].job?.type==='drink'&&wg.pawns[2].job?.type==='rest','global work OFF permits food, drinking and rest jobs');
  const needJobs=wg.pawns.map(p=>p.job.jobId);
  wg.setWorkEnabled(true);wg.setWorkEnabled(false);
  check(wg.pawns.every((p,i)=>p.job.jobId===needJobs[i]),'global toggle does not interrupt life-maintenance actions');
  check(until(wg,()=>wg.pawns[0].food>35&&wg.pawns[1].thirst>35&&wg.pawns[2].rest>=90,30)&&ledgerOK(wg),'life maintenance completes while normal work remains disabled');
  wf=workFixture(false,false);wg=wf.g;ws=wg.snapshot();fixtureStock(ws,'water',0);
  ws.pawns[0].thirst=20;ws.pawns[0].retry=0;check(wg.restore(ws),'prepare depleted water and unassigned residents');
  run(wg,2);check(!wg.pawns[0].job&&wg.sites.find(s=>s.kind==='water').amount===24,'water gathering OFF is respected even when water stock is empty');
  wg.setWorkPriority(id1,'water',1);wg.update(1/60);
  check(wg.pawns[0].job?.type==='gather'&&wg.pawns[0].job.siteId==='water-1','water gathering becomes available when assigned');
  const workManual=wg.moveResidents(id1,3.5,3.5,42);check(workManual[0].accepted,'manual order replaces automatic work');
  const manualId=wg.pawns[0].job.jobId;wg.setWorkEnabled(false);wg.setWorkPriority(id1,'water',0);
  check(wg.pawns[0].job?.type==='move'&&wg.pawns[0].job.jobId===manualId,'normal work settings do not cancel a manual move');
  check(walkUntil(wf,()=>!wg.pawns[0].job,15),'manual move completes even with normal work disabled');

  wf=workFixture(false,true);wg=wf.g;worker=wg.pawns[0];setProfile(wg,id1,{haul:1});wg.update(1/60);
  const cancelled=worker.job.jobId;
  check(wg.cancelResidentAction(id1)&&!worker.job&&worker.retry===3&&!wg.state().inventory.quantityReservations.length,'explicit work cancellation releases claims and starts three-second retry grace');
  run(wg,2);check(!worker.job,'explicit cancellation grace prevents immediate re-selection');
  run(wg,1.1);check(worker.job?.type==='haulPickup'&&worker.job.jobId!==cancelled,'new automatic job can be selected after grace expires');
  const activeSave=wg.snapshot(),activeRaw=JSON.stringify(activeSave);
  function rejectWork(label,change){const invalid=cloneSave(activeSave);change(invalid);check(!wg.restore(invalid)&&JSON.stringify(wg.snapshot())===activeRaw,label);}
  rejectWork('reject unknown work category in saved profile',v=>v.pawns[0].priorities.magic=1);
  rejectWork('reject missing work category',v=>delete v.pawns[0].priorities.water);
  rejectWork('reject saved priority outside 0–4',v=>v.pawns[0].priorities.haul=5);
  rejectWork('reject fractional saved priority',v=>v.pawns[0].priorities.haul=1.5);
  rejectWork('reject disabled category with an active normal job',v=>v.pawns[0].priorities.haul=0);
  rejectWork('reject globally disabled state containing an active normal job',v=>v.workEnabled=false);
  rejectWork('reject non-boolean global work flag',v=>v.workEnabled=1);
  const workRestored=workFixture(false,true);
  check(workRestored.g.restore(activeSave)&&JSON.stringify(workRestored.g.snapshot())===activeRaw,'active work profile and quantity reservation restore exactly');
  for(let i=0;i<600;i++){wg.update(1/60);workRestored.g.update(1/60);}
  check(JSON.stringify(wg.snapshot())===JSON.stringify(workRestored.g.snapshot()),'saved work selection continues deterministically with stable ordering');
  // SYS-212: dynamic one-tile construction, demolition, door safety.
  const freeLayout={camp:{x:8.5,y:8.5},starts:[{x:3.5,y:4.5},{x:3.5,y:5.5},{x:4.5,y:5.5}],sites:[{id:'wood-1',kind:'wood',x:4.5,y:4.5}]};
  function freeBuilding(wood=16,options={}){
    const f=gridSim({...freeLayout,continuous:true,...options}),s=f.g.snapshot();
    fixtureStock(s,'wood',wood);fixtureProfile(s.pawns[0],'build');
    if(!f.g.restore(s))throw Error('free building fixture');
    return f;
  }
  {
    const isolated=freeBuilding(16,{blocks:['10,8','12,8','11,7','11,9']}).g;
    const site=isolated.placeBuild('wall',11,8),raw=JSON.stringify(isolated.snapshot());
    check(site.accepted&&isolated.buildStatus(site.id).message.includes('到達不可'),'inaccessible building site reports a blocked approach');
    check(JSON.stringify(isolated.snapshot())===raw,'building diagnostics leave the save unchanged');
  }
  let fb=freeBuilding(),fg=fb.g;
  check(fg.placeBuild('unknown',8,9).reason==='UNKNOWN_KIND'&&fg.placeBuild('wall',-1,2).reason==='OUT_OF_BOUNDS','free placement rejects unknown type and outside map');
  check(fg.placeBuild('wall',8,8).reason==='OCCUPIED'&&fg.placeBuild('bed',4,4).reason==='OCCUPIED','camp and existing resource sites are protected from placement');
  check(fg.placeBuild('wall',3,4).reason==='RESERVED','resident occupancy is protected at placement');
  const fr=fg.moveResidents(id2,10.5,10.5,10)[0];
  check(fr.accepted&&fg.placeBuild('floor',10,10).reason==='RESERVED','reserved future stop is protected from placement');
  fg.cancelMove(id2);
  const groundSeed=fg.snapshot();fixtureMint(groundSeed,'stone',1,'ground',null,{x:7.5,y:7.5});
  check(fg.restore(groundSeed)&&fg.placeBuild('wall',7,7).reason==='ITEMS','free placement rejects a physical resource pile');
  const placed=fg.placeBuild('wall',11,8),placedBed=fg.placeBuild('bed',12,8),placedFloor=fg.placeBuild('floor',11,9),placedDoor=fg.placeBuild('door',12,9);
  check([placed,placedBed,placedFloor,placedDoor].every(v=>v.accepted)&&new Set([placed,placedBed,placedFloor,placedDoor].map(v=>v.id)).size===4,'four free building types receive unique stable IDs');
  check(fg.placeBuild('bed',11,8).reason==='OCCUPIED'&&fg.plots.length===4&&fb.valid(11.5,8.5),'overlapping blueprints rejected and planned wall remains passable');
  const placedSave=fg.snapshot(),placedRaw=JSON.stringify(placedSave),newFree=freeBuilding(0);
  check(newFree.g.restore(placedSave)&&JSON.stringify(newFree.g.snapshot())===placedRaw,'free blueprints restore into a world with no prior dynamic plots');
  check(fg.cancelBuild(placedBed.id)&&!fg.cancelBuild(placedBed.id)&&fg.plots.length===3,'cancel removes a dynamic blueprint exactly once');
  const another=fg.placeBuild('bed',12,8);
  check(another.accepted&&another.id!==placedBed.id&&Number(another.id.slice(5))>Number(placedDoor.id.slice(5)),'new blueprint never reuses canceled plot ID');
  check(until(fg,()=>fg.plots.every(p=>p.status==='built'),150)&&ledgerOK(fg),'all four free building types are constructed through existing material delivery');
  check(!fb.valid(11.5,8.5)&&fb.valid(11.5,9.5)&&fb.valid(12.5,9.5)&&fg.state().inventory.consumed.wood===16,'wall blocks, floor and default-open door allow travel; total recipe cost is consumed');
  check(fg.setDoorClosed(placedDoor.id,true)&&!fb.valid(12.5,9.5),'closing a free built door adds collision');
  const closedSave=fg.snapshot(),closedCopy=freeBuilding(0);
  check(closedCopy.g.restore(closedSave)&&!closedCopy.valid(12.5,9.5)&&!closedCopy.valid(11.5,8.5)&&JSON.stringify(closedCopy.g.snapshot())===JSON.stringify(closedSave),'closed door and dynamic wall collision restore exactly');
  check(fg.setDoorClosed(placedDoor.id,false)&&fb.valid(12.5,9.5),'opening door removes collision');
  const holdDoor=fg.moveResidents(id3,12.5,9.5,11)[0];
  check(holdDoor.accepted&&!fg.setDoorClosed(placedDoor.id,true)&&fb.valid(12.5,9.5),'door cannot close onto a reserved stop');
  fg.cancelMove(id3);
  check(fg.setDoorClosed(placedDoor.id,true),'door closes after the destination reservation is released');
  check(fg.requestDemolish(placed.id)&&!fg.requestDemolish(placed.id)&&!fg.cancelBuild(placed.id),'built wall has explicit idempotent demolition order');
  check(until(fg,()=>fg.plots.find(p=>p.id===placed.id)?.demolishProgress>1,30),'resident progresses a demolition job at the target');
  const demProgress=fg.plots.find(p=>p.id===placed.id).demolishProgress;
  const demolishSave=fg.snapshot(),demolishCopy=freeBuilding(0);
  check(demolishCopy.g.restore(demolishSave)&&JSON.stringify(demolishCopy.g.snapshot())===JSON.stringify(demolishSave)&&!demolishCopy.valid(11.5,8.5),'save preserves partial demolition and wall collision');
  fg.setWorkPriority(id1,'build',0);run(fg,2);
  check(fg.plots.find(p=>p.id===placed.id).demolishProgress===demProgress&&!fb.valid(11.5,8.5),'disabling construction pauses demolition without prematurely removing the wall');
  check(fg.cancelDemolish(placed.id)&&!fg.cancelDemolish(placed.id)&&fg.plots.find(p=>p.id===placed.id).demolishProgress===0&&fg.state().inventory.consumed.wood===16,'demolition cancellation resets removal order without recovering materials');
  check(until(demolishCopy.g,()=>!demolishCopy.g.plots.some(p=>p.id===placed.id),30)&&demolishCopy.valid(11.5,8.5),'restored demolition completes and releases wall collision');
  const salvage=demolishCopy.g.groundStacks().filter(s=>s.kind==='wood'&&s.x===11.5&&s.y===8.5);
  check(salvage.reduce((n,s)=>n+s.amount,0)===4&&demolishCopy.g.state().inventory.consumed.wood===12&&ledgerOK(demolishCopy.g),'demolition recovers exactly the embedded material as ground stacks without minting');
  check(!demolishCopy.g.requestDemolish(placed.id)&&!demolishCopy.g.cancelDemolish(placed.id),'deleted dynamic ID cannot be demolished or refunded again');
  const afterDemolish=demolishCopy.g.snapshot(),afterRaw=JSON.stringify(afterDemolish),demFinal=freeBuilding(0);
  check(demFinal.g.restore(afterDemolish)&&JSON.stringify(demFinal.g.snapshot())===afterRaw,'dynamic deletion, salvage and updated collision survive exact save round trip');
  function rejectPlot(label,mutate){
    const candidate=cloneSave(closedSave),before=JSON.stringify(closedCopy.g.snapshot());mutate(candidate);
    check(!closedCopy.g.restore(candidate)&&JSON.stringify(closedCopy.g.snapshot())===before&&!closedCopy.valid(12.5,9.5),label);
  }
  rejectPlot('reject duplicate dynamic building ID',s=>s.plots[1].id=s.plots[0].id);
  rejectPlot('reject duplicate occupied structure coordinate',s=>{const q=s.plots.find(p=>p.kind==='door');q.x=s.plots[0].x;q.y=s.plots[0].y;});
  rejectPlot('reject unknown building kind',s=>s.plots[0].kind='magic');
  rejectPlot('reject fractional tile coordinate',s=>s.plots[0].x+=.1);
  rejectPlot('reject a building on the camp',s=>{s.plots[0].x=8.5;s.plots[0].y=8.5;});
  rejectPlot('reject a reused dynamic ID counter',s=>s.nextPlotId=1);
  rejectPlot('reject closed flag on non-door',s=>s.plots[0].closed=true);
  rejectPlot('reject unrequested demolition progress',s=>s.plots[0].demolishProgress=1);
  rejectPlot('reject demolition progress beyond duration',s=>{s.plots[0].demolish=true;s.plots[0].demolishProgress=99;});
  rejectPlot('reject built resource ledger mismatch after deleting a plot',s=>s.plots.shift());
  // A one-cell gateway cannot close if it would disconnect an accepted move.
  const doorBarrier=Array.from({length:16},(_,y)=>'7,'+y).filter(v=>v!=='7,7');
  const gateway=freeBuilding(4,{blocks:doorBarrier,starts:[{x:2.5,y:7.5},{x:6.5,y:6.5},{x:2.5,y:9.5}],camp:{x:2.5,y:8.5},sites:[]});
  const gate= gateway.g.placeBuild('door',7,7);
  check(gate.accepted&&until(gateway.g,()=>gateway.g.plots[0].status==='built',60),'build open door in single passable gateway');
  const gateMove=gateway.g.moveResidents(id3,12.5,7.5,12)[0];
  check(gateMove.accepted&&!gateway.g.setDoorClosed(gate.id,true)&&gateway.valid(7.5,7.5),'door closure rolls back if existing route would be disconnected');
  check(walkUntil(gateway,()=>!gateway.g.pawns[2].job,30)&&gateway.g.setDoorClosed(gate.id,true)&&!gateway.valid(7.5,7.5),'door can close after accepted mover has passed the gateway');
  // SYS-212 second stage: stockpile ownership, capacity and separate floor layer.
  let lay=freeBuilding(14),ly=lay.g;
  const floorPlan=ly.placeBuild('floor',11,8),wallPlan=ly.placeBuild('wall',11,8);
  check(floorPlan.accepted&&wallPlan.accepted&&ly.plotAt(11,8,'floor').id===floorPlan.id&&ly.plotAt(11,8).id===wallPlan.id,'floor and wall plans share one tile in distinct layers');
  check(ly.placeBuild('floor',11,8).reason==='OCCUPIED'&&ly.placeBuild('bed',11,8).reason==='OCCUPIED','each floor and structure layer rejects its own duplicates');
  check(until(ly,()=>ly.plots.every(p=>p.status==='built'),100)&&!lay.valid(11.5,8.5)&&ly.state().inventory.consumed.wood===6&&ledgerOK(ly),'layered floor and wall finish and account for both recipes');
  const layerSave=ly.snapshot(),layerRaw=JSON.stringify(layerSave),layerCopy=freeBuilding(0);
  check(layerCopy.g.restore(layerSave)&&JSON.stringify(layerCopy.g.snapshot())===layerRaw&&!layerCopy.valid(11.5,8.5),'layered buildings restore exact identity and collision');
  check(ly.requestDemolish(floorPlan.id)&&until(ly,()=>!ly.plotAt(11,8,'floor'),35)&&ly.plotAt(11,8).id===wallPlan.id&&!lay.valid(11.5,8.5),'floor-only demolition leaves upper wall and collision intact');
  check(ly.groundStacks().filter(s=>s.kind==='wood').reduce((n,s)=>n+s.amount,0)===2&&ly.groundStacks().every(s=>lay.valid(s.x,s.y))&&ledgerOK(ly),'floor salvage under solid wall is placed at legal adjacent worker position');
  check(ly.placeBuild('floor',11,8).accepted,'floor may be added under already completed wall');
  check(until(ly,()=>ly.plotAt(11,8,'floor')?.status==='built',100),'floor under existing wall can actually be constructed');
  check(ly.requestDemolish(wallPlan.id)&&until(ly,()=>!ly.plotAt(11,8,'structure'),40)&&ly.plotAt(11,8,'floor').status==='built'&&lay.valid(11.5,8.5)&&ledgerOK(ly),'upper wall removal leaves floor and opens passage');
  let layerInvalid=cloneSave(layerSave);layerInvalid.plots[1].kind='floor';
  check(!layerCopy.g.restore(layerInvalid)&&JSON.stringify(layerCopy.g.snapshot())===layerRaw,'save rejects duplicate floor layer without replacing live collision');

  const multiLayout={camp:{x:9.5,y:9.5},starts:[{x:4.5,y:3.5},{x:5.5,y:3.5},{x:6.5,y:3.5}]};
  let zs=gridSim(multiLayout),zg=zs.g;
  check(zg.createStockpile(4,7,3,6).accepted&&zg.stockpileView().zones[0].tileCount===4,'reverse corner rectangle designates four distinct storage cells');
  check(zg.stockpileView().zones[0].capacity===96&&zg.stockpileView().cells.every(c=>c.capacity===24),'capacity is tracked per tile and aggregated by zone');
  let zoneBefore=JSON.stringify(zg.snapshot());
  check(zg.createStockpile(3,5,4,6).reason==='OCCUPIED'&&JSON.stringify(zg.snapshot())===zoneBefore,'overlapping rectangle rejected atomically without allocating any cell');
  check(zg.createStockpile(9,8,10,9).reason==='OCCUPIED'&&JSON.stringify(zg.snapshot())===zoneBefore,'rectangle containing camp rejected atomically');
  check(zg.createStockpile(-1,2,1,2).reason==='OUT_OF_BOUNDS'&&zg.createStockpile(0,0,15,15).reason==='LIMIT','zone rejects out-of-map and oversized rectangle');
  check(zg.placeBuild('wall',3,6).reason==='OCCUPIED'&&zg.placeBuild('floor',3,6).accepted,'stockpile excludes structural building but supports an independent floor');
  const stockFloor=zg.plotAt(3,6,'floor').id;
  check(zg.cancelBuild(stockFloor)&&zg.zoneAt(3,6)?.id==='zone-1','floor plan cancellation leaves stockpile membership');
  check(zg.removeStockpile('zone-1')&&!zg.removeStockpile('zone-1')&&zg.stockpileView().zones.length===0,'zone removal is idempotent and clears its cells');
  check(zg.createStockpile(3,6,3,6).id==='zone-2','removed zone IDs never reused');

  zs=gridSim(multiLayout);zg=zs.g;
  const za=zg.createStockpile(5,5,5,5),zb=zg.createStockpile(11,10,11,10);
  check(za.accepted&&zb.accepted&&zg.stockpileView().zones.length===2,'two separately managed stockpiles are supported');
  const ownerA=za.id+'@5,5',ownerB=zb.id+'@11,10';
  const multiSeed=zg.snapshot();
  fixtureMint(multiSeed,'wood',22,'stock',ownerA);
  const groundId=fixtureMint(multiSeed,'stone',10,'ground',null,{x:5.5,y:4.5});
  check(zg.restore(multiSeed),'seed almost-full stockpile and actual ground material');
  zg.pawns.forEach(p=>zg.setWorkPriority(p.id,'haul',1));
  let captured=null;
  for(let i=0;i<3600&&zg.stock.stone<10;i++){
    zg.update(1/60);
    const st=zg.stockpileView();
    if(!ledgerOK(zg)||st.cells.some(c=>c.used+c.incoming>c.capacity))throw Error('stockpile invariant violated');
    if(!captured&&zg.inventoryView().destinationReservations.some(r=>r.storeId===ownerA))captured=zg.snapshot();
  }
  check(!!captured&&captured.pawns.some(p=>p.job?.type==='deliver'&&p.job.storeId===ownerA&&p.cargo.amount===2),'pickup splits cargo to fit two remaining units at preferred nearer stockpile');
  check(zg.stock.stone===10&&zg.stockpileView().cells.find(c=>c.id===ownerA).used===24&&zg.stockpileView().cells.find(c=>c.id===ownerB).used===8&&ledgerOK(zg),'concurrent haulers reserve capacity and fill separate warehouses without overflow or duplication');
  const storageDone=zg.snapshot(),storageDoneRaw=JSON.stringify(storageDone);
  const storageReplay=gridSim(multiLayout);
  check(storageReplay.g.restore(captured)&&JSON.stringify(storageReplay.g.snapshot())===JSON.stringify(captured)&&storageReplay.g.inventoryView().destinationReservations.length>0,'save restores actual destination capacity reservation mid-transport');
  check(until(storageReplay.g,()=>storageReplay.g.stock.stone===10,60)&&ledgerOK(storageReplay.g)&&storageReplay.g.stockpileView().cells.every(c=>c.used<=24),'loaded transport completes without double delivery');
  const removedDuring=gridSim(multiLayout);check(removedDuring.g.restore(captured),'prepare removal during transport');
  const incomingPawn=removedDuring.g.pawns.find(p=>p.job?.type==='deliver'&&p.job.storeId===ownerA),inId=incomingPawn.cargo.stackId;
  const loc={x:Math.floor(incomingPawn.x)+.5,y:Math.floor(incomingPawn.y)+.5};
  check(removedDuring.g.removeStockpile(za.id)&&!incomingPawn.cargo&&removedDuring.g.groundStacks().some(s=>s.id===inId&&s.x===loc.x&&s.y===loc.y)&&!removedDuring.g.inventoryView().destinationReservations.some(r=>r.storeId===ownerA),'removing destination cancels in-flight job and drops cargo without teleportation');
  check(removedDuring.g.groundStacks().some(s=>s.kind==='wood'&&s.amount===22&&s.x===5.5&&s.y===5.5)&&removedDuring.g.stock.wood===0&&ledgerOK(removedDuring.g),'stored material remains on former zone cell when zone is removed');
  const removedCopy=gridSim(multiLayout);
  check(removedCopy.g.restore(removedDuring.g.snapshot())&&JSON.stringify(removedCopy.g.snapshot())===JSON.stringify(removedDuring.g.snapshot()),'removed zone and grounded resources restore without stale owners');

  const mealsZone=gridSim(multiLayout),mz=mealsZone.g,mzid=mz.createStockpile(4,5,4,5).id,mzOwner=mzid+'@4,5';
  let mzSave=mz.snapshot();fixtureStock(mzSave,'food',0);const mzFood=fixtureMint(mzSave,'food',1,'stock',mzOwner);
  mzSave.pawns[0].food=20;mzSave.pawns[0].retry=0;
  check(mz.restore(mzSave),'seed meal at remote stockpile');
  mz.update(1/60);
  check(mz.pawns[0].job?.type==='eat'&&mz.pawns[0].job.stackId===mzFood&&mz.pawns[0].job.anchor.x===4.5&&mz.pawns[0].job.anchor.y===5.5,'consumption job targets actual remote stored resource rather than camp');
  check(mz.removeStockpile(mzid)&&!mz.pawns[0].job&&mz.inventoryView().quantityReservations.length===0&&mz.groundStacks().some(s=>s.id===mzFood)&&mz.stock.food===0&&ledgerOK(mz),'removing supply zone cancels meal reservation without consuming or losing it');
  check(until(mz,()=>mz.pawns[0].food>35,20)&&mz.inventoryView().consumed.food===1&&ledgerOK(mz),'released ground meal is still usable by resident');

  const overflow=gridSim(multiLayout);check(overflow.g.restore(storageDone),'prepare full zone and secondary storage fixture');
  const overflowSeed=overflow.g.snapshot();fixtureMint(overflowSeed,'wood',16,'stock',ownerB);fixtureMint(overflowSeed,'stone',4,'ground',null,{x:5.5,y:4.5});
  check(overflow.g.restore(overflowSeed)&&overflow.g.stockpileView().cells.every(c=>c.used===24),'both stockpile cells can reach full capacity');
  check(until(overflow.g,()=>overflow.g.stock.stone===14,25)&&overflow.g.stockpileView().cells.every(c=>c.used===24)&&overflow.g.inventoryView().stacks.some(s=>s.kind==='stone'&&s.place==='stock'&&s.owner==='camp'&&s.amount===4)&&ledgerOK(overflow.g),'all-full stockpiles fall back to camp without overbooking');

  const badZone=gridSim(multiLayout);check(badZone.g.restore(storageDone),'prepare stored owner validation fixture');
  function rejectZone(label,mutate,base=storageDone){
    const v=cloneSave(base),raw=JSON.stringify(badZone.g.snapshot());mutate(v);
    check(!badZone.g.restore(v)&&JSON.stringify(badZone.g.snapshot())===raw,label);
  }
  rejectZone('reject duplicate zone ID',s=>s.zones[1].id=s.zones[0].id);
  rejectZone('reject overlapping zone rectangles',s=>{s.zones[1].x1=s.zones[1].x2=5;s.zones[1].y1=s.zones[1].y2=5;});
  rejectZone('reject zone ID counter reuse',s=>s.nextZoneId=1);
  rejectZone('reject invalid stockpile bounds',s=>s.zones[0].x1=-1);
  rejectZone('reject stored stack pointing to nonexistent zone cell',s=>s.inventory.stacks.find(v=>v.owner===ownerA).owner=za.id+'@5,6');
  rejectZone('reject capacity overflow even with correct total ledger',s=>fixtureMint(s,'wood',1,'stock',ownerA));
  rejectZone('reject missing destination of in-flight cargo',s=>s.pawns.find(p=>p.job?.storeId===ownerA).job.storeId='zone-999@5,5',captured);
  rejectZone('reject delivery anchor not matching reserved storage cell',s=>s.pawns.find(p=>p.job?.storeId===ownerA).job.anchor.x+=1,captured);
  rejectZone('reject saved inbound claim plus stored items exceeding capacity',s=>fixtureMint(s,'wood',1,'stock',ownerA),captured);
  // SYS-213: conditions accumulate independently, recover gradually, and
  // change only future movement/work rates, never previously earned progress.
  const lifeLayout={continuous:true,camp:{x:8.5,y:8.5},starts:[{x:2.5,y:3.5},{x:2.5,y:4.5},{x:2.5,y:5.5}]};
  function lifeFixture(configure=()=>{},layout=lifeLayout){
    const f=gridSim(layout),v=f.g.snapshot();configure(v);
    if(!f.g.restore(v))throw Error('life fixture restore');
    return f;
  }
  let lf=lifeFixture(),life=lf.g;
  check(life.healthState().every(p=>p.score===100&&p.moveFactor===1&&p.workFactor===1&&!p.symptoms.length),'healthy residents start with full capabilities');
  lf=lifeFixture(v=>{fixtureStock(v,'water',0);v.pawns[0].thirst=0;});life=lf.g;
  const beforeDry=life.pawns[0].food;
  run(life,15);
  let dry=life.healthState()[0];
  check(dry.thirst===0&&dry.conditions.dehydration>30&&dry.conditions.starvation===0&&dry.conditions.exhaustion===0&&dry.score<100,'prolonged water shortage causes independent dehydration and declining health');
  check(dry.food<beforeDry&&dry.food>35&&dry.moveFactor<1&&dry.workFactor<1,'dehydration affects movement and work without changing food into water');
  const drySave=life.snapshot(),dryRaw=JSON.stringify(drySave),dryCopy=lifeFixture();
  check(dryCopy.g.restore(drySave)&&JSON.stringify(dryCopy.g.snapshot())===dryRaw,'dehydration severity and life check timer restore exactly');
  const hydrated=cloneSave(drySave);fixtureStock(hydrated,'water',4);hydrated.pawns[0].retry=0;
  check(life.restore(hydrated),'replenish physical drinking water in fixture');
  const waterBefore=life.stock.water;
  check(until(life,()=>life.pawns[0].thirst>35,25),'water shortage ends only after reachable drinking job completes');
  const afterDrink=life.healthState()[0];
  check(life.stock.water===waterBefore-1&&afterDrink.conditions.dehydration>0&&afterDrink.score<100&&ledgerOK(life),'drinking consumes one physical unit without instantly erasing accumulated dehydration');
  run(life,25);
  check(life.healthState()[0].conditions.dehydration===0&&life.healthState()[0].score===100,'adequate hydration gradually clears dehydration and restores health');

  lf=lifeFixture(v=>{fixtureStock(v,'food',0);v.pawns[0].food=0;});life=lf.g;run(life,12);
  const hungryLife=life.healthState()[0];
  check(hungryLife.conditions.starvation>15&&hungryLife.conditions.dehydration===0&&hungryLife.score<100&&hungryLife.thirst>35,'food shortage causes starvation independently of drinking');
  const mealLife=life.snapshot();fixtureStock(mealLife,'food',4);mealLife.pawns[0].retry=0;
  check(life.restore(mealLife)&&until(life,()=>life.pawns[0].food>35,25)&&life.healthState()[0].conditions.starvation>0,'meal restores need while accumulated starvation remains');
  check(until(life,()=>life.healthState()[0].conditions.starvation===0,35)&&life.healthState()[0].conditions.dehydration===0&&ledgerOK(life),'starvation recovers over sustained adequate nutrition');

  lf=lifeFixture(v=>{v.pawns[0].food=5;v.pawns[0].thirst=30;});life=lf.g;
  life.update(1/60);
  check(life.pawns[0].job?.type==='eat'&&life.state().mealsReserved===1,'critical hunger takes precedence over noncritical thirst');
  check(until(life,()=>life.pawns[0].job?.type==='drink',25),'routine drink is reconsidered after critical meal');
  lf=lifeFixture(v=>{v.pawns[0].food=5;v.pawns[0].thirst=5;});life=lf.g;
  life.update(1/60);
  check(life.pawns[0].job?.type==='drink','equally critical food and water needs retain fixed drink-first tie order');
  const sat=life.snapshot();sat.pawns[0].conditions={starvation:100,dehydration:100,exhaustion:100};
  check(life.restore(sat)&&life.healthState()[0].score===20&&life.healthState()[0].moveFactor===.35&&life.healthState()[0].workFactor===.35,'provisional severity saturation retains nonfatal recovery capability');

  const freshWalk=lifeFixture(),slowWalk=lifeFixture(v=>{v.pawns[0].rest=40;v.pawns[0].conditions.exhaustion=80;});
  const fresh= freshWalk.g,slow=slowWalk.g;
  check(fresh.moveResidents(id1,12.5,3.5)[0].accepted&&slow.moveResidents(id1,12.5,3.5)[0].accepted,'healthy and fatigued residents accept same direct route');
  run(fresh,1);run(slow,1);
  check(Math.abs(fresh.pawns[0].x-3.75)<1e-7&&Math.abs(slow.pawns[0].x-(2.5+1.25*.76))<1e-7&&slow.pawns[0].job?.type==='move'&&stopInvariant(slow,slowWalk.valid),'exhaustion slows actual movement without changing destination ownership');
  const freshBuild=construction(4),slowBuild=construction(4);
  function beginMeasuredBuild(f,condition){
    const v=f.c.snapshot();v.pawns[0].rest=40;v.pawns[0].conditions.exhaustion=condition;
    v.plots[0].status='planned';fixtureStock(v,'wood',0);fixtureMint(v,'wood',4,'plot','wall-1');
    // fixtureStock removes the previous test stock, and fixtureMint accounts
    // for the delivered construction lot once.
    if(!f.c.restore(v))throw Error('measured work fixture');
    if(!until(f.c,()=>f.c.pawns[0].job?.type==='construct'&&f.c.pawns[0].job.phase==='working',15))throw Error('measured construction did not start');
  }
  beginMeasuredBuild(freshBuild,0);beginMeasuredBuild(slowBuild,80);
  const progressHealthy=freshBuild.c.plots[0].progress,progressSlow=slowBuild.c.plots[0].progress,workId=slowBuild.c.pawns[0].job.jobId,rate=freshBuild.c.personState()[0].skills.find(s=>s.id==='build').rate;
  run(freshBuild.c,1);run(slowBuild.c,1);
  check(Math.abs(freshBuild.c.plots[0].progress-progressHealthy-rate)<1e-7&&Math.abs(slowBuild.c.plots[0].progress-progressSlow-.72*rate)<1e-7,'fatigue scales future construction work rate and preserves previous progress');
  check(slowBuild.c.pawns[0].job.jobId===workId&&slowBuild.c.plots[0].materials===4&&ledgerOK(slowBuild.c),'nonzero capability reduction retains current job and reserved materials');

  const isolation={...lifeLayout,blocks:Array.from({length:16},(_,y)=>'7,'+y),sites:[{id:'wood-1',kind:'wood',x:4.5,y:3.5}]};
  lf=lifeFixture(v=>{v.pawns[0].food=0;v.pawns[0].rest=100;fixtureProfile(v.pawns[0],'wood');},isolation);life=lf.g;
  life.update(1/60);
  const isolatedJob=life.pawns[0].job?.jobId;
  check(life.pawns[0].job?.type==='gather','unreachable stocked food does not prevent starting available gathering work');
  run(life,1.7);
  check(life.pawns[0].job?.jobId===isolatedJob&&life.pawns[0].job?.type==='gather','unreachable need does not repeatedly cancel current executable job');
  check(until(life,()=>life.inventoryView().created.wood>0,20)&&life.healthState()[0].conditions.starvation>0&&ledgerOK(life),'isolated worker can complete collection despite unavailable meals');

  lf=lifeFixture(v=>{v.pawns[0].rest=0;v.pawns[0].conditions.exhaustion=50;},isolation);life=lf.g;
  life.update(1/60);
  const localRest=life.pawns[0].job;
  check(localRest?.type==='rest'&&!localRest.siteId&&localRest.anchor.x<7,'resident with unreachable camp can rest at a legal local position');
  check(until(life,()=>life.pawns[0].rest>=90,20)&&life.healthState()[0].conditions.exhaustion<50&&stopInvariant(life,lf.valid),'local rest recovers fatigue without violating exclusive stops');
  check(until(life,()=>life.healthState()[0].conditions.exhaustion===0,30),'fatigue burden gradually clears after sufficient rest');

  lf=lifeFixture(v=>{v.pawns[0].rest=0;v.pawns[0].food=60;v.pawns[0].thirst=60;});life=lf.g;
  life.update(1/60);
  check(life.pawns[0].job?.type==='rest','sleeping resident has active rest job');
  const urgentSleep=life.snapshot();urgentSleep.pawns[0].thirst=0;urgentSleep.pawns[0].needRetry=0;
  check(life.restore(urgentSleep),'seed emergency thirst during rest');
  life.update(1/60);
  check(life.pawns[0].job?.type==='drink'&&life.state().drinksReserved===1,'reachable critical thirst interrupts rest and reserves exactly one drink');
  const keepSleep=lifeFixture(v=>{fixtureStock(v,'water',0);v.pawns[0].rest=0;v.pawns[0].thirst=0;},isolation);
  keepSleep.g.update(1/60);const sleepId=keepSleep.g.pawns[0].job.jobId;run(keepSleep.g,1.2);
  check(keepSleep.g.pawns[0].job?.type==='rest'&&keepSleep.g.pawns[0].job.jobId===sleepId,'unavailable critical drink does not repeatedly interrupt useful local sleep');

  const haulHealth=workFixture(false,true);setProfile(haulHealth.g,id1,{haul:1});
  check(until(haulHealth.g,()=>haulHealth.g.pawns[0].job?.type==='deliver',20),'health interruption fixture begins physical transport');
  const carry=haulHealth.g.pawns[0].cargo,carrySeed=haulHealth.g.snapshot();
  carrySeed.pawns[0].thirst=5;carrySeed.pawns[0].needRetry=0;
  check(haulHealth.g.restore(carrySeed),'restore carrying resident with critical thirst');
  haulHealth.g.update(1/60);
  check(haulHealth.g.pawns[0].job?.type==='drink'&&!haulHealth.g.pawns[0].cargo&&haulHealth.g.groundStacks().some(v=>v.id===carry.stackId&&v.amount===carry.amount)&&!haulHealth.g.inventoryView().destinationReservations.some(r=>r.pawnId===id1)&&ledgerOK(haulHealth.g),'need interruption drops physical cargo and releases destination claim before drinking');
  const stableHealth=haulHealth.g.snapshot(),stableHealthRaw=JSON.stringify(stableHealth);
  function rejectHealth(label,modify){
    const v=cloneSave(stableHealth);modify(v);
    check(!haulHealth.g.restore(v)&&JSON.stringify(haulHealth.g.snapshot())===stableHealthRaw,label);
  }
  rejectHealth('reject missing health condition',v=>delete v.pawns[0].conditions.exhaustion);
  rejectHealth('reject unknown health condition',v=>v.pawns[0].conditions.magic=5);
  rejectHealth('reject negative severity',v=>v.pawns[0].conditions.dehydration=-1);
  rejectHealth('reject excessive severity',v=>v.pawns[0].conditions.starvation=101);
  rejectHealth('reject nonfinite severity',v=>v.pawns[0].conditions.exhaustion=Infinity);
  rejectHealth('reject invalid need planning cooldown',v=>v.pawns[0].needRetry=.81);
  const healthView=haulHealth.g.healthState();healthView[0].conditions.starvation=99;
  check(haulHealth.g.healthState()[0].conditions.starvation!==99,'health display state is a detached copy');
  const lifeReplay=workFixture(false,true);
  check(lifeReplay.g.restore(stableHealth)&&JSON.stringify(lifeReplay.g.snapshot())===stableHealthRaw,'active recovery job restores exact conditions and claims');
  for(let i=0;i<600;i++){haulHealth.g.update(1/60);lifeReplay.g.update(1/60);}
  check(JSON.stringify(haulHealth.g.snapshot())===JSON.stringify(lifeReplay.g.snapshot()),'same ticks after health restoration reproduce needs, condition progression and inventory');

  // SYS-300: event dirt and one-owner home-area tile membership.
  const dirtLayout={continuous:true,camp:{x:8.5,y:8.5},starts:[{x:2.5,y:3.5},{x:2.5,y:4.5},{x:2.5,y:5.5}]};
  let df=gridSim(dirtLayout),dg=df.g;
  check(dg.cleaningState().areas.map(a=>[a.id,a.priority,a.tileCount]).map(v=>v.join(':')).join(',')==='home-a:2:0,home-b:3:0'&&!dg.cleaningState().dirtyTiles.length,'cleaning areas begin empty at provisional priorities');
  run(dg,10);
  check(!dg.cleaningState().dirtyTiles.length,'idle passage of time creates no natural dirt');
  check(dg.setCleanArea('home-a',6,6,4,4).accepted&&dg.cleaningState().areas[0].tileCount===9,'reverse rectangle adds all nine tiles to Home A');
  const transferred=dg.setCleanArea('home-b',5,5,7,7);
  check(transferred.accepted&&transferred.changed===9&&dg.cleaningState().areas[0].tileCount===5&&dg.cleaningState().areas[1].tileCount===9,'overlap directly transfers four tiles from A to B without duplicate membership');
  check(dg.setCleanArea('home-b',5,5,7,7).changed===0&&dg.cleaningState().memberships.length===14,'reassigning identical membership is idempotent');
  const priorArea=JSON.stringify(dg.snapshot());
  check(!dg.setCleanArea('unknown',1,1).accepted&&!dg.setCleanArea('home-a',-1,4,2,4).accepted&&!dg.setCleanArea('home-b',0,0,30,30).accepted&&JSON.stringify(dg.snapshot())===priorArea,'invalid type, out-of-bounds and oversized rectangle reject atomically');
  check(dg.setCleanPriority('home-a',1)&&!dg.setCleanPriority('home-a',0)&&!dg.setCleanPriority('home-b',5)&&!dg.setCleanPriority('home-b',2.5)&&!dg.setCleanPriority('unknown',1),'area priorities are integers 1 through 4 only');
  check(dg.tileCleanliness(4,4).priority===1&&dg.tileCleanliness(5,5).priority===3,'priority comes from the tile owner rather than the resident');
  check(dg.emitDirt('dust',5,5,.25)&&dg.emitDirt('mud',5,5,.5)&&dg.emitDirt('vomit',5,5,.75),'three independent dirt types may coexist at one tile');
  const allDirt=dg.tileCleanliness(5,5),firstStyle=allDirt.types.find(t=>t.kind==='dust').style;
  check(allDirt.types.map(t=>t.kind).join(',')==='dust,mud,vomit'&&allDirt.types.map(t=>t.stage).join(',')==='1,2,3','fixed overlap order and three visual stages are independent by type');
  check(Math.abs(allDirt.requiredWork-(.25*5+.5*8+.75*10)*1.6)<1e-8&&Math.abs(allDirt.penalty-(.25*.6+.5+.75*1.5))<1e-8,'type amounts contribute independently to workload and cleanliness');
  dg.emitDirt('dust',5,5,4);dg.emitDirt('dust',5,5,.1);
  const capped=dg.tileCleanliness(5,5).types.find(t=>t.kind==='dust');
  check(capped.amount===1&&capped.stage===3&&capped.style===firstStyle,'per-type saturation discards excess and preserves original appearance');
  const beforeBadEvent=JSON.stringify(dg.snapshot());
  check(!dg.emitDirt('unknown',5,5,1)&&!dg.emitDirt('mud',5,5,-1)&&!dg.emitDirt('mud',5,5,NaN)&&!dg.emitDirt('mud',-1,5,1)&&JSON.stringify(dg.snapshot())===beforeBadEvent,'invalid dirt events do not mutate the world or random stream');
  const beforeRemove=JSON.stringify(dg.snapshot().cleaning.dirt);
  check(dg.setCleanArea(null,5,5).accepted&&dg.areaAt(5,5)===null&&JSON.stringify(dg.snapshot().cleaning.dirt)===beforeRemove&&dg.cleaningState().unassignedDirty===1,'removing membership leaves dirt and cleanliness intact outside the area');
  run(dg,5);check(JSON.stringify(dg.snapshot().cleaning.dirt)===beforeRemove,'dry time causes no passive dirt removal');
  const detached=dg.cleaningState();detached.areas[0].priority=99;detached.dirtyTiles[0].types[0].amount=0;
  check(dg.cleaningState().areas[0].priority===1&&dg.tileCleanliness(5,5).types[0].amount===1,'read-only area and dirt views are detached copies');
  const cleanSave=dg.snapshot(),cleanRaw=JSON.stringify(cleanSave),cleanCopy=gridSim(dirtLayout);
  check(cleanCopy.g.restore(cleanSave)&&JSON.stringify(cleanCopy.g.snapshot())===cleanRaw,'area membership, dirt quantity and visual attributes restore exactly');
  function rejectDirt(label,edit){const bad=cloneSave(cleanSave);edit(bad);check(!cleanCopy.g.restore(bad)&&JSON.stringify(cleanCopy.g.snapshot())===cleanRaw,label);}
  rejectDirt('reject duplicate area membership',s=>s.cleaning.memberships.push({...s.cleaning.memberships[0],areaId:'home-b'}));
  rejectDirt('reject missing area',s=>s.cleaning.areas.pop());
  rejectDirt('reject unknown area owner',s=>s.cleaning.memberships[0].areaId='home-c');
  rejectDirt('reject invalid saved area priority',s=>s.cleaning.areas[0].priority=0);
  rejectDirt('reject area cell outside map',s=>s.cleaning.memberships[0].x=-1);
  rejectDirt('reject duplicate dirt tile',s=>s.cleaning.dirt.push({...s.cleaning.dirt[0]}));
  rejectDirt('reject empty dirt record',s=>s.cleaning.dirt[0].types={});
  rejectDirt('reject unknown dirt type',s=>s.cleaning.dirt[0].types.magic={amount:.2,style:1});
  rejectDirt('reject dirt amount over cap',s=>s.cleaning.dirt[0].types.dust.amount=1.01);
  rejectDirt('reject zero dirt amount record',s=>s.cleaning.dirt[0].types.dust.amount=0);
  rejectDirt('reject nonfinite dirt amount',s=>s.cleaning.dirt[0].types.mud.amount=NaN);
  rejectDirt('reject invalid visual style bits',s=>s.cleaning.dirt[0].types.mud.style=-1);
  rejectDirt('reject invalid independent dirt random state',s=>s.cleaning.randomState=0x100000000);

  const rainLayout={...dirtLayout,rainExposed:(x,y)=>Math.floor(x)!==6};
  df=gridSim(rainLayout);dg=df.g;
  for(const x of [5,6])for(const kind of ['dust','mud','vomit'])dg.emitDirt(kind,x,6,.5);
  const rainInv=JSON.stringify(dg.snapshot().inventory),dryStyle=dg.tileCleanliness(5,6).types[1].style;
  for(let i=0;i<600;i++)dg.update(1/60,true);
  const exposed=dg.tileCleanliness(5,6),sheltered=dg.tileCleanliness(6,6);
  check(Math.abs(exposed.types[0].amount-.5)<1e-8&&Math.abs(exposed.types[1].amount-.25)<1e-8&&Math.abs(exposed.types[2].amount-.32)<1e-8,'rain washes mud and vomit gradually but leaves dust');
  check(sheltered.types.every(t=>t.amount===.5)&&exposed.types[1].style===dryStyle&&exposed.types[1].stage===1,'covered rain-hook fixture stays dry and stage reduction preserves style');
  check(JSON.stringify(dg.snapshot().inventory)===rainInv,'rain does not create or consume any stored water');
  for(let i=0;i<1200;i++)dg.update(1/60,true);
  check(dg.tileCleanliness(5,6).types.length===1&&dg.tileCleanliness(5,6).types[0].kind==='dust','fully washed types disappear without removing other dirt');
  const oldRandom=dg.snapshot().cleaning.randomState;
  dg.emitDirt('mud',5,6,.1);
  check(dg.tileCleanliness(5,6).types[1].style!==dryStyle&&dg.snapshot().cleaning.randomState!==oldRandom,'new dirt after complete disappearance draws new persistent appearance');

  df=gridSim({...dirtLayout,canPlace:(x,y)=>x<8,blocks:['6,6']});dg=df.g;
  const noArea=JSON.stringify(dg.snapshot());
  check(dg.setCleanArea('home-a',5,5,6,6).reason==='BLOCKED'&&dg.setCleanArea('home-a',7,5,8,5).reason==='UNEXPLORED'&&JSON.stringify(dg.snapshot())===noArea,'area commands reject blocked or unexplored cells without partial assignment');
  df=gridSim(dirtLayout);dg=df.g;
  check(dg.moveResidents('settler-1',5.5,3.5)[0].accepted,'resident move starts dirt event fixture');
  run(dg,.1);
  check(!dg.cleaningState().dirtyTiles.length,'motion inside starting cell generates no dirt until cell entry');
  check(until(dg,()=>!dg.pawns[0].job,10)&&dg.cleaningState().dirtyTiles.length===3&&dg.cleaningState().dirtyTiles.every(t=>t.types.length===1&&t.types[0].kind==='mud'&&Math.abs(t.types[0].amount-.1)<1e-8&&!t.areaId),'actual tile entry creates mud once per entered cell even outside areas');
  const mudBefore=JSON.stringify(dg.snapshot().cleaning);
  run(dg,2);check(JSON.stringify(dg.snapshot().cleaning)===mudBefore,'stationary resident does not repeatedly generate dirt');
  const eventSeed=dg.snapshot();eventSeed.pawns[0].food=20;eventSeed.pawns[0].retry=0;
  check(dg.restore(eventSeed)&&until(dg,()=>dg.pawns[0].food>35,20),'meal event fixture consumes actual food');
  check(dg.cleaningState().dirtyTiles.some(t=>t.types.some(v=>v.kind==='dust'&&Math.abs(v.amount-.15)<1e-8))&&ledgerOK(dg),'completed meal produces dust once with normal inventory accounting');

  const materialDirt=gridSim({...dirtLayout,floorMaterial:(x,y)=>Math.floor(x)===6?'packed':'soil'});
  materialDirt.g.emitDirt('mud',5,5,.5);materialDirt.g.emitDirt('mud',6,5,.5);
  check(materialDirt.g.tileCleanliness(5,5).requiredWork===6.4&&materialDirt.g.tileCleanliness(6,5).requiredWork===5.2,'same mud requires different work on soil and packed ground');
  let buildDirt=freeBuilding(6),bd=buildDirt.g;
  bd.emitDirt('dust',11,8,.25);
  const dirtyFloorStyle=bd.tileCleanliness(11,8).types[0].style;
  const dfp=bd.placeBuild('floor',11,8);
  check(dfp.accepted&&!bd.areaAt(11,8)&&until(bd,()=>bd.plotAt(11,8,'floor')?.status==='built',60),'floor construction does not automatically create a home-area membership');
  const laid=bd.tileCleanliness(11,8);
  check(laid.floor==='wood'&&laid.types[0].style===dirtyFloorStyle&&laid.types[0].amount===.25&&Math.abs(laid.requiredWork-laid.types.reduce((n,t)=>n+t.amount*({dust:5,mud:8,vomit:10}[t.kind]),0))<1e-8,'completed floor changes workload coefficient without rerolling or clearing dirt');
  check(bd.setCleanArea('home-a',11,8).accepted&&bd.placeBuild('wall',11,8).accepted&&until(bd,()=>bd.plotAt(11,8,'structure')?.status==='built',80),'wall can cover dirty floor in assigned area');
  check(!bd.tileCleanliness(11,8).types.length&&bd.areaAt(11,8)==='home-a'&&!buildDirt.valid(11.5,8.5)&&ledgerOK(bd),'wall world change removes covered dirt but keeps independent area membership');
  const overlayCopy=freeBuilding(0);
  check(overlayCopy.g.restore(bd.snapshot())&&overlayCopy.g.areaAt(11,8)==='home-a'&&!overlayCopy.valid(11.5,8.5),'area membership under constructed wall survives candidate validation');
  const badWall=bd.snapshot();badWall.cleaning.dirt.push({x:11,y:8,types:{dust:{amount:.5,style:1}}});
  check(!overlayCopy.g.restore(badWall),'reject impossible dirt underneath completed wall');


  // SYS-301: clean work participates in the normal priority table, but its
  // permission is independent. One tile is exclusively owned per live Job.
  const cleanLayout={continuous:true,camp:{x:8.5,y:8.5},starts:[{x:2.5,y:3.5},{x:2.5,y:4.5},{x:2.5,y:5.5}],sites:[{id:'wood-1',kind:'wood',x:4.5,y:3.5}]};
  function cleaningFixture(options={}){
    const f=gridSim({...cleanLayout,...options});f.g.setCleanEnabled(id1,true);return f;
  }
  let cf=cleaningFixture(),cg=cf.g,cp=cg.pawns[0];
  cg.emitDirt('dust',4,3,.2);run(cg,1);
  check(!cp.job&&cg.tileCleanliness(4,3).types.length===1,'unassigned dirt is never automatically selected');
  cg.emitDirt('mud',9,4,.8);cg.setCleanArea('home-a',4,3);cg.setCleanArea('home-b',9,4);
  cg.setCleanPriority('home-a',3);cg.setCleanPriority('home-b',1);cg.setWorkPriority(id1,'wood',2);cg.update(1/60);
  check(cp.job?.type==='clean'&&cp.job.cleanMode==='auto'&&cellKey(cp.job.anchor)==='9,4','higher-ranked area cleaning beats nearer dirt and ordinary priority 2');
  const highId=cp.job.jobId;
  cg.setCleanPriority('home-b',4);cg.setCleanArea('home-a',9,4);cg.setWorkPriority(id1,'wood',1);
  check(cp.job.jobId===highId&&cg.cleaningState().reservations.length===1,'priority edit, direct area transfer and superior ordinary work preserve accepted clean job');
  cg.setCleanArea(null,9,4);
  check(cp.job?.type!=='clean'&&cg.tileCleanliness(9,4).types.length===1&&!cg.cleaningState().reservations.length,'auto area removal immediately discards work and releases clean target');
  check(until(cg,()=>cp.job?.type==='gather',3),'next executable work is selected after auto cancellation');

  cf=cleaningFixture();cg=cf.g;cp=cg.pawns[0];
  cg.emitDirt('dust',3,3,.5);cg.setCleanArea('home-a',3,3);cg.setCleanPriority('home-a',2);cg.setWorkPriority(id1,'wood',2);cg.update(1/60);
  check(cp.job?.type==='gather','same priority uses ordinary column before cleaning column');
  cg.setWorkPriority(id1,'wood',0);run(cg,.1);
  check(cp.job?.type==='clean'&&cellKey(cp.job.anchor)==='3,3','disabled higher column allows clean candidate');
  cg.setWorkEnabled(false);
  check(cp.job?.type!=='clean'&&cg.tileCleanliness(3,3).types.length>0,'global work OFF cancels automatic clean without partial result');

  cf=cleaningFixture();cg=cf.g;cp=cg.pawns[0];
  cg.emitDirt('dust',3,2,.5);cg.emitDirt('dust',3,3,.5);cg.emitDirt('dust',9,9,.5);
  cg.setCleanArea('home-a',3,2,3,3);cg.setCleanArea('home-a',9,9);cg.update(1/60);
  check(cp.job?.type==='clean'&&cellKey(cp.job.anchor)==='3,2'&&cellKey(cp.job.target)==='2,3','equal-distance dirt uses fixed coordinate order and shortest eligible cleaning position');
  cg.setCleanEnabled(id1,false);
  check(cp.job?.type==='clean'&&cp.job.cleanStarted===true,'started auto cleaning survives own clean OFF');
  const startedId=cp.job.jobId;
  check(until(cg,()=>cg.cleaningState().cleanedTiles===1,12)&&!cg.tileCleanliness(3,2).types.length&&cg.tileCleanliness(3,3).types.length>0,'started auto cleaning completes only current tile while OFF');
  run(cg,3);check(!cp.job&&cg.cleaningState().cleanedTiles===1,'OFF prevents next automatic clean');
  cg.setCleanEnabled(id1,true);cg.update(1/60);
  check(cp.job?.type==='clean'&&cp.job.jobId!==startedId,'ON restores eligibility with a fresh Job');

  cf=cleaningFixture();cg=cf.g;cp=cg.pawns[0];
  cg.emitDirt('dust',11,9,.8);cg.setCleanArea('home-a',11,9);cg.update(1/60);
  check(cp.job?.type==='clean'&&cp.job.phase==='moving'&&!cp.job.cleanStarted,'distant auto target owns reservation while travelling');
  cg.setCleanEnabled(id1,false);
  check(cp.job?.type!=='clean'&&!cg.cleaningState().reservations.length&&cg.tileCleanliness(11,9).types.length>0,'OFF before auto work starts cancels movement and claim');

  cf=cleaningFixture();cg=cf.g;cp=cg.pawns[0];
  cg.setWorkPriority(id1,'wood',1);cg.update(1/60);const oldGather=cp.job.jobId;
  check(!cg.manualClean(id1,10,10).accepted&&cp.job.jobId===oldGather,'invalid clean command preserves active ordinary Job');
  cg.emitDirt('dust',3,3,.5);cg.emitDirt('mud',3,3,.5);cg.emitDirt('dust',3,4,.2);
  const manual=cg.manualClean(id1,3,3);
  check(manual.accepted&&cp.job.cleanMode==='manual'&&cp.job.jobId!==oldGather&&cg.areaAt(3,3)===null,'manual cleaning interrupts ordinary work outside areas without assigning membership');
  run(cg,1);const manualBefore=JSON.stringify(cg.snapshot()),manualProgress=cp.job.cleanWork;
  check(manualProgress>0&&cg.manualClean(id1,3,3).unchanged&&JSON.stringify(cg.snapshot())===manualBefore,'same manual command is idempotent, preserving progress and path');
  cg.setCleanEnabled(id2,true);const holder=cg.manualClean(id2,3,3);
  check(!holder.accepted&&holder.reason==='RESERVED'&&holder.holder===cp.name&&cp.job.jobId===manual.jobId,'second resident cannot steal clean claim and receives holder name');
  cg.setCleanEnabled(id2,false);
  cg.setCleanArea('home-a',3,3);cg.setCleanArea(null,3,3);cg.setWorkEnabled(false);
  check(cp.job?.jobId===manual.jobId&&cp.job.cleanWork===manualProgress,'manual cleaning survives area removal and normal work OFF');
  const invBefore=JSON.stringify(cg.snapshot().inventory);
  const manualSaved=cg.snapshot(),manualRaw=JSON.stringify(manualSaved),manualCopy=cleaningFixture();
  check(manualCopy.g.restore(manualSaved)&&JSON.stringify(manualCopy.g.snapshot())===manualRaw,'active manual progress and target ownership survive save with normal work OFF');
  cg.setCleanEnabled(id1,false);
  check(cp.job?.type!=='clean'&&cg.tileCleanliness(3,3).types.length===2&&!cg.cleaningState().reservations.length,'manual clean OFF immediately cancels work without partial cleaning');
  cg.setCleanEnabled(id1,true);run(cg,1);
  check(!cp.job&&cg.tileCleanliness(3,3).types.length===2,'canceled outside-area manual order never resumes automatically');
  const again=cg.manualClean(id1,3,3);
  check(again.accepted&&cp.job.cleanWork===0&&cp.job.jobId!==manual.jobId,'new manual order starts at zero');
  check(until(cg,()=>cg.cleaningState().cleanedTiles===1,20)&&!cg.tileCleanliness(3,3).types.length&&cg.tileCleanliness(3,4).types.length===1,'manual completion removes all types in one tile only');
  check(JSON.stringify(cg.snapshot().inventory.stacks)===JSON.stringify(manualSaved.inventory.stacks)&&JSON.stringify(cg.snapshot().inventory.created)===JSON.stringify(manualSaved.inventory.created)&&JSON.stringify(cg.snapshot().inventory.consumed)===JSON.stringify(manualSaved.inventory.consumed),'cleaning consumes no inventory items');
  check(until(manualCopy.g,()=>manualCopy.g.cleaningState().cleanedTiles===1,20),'loaded manual Job completes normally once');

  cf=cleaningFixture();cg=cf.g;cp=cg.pawns[0];
  cg.emitDirt('dust',3,3,.5);cg.emitDirt('dust',4,3,.5);cg.manualClean(id1,3,3);run(cg,.5);
  const beforeSwitch=cp.job.jobId;
  check(cg.manualClean(id1,4,3).accepted&&cp.job.jobId!==beforeSwitch&&cp.job.cleanWork===0&&cg.tileCleanliness(3,3).types.length===1,'valid different manual target discards old progress without cleaning old tile');
  cg.cancelResidentAction(id1);
  check(!cg.cleaningState().reservations.length&&cg.tileCleanliness(4,3).types.length===1,'X cancels manual clean and preserves dirt');

  cf=cleaningFixture();cg=cf.g;cp=cg.pawns[0];
  cg.emitDirt('dust',3,3,.5);cg.manualClean(id1,3,3);run(cg,1);
  const dynamicId=cp.job.jobId,done=cp.job.cleanWork,req=cg.tileCleanliness(3,3).requiredWork;
  cg.emitDirt('mud',3,3,.5);
  check(cp.job.jobId===dynamicId&&cp.job.cleanWork===done&&cg.tileCleanliness(3,3).requiredWork>req,'additional dirt increases required work without resetting done work');
  for(let i=0;i<60;i++)cg.update(1/60,true);
  check(cp.job?.jobId===dynamicId&&cp.job.cleanWork>done&&cg.tileCleanliness(3,3).types.find(v=>v.kind==='mud').amount<.5,'rain partially reduces required work without resetting progress');
  check(until(cg,()=>cg.cleaningState().cleanedTiles===1,30),'dynamic workload still completes normally once');
  cf=cleaningFixture();cg=cf.g;cp=cg.pawns[0];
  cg.emitDirt('mud',10,10,.0001);cg.manualClean(id1,10,10);cg.update(1/60,true);
  check(cp.job?.type!=='clean'&&!cg.cleaningState().reservations.length&&cg.cleaningState().cleanedTiles===0&&!cg.tileCleanliness(10,10).types.length,'complete external washing immediately ends Job with no clean success');

  cf=cleaningFixture({blocks:['3,3','2,4'],starts:[{x:2.5,y:3.5},{x:1.5,y:4.5},{x:1.5,y:5.5}]});cg=cf.g;cp=cg.pawns[0];
  cg.emitDirt('dust',3,4,.4);
  check(cg.manualClean(id1,3,4).accepted&&cellKey(cp.job.target)!=='2,3','two blocked orthogonals forbid diagonal cleaning from current stop');
  check(until(cg,()=>cg.cleaningState().cleanedTiles===1,30),'alternative reachable clean position is used');
  cf=cleaningFixture();cg=cf.g;cp=cg.pawns[0];
  cg.emitDirt('dust',8,3,1);cg.manualClean(id1,8,3);
  const routeJob=cp.job.jobId,oldTarget=cellKey(cp.job.target);
  cf.solid.add(oldTarget);cg.update(1/60);
  check(cp.job?.jobId===routeJob&&cellKey(cp.job.target)!==oldTarget,'blocked clean stop replans same Job to alternate eligible position');
  check(until(cg,()=>cp.job?.phase==='working',20),'replanned cleaning arrives');
  run(cg,.5);const workDone=cp.job.cleanWork;
  // Add a new obstruction at a diagonal corner that invalidates the work
  // position without blocking the actual body. Use direct fixture movement
  // only for terrain cases; normal building rejects occupied stops.
  check(workDone>0&&cp.job.jobId===routeJob,'replanned Job accumulates only at working position');

  // Bed pre-cleaning is part of the construction Job, not a second material
  // or area job. The builder may clean even with personal clean OFF.
  const bedFixture=freeBuilding(6),bedg=bedFixture.g,bedp=bedg.pawns[0];
  bedg.setCleanEnabled(id1,false);bedg.emitDirt('dust',11,8,.6);
  const bedPlan=bedg.placeBuild('bed',11,8);
  check(bedPlan.accepted&&until(bedg,()=>bedp.job?.type==='construct'&&bedp.job.cleanWork>0,60),'builder performs pre-furniture cleaning outside home areas despite personal clean OFF');
  const bedPlot=bedg.plots.find(p=>p.id===bedPlan.id),preProgress=bedPlot.progress;
  check(bedPlot.materials===6&&bedPlot.progress===0&&bedg.cleaningState().reservations.some(v=>v.mode==='prebuild'),'pre-cleaning keeps delivered material and blocks furniture progress');
  const preSave=bedg.snapshot(),preRaw=JSON.stringify(preSave),preCopy=freeBuilding(0);
  check(preCopy.g.restore(preSave)&&JSON.stringify(preCopy.g.snapshot())===preRaw,'pre-furniture work and reservation restore exactly');
  check(until(bedg,()=>bedPlot.progress>1,30)&&!bedg.tileCleanliness(11,8).types.length,'builder begins construction only after all tile dirt is cleared');
  const progressed=bedPlot.progress;bedg.emitDirt('dust',11,8,.8);
  bedg.update(1/60);
  check(bedp.job?.cleanWork>0&&bedPlot.progress===progressed&&bedPlot.materials===6,'new contamination during installation pauses progress for repeated cleaning');
  check(until(bedg,()=>bedPlot.status==='built',60)&&bedg.cleaningState().cleanedTiles>=2&&!bedg.tileCleanliness(11,8).types.length&&ledgerOK(bedg),'recleaning and furniture completion preserve all material accounting');
  check(until(preCopy.g,()=>preCopy.g.plots.some(p=>p.id===bedPlan.id&&p.status==='built'),60)&&ledgerOK(preCopy.g),'restored builder completes furniture and consumes materials once');
  // Existing built furniture is never used as a standing cleaning position.
  bedg.setWorkEnabled(false);bedg.setCleanEnabled(id1,true);bedg.emitDirt('dust',11,8,.4);
  check(bedg.manualClean(id1,11,8).accepted&&cellKey(bedp.job.target)!=='11,8','cleaning below completed bed uses adjacent position');

  const validManual=manualSaved;
  const rejectCleaning=cleaningFixture();check(rejectCleaning.g.restore(validManual),'prepare active clean save fixture');
  function badCleaning(label,change){
    const v=cloneSave(validManual),raw=JSON.stringify(rejectCleaning.g.snapshot());change(v);
    check(!rejectCleaning.g.restore(v)&&JSON.stringify(rejectCleaning.g.snapshot())===raw,label);
  }
  badCleaning('reject invalid personal clean permission',v=>v.pawns[0].cleanEnabled=1);
  badCleaning('reject active manual with clean OFF',v=>v.pawns[0].cleanEnabled=false);
  badCleaning('reject unknown clean mode',v=>v.pawns[0].job.cleanMode='other');
  badCleaning('reject negative clean work',v=>v.pawns[0].job.cleanWork=-1);
  badCleaning('reject unstarted clean with accumulated work',v=>v.pawns[0].job.cleanStarted=false);
  badCleaning('reject missing target dirt',v=>v.cleaning.dirt=v.cleaning.dirt.filter(t=>cellKey(t)!==cellKey(v.pawns[0].job.anchor)));
  badCleaning('reject automatic clean outside assigned area or with work OFF',v=>v.pawns[0].job.cleanMode='auto');
  badCleaning('reject illegal clean work position',v=>v.pawns[0].job.target.x+=4);
  badCleaning('reject invalid clean completion counter',v=>v.cleaning.cleanedTiles=-1);
  const dupeClean=cloneSave(validManual),aJob=dupeClean.pawns[0].job,p2=dupeClean.pawns[1];
  p2.cleanEnabled=true;p2.job={...aJob,jobId:dupeClean.inventory.nextJobId++,target:{...p2.occupiedStop},cleanWork:0,cleanStarted:false};
  check(!rejectCleaning.g.restore(dupeClean)&&JSON.stringify(rejectCleaning.g.snapshot())===JSON.stringify(validManual),'reject two Jobs claiming same dirty tile even if each stop is distinct');
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function btoa(raw){let out='';for(let i=0;i<raw.length;i+=3){const n=(raw.charCodeAt(i)<<16)|((i+1<raw.length?raw.charCodeAt(i+1):0)<<8)|(i+2<raw.length?raw.charCodeAt(i+2):0);out+=alphabet[n>>18]+alphabet[(n>>12)&63]+(i+1<raw.length?alphabet[(n>>6)&63]:'=')+(i+2<raw.length?alphabet[n&63]:'=');}return out;}
  function atob(raw){let out='';for(let i=0;i<raw.length;i+=4){const n=(alphabet.indexOf(raw[i])<<18)|(alphabet.indexOf(raw[i+1])<<12)|(Math.max(0,alphabet.indexOf(raw[i+2]))<<6)|Math.max(0,alphabet.indexOf(raw[i+3]));out+=String.fromCharCode(n>>16);if(raw[i+2]!=='=')out+=String.fromCharCode((n>>8)&255);if(raw[i+3]!=='=')out+=String.fromCharCode(n&255);}return out;}
  const store=new Map();
  let failWriteKey=null,failRead=false;
  function boot(acquiredKnowledge=true){
    const events={},nodes={};
    function canvas(){
      const handlers={};
      const ctx=new Proxy({measureText(t){return {width:String(t).length*8};},createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};}},{get(t,k){return k in t?t[k]:()=>{};},set(t,k,v){t[k]=v;return true;}});
      return {width:1280,height:720,style:{},handlers,getContext(){return ctx;},getBoundingClientRect(){return {left:0,top:0,width:1280,height:720};},addEventListener(k,f){handlers[k]=f;}};
    }
    const doc={getElementById(k){return nodes[k]??=canvas();},createElement(){return canvas();}},win={};
    win.document=doc;
    if(artSource&&html.includes('src="art/character-art.js"'))new Function('window','module',artSource)(win,undefined);
    const fixture=fs.readFileSync(path.join(__dirname,'save-fixture.js'),'utf8');
    const harness=(acquiredKnowledge?source:originalHtml.split('<script>')[1].split('</script>')[0]).replace('updatePalette();reveal();lesson=createTutorial();',fixture+'window.__game.load();updatePalette();reveal();lesson=createTutorial();');
    new Function('document','window','innerWidth','innerHeight','addEventListener','requestAnimationFrame','localStorage','performance','btoa','atob',harness)(doc,win,960,540,(k,f)=>{const previous=events[k];events[k]=previous?e=>{previous(e);f(e);}:f;},()=>{},{getItem:k=>{if(failRead)throw Error('mock read failed');return store.get(k)??null;},setItem:(k,v)=>{if(k===failWriteKey)throw Error('mock quota/write failed');store.set(k,v);}},{now:()=>0},btoa,atob);
    return {game:win.__game,doc,events};
  }
  const a=boot(),g=a.game;check(g.getState().colony.pawns.length===3,'full game starts with three residents');
  check(g.getState().reachable.every(l=>l.reachable),'all seven landmarks remain reachable');
  const first=g.step(35*60);check(first.colony.stock.wood>0&&first.colony.stock.stone>0&&first.colony.stock.food>8,'real generated terrain and pathfinding: delivery');
  check(first.colony.pawns.every(p=>p.food>=0&&p.food<=100&&p.rest>=0&&p.rest<=100),'need values bounded');
  const key=k=>a.events.keydown({key:k,repeat:false,preventDefault(){}});
  key('c');check(g.getState().colonyOpen,'C opens settlement management');g.step(1);
  a.doc.getElementById('game').handlers.pointerdown({button:0,clientX:800,clientY:270,shiftKey:false});
  check(g.getState().workTab,'resident work settings button opens priority matrix');g.step(0);
  a.doc.getElementById('game').handlers.pointerdown({button:0,clientX:664,clientY:325,shiftKey:false});
  check(g.workState().residents[0].priorities.stone===1,'work priority UI click enables stone gathering');
  key('m');check(g.getState().mapOpen&&!g.getState().colonyOpen,'map and settlement overlays are exclusive');
  check(g.save(),'save succeeds');const savedState=g.colonyState();
  const b=boot().game;check(JSON.stringify(b.colonyState().stock)===JSON.stringify(savedState.stock),'reload preserves stock');check(b.workState().residents[0].priorities.stone===1,'reload preserves priorities');
  const legacy=JSON.parse(store.get('grit-land-pixel-save-v19'));legacy.version=18;const legacyText=JSON.stringify(legacy);store.set('grit-land-pixel-save-v18',legacyText);store.delete('grit-land-pixel-save-v19');
  const newGame=boot().game;check(newGame.colonyState().stock.food===8&&newGame.save()&&store.get('grit-land-pixel-save-v18')===legacyText,'old save is retained in separate slot and new game saves independently');
  check(a.doc.getElementById('stage').style.transform.includes('scale(0.75)'),'stage fits a 960x540 viewport');
  store.clear();const live=boot(),m=live.game;
  const initial=m.getState();check(m.setSpeed(0),'pause command accepted');
  const paused=m.step(60);check(paused.simTick===initial.simTick&&paused.dayClock===initial.dayClock&&JSON.stringify(paused.colony.stock)===JSON.stringify(initial.colony.stock),'pause freezes logical clock and colony');
  m.input('w');const pan=m.step(60);m.input([]);check(pan.camera.x===paused.camera.x&&pan.simTick===paused.simTick,'camera stays centered while simulation paused');
  check(m.setSpeed(2),'2x speed accepted');const x2=m.step(60);check(x2.simTick-paused.simTick===120,'2x executes 120 fixed ticks per second');
  check(m.setSpeed(6),'6x speed accepted');const x6=m.step(60);check(x6.simTick-x2.simTick===360,'6x executes 360 fixed ticks per second');
  check(!m.setSpeed(3),'invalid speed rejected');
  const keys2=k=>live.events.keydown({key:k,repeat:false,preventDefault(){}});
  keys2(' ');check(m.getState().simSpeed===0,'Space pauses');
  keys2(' ');check(m.getState().simSpeed===6,'Space resumes prior speed');
  keys2('c');m.step(1);
  const click=(x,y)=>live.doc.getElementById('game').handlers.pointerdown({button:0,clientX:x,clientY:y,shiftKey:false});
  click(365,675);m.step(1);check(m.getState().buildMode==='catalog','building palette accessible from colony UI');
  const plot=m.colonyState().plots[0];
  check(m.isWalkable(plot.x,plot.y),'blueprint tile initially walkable');
  click(348,549);m.step(0);
  m.setZoom(.75);m.step(0);const wallPoint=m.worldToScreen(plot.x,plot.y);
  click(wallPoint.x,wallPoint.y);
  live.doc.getElementById('game').handlers.pointerup({button:0,clientX:wallPoint.x,clientY:wallPoint.y});
  m.step(1);check(m.colonyState().plots[0].status==='planned','UI places wall blueprint');
  click(690,550);m.step(0);click(733,499);m.step(1);check(m.colonyState().plots[1].status==='planned','UI places bed blueprint');
  for(let i=0;i<6&&!m.colonyState().plots.every(p=>p.status==='built');i++)m.step(600);
  check(m.colonyState().plots.every(p=>p.status==='built'),'generated map: gather wood, carry, build wall and bed');
  check(!m.isWalkable(plot.x,plot.y),'generated map: wall blocks path');
  m.setSpeed(0);check(m.save(),'save completed buildings and paused clock');
  const reload=boot().game;
  check(reload.getState().simSpeed===0&&reload.getState().simTick===m.getState().simTick&&reload.colonyState().plots.every(p=>p.status==='built')&&!reload.isWalkable(plot.x,plot.y),'reload clock, buildings and map collision');
  // Verify actual built wall cutaway while the player stands just behind it.
  const wall=reload.colonyState().plots.find(p=>p.kind==='wall'&&p.status==='built');
  let behind=null;
  for(const [dx,dy] of [[-1,0],[0,-1],[-1,-1]]){
    const x=wall.x+dx,y=wall.y+dy;
    if(reload.isWalkable(x,y)&&reload.goTo(x,y).accepted){behind={x,y};break;}
  }
  check(!!behind,'reachable position behind completed wall');
  reload.setSpeed(6);
  for(let i=0;i<24&&reload.getState().player.pathLength>0;i++)reload.step(60);
  reload.setSpeed(0);reload.step(0);
  const position=reload.getState().player;
  check(Math.hypot(position.x-behind.x,position.y-behind.y)<.25&&reload.developerInfo().architecture.cutaways.includes(wall.id),'actual foreground wall cuts away when it would hide the player');
  const beforeCutaway=JSON.stringify(reload.colonyState()),cutawayTick=reload.getState().simTick;
  reload.step(0);check(JSON.stringify(reload.colonyState())===beforeCutaway&&reload.getState().simTick===cutawayTick&&!reload.isWalkable(wall.x,wall.y),'cutaway rendering preserves wall collision and simulation state');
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
  check(assignedUi.pawns.every(p=>p.job?.type!=='move'),'selecting residents never redirects ordinary right clicks');
  check(ug.getState().player.pathLength>0,'right click moves only the protagonist');
  ui.events.keydown({key:'x',repeat:false,preventDefault(){}});
  check(ug.colonyState().stopReservations.length===0&&ug.colonyState().stopOccupancy.length===3,'X cancels protagonist path while paused and retains origin occupancy');
  ug.step(0);
  mouse('pointerdown',1180,300);mouse('pointerup',1180,300);
  check(ug.getState().camera.touchMoveMode,'touch movement mode remains accessible');
  const touchUi=(type,x,y)=>canvasNode.handlers[type]({pointerType:'touch',pointerId:51,button:0,clientX:x,clientY:y});
  touchUi('pointerdown',qUi.x,qUi.y);touchUi('pointerup',qUi.x,qUi.y);
  check(ug.colonyState().pawns.every(p=>p.job?.type!=='move')&&ug.getState().player.pathLength>0,'touch issues a protagonist action independent of selected residents');
  ug.input('x');
  check(!ug.getState().player.pathLength&&ug.colonyState().stopReservations.length===0,'X cancels only protagonist movement');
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
  // Real generated map plus HUD: find a clear non-diagonal line, issue moves,
  // and observe notification timing independently of the simulation speed.
  store.clear();const routeUI=boot(),rg=routeUI.game;
  const rstart=rg.getState().player;
  const clearEnd=[[rstart.x-3,rstart.y-1],[rstart.x+4,rstart.y+2],[rstart.x-4,rstart.y+2],[rstart.x+2,rstart.y-4],[rstart.x+3,rstart.y+1]].find(([x,y])=>rg.segmentClear(rstart.x,rstart.y,x,y));
  check(!!clearEnd,'generated map offers a clear non-diagonal line');
  const pathInfo=rg.tracePath(rstart.x,rstart.y,...clearEnd);
  check(pathInfo.path.length===1&&Math.abs(pathInfo.length-Math.hypot(clearEnd[0]-rstart.x,clearEnd[1]-rstart.y))<1e-8,'generated map route uses direct geometric segment');
  check(rg.goTo(...clearEnd).pathLength===1,'traveller uses same continuous route');
  rg.step(10);const movingPos=rg.getState().player;
  check(Math.abs((movingPos.x-rstart.x)*(clearEnd[1]-rstart.y)-(movingPos.y-rstart.y)*(clearEnd[0]-rstart.x))<1e-6,'traveller actually moves along straight line without grid-center zigzags');
  rg.setSpeed(0);const failedIds=rg.colonyState().pawns.map(p=>p.id);
  rg.moveResidents(failedIds,-5,-5);rg.moveResidents([failedIds[1]],-6,-6);rg.step(0);
  check(rg.getState().moveNotices.length===2&&rg.getState().moveNotices[1].failures.length===3,'separate failed commands appear in actual game notice state');
  const noticeBefore=rg.getState(),canvasRoute=routeUI.doc.getElementById('game');
  const clickNotice=(y)=>canvasRoute.handlers.pointerdown({button:0,clientX:100,clientY:y,shiftKey:false});
  clickNotice(150);
  let nr=rg.getState(),who=nr.colony.pawns[0];
  check(nr.camera.following&&Math.abs(nr.camera.x-nr.player.x)<1e-8&&Math.abs(nr.camera.y-nr.player.y)<1e-8,'notice click keeps the protagonist centered');
  clickNotice(150);nr=rg.getState();who=nr.colony.pawns[1];
  check(Math.abs(nr.camera.x-nr.player.x)<1e-8&&Math.abs(nr.camera.y-nr.player.y)<1e-8&&JSON.stringify(nr.selected)===JSON.stringify(noticeBefore.selected),'second notice click keeps the protagonist centered, selection unchanged');
  check(JSON.stringify(nr.colony)===JSON.stringify(noticeBefore.colony),'notification interaction changes no simulation state');
  rg.step(299);check(rg.getState().moveNotices.length===2,'notices still visible just before five real seconds while paused');
  rg.step(1);check(rg.getState().moveNotices.length===0&&rg.getState().simTick===noticeBefore.simTick,'notices expire after five real seconds even while game is paused');

  // Real generated map, storage transaction, and save/reload continuation.
  store.clear();const saveUI=boot(),safe=saveUI.game,saveKey='grit-land-pixel-save-v19';
  check(safe.getState().saveStatus.version===19&&safe.getState().saveStatus.colonyVersion===21&&safe.save(),'new root v19 and colony v21 save writes successfully');
  let savedRaw=store.get(saveKey),good=JSON.parse(savedRaw);
  check(good.version===19&&good.colony.version===21&&typeof good.explored==='string','save has versioned root, colony and exploration bytes');
  function assertSameSave(label,game,raw){check(game.save()&&store.get(saveKey)===raw,label);}
  const initialSaveCopy=boot().game;assertSameSave('fresh load/save round trip has identical serialized logical state',initialSaveCopy,savedRaw);
  // A later live state must stay unchanged when any part of a candidate fails.
  safe.setSpeed(6);safe.step(120);safe.setSpeed(0);safe.save();
  let currentRaw=store.get(saveKey);
  const logicalState=game=>JSON.stringify({colony:game.colonyState(),player:game.getState().player,simTick:game.getState().simTick,simSpeed:game.getState().simSpeed,dayClock:game.getState().dayClock,timeMode:game.getState().timeMode,weather:game.getState().weather,collection:game.getState().collection,discovered:game.getState().discovered,explored:Array.from(game.map.explored)});
  const stable=logicalState(safe);
  function badRoot(label,mutate){
    const bad=cloneSave(good);mutate(bad);const raw=JSON.stringify(bad);store.set(saveKey,raw);
    check(!safe.load()&&logicalState(safe)===stable&&store.get(saveKey)===raw&&safe.getState().saveStatus.autoSaveSuspended,label);
  }
  badRoot('reject wrong root version without touching active session',v=>v.version=1);
  badRoot('reject wrong map seed',v=>v.seed++);
  badRoot('reject missing colony instead of resetting it silently',v=>delete v.colony);
  badRoot('reject invalid clock after validating otherwise legal colony',v=>v.simTick=-1);
  badRoot('reject invalid speed',v=>v.simSpeed=3);
  badRoot('reject inconsistent previous speed',v=>v.lastSpeed=6);
  badRoot('reject invalid time mode',v=>v.timeMode='future');
  badRoot('reject invalid weather',v=>v.weather='snow');
  badRoot('reject invalid weather RNG state',v=>v.weatherRandomState=0x100000000);
  badRoot('reject invalid weather timer',v=>v.weatherTimer=116);
  badRoot('reject invalid player position',v=>v.player.x=-1);
  badRoot('reject invalid player path waypoint',v=>v.player.path=[{x:999,y:999}]);
  badRoot('reject unknown discovered landmark',v=>v.discovered.push('unknown-landmark'));
  badRoot('reject duplicate discovered landmark',v=>{const id=safe.map.landmarks[0].id;v.discovered=[id,id];});
  badRoot('reject unknown collected pickup ID',v=>v.taken.push('unknown-pickup'));
  badRoot('reject collection counts not matching unique picked items',v=>v.collection.coin++);
  badRoot('reject truncated exploration base64',v=>v.explored=v.explored.slice(0,-4));
  badRoot('reject non-base64 exploration text',v=>v.explored='!'+v.explored.slice(1));
  badRoot('reject exploration bytes other than zero or one',v=>{const raw=atob(v.explored);v.explored=btoa(String.fromCharCode(2)+raw.slice(1));});
  badRoot('reject unexplored position of the traveller',v=>v.explored=btoa('\0'.repeat(safe.map.width*safe.map.height)));
  store.set(saveKey,'{"broken":');check(!safe.load()&&logicalState(safe)===stable&&store.get(saveKey)==='{"broken":','malformed JSON is rejected with current session intact');
  safe.step(60*19);
  check(store.get(saveKey)==='{"broken":'&&safe.getState().saveStatus.autoSaveSuspended,'autosave does not overwrite rejected slot during pause');
  check(!safe.save()&&store.get(saveKey)==='{"broken":','rejected fixture cannot be replaced by a write');
  store.set(saveKey,currentRaw);
  check(safe.load()&&!safe.getState().saveStatus.autoSaveSuspended,'repairing a fixture permits storage checks to resume');
  currentRaw=store.get(saveKey);failWriteKey=saveKey;
  check(!safe.save()&&store.get(saveKey)===currentRaw&&safe.getState().saveStatus.lastError==='WRITE_FAILED','storage quota/write error preserves last complete primary save');
  failWriteKey=null;failRead=true;
  const readBefore=logicalState(safe);check(!safe.load()&&logicalState(safe)===readBefore&&safe.getState().saveStatus.autoSaveSuspended,'storage read failure leaves live session unchanged');
  failRead=false;check(safe.load()&&!safe.getState().saveStatus.autoSaveSuspended,'valid reload re-enables autosave');
  // Round-trip a nontrivial live game and compare its continuation byte for byte.
  store.clear();const runningUI=boot(),running=runningUI.game;
  running.setSpeed(6);running.step(900);
  const liveStart=running.getState().player;
  const moveTarget=[[liveStart.x-3,liveStart.y-1],[liveStart.x+3,liveStart.y+1],[liveStart.x+4,liveStart.y+2],[liveStart.x-4,liveStart.y+2]].find(([x,y])=>running.segmentClear(liveStart.x,liveStart.y,x,y));
  check(!!moveTarget&&running.goTo(...moveTarget).accepted,'live replay has a traveller movement order');
  running.step(1);running.setSpeed(0);
  check(running.save(),'live movement and job save passes full validation');
  const replayRaw=store.get(saveKey),replay=JSON.parse(replayRaw);
  check(replay.player.path.length>0&&replay.player.walking,'traveller route and current walk phase are stored');
  const loadedReplay=boot().game;assertSameSave('mid-move full save reloads byte-for-byte',loadedReplay,replayRaw);
  running.setSpeed(6);running.step(420);check(running.save(),'save after replay continuation and weather threshold');
  const expectedReplay=store.get(saveKey);store.set(saveKey,replayRaw);const secondReplay=boot().game;
  secondReplay.setSpeed(6);secondReplay.step(420);
  assertSameSave('same continuation preserves residents, player, clock, collection and weather RNG exactly',secondReplay,expectedReplay);
  // Stress the live automatic job loop. All current-state saves must validate.
  store.clear();const stress=boot().game;stress.planBuild('wall-1');stress.planBuild('bed-1');stress.setSpeed(6);
  let savesOK=true,roundTripsOK=true;
  for(let i=0;i<12;i++){stress.step(120);if(!stress.save()){savesOK=false;break;}const raw=store.get(saveKey);if(!stress.load()||!stress.save()||store.get(saveKey)!==raw){roundTripsOK=false;break;}}
  check(savesOK,'all 12 live construction and need-cycle snapshots pass strict save validation');
  check(roundTripsOK,'repeated live save/load during building, hauling, gathering and needs is exact');
  // Integrated game UI: location breakdown uses the same ledger as simulation.
  store.clear();const logisticsUI=boot(),lg=logisticsUI.game,lc=logisticsUI.doc.getElementById('game');
  lg.setSpeed(0);lg.input('c');lg.step(0);
  lc.handlers.pointerdown({button:0,clientX:502,clientY:675,shiftKey:false});
  check(lg.getState().stockTab&&lg.getState().colonyOpen,'inventory summary is reachable from colony menu');
  lg.step(0);lc.handlers.pointerdown({button:0,clientX:82,clientY:675,shiftKey:false});
  check(!lg.getState().stockTab&&lg.getState().colonyOpen,'inventory view returns to resident management');
  const isolatedView=lg.inventoryState();isolatedView.stacks[0].amount=9999;
  check(lg.inventoryState().stacks[0].amount!==9999,'debug inventory view is a detached copy, not mutable state');
  lg.input('c');lg.setSpeed(6);lg.step(1200);
  const worldInv=lg.inventoryState(),worldColony=lg.colonyState();
  check(worldInv.summary.every(r=>r.total+r.consumed===worldInv.created[r.kind]&&r.total===r.stock+r.ground+r.cargo+r.plot&&r.stock===worldColony.stock[r.kind]),'live world preserves material balance across locations');
  check(lg.save(),'live logistics state passes full game save validation');
  const logisticsRaw=store.get(saveKey),logisticsReload=boot().game;
  check(logisticsReload.save()&&store.get(saveKey)===logisticsRaw,'live logistics save resumes exact stack IDs, owners and reservations');
  // Actual game input, work matrix and pause-independent settings.
  store.clear();const workUI=boot(),wu=workUI.game,wcanvas=workUI.doc.getElementById('game');
  const clickWork=(x,y)=>wcanvas.handlers.pointerdown({button:0,clientX:x,clientY:y,shiftKey:false});
  wu.setSpeed(0);wu.input('c');wu.step(0);clickWork(206,675);wu.step(0);
  check(wu.getState().workTab&&wu.getState().colonyOpen&&!wu.getState().stockTab,'work matrix accessible from colony menu');
  const workTicks=wu.getState().simTick,firstSetting=wu.workState().residents[0].priorities.build;
  for(let i=1;i<=5;i++){
    clickWork(438,327);wu.step(0);
    if(wu.workState().residents[0].priorities.build!==(firstSetting+i)%5)throw Error('UI cycle order');
  }
  check(wu.workState().residents[0].priorities.build===firstSetting&&wu.getState().simTick===workTicks,'matrix cell cycles OFF/1/2/3/4 while paused without advancing time');
  clickWork(905,183);wu.step(0);
  check(!wu.workState().enabled&&wu.getState().simSpeed===0,'global work toggle is independent of game pause');
  const workRawProfiles=JSON.stringify(wu.workState().residents.map(p=>p.priorities));
  check(wu.save(),'save disabled work matrix state');
  const workLoad=boot().game;
  check(!workLoad.workState().enabled&&JSON.stringify(workLoad.workState().residents.map(p=>p.priorities))===workRawProfiles,'full-game reload preserves work settings and global switch');
  clickWork(905,183);wu.step(0);clickWork(82,675);
  check(wu.workState().enabled&&!wu.getState().workTab&&wu.getState().colonyOpen,'matrix re-enable and resident menu navigation work');
  // Integrated build palette input, zoom and persistence.
  store.clear();const buildingUI=boot(),bu=buildingUI.game,bc=buildingUI.doc.getElementById('game');
  const clickBuild=(x,y,button=0)=>bc.handlers.pointerdown({button,clientX:x,clientY:y,shiftKey:false});
  bu.setSpeed(0);bu.input('c');bu.step(0);
  clickBuild(330,675);bu.step(0);
  check(bu.getState().buildMode==='catalog'&&!bu.getState().colonyOpen,'free-building button opens world placement palette');
  clickBuild(578,545);bu.step(0);
  check(bu.getState().buildMode==='floor','world palette selects floor tool');
  const wp=bu.getState().player;
  const candidateTiles=[];
  for(let y=Math.floor(wp.y)-7;y<=Math.floor(wp.y)+7;y++)for(let x=Math.floor(wp.x)-7;x<=Math.floor(wp.x)+7;x++){
    const p=bu.worldToScreen(x+.5,y+.5);
    if(p.x>360&&p.x<1080&&p.y>195&&p.y<480&&bu.canPlaceBuild('floor',x,y).accepted)candidateTiles.push({x,y,p});
  }
  check(candidateTiles.length>2,'visible explored map has legal free construction tiles');
  const ft=candidateTiles[0];clickBuild(ft.p.x,ft.p.y);bu.step(0);
  const fp=bu.colonyState().plots.find(p=>p.kind==='floor'&&p.x===ft.x+.5&&p.y===ft.y+.5);
  check(!!fp&&fp.status==='planned'&&bu.isWalkable(fp.x,fp.y),'map click creates a floor blueprint at chosen tile while paused');
  const frameBefore=bu.getState().simTick;clickBuild(ft.p.x,ft.p.y);bu.step(0);
  check(bu.colonyState().plots.filter(p=>p.x===fp.x&&p.y===fp.y&&p.status!=='empty').length===1&&bu.getState().simTick===frameBefore,'duplicate map clicks cannot overlap plans or advance paused time');
  check(bu.save(),'full game saves arbitrary building position');
  const freeRaw=store.get(saveKey),freeReload=boot().game;
  check(freeReload.save()&&store.get(saveKey)===freeRaw&&freeReload.colonyState().plots.some(p=>p.id===fp.id),'arbitrary blueprint survives full game save and reload');
  clickBuild(1040,530);bu.step(0);clickBuild(ft.p.x,ft.p.y);bu.step(0);
  check(bu.getState().buildMode==='remove'&&!bu.colonyState().plots.some(p=>p.id===fp.id),'world removal tool cancels chosen blueprint');
  clickBuild(ft.p.x,ft.p.y,2);
  check(bu.getState().buildMode===null&&bu.getState().player.pathLength===0,'right click exits build mode without issuing traveller movement');
  bu.input('b');bu.input('escape');
  check(bu.getState().buildMode===null,'B and Escape toggle and exit building mode');
  // Stockpile tools are actual map input, with a two-corner preview and removal.
  store.clear();const stockUI=boot(),su=stockUI.game,sc=stockUI.doc.getElementById('game');
  const clickStock=(x,y)=>sc.handlers.pointerdown({button:0,clientX:x,clientY:y,shiftKey:false});
  su.setSpeed(0);su.input('b');su.step(0);clickStock(348,610);su.step(0);
  check(su.getState().buildMode==='stockpile','stockpile designation tool is available in building palette');
  let pair=null;const pos=su.getState().player;
  for(let y=Math.floor(pos.y)-7;y<=Math.floor(pos.y)+7&&!pair;y++)for(let x=Math.floor(pos.x)-7;x<=Math.floor(pos.x)+6&&!pair;x++){
    const a=su.worldToScreen(x+.5,y+.5),b=su.worldToScreen(x+1.5,y+.5);
    const visible=q=>q.x>360&&q.x<1050&&q.y>210&&q.y<480;
    if(visible(a)&&visible(b)&&su.canPlaceBuild('wall',x,y).accepted&&su.canPlaceBuild('wall',x+1,y).accepted)pair={x,y,a,b};
  }
  check(!!pair,'legal visible adjacent stockpile test cells exist');
  clickStock(pair.a.x,pair.a.y);su.step(0);
  check(su.getState().zoneAnchor?.x===pair.x&&su.stockpileState().zones.length===0,'first corner only sets preview, not actual storage');
  clickStock(pair.b.x,pair.b.y);su.step(0);
  check(su.stockpileState().zones.length===1&&su.stockpileState().cells.length===2&&su.getState().zoneAnchor===null,'second corner commits two-cell rectangle');
  check(su.save(),'full game can save designated stockpile');
  const zoneGameRaw=store.get(saveKey),zoneReload=boot().game;
  check(zoneReload.save()&&store.get(saveKey)===zoneGameRaw&&zoneReload.stockpileState().cells.length===2,'full-game stockpile saves and reloads exactly');
  clickStock(465,610);su.step(0);clickStock(pair.a.x,pair.a.y);
  check(su.stockpileState().zones.length===0,'map removal tool deletes selected stockpile area');
  su.input('escape');check(su.getState().buildMode===null&&su.getState().zoneAnchor===null,'exit cancels any in-progress corner preview');
  // Full-game save, pause, health HUD and recovery progression.
  store.clear();const healthUI=boot(),hu=healthUI.game;
  hu.setSpeed(0);check(hu.save(),'initial health-enabled save writes successfully');
  const healthSeed=JSON.parse(store.get(saveKey));
  healthSeed.colony.pawns[0].conditions={starvation:20,dehydration:40,exhaustion:10};
  healthSeed.colony.pawns[0].thirst=20;
  store.set(saveKey,JSON.stringify(healthSeed));
  check(hu.load()&&Math.abs(hu.healthState()[0].score-78.5)<1e-8,'game loads independent condition burdens and derives health index');
  const frozenHealth=JSON.stringify(hu.healthState());hu.step(600);
  check(JSON.stringify(hu.healthState())===frozenHealth,'health and needs do not advance during game pause');
  hu.input('c');hu.step(0);check(hu.getState().colonyOpen,'health and needs are visible in resident management');
  hu.input('c');hu.setSpeed(2);const healthStart=hu.getState().simTick;hu.step(120);
  check(hu.getState().simTick-healthStart===240&&JSON.stringify(hu.healthState())!==frozenHealth,'health progresses with fixed simulation ticks at accelerated time');
  check(hu.save(),'active health recovery state is valid in the full game');
  const healthGameSave=store.get(saveKey),healthReload=boot().game;
  check(healthReload.save()&&store.get(saveKey)===healthGameSave,'health-enabled game resumes identical serialized state');

  // Actual game input: two-corner home designation, transfer, inspect,
  // priority editing, highlighting and exact save.
  store.clear();const dirtUI=boot(),du=dirtUI.game,dc=dirtUI.doc.getElementById('game');
  const clickDirt=(x,y)=>dc.handlers.pointerdown({button:0,clientX:x,clientY:y,shiftKey:false});
  du.setSpeed(0);du.input('b');du.step(0);clickDirt(790,610);du.step(0);
  check(du.getState().buildMode==='clean-a','building palette opens cleaning area tool');
  let areaPair=null;const dp=du.getState().player;
  for(let y=Math.floor(dp.y)-7;y<=Math.floor(dp.y)+7&&!areaPair;y++)for(let x=Math.floor(dp.x)-7;x<=Math.floor(dp.x)+6&&!areaPair;x++){
    const a=du.worldToScreen(x+.5,y+.5),b=du.worldToScreen(x+1.5,y+.5),visible=q=>q.x>360&&q.x<1050&&q.y>240&&q.y<480;
    if(visible(a)&&visible(b)&&du.canPlaceBuild('wall',x,y).accepted&&du.canPlaceBuild('wall',x+1,y).accepted)areaPair={x,y,a,b};
  }
  check(!!areaPair,'visible explored cells for area tool exist');
  clickDirt(areaPair.a.x,areaPair.a.y);du.step(0);
  check(du.getState().zoneAnchor?.x===areaPair.x&&du.cleaningState().memberships.length===0,'first corner is only preview');
  clickDirt(areaPair.b.x,areaPair.b.y);du.step(0);
  check(du.cleaningState().areas[0].tileCount===2&&du.getState().zoneAnchor===null,'second corner assigns two Home A cells');
  clickDirt(505,112);du.step(0);clickDirt(areaPair.b.x,areaPair.b.y);clickDirt(areaPair.b.x,areaPair.b.y);du.step(0);
  check(du.cleaningState().areas.every(a=>a.tileCount===1)&&du.tileCleanliness(areaPair.x+1,areaPair.y).areaId==='home-b','UI reassigns one cell directly to Home B');
  clickDirt(400,148);du.step(0);
  check(du.cleaningState().areas[0].priority===3,'UI priority button cycles area priority');
  const beforeHighlight=JSON.stringify(du.cleaningState());clickDirt(785,148);du.step(0);
  check(du.getState().dirtHighlight&&JSON.stringify(du.cleaningState())===beforeHighlight,'highlighting is presentation only');
  clickDirt(750,110);du.step(0);clickDirt(areaPair.a.x,areaPair.a.y);du.step(0);
  check(du.getState().selected[0]==='tile:'+areaPair.x+','+areaPair.y,'tile inspection works regardless of scene objects');
  check(du.save(),'full game saves area membership and priority');
  const dirtRaw=store.get(saveKey),dirtReload=boot().game;
  check(dirtReload.save()&&store.get(saveKey)===dirtRaw&&dirtReload.cleaningState().areas[0].priority===3,'full game area save and reload are exact');
  clickDirt(630,110);du.step(0);clickDirt(areaPair.a.x,areaPair.a.y);clickDirt(areaPair.a.x,areaPair.a.y);du.step(0);
  check(du.cleaningState().areas[0].tileCount===0&&du.cleaningState().areas[1].tileCount===1,'UI removes only selected membership');
  du.input('escape');check(du.getState().buildMode===null&&du.getState().zoneAnchor===null,'escaping cleaning tool clears preview');

  // UI-only inputs for personal cleaning permission and a one-tile command.
  const manualSeed=JSON.parse(store.get(saveKey));
  manualSeed.colony.cleaning.dirt.push({x:areaPair.x,y:areaPair.y,types:{dust:{amount:.5,style:123}}});
  store.set(saveKey,JSON.stringify(manualSeed));
  check(du.load(),'test-only dirt seeded through valid save');
  du.input('c');du.step(0);clickDirt(206,675);du.step(0);
  check(du.getState().workTab,'work matrix is open for cleaning permission');
  clickDirt(894,368);du.step(0);
  check(!du.workState().residents[1].cleanEnabled&&du.workState().residents[0].cleanEnabled,'independent cleaning ON/OFF button changes only chosen resident');
  du.input('c');du.input('b');du.step(0);clickDirt(790,610);du.step(0);clickDirt(880,110);du.step(0);
  check(du.getState().buildMode==='clean-manual','cleaning palette opens single tile manual tool');
  check(!du.getState().cleanWorkerId,'cleaning palette cannot issue forced jobs to residents');
  clickDirt(areaPair.a.x,areaPair.a.y);du.step(0);
  check(du.getState().hero.action==='clean'&&du.cleaningState().reservations.length===1,'protagonist reserves the tile for personal cleaning');
  check(du.colonyState().pawns.every(p=>p.job?.type!=='clean'),'no resident is interrupted');
  check(du.save(),'paused protagonist order can be saved');
  const uiCleanRaw=store.get(saveKey),uiCleanCopy=boot().game;
  check(uiCleanCopy.save()&&store.get(saveKey)===uiCleanRaw&&!uiCleanCopy.workState().residents[1].cleanEnabled&&!uiCleanCopy.cleaningState().reservations.length,'save keeps permissions and drops transient protagonist claims');
  du.setWorkEnabled(false);du.setSpeed(6);
  for(let i=0;i<5&&du.cleaningState().cleanedTiles===0;i++)du.step(120);
  check(du.cleaningState().cleanedTiles===1&&!du.tileCleanliness(areaPair.x,areaPair.y).types.length,'protagonist finishes cleaning while normal jobs disabled');
  {
  // Actual game UI: farm rectangle, independent priority, pause and reload.
  store.clear();const farmUI=boot(),fu=farmUI.game,fc=farmUI.doc.getElementById('game');
  const clickFarm=(x,y)=>fc.handlers.pointerdown({button:0,clientX:x,clientY:y,shiftKey:false});
  fu.setSpeed(0);fu.input('b');fu.step(0);clickFarm(913,610);fu.step(0);
  check(fu.getState().buildMode==='farm-add','building palette opens wheat field tool');
  let farmPair=null;const fp=fu.getState().player;
  for(let y=Math.floor(fp.y)-7;y<=Math.floor(fp.y)+7&&!farmPair;y++)for(let x=Math.floor(fp.x)-7;x<=Math.floor(fp.x)+6&&!farmPair;x++){
    const a=fu.worldToScreen(x+.5,y+.5),b=fu.worldToScreen(x+1.5,y+.5),visible=q=>q.x>360&&q.x<1050&&q.y>240&&q.y<480;
    if(visible(a)&&visible(b)&&fu.canPlaceFarm(x,y).accepted&&fu.canPlaceFarm(x+1,y).accepted)farmPair={x,y,a,b};
  }
  check(!!farmPair,'visible valid farm pair exists');
  clickFarm(farmPair.a.x,farmPair.a.y);fu.step(0);
  check(fu.getState().zoneAnchor?.x===farmPair.x&&fu.farmingState().tiles.length===0,'first farm corner changes no biological state');
  clickFarm(farmPair.b.x,farmPair.b.y);fu.step(0);
  check(fu.farmingState().counts.empty===2&&fu.getState().zoneAnchor===null,'second farm corner creates two fields');
  fu.input('escape');fu.input('c');fu.step(0);clickFarm(206,675);fu.step(0);
  clickFarm(971,327);fu.step(0);
  check(fu.workState().residents[0].priorities.farm===1&&fu.workState().residents[1].priorities.farm===0,'actual work cell changes only selected farmer');
  fu.input('c');fu.setSpeed(6);
  for(let i=0;i<20&&fu.farmingState().counts.growing===0;i++)fu.step(120);
  check(fu.farmingState().counts.growing>0,'UI-designated fields are sown by enabled resident');
  fu.setSpeed(0);const frozenFarm=JSON.stringify(fu.farmingState());fu.step(1200);
  check(JSON.stringify(fu.farmingState())===frozenFarm,'game pause freezes crop growth and jobs');
  check(fu.save(),'full game saves farms and live crop state');
  const farmRaw=store.get(saveKey),farmReload=boot().game;
  check(farmReload.save()&&store.get(saveKey)===farmRaw,'root save restores farmland and worker priorities exactly');
  const corrupt=JSON.parse(farmRaw);corrupt.colony.farming.tiles[0].exposure=45;store.set(saveKey,JSON.stringify(corrupt));
  check(!farmReload.load()&&JSON.stringify(farmReload.farmingState())===frozenFarm,'full game rejects invalid farm exposure atomically');
  fu.input('b');fu.step(0);clickFarm(913,610);fu.step(0);clickFarm(695,110);fu.step(0);
  check(fu.getState().buildMode==='farm-remove','farm palette opens removal tool');
  const ra=fu.worldToScreen(farmPair.x+.5,farmPair.y+.5),rb=fu.worldToScreen(farmPair.x+1.5,farmPair.y+.5);
  clickFarm(ra.x,ra.y);clickFarm(rb.x,rb.y);fu.step(0);
  check(fu.farmingState().tiles.length===0,'actual map removal deletes rectangle and any farm claims');
  }

  {
  // Real palette, order clicks, personal production priority, and root save.
  store.clear();const productionUI=boot(),pu=productionUI.game,pc=productionUI.doc.getElementById('game');
  const clickProd=(x,y)=>pc.handlers.pointerdown({button:0,clientX:x,clientY:y,shiftKey:false});
  pu.setSpeed(0);pu.input('b');pu.step(0);clickProd(1030,610);pu.step(0);
  check(pu.getState().buildMode==='prod-menu','construction palette opens food production tools');
  const pp=pu.getState().player,cells=[];
  for(let y=Math.floor(pp.y)-7;y<=Math.floor(pp.y)+7&&cells.length<2;y++)for(let x=Math.floor(pp.x)-7;x<=Math.floor(pp.x)+7&&cells.length<2;x++){
    const p=pu.worldToScreen(x+.5,y+.5);
    if(p.x>365&&p.x<1030&&p.y>260&&p.y<475&&pu.canPlaceBuild('mill',x,y).accepted&&cells.every(c=>Math.abs(c.x-x)+Math.abs(c.y-y)>=2))cells.push({x,y,p});
  }
  check(cells.length===2,'two visible legal production locations');
  clickProd(360,111);pu.step(0);clickProd(cells[0].p.x,cells[0].p.y);pu.step(0);
  clickProd(927,550);pu.step(0);clickProd(cells[1].p.x,cells[1].p.y);pu.step(0);
  check(pu.productionState().stations.length===2&&pu.productionState().stations.every(p=>p.status==='planned'),'actual map places two construction blueprints');
  check(pu.save(),'production blueprint save');
  const ps=JSON.parse(store.get(saveKey));fixtureStock(ps.colony,'grain',8);fixtureStock(ps.colony,'wood',10);
  for(const p of ps.colony.plots.filter(p=>['mill','oven'].includes(p.kind))){const cost=p.kind==='mill'?6:8;p.status='built';p.progress=p.kind==='mill'?12:16;ps.colony.inventory.created.wood+=cost;ps.colony.inventory.consumed.wood+=cost;}
  store.set(saveKey,JSON.stringify(ps));check(pu.load(),'built station fixture uses paid construction ledger');
  pu.input('b');pu.step(0);clickProd(1030,610);pu.step(0);
  clickProd(580,111);pu.step(0);clickProd(cells[0].p.x,cells[0].p.y);pu.step(0);
  clickProd(690,111);pu.step(0);clickProd(cells[1].p.x,cells[1].p.y);pu.step(0);
  check(pu.productionState().batches.length===2&&pu.productionState().batches.map(b=>b.recipe).join(',')==='mill,bake','actual map queues one batch at each station');
  clickProd(807,111);pu.step(0);clickProd(cells[0].p.x,cells[0].p.y);pu.step(0);
  check(pu.productionState().batches.length===1&&pu.productionState().batches[0].recipe==='bake','actual cancel tool removes station head only');
  clickProd(580,111);pu.step(0);clickProd(cells[0].p.x,cells[0].p.y);pu.step(0);
  pu.input('escape');for(const p of pu.colonyState().pawns)pu.setColonyPriority(p.id,'off');
  pu.input('c');pu.step(0);clickProd(206,675);pu.step(0);clickProd(1048,327);pu.step(0);
  check(pu.workState().residents[0].priorities.production===1&&pu.workState().residents[1].priorities.production===0,'actual matrix changes independent production priority');
  pu.input('c');pu.setSpeed(6);
  // Inspect the live visual state while the already validated production fixture runs.
  const seenMotions=new Set();let pausedMill=false,flourCargo=false,litOven=false;
  const initialViews=pu.developerInfo().productionArt;
  check(Object.values(initialViews).length===2&&Object.values(initialViews).every(v=>v.mode==='materials'&&!v.active),'queued stations display material waiting, not active equipment');
  check(!pu.developerInfo().lighting.sources.some(s=>s.kind==='oven'),'idle and material-waiting ovens emit no local light');
  for(let i=0;i<420&&pu.productionState().completed.bake===0;i++){
    pu.step(10);const info=pu.developerInfo(),state=pu.colonyState(),views=info.productionArt;
    for(const p of state.pawns){
      const pose=info.actors.find(a=>a.id===p.id).visual.pose;
      if(p.cargo?.kind==='flour'&&pose.startsWith('carry'))flourCargo=true;
      if(p.job?.type!=='produce')continue;
      const b=info.production.batches.find(q=>q.id===p.job.batchId);
      if(!b)throw Error('production visual job without batch');
      if(p.job.phase==='working'){
        if(!pose.startsWith(b.recipe+'-')||views[b.plotId]?.mode!=='active')throw Error('active production mismatch '+b.recipe);
        seenMotions.add(b.recipe);
        if(b.recipe==='bake'){if(!info.lighting.sources.some(s=>s.kind==='oven'))throw Error('working oven missing light');litOven=true;}
        if(b.recipe==='mill'&&!pausedMill&&b.progress>.6){
          const ratio=views[b.plotId].progress;
          pu.setWorkEnabled(false);pu.step(1);
          const stopped=pu.developerInfo().productionArt[b.plotId];
          check(stopped?.mode==='paused'&&!stopped.active&&stopped.progress===ratio,'interrupted mill keeps progress and stops active visual');
          pausedMill=true;pu.setWorkEnabled(true);
        }
      }else if(/^(mill|bake)-/.test(pose)||views[b.plotId]?.active)throw Error('production motion during transit');
    }
  }
  check(seenMotions.has('mill')&&seenMotions.has('bake')&&flourCargo&&pausedMill,'actual mill, bake, flour transport and pause visuals observed');
  check(litOven&&!pu.developerInfo().lighting.sources.some(s=>s.kind==='oven'),'real oven emits local light only during processing');
  const beforeProductionDraw=JSON.stringify(pu.colonyState()),productionTick=pu.getState().simTick;
  pu.step(0);check(JSON.stringify(pu.colonyState())===beforeProductionDraw&&pu.getState().simTick===productionTick,'production drawing does not advance or mutate state');
  check(pu.productionState().completed.mill===1&&pu.productionState().completed.bake===1,'UI-created batches complete grain to flour to bread in generated world');
  pu.setSpeed(0);check(pu.save(),'full-game production save');
  const productionRaw=store.get(saveKey),productionReload=boot().game;
  check(productionReload.save()&&store.get(saveKey)===productionRaw,'full-game production and risk state restore exactly');
  const corruptProd=JSON.parse(productionRaw);corruptProd.colony.production.completed.bake++;store.set(saveKey,JSON.stringify(corruptProd));
  check(!productionReload.load(),'full game rejects forged production completion counter');
  }

  {
  // Actual resident-detail / work navigation and immutable profiles at pause.
  store.clear();const personalUI=boot(),pg=personalUI.game,canvas=personalUI.doc.getElementById('game');
  const clickPerson=(x,y)=>canvas.handlers.pointerdown({button:0,clientX:x,clientY:y,shiftKey:false});
  pg.setSpeed(0);const before=JSON.stringify(pg.personState()),tick=pg.getState().simTick;
  pg.input('c');pg.step(0);clickPerson(810,292);pg.step(0);
  check(pg.getState().personTab&&pg.getState().colonyOpen,'resident management opens real individual skills tab');
  check(pg.personState().every(p=>p.skills.length===4&&p.backgroundLabel&&p.traitLabel),'person view exposes four skill rows, background and trait');
  pg.step(120);check(JSON.stringify(pg.personState())===before&&pg.getState().simTick===tick,'viewing profiles while paused cannot grant XP');
  clickPerson(206,675);pg.step(0);check(pg.getState().workTab&&!pg.getState().personTab,'person tab navigates back to work matrix');
  clickPerson(1100,183);pg.step(0);check(pg.getState().personTab&&!pg.getState().workTab,'work matrix opens person details');
  check(pg.save(),'game saves resident attributes');
  const raw=store.get(saveKey),loaded=boot().game;
  check(loaded.save()&&store.get(saveKey)===raw&&JSON.stringify(loaded.personState())===before,'game restores exact resident attributes');
  const bad=JSON.parse(raw);bad.colony.pawns[0].person.skills.farm.xp=-1;store.set(saveKey,JSON.stringify(bad));
  check(!loaded.load()&&JSON.stringify(loaded.personState())===before,'game rejects bad XP without modifying profile');
  }

  {
  // Real mood UI navigation, locked controls, and paused save.
  store.clear();const moodUI=boot(),mu=moodUI.game,canvas=moodUI.doc.getElementById('game');
  const clickMood=(x,y)=>canvas.handlers.pointerdown({button:0,clientX:x,clientY:y,shiftKey:false});
  mu.setSpeed(0);const initialMood=JSON.stringify(mu.moodState()),tick=mu.getState().simTick;
  mu.input('c');mu.step(0);clickMood(810,292);mu.step(0);clickMood(1100,183);mu.step(0);
  check(mu.getState().personTab&&mu.getState().moodTab,'actual person screen opens mood and relationships');
  mu.step(120);check(JSON.stringify(mu.moodState())===initialMood&&mu.getState().simTick===tick,'paused mood UI is read-only');
  clickMood(1100,183);mu.step(0);check(mu.getState().personTab&&!mu.getState().moodTab,'mood screen returns to skill screen');
  check(mu.save(),'full game mood save');
  const saved=JSON.parse(store.get(saveKey)),p=saved.colony.pawns[0];
  p.mood={score:10,low:0,type:'stop',remaining:30,cooldown:120,memories:[{kind:'illness',remaining:60}],episodes:1};
  store.set(saveKey,JSON.stringify(saved));check(mu.load(),'full game restores active breakdown fixture');
  const before=JSON.stringify(mu.moodState());mu.input('c');mu.step(0);clickMood(206,675);mu.step(0);
  const oldPriority=mu.workState().residents[0].priorities.build;clickMood(438,327);mu.step(0);
  check(mu.workState().residents[0].priorities.build===oldPriority&&mu.workState().residents[0].breakdown==='stop','actual disabled work cell does not change prior setting');
  check(mu.moveResidents('settler-1',p.x+1,p.y)[0].reason==='BREAKDOWN','full-game movement API refuses affected resident');
  mu.step(0);check(mu.getState().moveNotices.some(n=>n.failures.some(f=>f.reason==='BREAKDOWN')),'rejected move produces actual notice');
  check(mu.save(),'active episode root save');const raw=store.get(saveKey),restored=boot().game;
  check(restored.save()&&store.get(saveKey)===raw&&JSON.stringify(restored.moodState())===before,'full game preserves active mood and timer exactly');
  const malformed=JSON.parse(raw);malformed.colony.pawns[0].mood.remaining=0;store.set(saveKey,JSON.stringify(malformed));
  check(!restored.load()&&JSON.stringify(restored.moodState())===before,'full game rejects inconsistent episode timer');
  }

  {
  // Actual newcomer button, all four rows and exact simulation-clock deadline.
  store.clear();const accessionUI=boot(),au=accessionUI.game,canvas=accessionUI.doc.getElementById('game');
  const clickJoin=(x,y)=>canvas.handlers.pointerdown({button:0,clientX:x,clientY:y,shiftKey:false});
  au.setSpeed(0);const before=au.colonyState();
  au.input('c');au.step(0);clickJoin(810,292);au.step(0);clickJoin(910,530);au.step(0);
  const id='settler-4',get=()=>au.accessionState().people.find(p=>p.id===id);
  check(au.getState().personTab&&au.colonyState().pawns.length===4&&get().autonomous&&get().remainingDays===40,'actual person screen invites one autonomous resident');
  check(au.developerInfo().actors.some(a=>a.id===id&&a.profile&&a.name==='ダリア')&&au.moodState().relations.length===6,'new resident uses approved character art and social roster');
  check(JSON.stringify(before.inventory.created)===JSON.stringify(au.inventoryState().created),'invitation does not mint resources');
  const frozen=JSON.stringify(au.accessionState());au.step(60);check(JSON.stringify(au.accessionState())===frozen,'paused calendar never advances membership');
  clickJoin(206,675);au.step(0);const priority=au.workState().residents[3].priorities.build;
  clickJoin(438,456);au.step(0);
  check(au.workState().residents[3].priorities.build===priority&&au.workState().residents[3].membership.autonomous,'actual fourth-row work cell is locked');
  check(au.moveResidents(id,au.getState().player.x,au.getState().player.y)[0].reason==='AUTONOMOUS','actual move command rejects newcomer');
  check(au.getState().moveNotices.some(n=>n.failures.some(f=>f.reason==='AUTONOMOUS')),'move rejection is visible in notice ledger');
  au.setSpeed(6);const tick=au.getState().simTick;au.step(10);au.setSpeed(0);
  check(au.getState().simTick===tick+60&&get().remainingTicks===2880000-60,'six-times speed advances 60 calendar ticks in ten frames');
  check(au.save(),'full-game four-person save');
  const raw=store.get(saveKey),res=boot().game;check(res.save()&&store.get(saveKey)===raw&&res.colonyState().pawns.length===4,'fresh game restores four-person save and timer exactly');
  const late=JSON.parse(raw);late.simTick=late.colony.accession.tick=late.colony.pawns[3].membership.unlockTick-1;
  store.set(saveKey,JSON.stringify(late));check(res.load()&&res.accessionState().people[3].remainingTicks===1,'game loads one-tick-before-unlock fixture');
  res.step(10);check(res.accessionState().people[3].autonomous,'deadline does not pass while paused');
  res.setSpeed(1);res.step(1);res.setSpeed(0);
  check(!res.accessionState().people[3].autonomous&&res.setWorkPriority(id,'farm',1),'natural deadline releases newcomer on exact game tick');
  const bad=JSON.parse(raw);bad.colony.accession.tick++;store.set(saveKey,JSON.stringify(bad));
  check(!res.load()&&!res.accessionState().people[3].autonomous,'root/colony clock mismatch rejected atomically');
  store.set(saveKey,raw);check(au.load(),'reload initial autonomous state for debug shortcut');
  au.input('c');au.step(0);clickJoin(810,292);au.step(0);clickJoin(910,530);au.step(0);
  check(get().demoUnlocked&&!get().autonomous,'actual developer test-unlock button is explicit and marks provenance');
  }

  {
  // The production source is unmodified here: unlocks must be earned, not
  // inherited from the preceding acquired-knowledge regression fixtures.
  store.clear();const techUI=boot(false),ru=techUI.game,canvas=techUI.doc.getElementById('game');
  const clickTech=(x,y)=>canvas.handlers.pointerdown({button:0,clientX:x,clientY:y,shiftKey:false});
  ru.setSpeed(0);
  check(ru.developmentState().unlocked.length===0&&ru.developmentState().categories.every(c=>c.balance===0),'actual new game starts with locked technology and zero points');
  const start=ru.getState().player;let mill=null;
  for(let dx=-4;dx<=4&&!mill;dx++)for(let dy=-4;dy<=4&&!mill;dy++){
    const x=Math.floor(start.x)+dx+.5,y=Math.floor(start.y)+dy+.5;
    if(ru.canPlaceBuild('mill',x,y).accepted)mill={x,y};
  }
  check(!!mill&&ru.canPlaceBuild('bed',mill.x,mill.y).reason==='TECH_REQUIRED','actual placement gate rejects a new bed');
  ru.input('b');ru.step(0);clickTech(693,550);ru.step(0);
  check(ru.getState().buildMode==='bed'&&!ru.canPlaceBuild('bed',mill.x,mill.y).accepted,'starter bed retains its fixed location before furniture unlock');
  clickTech(945,610);ru.step(0);check(ru.getState().buildMode!=='farm-add','locked wheat palette does not enter field mode');
  ru.input('escape');
  const planned=ru.placeBuild('mill',mill.x,mill.y);check(planned.accepted&&ru.save(),'unlocked mill blueprint saves');
  const fixture=JSON.parse(store.get(saveKey)),plot=fixture.colony.plots.find(p=>p.id===planned.id);
  plot.status='built';plot.progress=12;fixture.colony.inventory.created.wood+=6;fixture.colony.inventory.consumed.wood+=6;
  fixture.colony.pawns.forEach(p=>{for(const k of Object.keys(p.priorities))p.priorities[k]=0;p.cleanEnabled=false;});
  store.set(saveKey,JSON.stringify(fixture));check(ru.load(),'paid mill fixture without any earned research points');
  ru.input('c');ru.step(0);clickTech(810,292);ru.step(0);clickTech(640,675);ru.step(0);
  check(ru.getState().developmentTab,'actual person tab opens skill tree');
  clickTech(880,294);ru.step(0);check(ru.developmentState().unlocked.length===0,'insufficient-point technology button stays locked');
  check(!ru.workState().columns.some(c=>c.id==='research')&&!ru.setResearch,'no workstation command or priority column');
  ru.setSpeed(6);ru.step(300);ru.setSpeed(0);
  check(!ru.developmentState().workEarned.build,'idle mill provides no credit');
  ru.save();const funded=JSON.parse(store.get(saveKey));funded.colony.development.workEarned.build=8;
  store.set(saveKey,JSON.stringify(funded));check(ru.load(),'credit fixture for the spend control');
  if(!ru.getState().developmentTab)ru.input('t');
  ru.step(0);clickTech(693,294);ru.step(0);
  check(!ru.developmentState().unlocked.length,'selecting a node alone does not spend points');
  clickTech(440,420);ru.step(0);
  check(ru.developmentState().unlocked.includes('furniture')&&ru.developmentState().spent.build===8,'actual unlock button spends points and enables furniture');
  check(ru.save(),'development and technology save');
  const raw=store.get(saveKey),loaded=boot(false).game;
  check(loaded.save()&&store.get(saveKey)===raw&&loaded.developmentState().unlocked.includes('furniture'),'unmodified game restores earned technology and ledger');
  loaded.input('b');loaded.step(0);const loadedCanvas=canvas;
  const unlocked=loaded.canPlaceBuild('bed',mill.x+1,mill.y);
  check(unlocked.reason!=='TECH_REQUIRED'&&loaded.canPlaceFarm(mill.x+2,mill.y).reason==='TECH_REQUIRED','restored unlock affects only matching category');
  const bad=JSON.parse(raw);bad.colony.development.spent.build=0;store.set(saveKey,JSON.stringify(bad));
  check(!loaded.load()&&loaded.developmentState().unlocked.includes('furniture'),'full-game inconsistent spend is rejected without mutation');
  }

  {
    // Actual medical screen, using the unmodified game and real UI buttons.
    store.clear();const medUI=boot(false),mg=medUI.game,canvas=medUI.doc.getElementById('game');
    const clickMed=(x,y)=>canvas.handlers.pointerdown({button:0,clientX:x,clientY:y,shiftKey:false});
    mg.setSpeed(0);check(mg.save(),'initial unmodified medical save');
    const seed=JSON.parse(store.get(saveKey));seed.colony.pawns.forEach(p=>{for(const k of Object.keys(p.priorities))p.priorities[k]=0;p.cleanEnabled=false;});fixtureStock(seed.colony,'wood',4);
    store.set(saveKey,JSON.stringify(seed));check(mg.load(),'medical UI fixture with paid wood');
    check(mg.demoInjury('settler-1','leftLeg',100),'developer injury hook exposes missing limb');
    mg.input('c');mg.step(0);clickMed(810,292);mg.step(0);clickMed(778,675);mg.step(0);
    check(mg.getState().medicalTab,'person screen opens actual medical management');
    clickMed(630,452);mg.step(0);
    check(mg.medicalState().people[0].order?.mode==='prosthetic'&&mg.medicalState().people[0].order?.part==='leftLeg','actual prosthesis button queues selected limb');
    clickMed(375,518);mg.step(0);check(mg.medicalState().people[0].resting,'actual recuperation button stops ordinary work');
    clickMed(206,675);mg.step(0);clickMed(1125,386);mg.step(0);
    check(mg.workState().residents[1].priorities.doctor===1,'actual tenth work cell enables doctor');
    clickMed(778,675);mg.step(0);check(mg.getState().medicalTab,'work screen opens medical management');
    const pause=JSON.stringify(mg.medicalState());mg.step(60);check(JSON.stringify(mg.medicalState())===pause,'paused medical view never advances treatment');
    mg.setSpeed(6);for(let i=0;i<30&&mg.medicalState().prostheses===0;i++)mg.step(60);
    mg.setSpeed(0);check(mg.medicalState().prostheses===1&&mg.bodyState()[0].parts.find(p=>p.id==='leftLeg').prosthetic,'real medical jobs complete the UI-issued prosthesis');
    check(mg.inventoryState().consumed.wood===4&&mg.save(),'completed prosthesis consumes exact wood and saves');
    const raw=store.get(saveKey),fresh=boot(false).game;
    check(fresh.save()&&store.get(saveKey)===raw&&fresh.medicalState().prostheses===1,'full-game medicine state restores exactly');
    const invalid=JSON.parse(raw);invalid.colony.medical.prostheses++;store.set(saveKey,JSON.stringify(invalid));
    check(!fresh.load()&&fresh.medicalState().prostheses===1,'full-game malformed medical count rejected atomically');
  }
  {
    // Defense uses the unmodified generated map and the same inputs as the player.
    store.clear();const scene=boot(false),d=scene.game,node=scene.doc.getElementById('game');
    const press=(key,repeat=false)=>scene.events.keydown({key,repeat,preventDefault(){}});
    const mouse=(name,x,y,button=0)=>node.handlers[name]({pointerType:'mouse',pointerId:21,button,buttons:1,clientX:x,clientY:y});
    const click=(x,y,button=0)=>{mouse('pointerdown',x,y,button);mouse('pointerup',x,y,button);d.step(0);};
    const view=()=>d.defenseState();
    d.setSpeed(0);d.step(0);
    const points=d.colonyState().pawns.map(p=>d.worldToScreen(p.x,p.y));
    const x=points.map(q=>q.x),y=points.map(q=>q.y);
    mouse('pointerdown',Math.min(...x)-25,Math.min(...y)-60);
    mouse('pointermove',Math.max(...x)+25,Math.max(...y)+10);
    mouse('pointerup',Math.max(...x)+25,Math.max(...y)+10);d.step(0);
    check(d.getState().selected.length===3,'defense selects all three founders');
    press('v');press('v',true);d.step(0);
    check(view().drafted===3,'V drafts once on keydown while paused');
    click(165,345);click(60,402);
    check(view().people.every(p=>p.weapon==='club'&&p.reaction==='fight'),'multiple equipment and response controls');
    click(65,345);press('c');d.step(0);click(178,310);
    check(d.getState().colonyOpen&&view().drafted===0,'work button releases while management remains open');
    click(72,310);check(view().drafted===3,'edge control drafts with management open');
    press('v');press('c');d.step(0);check(view().drafted===0,'V releases from management');
    d.setSpeed(6);check(!d.demoRaid(-1,0)&&d.getState().simSpeed===6,'failed trial leaves prior speed intact');
    click(184,275);
    const enemy=view().enemies[0],t=d.getState().simTick;
    check(enemy&&d.getState().simSpeed===0&&!d.demoRaid(),'trial interrupts 6x immediately and does not stack');
    const q=d.worldToScreen(enemy.x,enemy.y);click(q.x,q.y-18,2);
    check(view().drafted===0,'right-click never drafts busy residents');
    press('v');click(q.x,q.y-18,2);
    check(view().drafted===3&&view().people.every(p=>p.target===enemy.id),'enemy right-click orders all selected residents');
    const before=JSON.stringify(view());d.step(300);
    check(d.getState().simTick===t&&JSON.stringify(view())===before,'no attacks, movement, or cooldown changes during pause');
    check(d.save(),'paused defense save');
    const resumed=boot(false).game;
    check(resumed.getState().simSpeed===0&&JSON.stringify(resumed.defenseState())===before,'defense roster, target, count and pause restored');
    resumed.input('space');
    check(resumed.getState().simSpeed===1,'Space resumes the saved trial pause at 1x even after 6x');
    d.setSpeed(6);resumed.setSpeed(6);d.step(3);resumed.step(3);
    check(d.getState().simTick===t+18&&view().enemies[0].hp<100&&view().people.some(p=>p.lastAttack),'only newly requested ticks run after resume');
    check(d.save(),'save during pursuit and attack cooldown');
    const mid=boot(false).game;
    for(const game of [mid,d,resumed])game.step(130);
    check(!view().enemies.length&&view().drafted===3&&view().people.every(p=>!p.target),'repelled trial clears enemy without releasing guard positions');
    check([mid,resumed].every(game=>JSON.stringify(game.colonyState())===JSON.stringify(d.colonyState())),'defense replay identical from paused and mid-combat saves');
    check(d.demoInjury('settler-1','torso',94)&&view().drafted===2,'incapacity updates colony-wide draft count');
    const old=JSON.stringify(view()),bad=JSON.parse(store.get(saveKey));
    bad.colony.pawns[0].combat.target='enemy-404';store.set(saveKey,JSON.stringify(bad));
    check(!d.load()&&JSON.stringify(view())===old&&d.getState().saveStatus.autoSaveSuspended,'invalid combat reference preserves live session and blocks auto-save');
  }
  // Exercise the production frame scheduler on the generated map, without fixture unlocks.
  {
    store.clear();const game=boot(false).game;
    check(game.startCampaign('normal',4721)&&!game.startCampaign('easy')&&game.setSpeed(6),'production campaign locks difficulty');
    check(game.step(5999).simTick===35994&&game.campaignState().waves===0,'no early raid before 600 seconds');
    const paused=game.step(120);
    check(paused.simTick===36000&&paused.simSpeed===0&&game.campaignState().enemyCount===2,'scheduled raid stops exactly on tick even at sixfold speed');
    check(game.save(),'save paused scheduled raid');
    const restored=boot(false).game;
    check(restored.getState().simSpeed===0&&restored.campaignState().waves===1&&!restored.startCampaign('hard')&&restored.step(30).simTick===36000,'resume at pause without reroll or double raid');
    const ids=restored.colonyState().pawns.map(p=>p.id);
    check(restored.setDraft(ids,true)&&restored.setSpeed(6),'assign defenders during automatic pause');
    restored.step(24);
    check(restored.save()&&restored.load()&&restored.getState().simTick===36144,'reload active scheduled fight');
    for(let i=0;i<181&&restored.campaignState().phase==='attack';i++)restored.step(10);
    check(restored.campaignState().phase==='peace'&&restored.campaignState().tick<36000+10800&&restored.save(),'scheduled attack repelled before timeout on generated terrain');
    check(restored.manage('campaign','dismiss')&&restored.defenseState().drafted===0,'release defenders back to jobs');
    if(process.argv.includes('--campaign')){
      for(let n=2;n<=8;n++){
        const next=restored.campaignState().next;
        restored.setSpeed(6);const boundary=restored.step(Math.ceil((next-restored.getState().simTick)/6)+12);
        check(boundary.simTick===next&&boundary.simSpeed===0&&restored.campaignState().waves===n&&restored.save()&&restored.load(),'scheduled pause and reload on wave '+n);
        const group=restored.colonyState().pawns.filter(p=>p.body.deathTick===null).map(p=>p.id);
        for(const id of group)restored.setDraft([id],true);
        restored.setSpeed(6);
        for(let i=0;i<181&&restored.campaignState().phase==='attack';i++)restored.step(10);
        const c=restored.campaignState();
        log('WAVE '+JSON.stringify({n,tick:c.tick,victories:c.majorWins,phase:c.phase,living:c.living,food:restored.colonyState().stock.food,water:restored.colonyState().stock.water}));
        check(c.phase==='peace'&&c.majorWins===Math.floor(n/4)&&restored.save()&&restored.load(),'return to civil life after wave '+n);
        restored.manage('campaign','dismiss');
      }
    }
  }
  log(count+' checks passed (Canvas/DOM mocked; no visual or audio validation).');
  return count;
}
const fs = require('node:fs');
const path = require('node:path');
runTests(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),console.log,fs.readFileSync(path.join(__dirname,'..','art','character-art.js'),'utf8'));
