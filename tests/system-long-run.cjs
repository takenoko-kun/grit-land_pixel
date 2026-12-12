// Grit-Land M2 long-run regression. Run: node tests/system-long-run.cjs
// Deterministic accelerated simulation; Canvas, DOM, storage are mocked.
// Standalone fixtures follow the same public/core contracts as colony-smoke.cjs.
'use strict';
function runLongRun(html,artSource,log=console.log){
  // Fixture: earlier feature regressions assume their technologies are learned.
  // Seed only initial knowledge/paid points in the test source. The separate
  // development-smoke suite tests the unmodified, initially locked game.
  html=html.replace('const development=emptyDevelopment();',"const development=emptyDevelopment();for(const [id,t] of Object.entries(technologies).slice(0,3)){development.unlocked.push(id);development.workEarned[t.category]=t.cost;development.spent[t.category]=t.cost;}");
  const source=html.split('<script>')[1].split('</script>')[0];
  const core=new Function(source.slice(source.indexOf('function createColony('),source.indexOf('// Settlement placement'))+'\nreturn createColony;')();
  const geometry=new Function(source.slice(source.indexOf('function segmentClear('),source.indexOf('function gridAstar('))+'\nreturn {segmentClear,shortenPath,pathLength};')();
  let count=0;const check=(ok,label)=>{if(!ok)throw Error('FAIL: '+label);count++;log('PASS: '+label);};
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
    const g=core(layout,routed,valid,()=>{},{inBounds:bounds,setWall:(p,on)=>on?solid.add(key(p.x,p.y)):solid.delete(key(p.x,p.y)),...(options.continuous?{segmentClear:(sx,sy,ex,ey)=>geometry.segmentClear(sx,sy,ex,ey,valid),segmentCheck:geometry.segmentClear}:{}),...(options.otherMovers?{otherMovers:options.otherMovers}:{}),...(options.moveFailed?{moveFailed:options.moveFailed}:{})});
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
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function btoa(raw){let out='';for(let i=0;i<raw.length;i+=3){const n=(raw.charCodeAt(i)<<16)|((i+1<raw.length?raw.charCodeAt(i+1):0)<<8)|(i+2<raw.length?raw.charCodeAt(i+2):0);out+=alphabet[n>>18]+alphabet[(n>>12)&63]+(i+1<raw.length?alphabet[(n>>6)&63]:'=')+(i+2<raw.length?alphabet[n&63]:'=');}return out;}
  function atob(raw){let out='';for(let i=0;i<raw.length;i+=4){const n=(alphabet.indexOf(raw[i])<<18)|(alphabet.indexOf(raw[i+1])<<12)|(Math.max(0,alphabet.indexOf(raw[i+2]))<<6)|Math.max(0,alphabet.indexOf(raw[i+3]));out+=String.fromCharCode(n>>16);if(raw[i+2]!=='=')out+=String.fromCharCode((n>>8)&255);if(raw[i+3]!=='=')out+=String.fromCharCode(n&255);}return out;}
  const store=new Map();
  let failWriteKey=null,failRead=false;
  function boot(){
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
    const harness=(source).replace('updatePalette();reveal();lesson=createTutorial();',fixture+'window.__game.load();updatePalette();reveal();lesson=createTutorial();');
    new Function('document','window','innerWidth','innerHeight','addEventListener','requestAnimationFrame','localStorage','performance','btoa','atob',harness)(doc,win,960,540,(k,f)=>events[k]=f,()=>{},{getItem:k=>{if(failRead)throw Error('mock read failed');return store.get(k)??null;},setItem:(k,v)=>{if(k===failWriteKey)throw Error('mock quota/write failed');store.set(k,v);}},{now:()=>0},btoa,atob);
    return {game:win.__game,doc,events};
  }


  const DAY_TICKS=72000,TICKS=DAY_TICKS*2,dt=1/60;
  const resources=['wood','stone','food','water','grain','flour'],quantityTypes=['eat','drink','buildFetch','haulPickup'];
  const ordinary=['gather','haulPickup','deliver','buildFetch','buildDeliver','construct','demolish'];
  const key=p=>Math.floor(p.x)+','+Math.floor(p.y);
  const must=(ok,message,at)=>{if(!ok)throw Error(message+' @ tick '+at);};
  function sourceBalance(initial,v,tick,extraWater=0){
    for(const kind of ['wood','stone','water']){
      const site=initial.sites.find(s=>s.id===kind+'-1'),end=v.sites.find(s=>s.id===kind+'-1');
      must(v.inventory.created[kind]===initial.inventory.created[kind]+site.amount-end.amount+(kind==='water'?extraWater:0),'nonrenewable resource source balance: '+kind,tick);
    }
    const foodStart=initial.sites.find(s=>s.id==='food-1'),foodEnd=v.sites.find(s=>s.id==='food-1');
    const regen=v.inventory.created.food-initial.inventory.created.food+foodEnd.amount-foodStart.amount;
    must(regen>=0&&regen<=Math.floor(tick*dt/18+1e-8)+1,'food regeneration bound',tick);
  }
  function audit(v,walk,tick){
    const inv=v.inventory,ids=new Map(),jobs=new Set(),claimed=new Map(),stops=new Map(),sites=new Map(),cargo=new Map(),plots=new Map(v.plots.map(p=>[p.id,p])),residents=new Map(v.pawns.map(p=>[p.id,p])),cells=new Map(v.stockpiles.cells.map(c=>[c.id,c]));
    const stock=Object.fromEntries(resources.map(k=>[k,0])),total={...stock},stored=new Map(),inbound=new Map(),materials=new Map();
    const clean=v.cleaning,memberKeys=new Set(),dirtyKeys=new Set(),cleanClaims=new Map(),areaIds=new Set(clean.areas.map(a=>a.id));
    must(Number.isSafeInteger(clean.cleanedTiles)&&clean.cleanedTiles>=0,'invalid clean success counter',tick);
    must(areaIds.size===2&&clean.areas.every(a=>Number.isInteger(a.priority)&&a.priority>=1&&a.priority<=4),'invalid home area priority',tick);
    for(const m of clean.memberships){const k=key(m);must(Number.isInteger(m.x)&&Number.isInteger(m.y)&&areaIds.has(m.areaId)&&!memberKeys.has(k),'duplicate or invalid cleaning membership',tick);memberKeys.add(k);}
    for(const d of clean.dirt){
      const k=key(d);must(Number.isInteger(d.x)&&Number.isInteger(d.y)&&!dirtyKeys.has(k)&&Object.keys(d.types).length>0,'duplicate or invalid dirt tile',tick);dirtyKeys.add(k);
      for(const [kind,t] of Object.entries(d.types))must(['dust','mud','vomit'].includes(kind)&&Number.isFinite(t.amount)&&t.amount>0&&t.amount<=1&&Number.isInteger(t.style)&&t.style>=0&&t.style<=0xffffffff,'dirt amount or style range',tick);
    }
    must(v.cleaningView.memberships.length===memberKeys.size&&v.cleaningView.dirtyTiles.length===dirtyKeys.size,'cleaning projection mismatch',tick);
    for(const p of v.pawns){
      must(walk(p.x,p.y),'resident on blocked cell',tick);
      must([p.food,p.thirst,p.rest,...Object.values(p.conditions)].every(n=>Number.isFinite(n)&&n>=0&&n<=100),'need/condition range',tick);
      must(p.health.score>=20&&p.health.score<=100&&p.health.moveFactor>=.35&&p.health.moveFactor<=1&&p.health.workFactor>=.35&&p.health.workFactor<=1,'health capability range',tick);
      for(const stop of [p.occupiedStop,p.reservedStop])if(stop){
        must(walk(stop.x,stop.y)&&!stops.has(key(stop)),'invalid or duplicate stop ownership',tick);stops.set(key(stop),p.id);
      }
      must(!p.occupiedStop||key(p)===key(p.occupiedStop),'occupied stop not at resident',tick);
      if(p.job){
        const j=p.job;
        must(!jobs.has(j.jobId)&&j.jobId>0&&j.jobId<inv.nextJobId,'duplicate or reused job ID',tick);jobs.add(j.jobId);
        must(j.phase==='moving'?!!p.reservedStop&&key(j.target)===key(p.reservedStop):!!p.occupiedStop&&!p.reservedStop&&key(j.target)===key(p.occupiedStop),'job/stop phase mismatch',tick);
        if(ordinary.includes(j.type))must(v.work.enabled&&p.activeWork&&p.priorities[p.activeWork]>0,'disabled ordinary job',tick);
        must(typeof p.cleanEnabled==='boolean','invalid personal clean permission',tick);
        if(j.type==='clean'||j.type==='construct'&&Object.hasOwn(j,'cleanWork')){
          const k=key(j.anchor);
          must(!cleanClaims.has(k)&&dirtyKeys.has(k)&&Number.isFinite(j.cleanWork)&&j.cleanWork>=0&&j.cleanWork<=40,'invalid clean reservation or work',tick);
          cleanClaims.set(k,p.id);
          if(j.type==='clean'){
            must(j.cleanMode==='manual'?p.cleanEnabled:j.cleanMode==='auto'&&v.work.enabled&&memberKeys.has(k)&&(p.cleanEnabled||j.cleanStarted),'unauthorized clean job',tick);
          }else must(plots.get(j.siteId)?.kind==='bed'&&v.work.enabled&&p.priorities.build>0,'invalid furniture preparation',tick);
        }
        if(j.siteId){must(!sites.has(j.siteId),'duplicate target reservation',tick);sites.set(j.siteId,p.id);}
        if(quantityTypes.includes(j.type)){
          must(Number.isSafeInteger(j.amount)&&j.amount>0,'invalid quantity claim',tick);claimed.set(j.stackId,(claimed.get(j.stackId)||0)+j.amount);
        }
        if(j.type==='deliver'){
          must(p.cargo&&p.cargo.amount>0&&(j.storeId==='camp'||cells.has(j.storeId)),'invalid delivery destination',tick);
          inbound.set(j.storeId,(inbound.get(j.storeId)||0)+p.cargo.amount);
        }
      }else must(!p.reservedStop&&!p.cargo&&(p.waitingStop?!p.occupiedStop:!!p.occupiedStop),'idle resident retains claims or lacks stop',tick);
    }
    must(v.cleaningView.reservations.length===cleanClaims.size&&v.cleaningView.reservations.every(r=>cleanClaims.get(key(r))===r.pawnId),'clean reservation projection mismatch',tick);
    must(v.reservations.length===sites.size&&v.reservations.every(r=>sites.get(r.siteId)===r.pawnId),'site reservation projection mismatch',tick);
    must(v.stopOccupancy.length+v.stopReservations.length===stops.size,'stop reservation projection mismatch',tick);
    for(const s of inv.stacks){
      must(!ids.has(s.id)&&Number(s.id.slice(6))>0&&Number(s.id.slice(6))<inv.nextStackId&&resources.includes(s.kind)&&Number.isSafeInteger(s.amount)&&s.amount>0,'stack identity/quantity',tick);
      ids.set(s.id,s);total[s.kind]+=s.amount;
      const q=claimed.get(s.id)||0;
      must(q<=s.amount&&(!q||s.place==='stock'||s.place==='ground'),'quantity claim overdraw or invalid owner',tick);
      if(s.place==='ground')must(s.owner===null&&walk(s.x,s.y),'ground pile in blocked or unknown location',tick);
      else if(s.place==='stock'){
        must(s.owner==='camp'||cells.has(s.owner),'unknown storage owner',tick);
        stock[s.kind]+=s.amount;stored.set(s.owner,(stored.get(s.owner)||0)+s.amount);
      }else if(s.place==='cargo'){
        must(residents.has(s.owner)&&!cargo.has(s.owner),'duplicate or unknown cargo owner',tick);cargo.set(s.owner,s);
      }else if(s.place==='plot'){
        must(plots.get(s.owner)?.status==='planned'&&s.kind==='wood','orphaned construction material',tick);materials.set(s.owner,(materials.get(s.owner)||0)+s.amount);
      }else must(false,'unknown stack place',tick);
    }
    for(const id of claimed.keys())must(ids.has(id),'missing reserved stack',tick);
    for(const p of v.pawns){
      const c=cargo.get(p.id);must(c?c.id===p.cargo?.stackId&&c.amount===p.cargo.amount&&c.kind===p.cargo.kind:!p.cargo,'cargo projection mismatch',tick);
    }
    for(const k of resources)must(total[k]+inv.consumed[k]===inv.created[k]&&stock[k]===v.stock[k],'resource conservation or stock projection: '+k,tick);
    must(inv.consumed.wood===v.plots.reduce((n,p)=>n+(p.status==='built'?p.cost:0),0)+v.production.completed.bake+v.social.damagedWood,'embedded wood balance',tick);
    for(const p of v.plots){
      must((materials.get(p.id)||0)===p.materials,'material projection mismatch',tick);
      if(p.status==='built'&&(p.kind==='wall'||p.kind==='door'&&p.closed))must(!walk(p.x,p.y),'completed solid building lacks collision',tick);
    }
    for(const c of cells.values())must(c.used===(stored.get(c.id)||0)&&c.incoming===(inbound.get(c.id)||0)&&c.used+c.incoming<=c.capacity,'storage capacity or claim projection mismatch',tick);
    must(inv.quantityReservations.length===v.pawns.filter(p=>quantityTypes.includes(p.job?.type)).length&&inv.quantityReservations.every(r=>{const p=residents.get(r.pawnId);return p?.job?.jobId===r.jobId&&p.job.stackId===r.stackId&&p.job.amount===r.amount;}),'quantity reservation projection mismatch',tick);
    must(inv.destinationReservations.length===v.pawns.filter(p=>p.job?.type==='deliver').length&&inv.destinationReservations.every(r=>{const p=residents.get(r.pawnId);return p?.job?.jobId===r.jobId&&p.job.storeId===r.storeId&&p.cargo?.amount===r.amount;}),'destination reservation projection mismatch',tick);
  }
  function auditPaths(snapshot,walk,segment,tick){
    for(const p of snapshot.pawns){
      let x=p.x,y=p.y;
      for(const t of p.path){must(segment(x,y,t.x+.5,t.y+.5,walk),'illegal future path segment',tick);x=t.x+.5;y=t.y+.5;}
      if(p.job?.phase==='moving')must(p.path.length>0&&key({x,y})===key(p.reservedStop),'path endpoint differs from reserved stop',tick);
    }
  }
  // Actual generated world: two game days, with 12 storage round trips.
  const saveKey='grit-land-pixel-save-v19';
  const live=boot().game,initial=live.colonyState();
  check(live.setSpeed(6)&&live.planBuild('wall-1')&&live.planBuild('bed-1'),'generated world accepts initial building orders');
  let liveChecks=0,roundTrips=0,dayOne=null,finalRaw=null;
  for(let block=1;block<=120;block++){
    const v=live.step(200);liveChecks++;
    must(v.simTick===block*1200,'unexpected fixed tick count',v.simTick);
    audit(v.colony,(x,y)=>live.isWalkable(x,y),v.simTick);sourceBalance(initial,v.colony,v.simTick);
    must(v.saveStatus.lastError==='','autosave error '+v.saveStatus.lastError,v.simTick);
    if(block%10===0){
      must(live.save(),'save rejected valid live world',v.simTick);
      const raw=store.get(saveKey),decoded=JSON.parse(raw);
      auditPaths(decoded.colony,(x,y)=>live.isWalkable(x,y),(sx,sy,ex,ey)=>live.segmentClear(sx,sy,ex,ey),v.simTick);
      must(live.load()&&live.save()&&store.get(saveKey)===raw,'live save/reload round trip differs',v.simTick);
      roundTrips++;finalRaw=raw;
    }
    if(block===60)dayOne=live.colonyState();
  }
  check(live.getState().simTick===TICKS&&liveChecks===120,'actual map advances exactly two game days with 120 state audits');
  check(roundTrips===12,'actual map passes twelve exact save/reload checkpoints');
  const end=live.colonyState();
  check(end.plots.every(p=>p.status==='built')&&end.inventory.consumed.wood===10,'initial bed and wall complete exactly once');
  check(dayOne.inventory.totals.water===0&&end.inventory.created.water===36&&end.inventory.consumed.water===36&&end.pawns.every(p=>p.thirst===0&&p.conditions.dehydration===100),'finite water runs out by first day; second-day dehydration occurs without phantom water');
  check(end.inventory.consumed.food>dayOne.inventory.consumed.food&&end.inventory.created.food>dayOne.inventory.created.food&&end.pawns.every(p=>p.food>0),'food collection and consumption continue through second day');
  const worldMetrics={ticks:TICKS,stateAudits:liveChecks,saveRoundTrips:roundTrips,day1Water:dayOne.inventory.totals.water,finalStock:end.stock,foodCreated:end.inventory.created.food,foodConsumed:end.inventory.consumed.food,waterCreated:end.inventory.created.water,waterConsumed:end.inventory.consumed.water,health:end.pawns.map(p=>p.health.score)};
  // Uninterrupted control. Same world/commands, no manual save/reload until end.
  store.clear();const reference=boot().game;
  must(reference.setSpeed(6)&&reference.planBuild('wall-1')&&reference.planBuild('bed-1'),'control initialization',0);
  for(let i=0;i<12;i++)reference.step(2000);
  check(reference.save()&&store.get(saveKey)===finalRaw,'two-day uninterrupted control and repeated-load run serialize identically');

  // Test-only replenishment of finite water; no public resource-spawning command.
  reference.setWorkEnabled(false);must(reference.save(),'pre-resupply save',TICKS);
  const supplied=JSON.parse(store.get(saveKey));
  for(const p of supplied.colony.pawns){
    supplied.colony.inventory.stacks.push({id:'stack-'+supplied.colony.inventory.nextStackId++,kind:'water',amount:12,place:'ground',owner:null,x:Math.floor(p.x)+.5,y:Math.floor(p.y)+.5});
    supplied.colony.inventory.created.water+=12;
  }
  store.set(saveKey,JSON.stringify(supplied));
  check(reference.load(),'valid test-only resupply fixture restores');
  const beforeRecovery=reference.colonyState();
  for(let i=0;i<6;i++){
    const v=reference.step(200);
    audit(v.colony,(x,y)=>reference.isWalkable(x,y),v.simTick);sourceBalance(initial,v.colony,v.simTick,36);
  }
  const recovered=reference.colonyState();
  check(recovered.pawns.every(p=>p.conditions.dehydration===0&&p.health.score===100)&&recovered.inventory.consumed.water>beforeRecovery.inventory.consumed.water&&!recovered.work.enabled,'all residents recover through real drinking jobs after finite test resupply, with normal work OFF');
  check(reference.save(),'recovered session remains saveable');

  // Compact repeatable map with two simultaneous runs: one reloads every 30
  // simulated seconds, the other never reloads. Both receive identical inputs.
  const gridLayout={continuous:true,width:24,height:24,camp:{x:11.5,y:11.5},starts:[{x:10.5,y:11.5},{x:12.5,y:11.5},{x:11.5,y:12.5}],sites:[{id:'wood-1',kind:'wood',x:7.5,y:9.5},{id:'stone-1',kind:'stone',x:9.5,y:15.5},{id:'food-1',kind:'food',x:15.5,y:10.5},{id:'water-1',kind:'water',x:14.5,y:14.5}]};
  function initializeGrid(){
    const f=gridSim(gridLayout),g=f.g,ids=g.pawns.map(p=>p.id);
    for(let i=0;i<3;i++){g.setWorkPriority(ids[i],'build',1);g.setWorkPriority(ids[i],'haul',2);g.setWorkPriority(ids[i],['wood','stone','food'][i],3);g.setWorkPriority(ids[i],'water',4);}
    const results=[g.createStockpile(8,11,9,12),g.createStockpile(13,12,14,13),g.placeBuild('floor',10,9),g.placeBuild('wall',10,9),g.placeBuild('bed',11,9),g.placeBuild('door',12,9)];
    must(results.every(r=>r.accepted),'scripted initial layout rejected',0);
    return f;
  }
  let a=initializeGrid(),b=initializeGrid(),initialGrid=a.g.state(),rng=0x5eed214;
  const random=n=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return Math.floor(rng/4294967296*n);};
  const commands=['global-toggle','priority','move','cancel-action','cancel-plan','demolition','place','stockpile','door','global-on'];
  const stats=Object.fromEntries(commands.map(k=>[k,{attempted:0,accepted:0}]));
  function command(g,tick){
    const n=random(10),p=g.pawns[random(3)].id;let accepted=false;
    if(n===0)accepted=g.setWorkEnabled(!g.workState().enabled);
    else if(n===1)accepted=g.setWorkPriority(p,['build','haul','wood','stone','food','water'][random(6)],random(5));
    else if(n===2)accepted=g.moveResidents(p,8+random(8),8+random(8),tick)[0].accepted;
    else if(n===3)accepted=g.cancelResidentAction(p);
    else if(n===4){const rows=g.plots.filter(p=>p.status==='planned');if(rows.length)accepted=g.cancelBuild(rows[random(rows.length)].id);}
    else if(n===5){const rows=g.plots.filter(p=>p.status==='built');if(rows.length){const v=rows[random(rows.length)];accepted=v.demolish?g.cancelDemolish(v.id):g.requestDemolish(v.id);}}
    else if(n===6)accepted=g.placeBuild(['wall','floor','door','bed'][random(4)],8+random(7),8+random(7)).accepted;
    else if(n===7){const rows=g.stockpileView().zones;if(rows.length&&random(2))accepted=g.removeStockpile(rows[random(rows.length)].id);else{const x=7+random(10),y=7+random(10);accepted=g.createStockpile(x,y,x+1,y+1).accepted;}}
    else if(n===8){const rows=g.plots.filter(p=>p.kind==='door'&&p.status==='built');if(rows.length){const v=rows[random(rows.length)];accepted=g.setDoorClosed(v.id,!v.closed);}}
    else accepted=g.setWorkEnabled(true);
    return {kind:commands[n],accepted};
  }
  let audits=0,reloads=0,comparisons=0,operations=0,areaEdits=0,cleanEdits=0,cleanCommands=0,activeCleanAudits=0;
  for(let i=0;i<TICKS;i++){
    if(i===18000)must(a.g.plots.length===4&&a.g.plots.every(p=>p.status==='built'),'initial four constructions must finish before mixed actions',i);
    if(i>=18000&&i%3600===0){
      const id=i%7200===0?'home-a':'home-b',x=8+(i/3600)%4;
      for(const f of [a,b]){
        must(f.g.setCleanArea(id,x,8,x+1,9).accepted&&f.g.setCleanPriority(id,1+(i/3600)%4),'mixed cleaning-area edit rejected',i);
      }
      areaEdits++;
    }
    if(i>=18000&&i%7200===0){
      const id='settler-'+(1+(i/7200)%3),value=(i/7200)%2===0;
      for(const f of [a,b])must(f.g.setCleanEnabled(id,value),'personal clean toggle failed',i);
      cleanEdits++;
    }
    if(i>=18000&&i%5400===0){
      // Pick actual existing dirt, without injecting material or changing weather.
      const targets=a.g.cleaningState().dirtyTiles;
      if(targets.length){
        const t=targets[(i/5400)%targets.length],id='settler-'+(1+(i/5400)%3);
        const c=a.g.manualClean(id,t.x,t.y),d=b.g.manualClean(id,t.x,t.y);
        must(JSON.stringify(c)===JSON.stringify(d),'manual clean command replay mismatch',i);
        if(c.accepted)cleanCommands++;
      }
    }
    if(i>=18000&&i%600===0){
      const oldRng=rng,c=command(a.g,i),newRng=rng;rng=oldRng;
      const d=command(b.g,i);
      must(JSON.stringify(c)===JSON.stringify(d)&&rng===newRng,'command replay diverged: '+c.kind,i);
      stats[c.kind].attempted++;if(c.accepted)stats[c.kind].accepted++;operations++;
    }
    a.g.update(dt);b.g.update(dt);
    if((i+1)%60===0){
      const v=a.g.state();audit(v,a.valid,i+1);sourceBalance(initialGrid,v,i+1);if(v.cleaningView.reservations.length)activeCleanAudits++;
      must(stopInvariant(a.g,a.valid)&&ledgerOK(a.g),'existing invariant failed',i+1);
      auditPaths(a.g.snapshot(),a.valid,geometry.segmentClear,i+1);audits++;
    }
    if((i+1)%1800===0){
      const snapshot=a.g.snapshot(),raw=JSON.stringify(snapshot);
      must(JSON.stringify(b.g.snapshot())===raw,'continued and restored runs differ',i+1);comparisons++;
      const c=gridSim(gridLayout);must(c.g.restore(snapshot)&&JSON.stringify(c.g.snapshot())===raw,'compact map restore differs',i+1);
      a=c;reloads++;
    }
  }
  check(audits===2400&&reloads===80&&comparisons===80,'mixed-command two-day run passes 2400 state/path audits and 80 exact restore/replay comparisons');
  check(operations===210&&commands.every(k=>stats[k].attempted>0&&stats[k].accepted>0),'all ten mixed command families execute successfully during seeded stress');
  check(JSON.stringify(a.g.snapshot())===JSON.stringify(b.g.snapshot())&&areaEdits===35&&a.g.cleaningState().memberships.length>0,'final mixed-command state, dirt and 35 area edits match uninterrupted control');
  check(a.g.state().inventory.created.water===36&&a.g.state().inventory.consumed.water===36,'mixed commands do not duplicate finite water');
  check(cleanEdits>0&&cleanCommands>0&&activeCleanAudits>0&&a.g.cleaningState().cleanedTiles>0,'long run observes accepted manual commands, permission changes, live cleaning claims and completed cleaning');
  const gridMetrics={cleanEdits,cleanCommands,activeCleanAudits,cleanedTiles:a.g.cleaningState().cleanedTiles,ticks:TICKS,seed:'0x5eed214',stateAudits:audits,saveRoundTrips:reloads,replayComparisons:comparisons,operations,commands:stats,finalStock:a.g.state().stock,health:a.g.healthState().map(p=>p.score)};
  log('LONG_RUN_METRICS '+JSON.stringify({generated:worldMetrics,mixed:gridMetrics,resupply:{addedWater:36,health:recovered.pawns.map(p=>p.health.score),waterConsumed:recovered.inventory.consumed.water-beforeRecovery.inventory.consumed.water}}));
  log(count+' long-run checks passed (fixed-tick JS; Canvas/DOM/localStorage mocked; not a real-browser FPS test).');
  return count;
}

const fs = require('node:fs');
const path = require('node:path');
runLongRun(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),fs.readFileSync(path.join(__dirname,'..','art','character-art.js'),'utf8'));
