// SYS-403: actual research, civilization points, technology gates and save.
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
 const researchXP=g=>g.personState()[0].skills.find(s=>s.id==='research').xp;
 function builtFixture(g){const s=g.snapshot();let cost=0;for(const p of s.plots.filter(p=>['mill','oven'].includes(p.kind))){p.status='built';p.progress=p.kind==='mill'?12:16;cost+=p.kind==='mill'?6:8;}s.inventory.created.wood+=cost;s.inventory.consumed.wood+=cost;return g.restore(s);}
 const g=make(),initial=g.snapshot();
 check(g.developmentState().categories.every(c=>c.balance===0)&&!g.developmentState().unlocked.length,'unmodified game starts with no technology points or unlocks');
 check(g.placeBuild('bed',10,10).reason==='TECH_REQUIRED'&&g.editFarm(true,10,10).reason==='TECH_REQUIRED'&&g.queueProduction('oven-1','bake').reason==='TECH_REQUIRED'&&!g.unlockTechnology('furniture'),'locked commands and insufficient points reject');
 check(JSON.stringify(g.snapshot())===JSON.stringify(initial),'rejected tech commands make no plans, batches, costs or fields');
 check(g.planBuild('bed-1')&&g.cancelBuild('bed-1'),'starting fixed bed remains available');
 check(builtFixture(g),'physical paid-for stations fixture');
 check(g.setResearch('build')&&!g.setResearch('fake'),'valid category only');
 step(g,3);check(points(g,'build')===0&&researchXP(g)===0,'research selection with no workers earns nothing');
 check(g.setWorkPriority('settler-1','research',1),'research job is independent work setting');
 check(until(g,()=>g.pawns[0].job?.type==='research'&&g.pawns[0].job.phase==='moving'),'real research reserves mill and walks');
 check(points(g,'build')===0&&researchXP(g)===0,'walking grants no points or research XP');
 check(until(g,()=>g.pawns[0].job?.type==='research'&&g.pawns[0].job.phase==='working'),'research arrives at real stop');
 step(g,1);check(points(g,'build')>0&&Math.abs(points(g,'build')-.4*researchXP(g))<1e-8&&points(g,'farm')===0&&points(g,'production')===0,'research progress grants selected category and separate skill XP once');
 const saved=g.snapshot(),copy=make();check(copy.restore(saved)&&JSON.stringify(copy.snapshot())===JSON.stringify(saved),'in-flight research job and shared points restore');
 step(g,5);step(copy,5);check(JSON.stringify(copy.snapshot())===JSON.stringify(g.snapshot()),'research replay deterministic');
 const p=points(g,'build');check(g.setResearch(null)&&!g.pawns[0].job&&g.state().reservations.length===0,'stop research releases equipment');step(g,2);check(points(g,'build')===p,'stop cannot mint points');
 g.setResearch('build');check(until(g,()=>points(g,'build')>=8,90),'real research earns sufficient building points');
 const rate=g.personState()[0].skills.find(s=>s.id==='build').rate,pre=points(g,'build'),skill=JSON.stringify(g.personState());
 check(g.unlockTechnology('furniture')&&Math.abs(points(g,'build')-(pre-8))<1e-8&&g.developmentState().spent.build===8,'spend building points exactly once');
 check(!g.unlockTechnology('furniture')&&!g.unlockTechnology('unknown')&&!g.unlockTechnology('baking'),'duplicate/unknown/cross-category unlock rejected');
 check(g.personState()[0].skills.find(s=>s.id==='build').rate===rate&&JSON.stringify(g.personState())===skill,'technology unlock never increases speed or personal XP');
 check(g.placeBuild('bed',10,10).accepted,'new bed construction unlocked');
 check(g.setResearch('farm')&&until(g,()=>points(g,'farm')>=8,120)&&g.unlockTechnology('wheat_cultivation')&&g.editFarm(true,11,10).accepted,'farm research unlocks actual wheat designation');
 check(g.setResearch('production')&&until(g,()=>points(g,'production')>=8,120)&&g.unlockTechnology('baking')&&g.queueProduction('oven-1','bake').accepted,'production research unlocks actual baking order');
 check(g.developmentState().unlocked.join(',')==='furniture,wheat_cultivation,baking','three technologies canonical order');
 const snapshot=g.snapshot(),round=make();check(round.restore(snapshot)&&JSON.stringify(round.snapshot())===JSON.stringify(snapshot),'all unlocked content, ledger and job restore');
 const stable=JSON.stringify(round.snapshot());
 for(const edit of [s=>s.development.spent.build++,s=>s.development.workEarned.farm=-1,s=>s.development.researchEarned.production=0,s=>s.development.unlocked.reverse(),s=>s.development.unlocked.pop(),s=>s.development.researchCategory='unknown']){
  const s=round.snapshot();edit(s);check(!round.restore(s)&&JSON.stringify(round.snapshot())===stable,'invalid development save rejected atomically');
 }
 const sub=make(false);check(!sub.setResearch('build')&&!sub.restore(saved),'sub-settlement cannot start or restore research');
 const busy=make();check(builtFixture(busy),'research-production contention fixture');const bs=busy.snapshot();
 bs.inventory.created.grain=2;bs.stock.grain=2;bs.inventory.stacks.push({id:'stack-'+bs.inventory.nextStackId++,kind:'grain',amount:2,place:'stock',owner:'camp',x:null,y:null});
 check(busy.restore(bs)&&busy.queueProduction('mill-1','mill').accepted,'milling order on same station');
 busy.setResearch('production');busy.setWorkPriority('settler-1','research',1);
 check(until(busy,()=>busy.pawns[0].job?.type==='research'&&busy.pawns[0].job.phase==='working'),'research claims shared workstation');
 busy.setWorkPriority('settler-2','production',1);step(busy,2);
 check(!busy.pawns[1].job&&busy.productionState().completed.mill===0,'milling cannot claim occupied research station');
 busy.setResearch(null);check(until(busy,()=>busy.productionState().completed.mill===1,90),'milling resumes after research releases station');
 check(Math.abs(busy.developmentState().workEarned.production-2.4)<1e-7,'real milling contributes 6 work × .4 points');
 busy.setResearch('production');check(until(busy,()=>busy.pawns[0].job?.type==='research'),'research can claim released mill');
 check(busy.requestDemolish('mill-1')&&!busy.pawns[0].job&&busy.state().reservations.length===0,'demolition releases research reservation immediately');
 // Point generation is independent of cap and technology ownership.
 const builder=make(),bf=builder.snapshot(),wall=bf.plots.find(p=>p.id==='wall-1');wall.status='planned';wall.materials=4;
 bf.inventory.created.wood+=4;bf.inventory.stacks.push({id:'stack-'+bf.inventory.nextStackId++,kind:'wood',amount:4,place:'plot',owner:'wall-1',x:null,y:null});
 bf.pawns[0].person.skills.build={level:10,xp:0};bf.pawns[0].priorities.build=1;
 check(builder.restore(bf)&&until(builder,()=>builder.plots.find(p=>p.id==='wall-1').status==='built',60),'level-cap resident completes real wall');
 check(Math.abs(points(builder,'build')-4)<1e-7&&builder.personState()[0].skills.find(s=>s.id==='build').xp===0,'level cap does not stop civilization points; no double factor');
 const high=make(),lo=make();check(builtFixture(high)&&builtFixture(lo),'matched research speed fixtures');
 for(const [c,lv] of [[high,10],[lo,1]]){const s=c.snapshot();s.pawns[0].person.skills.build={level:lv,xp:0};s.pawns[0].person.skills.research={level:lv,xp:0};check(c.restore(s),'matched initial skill level');c.setResearch('build');c.setWorkPriority('settler-1','research',1);check(until(c,()=>c.pawns[0].job?.type==='research'&&c.pawns[0].job.phase==='working'),'matched station reach');step(c,2);}
 check(points(high,'build')>points(lo,'build'),'higher relevant skills earn faster through actual progress');
 const cpu=make();check(builtFixture(cpu)&&cpu.welcomeMigrant().accepted&&cpu.setResearch('farm'),'autonomous newcomer can contribute to selected research');
 cpu.setWorkEnabled(false);check(until(cpu,()=>cpu.pawns[3].job?.type==='research',40),'CPU research proceeds with direct work globally off');
 check(until(cpu,()=>points(cpu,'farm')>0,20),'newcomer contributes to same civilization ledger');
 const st=cpu.snapshot();check(make().restore(st),'autonomous research save with global off is valid');

 // Two game days with actual research, then unlocked farms and processing.
 const x=make();check(builtFixture(x),'two-day research and production fixture');
 const seed=x.snapshot();for(const [kind,n] of [['food',500],['water',500],['wood',80]]){seed.inventory.created[kind]+=n;seed.stock[kind]+=n;seed.inventory.stacks.push({id:'stack-'+seed.inventory.nextStackId++,kind,amount:n,place:'stock',owner:'camp',x:null,y:null});}
 check(x.restore(seed),'finite physical supplies for long-run research');
 x.setWorkPriority('settler-1','research',1);x.setWorkPriority('settler-2','farm',1);x.setWorkPriority('settler-3','production',1);
 x.setResearch('farm');
 const y=make();check(y.restore(x.snapshot()),'research replay starts from identical snapshot');
 let audits=0,reloads=0,active=0,unlocks=0;
 const command=(g,t)=>{
   const s=g.developmentState();
   if(s.researchCategory==='farm'&&s.technologies.find(q=>q.id==='wheat_cultivation').affordable){if(!g.unlockTechnology('wheat_cultivation')||!g.editFarm(true,10,9,11,10).accepted)throw Error('farm unlock failed');g.setResearch('production');return 1;}
   if(s.researchCategory==='production'&&s.technologies.find(q=>q.id==='baking').affordable){if(!g.unlockTechnology('baking'))throw Error('baking unlock failed');g.setResearch('build');return 1;}
   if(s.researchCategory==='build'&&s.technologies.find(q=>q.id==='furniture').affordable){if(!g.unlockTechnology('furniture'))throw Error('furniture unlock failed');g.setResearch(null);return 1;}
   if(t>12000&&t%7200===0&&s.unlocked.includes('baking')){g.queueProduction('mill-1','mill');g.queueProduction('oven-1','bake');}
   if(t===72000)g.setResearch('farm');if(t===108000)g.setResearch(null);
   return 0;
 };
 let previous=x.developmentState();
 for(let t=0;t<144000;t++){
   unlocks+=command(x,t);command(y,t);x.update(1/60);y.update(1/60);
   if((t+1)%120===0){
     const s=x.state(),v=x.developmentState();
     for(const c of v.categories){if(c.balance<0||Math.abs(c.earned-c.spent-c.balance)>1e-7||v.workEarned[c.id]+1e-8<previous.workEarned[c.id]||v.researchEarned[c.id]+1e-8<previous.researchEarned[c.id])throw Error('point ledger at '+t);}
     if(new Set(s.reservations.map(q=>q.siteId)).size!==s.reservations.length||s.inventory.summary.some(q=>q.total+q.consumed!==s.inventory.created[q.kind]))throw Error('shared workstation / stock at '+t);
     if(v.workers.length)active++;
     previous=v;audits++;
   }
   if((t+1)%6000===0){if(JSON.stringify(x.snapshot())!==JSON.stringify(y.snapshot()))throw Error('development replay '+t);if(!y.restore(y.snapshot()))throw Error('development restore '+t);reloads++;}
 }
 const end=x.developmentState();
 check(audits===1200&&reloads===24&&unlocks===3&&active>0&&end.unlocked.length===3&&end.workEarned.farm>0&&end.workEarned.production>0&&JSON.stringify(x.snapshot())===JSON.stringify(y.snapshot()),'two-day research replay: '+audits+' audits / '+reloads+' reloads / '+unlocks+' unlocks / '+active+' active research observations / '+x.productionState().completed.mill+' mill / '+x.productionState().completed.bake+' bake');
 log(count+' development checks passed');return count;
}
const fs=require('node:fs'),path=require('node:path');
runDevelopmentTests(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'));
