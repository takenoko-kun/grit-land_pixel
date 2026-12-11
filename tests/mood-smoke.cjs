// SYS-401 mood, memories, temporary breakdowns and social relationships.
'use strict';
function runMoodTests(html,log=console.log){
 const source=html.split('<script>')[1].split('</script>')[0],core=new Function(source.slice(source.indexOf('function createColony('),source.indexOf('// Settlement placement'))+'\nreturn createColony;')();
 const layout={camp:{x:3.5,y:3.5},starts:[{x:4.5,y:3.5},{x:4.5,y:4.5},{x:3.5,y:4.5}],sites:[],plots:[]};
 const valid=(x,y)=>x>=0&&x<20&&y>=0&&y<20,route=(x,y,tx,ty)=>[{x:Math.floor(tx),y:Math.floor(ty)}];
 const make=()=>{const g=core(layout,route,valid,()=>{},{inBounds:valid});for(const p of g.pawns){g.setPriority(p.id,'off');g.setCleanEnabled(p.id,false);}return g;};
 let count=0;const check=(ok,label)=>{if(!ok)throw Error('FAIL: '+label);count++;log('PASS: '+label);};
 const step=(g,sec)=>{for(let i=0;i<Math.round(sec*60);i++)g.update(1/60);};
 const until=(g,p,sec=90)=>{for(let i=0;i<sec*60;i++){if(p())return true;g.update(1/60);}return p();};
 const mood=(g,i=0)=>g.moodState().people[i];
 const copy=g=>{const c=make();check(c.restore(g.snapshot()),'valid mood snapshot restore');return c;};
 function stock(s,kind,n){
   const rows=s.inventory.stacks.filter(q=>q.kind===kind&&q.place==='stock');
   s.inventory.stacks=s.inventory.stacks.filter(q=>!rows.includes(q));s.inventory.created[kind]+=n-s.stock[kind];s.stock[kind]=n;
   if(n)s.inventory.stacks.push({id:'stack-'+s.inventory.nextStackId++,kind,amount:n,place:'stock',owner:'camp',x:null,y:null});
 }
 function badNeeds(s,i=0){const p=s.pawns[i];p.food=0;p.thirst=0;p.rest=15;p.conditions={starvation:100,dehydration:100,exhaustion:100};p.mood.score=10;p.person.trait='hardworking';}
 const g=make(),a=g.snapshot();check(g.moodState().relations.length===3&&g.moodState().relations.every(r=>r.value===0),'three unique symmetric relationships initially neutral');
 const v=g.moodState();v.people[0].score=0;v.relations[0].value=100;check(mood(g).score===75&&g.moodState().relations[0].value===0,'mood UI projections do not mutate live state');
 const s=g.snapshot();s.pawns.forEach(p=>{p.food=100;p.thirst=100;p.rest=100;p.person.trait='calm';});
 check(g.restore(s),'healthy social fixture');step(g,12);check(g.moodState().relations.every(r=>r.value===4),'near healthy idle residents gain symmetric friendship');
 check(mood(g).factors.personality===4&&mood(g).factors.social>.1,'calm trait and friendly proximity affect target mood');
 const dirty=g.snapshot();dirty.pawns[0].person.trait='tidy';check(g.restore(dirty),'tidy profile fixture');g.emitDirt('vomit',4,3,1);check(mood(g).factors.environment<-10,'dirty tile strongly affects tidy personality');
 const meal=make(),ms=meal.snapshot();ms.pawns[0].food=20;ms.pawns[0].thirst=20;ms.pawns[0].rest=20;check(meal.restore(ms),'life needs fixture');
 check(until(meal,()=>mood(meal).memories.some(m=>m.kind==='drink'),15),'real drinking creates positive timed memory');
 check(until(meal,()=>mood(meal).memories.some(m=>m.kind==='meal'),25),'real meal creates positive timed memory');
 check(until(meal,()=>mood(meal).memories.some(m=>m.kind==='groundRest'),25),'real sleep creates timed rest memory');
 const mc=copy(meal);check(JSON.stringify(mc.snapshot())===JSON.stringify(meal.snapshot()),'memories and timers restore exactly');step(meal,61);step(mc,61);check(JSON.stringify(meal.snapshot())===JSON.stringify(mc.snapshot()),'memory timers replay exactly through expiry');
 const sick=make(),ss=sick.snapshot();stock(ss,'food',0);stock(ss,'water',0);badNeeds(ss);ss.pawns[0].rest=0;ss.pawns[0].person.trait='tidy';ss.pawns[0].mood.memories=[{kind:'illness',remaining:60}];ss.social.randomState=0;check(sick.restore(ss),'low mood fixture');step(sick,29);
 check(!mood(sick).type&&mood(sick).low>28,'continuous low mood does not trigger before 30 seconds');
 check(until(sick,()=>mood(sick).type==='stop',3),'sustained low mood triggers stop episode');
 check(mood(sick).episodes===1&&mood(sick).remaining>29,'one episode and duration initialized');
 check(!sick.setWorkPriority('settler-1','haul',1)&&!sick.setCleanEnabled('settler-1',true)&&sick.moveResidents('settler-1',7,7)[0].reason==='BREAKDOWN'&&!sick.cancelResidentAction('settler-1'),'direct work, cleaning and movement controls reject during breakdown');
 check(sick.manualClean('settler-1',4,3).reason==='BREAKDOWN','manual clean rejects during breakdown');
 const sc=copy(sick);check(JSON.stringify(sc.snapshot())===JSON.stringify(sick.snapshot()),'active episode restores without reroll');
 step(sick,31);step(sc,31);check(JSON.stringify(sc.snapshot())===JSON.stringify(sick.snapshot())&&!mood(sick).type&&mood(sick).cooldown>80,'episode recovers and cooldown persists');
 check(sick.setWorkPriority('settler-1','haul',1),'work controls restored after recovery');
 step(sick,25);check(mood(sick).episodes===1,'cooldown prevents immediate repeat');
 const relief=make(),rs=relief.snapshot();badNeeds(rs);rs.pawns[0].mood.low=25;rs.pawns[0].food=100;rs.pawns[0].thirst=100;rs.pawns[0].rest=100;rs.pawns[0].conditions={starvation:0,dehydration:0,exhaustion:0};rs.pawns[0].mood.score=24;check(relief.restore(rs),'improved conditions fixture');step(relief,10);check(!mood(relief).type&&mood(relief).low===0&&mood(relief).score>25,'improved needs prevent sustained low mood episode');
 const damaged=make(),ds=damaged.snapshot();stock(ds,'food',0);stock(ds,'water',0);stock(ds,'wood',3);badNeeds(ds);ds.pawns[0].mood.low=29.99;ds.social.randomState=1200; // first LCG output > 2/3
 check(damaged.restore(ds),'damage episode fixture');step(damaged,1/60);
 check(mood(damaged).type==='damage'&&damaged.moodState().damagedWood===1&&damaged.stock.wood===2&&damaged.inventoryView().consumed.wood===1,'one nearby unreserved wood is consumed once');
 const dc=copy(damaged);step(dc,2);check(dc.moodState().damagedWood===1&&dc.stock.wood===2,'loading active damage episode never repeats destruction');
 const save=dc.snapshot(),raw=JSON.stringify(save);
 for(const edit of [s=>s.pawns[0].mood.score=101,s=>s.pawns[0].mood.type='attack',s=>s.pawns[0].mood.remaining=31,s=>s.pawns[0].mood.memories=[{kind:'unknown',remaining:10}],s=>s.social.relations[0].value=101,s=>s.social.relations.push({...s.social.relations[0]}),s=>s.social.damagedWood++]){
   const b=dc.snapshot();edit(b);check(!dc.restore(b)&&JSON.stringify(dc.snapshot())===raw,'reject malformed mood/social state atomically');
 }

 // Actual close-range interaction can also reduce affinity; it is symmetric
 // and bounded, not a command or a reason to attack another resident.
 const unhappy=make(),us=unhappy.snapshot();stock(us,'food',0);stock(us,'water',0);
 badNeeds(us);us.pawns[0].rest=95;us.pawns[0].mood.score=30;
 check(unhappy.restore(us),'negative social fixture');step(unhappy,12);
 const negative=unhappy.moodState().relations.find(r=>r.a==='settler-1'&&r.b==='settler-2');
 check(negative.value===-4&&mood(unhappy).relationships[0].value===-4&&mood(unhappy,1).relationships[0].value===-4,'unhappy nearby interaction updates one symmetric relationship');
 const separated=core(layout,route,(x,y)=>valid(x,y)&&Math.floor(x)!==4,()=>{},{inBounds:valid});
 // Use legal stops on opposite sides of a wall, at distance two.
 const sep=separated.snapshot();sep.pawns.forEach((p,i)=>{const t=i===0?{x:3.5,y:3.5}:i===1?{x:5.5,y:3.5}:{x:3.5,y:5.5};p.x=t.x;p.y=t.y;p.occupiedStop={...t};p.reservedStop=null;p.waitingStop=false;p.priorities=Object.fromEntries(Object.keys(p.priorities).map(k=>[k,0]));p.cleanEnabled=false;p.food=100;p.thirst=100;p.rest=100;});
 check(separated.restore(sep),'separate legal positions fixture');step(separated,12);
 check(separated.moodState().relations.find(r=>r.a==='settler-1'&&r.b==='settler-2').value===0,'wall blocks social interaction even at short distance');
 const expire=make(),ex=expire.snapshot();ex.pawns[0].mood.memories=[{kind:'illness',remaining:.1}];
 check(expire.restore(ex),'expiring memory fixture');step(expire,.2);check(!mood(expire).memories.some(m=>m.kind==='illness'),'expired memory removed without refresh');

 const withdrawing=make(),ws=withdrawing.snapshot();badNeeds(ws);ws.pawns[0].mood.low=29.99;ws.pawns[0].rest=60;ws.social.randomState=700;stock(ws,'food',0);stock(ws,'water',0);
 check(withdrawing.restore(ws),'withdrawal fixture');step(withdrawing,1/60);
 check(mood(withdrawing).type==='withdraw','deterministic selection reaches withdrawal type');
 check(until(withdrawing,()=>withdrawing.pawns[0].job?.type==='rest',5),'withdrawal actively seeks rest even with noncritical rest need');
 check(until(withdrawing,()=>mood(withdrawing).memories.some(m=>m.kind==='groundRest'),20),'withdrawal completes rest while ordinary work remains unavailable');
 const need=withdrawing.snapshot();stock(need,'food',3);stock(need,'water',3);check(withdrawing.restore(need),'resupply during withdrawal');
 check(until(withdrawing,()=>mood(withdrawing).memories.some(m=>m.kind==='drink'),12),'life-maintenance drinking remains allowed during episode');

 function groundWood(s,n,x,y){const id='stack-'+s.inventory.nextStackId++;s.inventory.stacks.push({id,kind:'wood',amount:n,place:'ground',owner:null,x,y});s.inventory.created.wood+=n;return id;}
 const reserved=make(),rz=reserved.snapshot();const woodId=groundWood(rz,3,4.5,3.5);rz.pawns[1].priorities.haul=1;
 check(reserved.restore(rz)&&until(reserved,()=>reserved.pawns[1].job?.type==='haulPickup'),'other resident reserves nearby wood');
 const rp=reserved.snapshot();badNeeds(rp);rp.pawns[0].mood.low=29.99;rp.social.randomState=1200;
 check(reserved.restore(rp),'reserved wood damage fixture');step(reserved,1/60);
 check(mood(reserved).type==='damage'&&reserved.moodState().damagedWood===0&&reserved.inventoryView().stacks.find(s=>s.id===woodId)?.amount===3,'damage skips another resident reserved stack entirely');
 const carry=make(),cs=carry.snapshot();const cargoId=groundWood(cs,3,6.5,3.5);cs.pawns[0].priorities.haul=1;
 check(carry.restore(cs)&&until(carry,()=>carry.pawns[0].job?.type==='deliver'&&carry.pawns[0].cargo?.stackId===cargoId,25),'physical cargo before interruption');
 const ct=carry.snapshot();badNeeds(ct);ct.pawns[0].mood.low=29.99;ct.social.randomState=0;
 check(carry.restore(ct),'active cargo low mood fixture');step(carry,1/60);
 check(mood(carry).type==='stop'&&!carry.pawns[0].cargo&&!carry.inventoryView().destinationReservations.some(r=>r.pawnId==='settler-1')&&carry.groundStacks().some(s=>s.id===cargoId&&s.amount===3)&&carry.pawns[0].priorities.haul===1,'breakdown interrupts transport, drops exact cargo and preserves priority');
 const bc=copy(carry);check(JSON.stringify(bc.snapshot())===JSON.stringify(carry.snapshot()),'interrupted cargo episode saves exactly');
 const badJob=carry.snapshot();badJob.pawns[0].job=ct.pawns[0].job;check(!carry.restore(badJob),'reject ordinary job during episode');

 // Two simulated days of actual deprivation, interaction and recovery.
 // Supply wood at start through the fixture ledger; food/water resupply is
 // deterministic test data only, never a runtime gameplay command.
 const run=make(),initial=run.snapshot();stock(initial,'food',0);stock(initial,'water',0);stock(initial,'wood',20);
 for(let i=0;i<3;i++){badNeeds(initial,i);initial.pawns[i].mood.memories=[{kind:'illness',remaining:60}];initial.pawns[i].mood.low=25;initial.pawns[i].priorities.haul=1;}
 initial.social.randomState=1200;check(run.restore(initial),'two-day mood stress fixture');
 let replay=copy(run),audits=0,reloads=0,active=0,low=0,seen=new Set(),recovered=false;
 function resupply(g){const s=g.snapshot(); // actual rest/drinking/eating still required
   for(const [kind,n] of [['food',200],['water',200]]){s.inventory.created[kind]+=n;s.stock[kind]+=n;s.inventory.stacks.push({id:'stack-'+s.inventory.nextStackId++,kind,amount:n,place:'stock',owner:'camp',x:null,y:null});}
   if(!g.restore(s))throw Error('test resupply restore');
 }
 for(let t=0;t<144000;t++){
   if(t===18000){resupply(run);resupply(replay);}
   run.update(1/60);replay.update(1/60);
   if((t+1)%120===0){
     const state=run.state(),v=run.moodState(),inv=state.inventory;
     if(v.relations.length!==3||v.relations.some(r=>r.value<-100||r.value>100)||v.people.some(p=>p.score<0||p.score>100||p.low<0||p.low>=30||p.remaining<0||p.remaining>30||p.cooldown<0||p.cooldown>120||p.memories.some(m=>m.remaining<=0||m.remaining>60))||inv.consumed.wood!==v.damagedWood||inv.summary.some(row=>row.total+row.consumed!==inv.created[row.kind]))throw Error('mood invariant at '+t);
     for(const p of v.people){if(p.type){seen.add(p.type);active++;const q=state.pawns.find(q=>q.id===p.id);if(q.job&&!['eat','drink','rest','settle'].includes(q.job.type))throw Error('nonlife job during episode');}if(p.score<25)low++;}
     if(t>18000&&v.people.every(p=>p.score>55&&!p.type))recovered=true;audits++;
   }
   if((t+1)%6000===0){if(JSON.stringify(run.snapshot())!==JSON.stringify(replay.snapshot()))throw Error('mood replay at '+t);const next=make();if(!next.restore(replay.snapshot()))throw Error('mood reload at '+t);replay=next;reloads++;}
 }
 check(audits===1200&&reloads===24&&active>0&&low>0&&recovered&&JSON.stringify(run.snapshot())===JSON.stringify(replay.snapshot()),'two-day mood replay: '+audits+' audits / '+reloads+' reloads / '+active+' active observations / '+run.moodState().people.reduce((n,p)=>n+p.episodes,0)+' episodes / '+run.moodState().damagedWood+' wood damaged');
 log(count+' mood checks passed');return count;
}
const fs=require('node:fs'),path=require('node:path');
runMoodTests(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'));
