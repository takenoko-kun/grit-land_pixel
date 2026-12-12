// SYS-400: seeded resident profiles, actual labour and XP, persistence.
'use strict';
function runPersonTests(html,log=console.log){
  // Fixture: earlier feature regressions assume their technologies are learned.
  // Seed only initial knowledge/paid points in the test source. The separate
  // development-smoke suite tests the unmodified, initially locked game.
  html=html.replace('const development=emptyDevelopment();',"const development=emptyDevelopment();for(const [id,t] of Object.entries(technologies).slice(0,3)){development.unlocked.push(id);development.workEarned[t.category]=t.cost;development.spent[t.category]=t.cost;}");
 const source=html.split('<script>')[1].split('</script>')[0],core=new Function(source.slice(source.indexOf('function createColony('),source.indexOf('// Settlement placement'))+'\nreturn createColony;')();
 const layout={camp:{x:3.5,y:3.5},starts:[{x:4.5,y:3.5},{x:4.5,y:4.5},{x:3.5,y:4.5}],sites:[],plots:[{id:'wall-1',kind:'wall',x:7.5,y:4.5},{id:'mill-1',kind:'mill',x:7.5,y:6.5}]};
 const valid=(x,y)=>x>=0&&x<20&&y>=0&&y<20,route=(x,y,tx,ty)=>[{x:Math.floor(tx),y:Math.floor(ty)}];
 const make=(seed=0x47a17,canBlock=()=>true)=>{const g=core(layout,route,valid,()=>{},{inBounds:valid,personSeed:seed,canBlock});for(const p of g.pawns){g.setPriority(p.id,'off');g.setCleanEnabled(p.id,false);}return g;};
 let count=0;const check=(ok,label)=>{if(!ok)throw Error('FAIL: '+label);count++;log('PASS: '+label);};
 const step=(g,seconds)=>{for(let i=0;i<Math.round(seconds*60);i++)g.update(1/60);};
 const until=(g,p,sec=90)=>{for(let i=0;i<sec*60;i++){if(p())return true;g.update(1/60);}return p();};
 const skill=(g,k,i=0)=>g.personState()[i].skills.find(s=>s.id===k);
 const g=make(),same=make(),other=make(12536);
 check(JSON.stringify(g.personState())===JSON.stringify(same.personState()),'same seed reproduces personalities and skills');
 check(new Set(g.personState().map(p=>p.background)).size===3&&new Set(g.personState().map(p=>p.trait)).size===3,'initial residents have diverse backgrounds and traits');
 check(JSON.stringify(g.personState())!==JSON.stringify(other.personState()),'different seed changes initial profiles');
 check(g.personState().every(p=>p.skills.every(s=>s.level>=1&&s.level<=6&&s.xp===0)&&p.skills.length===4),'initial skill range and four categories');
 const bg={carpenter:'build',farmer:'farm',artisan:'production',scholar:'research'};
 check(g.personState().every(p=>p.skills.find(s=>s.id===bg[p.background]).level>=3),'background gives corresponding +2 aptitude');
 const view=g.personState();view[0].skills[0].xp=59;check(skill(g,'build').xp===0,'presentation has no live profile references');
 const saved=g.snapshot();step(g,5);check(JSON.stringify(g.personState())===JSON.stringify(same.personState()),'idle time cannot gain XP');
 const makeBuild=(lv,trait='calm',xp=0,block=()=>true)=>{
   const c=make(0x47a17,block),s=c.snapshot(),p=s.pawns[0];p.person.trait=trait;p.person.skills.build={level:lv,xp};p.priorities.build=1;p.rest=100;
   const wall=s.plots[0];wall.status='planned';wall.materials=4;
   s.inventory.stacks.push({id:'stack-'+s.inventory.nextStackId++,kind:'wood',amount:4,place:'plot',owner:wall.id,x:null,y:null});s.inventory.created.wood+=4;
   if(!c.restore(s))throw Error('build fixture restore');if(!until(c,()=>c.pawns[0].job?.type==='construct'&&c.pawns[0].job.phase==='working'))throw Error('build fixture start');
   return c;
 };
 const novice=makeBuild(1),expert=makeBuild(9),hard=makeBuild(1,'hardworking');step(novice,1);step(expert,1);step(hard,1);
 check(Math.abs(novice.plots[0].progress-.825)<1e-8&&Math.abs(expert.plots[0].progress-1.425)<1e-8,'skill changes actual construction rate');
 check(Math.abs(hard.plots[0].progress-novice.plots[0].progress*1.08)<1e-8,'hardworking trait applies 8 percent to labour');
 check(Math.abs(skill(expert,'build').xp-expert.plots[0].progress)<1e-8&&skill(expert,'farm').xp===0,'experience equals actual progress once and stays in category');
 check(novice.pawns[0].priorities.build===1&&expert.pawns[0].priorities.build===1,'skill never overrides work priority');
 const level=makeBuild(4,'calm',59.8);step(level,1);check(skill(level,'build').level===5&&skill(level,'build').xp>0&&skill(level,'build').xp<1,'level-up carries XP remainder');
 const cap=makeBuild(9,'calm',59.8);step(cap,2);check(skill(cap,'build').level===10&&skill(cap,'build').xp===0,'max level clamps experience');
 const stalled=makeBuild(4,'calm',0,()=>false);
 check(until(stalled,()=>stalled.plots[0].progress===10),'construction reaches blocked completion');const xp=skill(stalled,'build').xp;step(stalled,4);
 check(skill(stalled,'build').xp===xp&&stalled.plots[0].status==='planned','blocked completion retries award no experience');
 const paused=makeBuild(3);step(paused,1);const before=paused.snapshot();paused.setWorkEnabled(false);step(paused,5);
 check(JSON.stringify(paused.snapshot().pawns[0].person)===JSON.stringify(before.pawns[0].person),'stopped work cannot gain XP');
 const restored=make(234);check(restored.restore(before)&&JSON.stringify(restored.snapshot())===JSON.stringify(before),'save stores profiles and XP without reroll on different seed');
 const baseline=JSON.stringify(restored.snapshot());for(const edit of [s=>s.pawns[0].person.skills.build.level=11,s=>s.pawns[0].person.skills.build.xp=60,s=>s.pawns[0].person.trait='invalid',s=>s.pawns[0].person.background='invalid',s=>delete s.pawns[0].person.skills.research,s=>s.pawns[0].person.skills.build={level:10,xp:1},s=>s.pawns[0].person.skills.clean={level:1,xp:0}]){
   const bad=restored.snapshot();edit(bad);check(!restored.restore(bad)&&JSON.stringify(restored.snapshot())===baseline,'malformed skill/person save rejected atomically');
 }
 const a=make();a.editFarm(true,8,8);a.setWorkPriority('settler-1','farm',1);
 check(until(a,()=>a.pawns[0].job?.type==='sow'&&a.pawns[0].job.phase==='moving'),'farmer travelling to field');
 const walkXp=skill(a,'farm').xp;check(walkXp===0,'walking grants no farm XP');
 check(until(a,()=>a.farmState().counts.growing===1),'sow completes');const sowXp=skill(a,'farm').xp;
 check(Math.abs(sowXp-4)<1e-7,'exact sow labour XP');
 step(a,30);check(skill(a,'farm').xp===sowXp,'natural crop growth does not grant XP');
 check(until(a,()=>a.inventoryView().created.grain===6,180),'harvest completes');check(Math.abs(skill(a,'farm').xp-9)<1e-6&&skill(a,'build').xp===0,'harvest grants five XP only to farming');
 a.setWorkPriority('settler-1','farm',0);a.setWorkPriority('settler-1','haul',1);check(until(a,()=>a.stock.grain===6,60),'grain hauling completes');check(Math.abs(skill(a,'farm').xp-9)<1e-6,'haul does not grant farm XP');
 const b=make(),s=b.snapshot();s.plots[1].status='built';s.plots[1].progress=12;s.inventory.created.wood=6;s.inventory.consumed.wood=6;s.inventory.created.grain=2;s.stock.grain=2;s.inventory.stacks.push({id:'stack-'+s.inventory.nextStackId++,kind:'grain',amount:2,place:'stock',owner:'camp',x:null,y:null});
 check(b.restore(s),'production fixture');b.queueProduction('mill-1','mill');b.setWorkPriority('settler-1','production',1);
 check(until(b,()=>b.pawns[0].job?.type==='productionDeliver'),'production transports physical ingredient');
 check(skill(b,'production').xp===0,'transporting ingredients grants no production XP');check(until(b,()=>b.productionState().completed.mill===1,90),'mill completes');
 check(Math.abs(skill(b,'production').xp-6)<1e-7&&skill(b,'research').xp===0,'actual production XP; no research or cleaning XP');

 const clean=make();clean.setCleanEnabled('settler-1',true);clean.emitDirt('dust',6,5,.5);
 const cleanBefore=JSON.stringify(clean.personState());
 check(clean.manualClean('settler-1',6,5).accepted&&until(clean,()=>clean.cleaningState().cleanedTiles===1),'cleaning remains available independently of skills');
 check(JSON.stringify(clean.personState())===cleanBefore,'cleaning grants no dedicated or other skill XP');
 // Long-running individual growth, with deterministic save/replay. No free
 // XP or material injection: only repeated farm jobs and ordinary health.
 const x=make();let y=make();let audits=0,reloads=0;
 const score=s=>s.level*60+s.xp,baselineLevels=x.personState();
 let prev=baselineLevels.map(p=>p.skills.map(score));
 function command(c,t){
   if(t===0){c.editFarm(true,8,7,10,8);c.setWorkPriority('settler-1','farm',1);c.setWorkPriority('settler-2','farm',1);c.setWorkPriority('settler-3','haul',1);}
   if(t===18000)c.setWorkEnabled(false);
   if(t===24000)c.setWorkEnabled(true);
   if(t===60000){c.setFarmTemperature(43);}
   if(t===66000)c.setFarmTemperature(20);
   if(t===96000)c.setWorkPriority('settler-2','farm',0);
   if(t===102000)c.setWorkPriority('settler-2','farm',1);
 }
 for(let t=0;t<144000;t++){
   command(x,t);command(y,t);x.update(1/60);y.update(1/60);
   if((t+1)%120===0){
     const people=x.personState(),n=people.map(p=>p.skills.map(score));
     for(let i=0;i<people.length;i++){
       const p=people[i];if(p.background!==baselineLevels[i].background||p.trait!==baselineLevels[i].trait)throw Error('identity reroll at '+t);
       for(let j=0;j<p.skills.length;j++){const s=p.skills[j];if(s.level<1||s.level>10||s.xp<0||s.xp>=60||s.level===10&&s.xp!==0||n[i][j]+1e-9<prev[i][j]||s.id!=='farm'&&n[i][j]!==score(baselineLevels[i].skills[j]))throw Error('skill invariant at '+t);}
     }
     prev=n;audits++;
   }
   if((t+1)%6000===0){if(JSON.stringify(x.snapshot())!==JSON.stringify(y.snapshot()))throw Error('profile replay at '+t);const next=make(1234);if(!next.restore(y.snapshot()))throw Error('profile reload at '+t);y=next;reloads++;}
 }
 const levels=x.personState().map(p=>p.skills.find(s=>s.id==='farm').level),initial=baselineLevels.map(p=>p.skills.find(s=>s.id==='farm').level);
 check(audits===1200&&reloads===24&&levels.some((lv,i)=>lv>initial[i])&&JSON.stringify(x.snapshot())===JSON.stringify(y.snapshot()),'two-day skill replay: '+audits+' audits / '+reloads+' reloads / levels '+initial.join(',')+' -> '+levels.join(','));
 log(count+' person checks passed');return count;
}
const fs=require('node:fs'),path=require('node:path');
runPersonTests(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'));
