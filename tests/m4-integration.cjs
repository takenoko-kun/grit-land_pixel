// SYS-404: all M4 systems together, starting from unlearned technologies.
// node tests/m4-integration.cjs [--year] (no external dependencies)
'use strict';
function runM4Integration(html,log=console.log,year=false){
 const source=html.split('<script>')[1].split('</script>')[0];
 const core=new Function(source.slice(source.indexOf('function createColony('),source.indexOf('// Settlement placement'))+'\nreturn createColony;')();
 const valid=(x,y)=>x>=0&&x<20&&y>=0&&y<20,route=(x,y,tx,ty)=>[{x:Math.floor(tx),y:Math.floor(ty)}];
 const layout={camp:{x:3.5,y:3.5},starts:[{x:4.5,y:3.5},{x:4.5,y:4.5},{x:3.5,y:4.5}],sites:[],plots:[{id:'mill-1',kind:'mill',x:7.5,y:4.5},{id:'oven-1',kind:'oven',x:7.5,y:6.5},{id:'bed-1',kind:'bed',x:9.5,y:4.5}]};
 const make=(annual=false)=>core(annual?{...layout,plots:[]}:layout,route,valid,()=>{},{inBounds:valid,personSeed:1234});
 const dt=1/60,day=72000,id='settler-4';let count=0;
 const check=(ok,label)=>{if(!ok)throw Error('FAIL: '+label);count++;log('PASS: '+label);};
 const assert=(ok,label,t)=>{if(!ok)throw Error(label+' at tick '+t);};
 const snapshot=g=>JSON.stringify(g.snapshot());
 const mint=(s,kind,n)=>{s.inventory.created[kind]+=n;s.stock[kind]+=n;s.inventory.stacks.push({id:'stack-'+s.inventory.nextStackId++,kind,amount:n,place:'stock',owner:'camp',x:null,y:null});};
 const resupply=(g,items)=>{const s=g.snapshot();for(const [k,n] of Object.entries(items))mint(s,k,n);if(!g.restore(s))throw Error('fixture supply restore');};
 const membership=g=>g.accessionState().people.find(p=>p.id===id);
 function audit(g,t,previous=null){
   const s=g.state(),d=s.developmentView,inv=s.inventory,ids=new Set(s.pawns.map(p=>p.id)),stops=[...s.stopOccupancy,...s.stopReservations];
   assert(s.accession.tick===t&&s.accessionView.tick===t,'simulation calendar',t);
   assert(ids.size===4&&s.social.relations.length===6&&new Set(s.social.relations.map(r=>r.a+'|'+r.b)).size===6,'unique roster / relationship pairs',t);
   assert(new Set(stops.map(p=>Math.floor(p.x)+','+Math.floor(p.y))).size===stops.length&&stops.every(p=>ids.has(p.pawnId)),'exclusive stops',t);
   assert(new Set(s.reservations.map(r=>r.siteId)).size===s.reservations.length&&s.reservations.every(r=>s.pawns.some(p=>p.id===r.pawnId&&p.job?.siteId===r.siteId)),'site claims',t);
   for(const v of inv.summary)assert(v.total===v.stock+v.ground+v.cargo+v.plot+v.order&&v.total+v.consumed===inv.created[v.kind],'physical ledger '+v.kind,t);
   assert(inv.consumed.wood===s.plots.reduce((n,p)=>n+(p.status==='built'?p.cost:0),0)+s.production.completed.bake+s.social.damagedWood+s.medical.prostheses*4,'wood usage accounts for construction, fuel and damage',t);
   for(const c of d.categories){assert(c.balance>=0&&Math.abs(c.earned-c.spent-c.balance)<1e-7,'point ledger '+c.id,t);if(previous)assert(d.workEarned[c.id]+1e-8>=previous.workEarned[c.id]&&d.researchEarned[c.id]+1e-8>=previous.researchEarned[c.id],'monotonic point accrual',t);}
   for(const p of s.pawns){
     assert(p.mood.score>=0&&p.mood.score<=100&&p.mood.memories.every(m=>m.remaining>0&&m.remaining<=60),'mood bounds',t);
     assert(Object.values(p.person.skills).every(k=>k.level>=1&&k.level<=10&&k.xp>=0&&k.xp<60&&(k.level!==10||k.xp===0)),'skill bounds',t);
     if(p.mood.type)assert(!p.job||['eat','drink','rest','settle'].includes(p.job.type),'breakdown work lock',t);
     if(p.job?.type==='research')assert(d.researchCategory===p.job.researchCategory&&d.stations.some(q=>q.id===p.job.siteId&&q.reservedBy===p.id)&&!p.cargo,'research ownership',t);
   }
   return d;
 }
 if(year){
   // Real 40-day tick count: no jumps, debug unlock or synthetic clock updates.
   // The fixture supplies finite provisions; it is not a sustainability test.
   let g=make(true);g.pawns.forEach(p=>{g.setPriority(p.id,'off');g.setCleanEnabled(p.id,false);});
   resupply(g,{food:3200,water:3400});
   check(g.welcomeMigrant().accepted&&membership(g).unlockTick===40*day,'year fixture starts at actual accession tick zero');
   g.setWorkEnabled(false);
   let audits=0,reloads=0;
   for(let t=1;t<=40*day;t++){
     g.update(dt);
     if(t<40*day&&t%day===0){assert(membership(g).autonomous&&membership(g).remainingTicks===40*day-t,'locked before actual deadline',t);}
     if(t%day===0){audit(g,t);audits++;}
     if(t% (5*day)===0){const raw=snapshot(g),next=make(true);assert(next.restore(JSON.parse(raw))&&snapshot(next)===raw,'annual exact restore',t);g=next;reloads++;}
     if(t===40*day-1)assert(membership(g).autonomous&&membership(g).remainingTicks===1,'last locked tick',t);
   }
   check(!membership(g).autonomous&&!membership(g).demoUnlocked&&membership(g).remainingTicks===0,'natural 40-day deadline unlocks without test shortcut');
   check(g.setWorkPriority(id,'farm',1)&&g.accessionState().tick===2880000,'newcomer can set work after natural unlock');
   check(audits===40&&reloads===8,'40 annual daily audits and eight exact save restores');
   log('YEAR_METRICS '+JSON.stringify({ticks:g.accessionState().tick,audits,reloads,remainingDays:membership(g).remainingDays,food:g.stock.food,water:g.stock.water,episodes:g.moodState().people.reduce((n,p)=>n+p.episodes,0)}));return count;
 }
 function setup(){
   const g=make();g.pawns.forEach(p=>{g.setPriority(p.id,'off');g.setCleanEnabled(p.id,false);});
   resupply(g,{food:450,water:520,wood:150});
   for(const p of g.pawns){g.setWorkPriority(p.id,'build',1);g.setWorkPriority(p.id,'haul',2);}
   for(const p of g.plots)if(!g.planBuild(p.id))throw Error('initial plan');
   g.setWorkPriority('settler-1','research',1);g.setWorkPriority('settler-2','farm',1);g.setWorkPriority('settler-3','production',1);
   g.setResearch('farm');return g;
 }
 let a=setup(),b=make();check(b.restore(a.snapshot()),'locked initial game with actual construction orders restores');
 const ticks=4*day;let audits=0,reloads=0,unlocks=0,invited=0,denied=0,workObservations=0,researchObservations=0,productionObservations=0,cleanObservations=0,episodes=0,previous=null;
 const seen=new Set(),flags={farm:false,bed:false,queued:false};
 function command(g,t){
   let u=0,j=0,blocked=0;
   if(t===600){if(!g.welcomeMigrant().accepted)throw Error('migration');j=1;}
   if(t%120===0){
     const v=g.developmentState();
     for(const tech of v.technologies)if(tech.affordable){if(!g.unlockTechnology(tech.id))throw Error('unlock');u++;}
     if(t<24000&&v.researchCategory==='farm'&&g.hasTechnology('wheat_cultivation')){
       if(!g.farmState().tiles.length&&!g.editFarm(true,10,9,11,10).accepted)throw Error('farm gate');g.setResearch('production');
     }else if(t<24000&&v.researchCategory==='production'&&g.hasTechnology('baking'))g.setResearch('build');
     else if(t<24000&&v.researchCategory==='build'&&g.hasTechnology('furniture'))g.setResearch(null);
     if(g.hasTechnology('furniture')&&!g.plots.some(p=>p.id.startsWith('plot-')&&p.kind==='bed'))g.placeBuild('bed',11,4);
   }
   if(t>15000&&t%5400===0&&g.hasTechnology('baking')){
     g.queueProduction('mill-1','mill');g.queueProduction('oven-1','bake');
   }
   if(t===12000){g.setCleanArea('home-a',3,3,5,5);g.setCleanEnabled('settler-3',true);g.emitDirt('vomit',5,5,1);}
   if(t===24000){g.setResearch('build');g.setWorkEnabled(false);}
   if(t===30000){g.setWorkEnabled(true);g.setResearch(null);}
   if(t===36000){g.setFarmTemperature(43);}
   if(t===42000){g.setFarmTemperature(20);}
   if(t===day*2){resupply(g,{food:160,water:180});g.setResearch('farm');}
   if(t===day*2+6000)g.setResearch(null);
   if(t>600&&t%12000===0){const p=membership(g);const raw=snapshot(g);const r=g.moveResidents(id,8,8)[0];if(r.accepted||!['AUTONOMOUS','BREAKDOWN'].includes(r.reason)||g.setWorkPriority(id,'research',1)||snapshot(g)!==raw)throw Error('direct command side effect');blocked++;}
   return {u,j,blocked};
 }
 for(let t=0;t<ticks;t++){
   const ca=command(a,t),cb=command(b,t);assert(JSON.stringify(ca)===JSON.stringify(cb),'same commands',t);unlocks+=ca.u;invited+=ca.j;denied+=ca.blocked;
   const rain=t%18000>=15000;a.update(dt,rain);b.update(dt,rain);
   if((t+1)%120===0&&t>=600){
     previous=audit(a,t+1,previous);audits++;
     const s=a.state(),p=s.pawns.find(p=>p.id===id);if(p.job&&['gather','haulPickup','deliver','construct','buildFetch','buildDeliver','demolish','sow','harvest','produce','productionFetch','productionDeliver','research','clean'].includes(p.job.type))workObservations++;
     if(s.pawns.some(p=>p.job?.type==='research'&&p.job.phase==='working'))researchObservations++;
     if(s.pawns.some(p=>p.job?.type==='produce'&&p.job.phase==='working'))productionObservations++;
     if(s.pawns.some(p=>p.job?.type==='clean'))cleanObservations++;
     for(const p of s.pawns)if(p.mood.type)seen.add(p.mood.type);
   }
   if((t+1)%6000===0){const raw=snapshot(a);assert(snapshot(b)===raw,'uninterrupted/replay diverged',t+1);const next=make();assert(next.restore(JSON.parse(raw))&&snapshot(next)===raw,'fresh-instance exact restore',t+1);b=next;reloads++;}
 }
 const s=a.state(),d=a.developmentState();episodes=s.pawns.reduce((n,p)=>n+p.mood.episodes,0);
 check(invited===1&&unlocks===3&&d.unlocked.length===3,'all three technologies acquired through actual work/research after joining');
 check(s.plots.some(p=>p.kind==='bed'&&p.id.startsWith('plot-')&&p.status==='built'),'furniture unlocked and built');
 check(s.production.completed.mill>0&&s.production.completed.bake>0&&s.farming.tiles.length===4,'actual farm-to-bread chain');
 check(researchObservations>0&&productionObservations>0&&workObservations>0,'research, production and independent CPU work observed');
 check(s.cleaning.cleanedTiles>0&&cleanObservations>0,'cleaning runs alongside development');
 check(denied>0&&membership(a).autonomous&&membership(a).remainingDays===37,'newcomer remains locked throughout four days after delayed arrival');
 check(reloads===48&&snapshot(a)===snapshot(b),'four-day uninterrupted and repeated fresh restore match exactly');
 const raw=snapshot(a);
 const mutations=[
  s=>s.development.workEarned.build+=1000000000,
  s=>s.development.researchEarned.farm+=1000000000,
  s=>s.development.spent.build=0,
  s=>s.development.unlocked=['furniture','baking'],
  s=>s.development.researchEarned.farm=-1,
  s=>s.pawns[3].membership.unlockTick--,
  s=>s.social.relations.pop(),
  s=>delete s.production.foodborne[id],
  s=>s.pawns[3].person.skills.research.xp=60,
  s=>s.pawns[3].mood.type='attack',
  s=>s.inventory.created.wood++,
  s=>s.pawns[3].occupiedStop={...s.pawns[0].occupiedStop}
 ];
 for(const change of mutations){const bad=JSON.parse(raw);change(bad);check(!a.restore(bad)&&snapshot(a)===raw,'cross-system invalid save rejected atomically');}

 // Initial ledger cannot contain earned points before any resident has worked.
 const zero=make(),zeroRaw=snapshot(zero);
 for(const field of ['workEarned','researchEarned']){
   const bad=zero.snapshot();bad.development[field].build=100000;
   check(!zero.restore(bad)&&snapshot(zero)===zeroRaw,'impossible zero-time '+field+' rejected');
 }
 // Controlled low-mood fixture interrupts an actual research Job and a
 // real processing batch. Only the fixture accelerates the onset; the
 // normal update, break handling, life jobs, recovery and reclaims are real.
 const f=make();for(const p of f.pawns){f.setPriority(p.id,'off');f.setCleanEnabled(p.id,false);}
 resupply(f,{food:60,water:60,wood:20,grain:4});f.setWorkPriority('settler-1','build',1);
 check(f.planBuild('mill-1'),'interruption fixture builds real mill');
 function until(g,p,seconds=120){for(let i=0;i<seconds*60;i++){if(p())return true;g.update(dt);}return p();}
 check(until(f,()=>f.plots.find(p=>p.id==='mill-1').status==='built'),'interruption fixture workstation completed');
 f.setWorkPriority('settler-1','build',0);f.setWorkPriority('settler-1','research',1);f.setResearch('farm');
 check(until(f,()=>f.pawns[0].job?.type==='research'&&f.pawns[0].job.phase==='working'&&f.pawns[0].job.remaining<8),'research earns real partial progress before episode');
 const active=f.snapshot(),stable=snapshot(f);
 const forged=[
   s=>s.pawns[0].job.researchCategory='production',
   s=>s.development.researchCategory=null,
   s=>s.pawns[0].job.remaining=11,
   s=>s.development.researchEarned.farm=0
 ];
 for(const edit of forged){const s=f.snapshot();edit(s);check(!f.restore(s)&&snapshot(f)===stable,'active research mismatch rejected atomically');}
 function nearEpisode(g){const s=g.snapshot(),p=s.pawns[0];p.food=0;p.thirst=0;p.rest=10;p.conditions={starvation:100,dehydration:100,exhaustion:100};p.mood.score=10;p.mood.low=29.99;p.mood.type=null;p.mood.remaining=0;p.mood.cooldown=0;p.mood.memories=[{kind:'illness',remaining:60}];s.social.randomState=0;if(!g.restore(s))throw Error('low mood fixture');}
 nearEpisode(f);const pre=f.developmentState().researchEarned.farm,prior=JSON.stringify(f.pawns[0].priorities);
 f.update(dt);check(f.pawns[0].mood.type==='stop'&&f.developmentState().researchEarned.farm===pre&&!f.state().reservations.some(r=>r.siteId==='mill-1'),'research interruption keeps earned points and releases station');
 check(JSON.stringify(f.pawns[0].priorities)===prior&&!f.setWorkPriority('settler-1','research',0),'breakdown preserves priority and rejects edits');
 let restored=make();check(restored.restore(f.snapshot())&&snapshot(restored)===snapshot(f),'active breakdown after research saves exactly');
 check(until(f,()=>!f.pawns[0].mood.type&&f.developmentState().researchEarned.farm>pre,150),'recovery resumes research without free points');
 f.setResearch(null);f.setWorkPriority('settler-1','research',0);f.setWorkPriority('settler-1','production',1);
 const order=f.queueProduction('mill-1','mill');check(order.accepted&&until(f,()=>f.pawns[0].job?.type==='produce'&&f.productionState().batches[0].progress>1,180),'actual production batch starts after research recovery');
 nearEpisode(f);const beforeBatch=f.productionState().batches[0],beforePt=f.developmentState().workEarned.production,beforeInput=f.inventoryView().stacks.filter(s=>s.place==='order'&&s.owner===order.id);
 f.update(dt);const afterBatch=f.productionState().batches[0];
 check(f.pawns[0].mood.type==='stop'&&afterBatch.progress===beforeBatch.progress&&f.developmentState().workEarned.production===beforePt&&JSON.stringify(f.inventoryView().stacks.filter(s=>s.place==='order'&&s.owner===order.id))===JSON.stringify(beforeInput),'production interruption preserves batch progress, points and physical inputs');
 restored=make();check(restored.restore(f.snapshot())&&snapshot(restored)===snapshot(f),'interrupted production and mood restore together');
 check(until(f,()=>f.productionState().completed.mill===1,180)&&Math.abs(f.developmentState().workEarned.production-2.4)<1e-7&&f.inventoryView().consumed.grain===2,'recovered processing completes once with exact points and consumption');
 log('M4_METRICS '+JSON.stringify({ticks,audits,reloads,unlocks,invited,denied,workObservations,researchObservations,productionObservations,cleanObservations,episodes,breakdownTypes:[...seen],mill:s.production.completed.mill,bake:s.production.completed.bake,points:d.categories.map(c=>({id:c.id,balance:c.balance})),remainingDays:membership(a).remainingDays}));return count;
}
const fs=require('node:fs'),path=require('node:path');
runM4Integration(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),console.log,process.argv.includes('--year'));
