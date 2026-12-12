// SYS-015: hands-on skills, civilization points, technology gates and save.
'use strict';
function runDevelopmentTests(html,log=console.log){
 const source=html.split('<script>')[1].split('</script>')[0],core=new Function(source.slice(source.indexOf('function createColony('),source.indexOf('// Settlement placement'))+'\nreturn createColony;')();
 const layout={camp:{x:3.5,y:3.5},starts:[{x:4.5,y:3.5},{x:4.5,y:4.5},{x:3.5,y:4.5}],sites:[],plots:[{id:'mill-1',kind:'mill',x:7.5,y:4.5},{id:'oven-1',kind:'oven',x:7.5,y:6.5},{id:'wall-1',kind:'wall',x:9.5,y:6.5},{id:'bed-1',kind:'bed',x:9.5,y:4.5}]};
 const valid=(x,y)=>x>=0&&x<20&&y>=0&&y<20,route=(x,y,tx,ty)=>[{x:Math.floor(tx),y:Math.floor(ty)}];
 const make=(mainSettlement=true)=>{const g=core(layout,route,valid,()=>{},{inBounds:valid,mainSettlement});for(const p of g.pawns){g.setPriority(p.id,'off');g.setCleanEnabled(p.id,false);}return g;};
 let count=0;const check=(ok,label)=>{if(!ok)throw Error('FAIL: '+label);count++;log('PASS: '+label);};
 const step=(g,sec)=>{for(let i=0;i<Math.round(sec*60);i++)g.update(1/60);};
 const until=(g,p,sec=90)=>{for(let i=0;i<sec*60;i++){if(p())return true;g.update(1/60);}return p();};
 const points=(g,k)=>g.developmentState().categories.find(c=>c.id===k).balance;
 function builtFixture(g){const s=g.snapshot();let cost=0;for(const p of s.plots.filter(p=>['mill','oven'].includes(p.kind))){p.status='built';p.progress=p.kind==='mill'?12:16;cost+=p.kind==='mill'?6:8;}s.inventory.created.wood+=cost;s.inventory.consumed.wood+=cost;return g.restore(s);}
 const g=make(),initial=g.snapshot();
 check(g.developmentState().categories.every(c=>c.balance===0)&&!g.developmentState().unlocked.length,'unmodified game starts with no technology points or unlocks');
 check(g.placeBuild('bed',10,10).reason==='TECH_REQUIRED'&&g.editFarm(true,10,10).reason==='TECH_REQUIRED'&&g.queueProduction('oven-1','bake').reason==='TECH_REQUIRED'&&!g.unlockTechnology('furniture'),'locked commands and insufficient points reject');
 check(JSON.stringify(g.snapshot())===JSON.stringify(initial),'rejected tech commands make no plans, batches, costs or fields');
 check(g.planBuild('bed-1')&&g.cancelBuild('bed-1'),'starting fixed bed remains available');
 check(builtFixture(g),'physical paid-for stations fixture');
 check(!g.setResearch&&!g.setWorkPriority('settler-1','research',1)&&!g.workState().columns.some(c=>c.id==='research'),'research and manual start removed');
 step(g,20);check(g.developmentState().categories.every(c=>c.balance===0),'idle stations yield no points');
 check(g.editFarm(true,10,9,14,9,'herb').accepted&&g.farmState().tiles.every(t=>t.crop==='herb'),'herbs available from day one');
 check(!g.editFarm(true,11,10,11,10,'bogus').accepted,'invalid crop rejected');
 check(g.setWorkPriority('settler-1','farm',1)&&until(g,()=>g.pawns[0].job?.phase==='moving'),'worker walks to herb field');
 check(points(g,'farm')===0&&points(g,'medical')===0,'travel earns nothing');
 check(until(g,()=>points(g,'medical')>0),'sowing credits both tracks');
 const activeSave=g.snapshot(),replay=make();
 check(replay.restore(activeSave),'partial herb job restores');
 step(g,35);step(replay,35);
 check(JSON.stringify(g.snapshot())===JSON.stringify(replay.snapshot()),'sowing replay identical');
 check(Math.abs(points(g,'farm')-8)<1e-7&&Math.abs(points(g,'medical')-8)<1e-7&&g.developmentState().unlocked.length===0,'five sowings earn 8 per track, nothing auto-spent');
 check(!g.unlockTechnology('irrigation')&&g.unlockTechnology('wheat_cultivation')&&!g.unlockTechnology('wheat_cultivation'),'purchase gated and charged once');
 check(!g.editFarm(true,10,9).accepted&&g.editFarm(true,10,10).accepted,'cannot overwrite herb with wheat');
 check(g.unlockTechnology('herbal')&&until(g,()=>g.developmentState().herbs>0),'first harvest fills medicine stock');
 check(points(g,'production')===0&&points(g,'build')===0&&points(g,'gather')===0,'unrelated tracks unchanged');
 const fresh=make(),save=g.snapshot();check(fresh.restore(save)&&JSON.stringify(fresh.snapshot())===JSON.stringify(save),'herbs and acquired skills restore');
 for(const edit of [s=>s.development.herbs=-1,s=>s.development.herbs=999,s=>s.development.spent.medical=0,s=>s.development.unlocked.push('herbal'),s=>s.farming.tiles[0].crop='invalid',s=>s.development.researchCategory='build',s=>s.pawns[0].priorities.research=4]){
   const bad=g.snapshot();edit(bad);check(!g.restore(bad)&&JSON.stringify(g.snapshot())===JSON.stringify(save),'invalid save rejected atomically');
 }
 // Compare actual treatment with one herb and with an empty supply.
 const treat=(herbs,salve)=>{
   const sim=make(),s=sim.snapshot();s.accession.tick=3600;
   s.development.workEarned.medical=40;s.development.herbs=herbs;
   check(sim.restore(s)&&sim.unlockTechnology('herbal'),'load medical practice fixture');
   if(salve)check(sim.unlockTechnology('extract')&&sim.unlockTechnology('salve'),'follow first medical path');
   check(sim.injureResident('settler-1','leftArm',60)&&sim.setRecuperation('settler-1',true)&&sim.setWorkPriority('settler-2','doctor',1),'reserve patient for herb treatment');
   check(until(sim,()=>sim.medicalState().treated===1)&&sim.developmentState().herbs===0&&points(sim,'medical')>40-sim.developmentState().spent.medical,'completed care consumes at most one dose and grants practice');
   return sim.pawns[0].body.parts.leftArm.wound;
 };
 const base=treat(0,false);
 check(Math.abs(base-treat(1,false)-8)<1e-6&&Math.abs(base-treat(1,true)-16)<1e-6,'herbal and salve effects match descriptions');
 const a=make();step(a,300);
 const credit=a.snapshot();for(const k of Object.keys(credit.development.workEarned))credit.development.workEarned[k]=80;
 check(a.restore(credit)&&a.developmentState().technologies.length===30,'five tracks, six nodes per track');
 for(const tech of a.developmentState().technologies.slice().reverse())if(tech.requires)check(!a.unlockTechnology(tech.id),'prerequisite enforced for '+tech.id);
 for(const tech of a.developmentState().technologies)check(a.unlockTechnology(tech.id)&&!a.unlockTechnology(tech.id),'manual purchase '+tech.id);
 check(make().restore(a.snapshot()),'fully learned tree reloads');
 const early=a.snapshot();early.development.unlocked.shift();early.development.spent.build-=8;
 check(!a.restore(early),'missing prerequisite rejected even with matching paid cost');
 const old=make();check(builtFixture(old),'legacy stations fixture');step(old,20);
 const prior=old.snapshot(),farm={build:0,farm:0,production:0};
 prior.development={workEarned:{...farm,build:4},researchEarned:{...farm,build:6,farm:7},spent:{...farm,build:8},researchCategory:'farm',unlocked:['furniture']};
 for(const p of prior.pawns)p.priorities.research=4;
 const worker=prior.pawns[0],target={x:6.5,y:4.5};
 Object.assign(worker,target,{occupiedStop:target,job:{type:'research',siteId:'mill-1',anchor:{x:7.5,y:4.5},remaining:6,researchCategory:'farm',jobId:prior.inventory.nextJobId++,target,phase:'working'}});
 check(old.restore(prior)&&points(old,'build')===2&&points(old,'farm')===7&&old.hasTechnology('furniture'),'legacy earned and unspent points survive once');
 check(!old.pawns[0].job&&!old.state().reservations.length&&!old.pawns.some(p=>'research' in p.priorities)&&make().restore(old.snapshot()),'legacy priorities removed and converted snapshot reusable');
 // Point generation is independent of cap and technology ownership.
 const builder=make(),bf=builder.snapshot(),wall=bf.plots.find(p=>p.id==='wall-1');wall.status='planned';wall.materials=4;
 bf.inventory.created.wood+=4;bf.inventory.stacks.push({id:'stack-'+bf.inventory.nextStackId++,kind:'wood',amount:4,place:'plot',owner:'wall-1',x:null,y:null});
 bf.pawns[0].person.skills.build={level:10,xp:0};bf.pawns[0].priorities.build=1;
 check(builder.restore(bf)&&until(builder,()=>builder.plots.find(p=>p.id==='wall-1').status==='built',60),'level-cap resident completes real wall');
 check(Math.abs(points(builder,'build')-4)<1e-7&&builder.personState()[0].skills.find(s=>s.id==='build').xp===0,'level cap does not stop civilization points; no double factor');
 const cpu=make();check(cpu.editFarm(true,10,10,10,10,'herb').accepted&&cpu.welcomeMigrant().accepted,'autonomous newcomer can cultivate herbs');
 cpu.setWorkEnabled(false);check(until(cpu,()=>cpu.pawns[3].job?.type==='sow',40),'CPU sows with normal work disabled');
 check(until(cpu,()=>points(cpu,'farm')>0,20),'newcomer contributes to same civilization ledger');
 check(make().restore(cpu.snapshot()),'autonomous sowing save with global off is valid');
 // Two game days with actual sowing, then unlocked farms and processing.
 const x=make();check(builtFixture(x),'two-day herbs and production fixture');
 const seed=x.snapshot();for(const [kind,n] of [['food',500],['water',500],['wood',80]]){seed.inventory.created[kind]+=n;seed.stock[kind]+=n;seed.inventory.stacks.push({id:'stack-'+seed.inventory.nextStackId++,kind,amount:n,place:'stock',owner:'camp',x:null,y:null});}
 check(x.restore(seed),'finite physical supplies for long-run cultivation');
 x.setWorkPriority('settler-1','haul',1);x.setWorkPriority('settler-2','farm',1);x.setWorkPriority('settler-3','production',1);
 x.editFarm(true,12,10,16,10,'herb');
 const y=make();check(y.restore(x.snapshot()),'practice replay starts from identical snapshot');
 let audits=0,reloads=0,active=0,unlocks=0;
 const command=(g,t)=>{
   const s=g.developmentState();
   if(s.technologies.find(q=>q.id==='wheat_cultivation').affordable){if(!g.unlockTechnology('wheat_cultivation')||!g.editFarm(true,10,9,11,10).accepted)throw Error('farm unlock failed');return 1;}
   if(s.technologies.find(q=>q.id==='baking').affordable){if(!g.unlockTechnology('baking'))throw Error('baking unlock failed');return 1;}
   if(s.technologies.find(q=>q.id==='herbal').affordable){if(!g.unlockTechnology('herbal'))throw Error('medical unlock failed');return 1;}
   if(t>12000&&t%7200===0){g.queueProduction('mill-1','mill');if(g.hasTechnology('baking'))g.queueProduction('oven-1','bake');}
   return 0;
 };
 let previous=x.developmentState();
 for(let t=0;t<144000;t++){
   unlocks+=command(x,t);command(y,t);x.update(1/60);y.update(1/60);
   if((t+1)%120===0){
     const s=x.state(),v=x.developmentState();
     for(const c of v.categories){if(c.balance<0||Math.abs(c.earned-c.spent-c.balance)>1e-7||v.workEarned[c.id]+1e-8<previous.workEarned[c.id])throw Error('point ledger at '+t);}
     if(new Set(s.reservations.map(q=>q.siteId)).size!==s.reservations.length||s.inventory.summary.some(q=>q.total+q.consumed!==s.inventory.created[q.kind]))throw Error('shared workstation / stock at '+t);
     if(s.pawns.some(p=>p.job?.type==="sow"))active++;
     previous=v;audits++;
   }
   if((t+1)%6000===0){if(JSON.stringify(x.snapshot())!==JSON.stringify(y.snapshot()))throw Error('development replay '+t);if(!y.restore(y.snapshot()))throw Error('development restore '+t);reloads++;}
 }
 const end=x.developmentState();
 check(audits===1200&&reloads===24&&unlocks===3&&active>0&&end.unlocked.length===3&&end.workEarned.farm>0&&end.workEarned.production>0&&JSON.stringify(x.snapshot())===JSON.stringify(y.snapshot()),'two-day practice replay: '+audits+' audits / '+reloads+' reloads / '+unlocks+' unlocks / '+active+' active sowing observations / '+x.productionState().completed.mill+' mill / '+x.productionState().completed.bake+' bake');
 log(count+' development checks passed');return count;
}
const fs=require('node:fs'),path=require('node:path');
runDevelopmentTests(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'));
