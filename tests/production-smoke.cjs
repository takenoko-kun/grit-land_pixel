// SYS-303/304 production core regression (no DOM/third-party dependencies).
'use strict';
function runProductionTests(html,log=console.log){
  // Fixture: earlier feature regressions assume their technologies are learned.
  // Seed only initial knowledge/paid points in the test source. The separate
  // development-smoke suite tests the unmodified, initially locked game.
  html=html.replace('const development=emptyDevelopment();',"const development=emptyDevelopment();for(const [id,t] of Object.entries(technologies).slice(0,3)){development.unlocked.push(id);development.workEarned[t.category]=t.cost;development.spent[t.category]=t.cost;}");
  const source=html.split('<script>')[1].split('</script>')[0];
  const core=new Function(source.slice(source.indexOf('function createColony('),source.indexOf('// Settlement placement'))+'\nreturn createColony;')();
  const layout={camp:{x:3.5,y:3.5},starts:[{x:4.5,y:3.5},{x:4.5,y:4.5},{x:3.5,y:4.5}],sites:[],plots:[{id:'mill-1',kind:'mill',x:7.5,y:4.5},{id:'oven-1',kind:'oven',x:7.5,y:6.5}]};
  const valid=(x,y)=>x>=0&&x<20&&y>=0&&y<20,route=(x,y,tx,ty)=>[{x:Math.floor(tx),y:Math.floor(ty)}];
  const make=()=>{const g=core(layout,route,valid,()=>{},{inBounds:valid});for(const p of g.pawns){g.setPriority(p.id,'off');g.setCleanEnabled(p.id,false);}return g;};
  const check=(ok,label)=>{if(!ok)throw Error('FAIL: '+label);count++;log('PASS: '+label);};let count=0;
  function mint(s,kind,n){s.inventory.stacks.push({id:'stack-'+s.inventory.nextStackId++,kind,amount:n,place:'stock',owner:'camp',x:null,y:null});s.inventory.created[kind]+=n;s.stock[kind]+=n;}
  function seed(g){const s=g.snapshot();mint(s,'wood',30);mint(s,'grain',16);check(g.restore(s),'seed physical input ledger');return g;}
  function step(g,s){for(let i=0;i<Math.round(s*60);i++)g.update(1/60);}
  function until(g,p,s=90){for(let i=0;i<s*60;i++){if(p())return true;g.update(1/60);}return p();}
  const copy=g=>{const c=make();check(c.restore(g.snapshot()),'restore production snapshot');return c;};
  const ledger=g=>g.inventorySummary().every(r=>r.total===r.stock+r.ground+r.cargo+r.plot+r.order&&r.total+r.consumed===g.inventoryView().created[r.kind]);
  const g=seed(make());
  check(!g.queueProduction('mill-1','mill').accepted&&!g.queueProduction('oven-1','bake').accepted,'unbuilt stations cannot accept work');
  g.setWorkPriority('settler-1','build',1);g.setWorkPriority('settler-2','build',1);g.planBuild('mill-1');g.planBuild('oven-1');
  check(until(g,()=>g.plots.every(p=>p.status==='built'),100)&&ledger(g),'stations built using shared construction ledger');
  for(const p of g.pawns)g.setPriority(p.id,'off');
  check(!g.queueProduction('oven-1','mill').accepted&&!g.queueProduction('mill-1','bake').accepted,'wrong station rejected');
  const m1=g.queueProduction('mill-1','mill'),m2=g.queueProduction('mill-1','mill'),b1=g.queueProduction('oven-1','bake');
  check(m1.accepted&&m2.accepted&&b1.accepted,'single batch orders queued independently');
  step(g,5);check(g.productionState().batches.every(b=>b.progress===0)&&!g.inventoryView().stacks.some(s=>s.place==='order'),'no production while priority OFF');
  g.setWorkPriority('settler-1','production',1);g.setWorkPriority('settler-2','production',1);
  check(until(g,()=>g.pawns.some(p=>p.job?.type==='productionFetch')),'production source reservation');
  check(g.pawns.filter(p=>p.job?.siteId==='mill-1').length===1,'exclusive station claim');
  let c=copy(g);check(JSON.stringify(c.snapshot())===JSON.stringify(g.snapshot()),'source claim restores exactly');
  check(until(g,()=>g.pawns.some(p=>p.job?.type==='productionDeliver'&&p.job.batchId===m1.id)),'physical ingredient transport');c=copy(g);
  const cargo=g.pawns.find(p=>p.job?.type==='productionDeliver'&&p.job.batchId===m1.id).cargo;
  check(g.cancelProduction(m1.id)&&g.groundStacks().some(s=>s.id===cargo.stackId)&&ledger(g),'cancel in transit drops exact carried stack');
  check(until(c,()=>c.productionState().batches.find(b=>b.id===m1.id)?.progress>1),'delivered ingredients precede labour');
  check(c.inventoryView().stacks.some(s=>s.owner===m1.id&&s.place==='order'&&s.kind==='grain')&&c.inventoryView().consumed.grain===0,'batch owns delivered material, not prematurely consumed');
  const progress=c.productionState().batches.find(b=>b.id===m1.id).progress;const mid=copy(c);
  c.setWorkEnabled(false);step(c,5);check(c.productionState().batches.find(b=>b.id===m1.id).progress===progress&&ledger(c),'global OFF preserves delivered materials and labour');
  check(c.cancelProduction(m1.id)&&c.groundStacks().some(s=>s.kind==='grain'&&s.amount>=2)&&ledger(c),'cancel returns delivered grain');
  c=mid;c.emitDirt('vomit',7,6,1);
  check(until(c,()=>c.productionState().completed.bake===1,120),'grain to flour to bread chain completes');
  check(c.inventoryView().consumed.grain===2*c.productionState().completed.mill&&c.inventoryView().consumed.flour===2&&c.inventoryView().created.flour===2*c.productionState().completed.mill&&ledger(c),'recipe accounting matches exact completed batches');
  check(c.inventoryView().stacks.some(s=>s.kind==='food'&&s.risk===.3),'dirty oven stamps capped food risk');
  c.setWorkEnabled(false);const saved=copy(c);check(JSON.stringify(saved.snapshot())===JSON.stringify(c.snapshot()),'risk and completed recipe counters survive save');
  const s=c.snapshot(),raw=JSON.stringify(s);s.production.completed.bake++;check(!c.restore(s)&&JSON.stringify(c.snapshot())===raw,'reject forged completion counter atomically');
  const bad=c.snapshot();bad.inventory.stacks.find(s=>s.risk).risk=.5;check(!c.restore(bad),'reject invalid risk');
  const q=c.queueProduction('mill-1','mill');check(q.accepted&&c.requestDemolish('mill-1')&&!c.productionState().batches.some(b=>b.plotId==='mill-1'),'demolition cancels station orders safely');
  check(!c.queueProduction('mill-1','mill').accepted,'demolition-pending station rejects orders');
  const max=seed(make());let ss=max.snapshot();ss.plots[0].status='built';ss.plots[0].progress=12;ss.inventory.consumed.wood=6;ss.stock.wood-=6;ss.inventory.stacks.find(s=>s.kind==='wood').amount-=6;check(max.restore(ss),'built station fixture');
  for(let i=0;i<20;i++)check(max.queueProduction('mill-1','mill').accepted,'queue item '+(i+1));
  check(!max.queueProduction('mill-1','mill').accepted&&max.productionState().batches.length===20,'global queue limit 20');

  // Force a deterministic first contaminated meal, but never bypass the
  // real haul/consume paths. Seed changes are confined to test fixtures.
  const riskFixture=copy(saved);
  const reset=s=>{s.pawns.forEach((p,i)=>{const a=layout.starts[i];p.x=a.x;p.y=a.y;p.occupiedStop={...a};p.reservedStop=null;p.waitingStop=false;p.path=[];p.job=null;p.walking=false;p.retry=0;p.food=100;p.thirst=100;p.rest=100;p.needRetry=0;p.conditions={starvation:0,dehydration:0,exhaustion:0};p.priorities=Object.fromEntries(Object.keys(p.priorities).map(k=>[k,0]));p.cargo=null;});};
  let riskSave=riskFixture.snapshot();reset(riskSave);riskSave.workEnabled=true;
  riskSave.pawns[0].priorities.haul=1;check(riskFixture.restore(riskSave),'reset deterministic haul fixture');
  check(until(riskFixture,()=>riskFixture.pawns[0].cargo?.kind==='food',25),'hauler picks up produced bread');
  const carried=riskFixture.inventoryView().stacks.find(s=>s.place==='cargo');
  check(carried.amount===3&&carried.risk===.3&&riskFixture.groundStacks().some(s=>s.kind==='food'&&s.risk===.3&&s.amount===1),'splitting risky bread preserves risk on both stack IDs');
  const riskCopy=copy(riskFixture);check(until(riskCopy,()=>riskCopy.inventoryView().stacks.some(s=>s.place==='stock'&&s.kind==='food'&&s.risk===.3),30),'risk survives delivery after reload');
  riskCopy.setWorkEnabled(false);riskSave=riskCopy.snapshot();reset(riskSave);
  // Test only: remove safe meals through the fixture ledger so the next
  // actual meal comes from a risky produced stack.
  for(const s of riskSave.inventory.stacks.filter(s=>s.kind==='food'&&!s.risk)){riskSave.inventory.consumed.food+=s.amount;if(s.place==='stock')riskSave.stock.food-=s.amount;}
  riskSave.inventory.stacks=riskSave.inventory.stacks.filter(s=>s.kind!=='food'||s.risk);
  riskSave.pawns[0].food=0;riskSave.production.foodRandomState=0;
  check(riskCopy.restore(riskSave),'seed one reproducible risky meal');
  check(until(riskCopy,()=>riskCopy.pawns[0].job?.type==='eat',15),'real meal reserves risky bread');
  const beforeMeal=copy(riskCopy);
  check(until(riskCopy,()=>riskCopy.productionState().foodborne['settler-1']>0,20),'food consumption samples stored risk and causes illness');
  check(until(beforeMeal,()=>beforeMeal.productionState().foodborne['settler-1']>0,20)&&JSON.stringify(beforeMeal.snapshot())===JSON.stringify(riskCopy.snapshot()),'meal RNG and effects replay exactly after save');
  check(riskCopy.healthOf(riskCopy.pawns[0]).symptoms.some(s=>s.id==='foodborne')&&riskCopy.cleaningState().dirtyTiles.some(t=>t.types.some(v=>v.kind==='vomit')),'foodborne symptoms and vomit connect to health and cleaning');
  const burden=riskCopy.productionState().foodborne['settler-1'];step(riskCopy,2);check(riskCopy.productionState().foodborne['settler-1']<burden,'foodborne burden recovers over time');

  // 144,000 ticks = two existing simulation days. Real farm harvest, queued
  // production, haul, finite inputs, cancellations and deterministic replay.
  const a=make();let as=a.snapshot();mint(as,'wood',50);as.plots.forEach(p=>{p.status='built';p.progress=p.kind==='mill'?12:16;});as.inventory.consumed.wood=14;as.inventory.stacks.find(s=>s.kind==='wood').amount-=14;as.stock.wood-=14;
  check(a.restore(as),'two-day production fixture has physically paid-for stations');
  a.editFarm(true,9,4,10,5);a.setWorkPriority('settler-1','farm',1);a.setWorkPriority('settler-2','production',1);a.setWorkPriority('settler-3','haul',1);
  let b=copy(a),audits=0,reloads=0,cancels=0;
  function commands(g,t){
    if(t%5400===0){g.queueProduction('mill-1','mill');g.queueProduction('oven-1','bake');}
    if(t===30000)g.setWorkEnabled(false);if(t===33000)g.setWorkEnabled(true);
    if(t===48000)g.emitDirt('vomit',7,6,1);
    if(t===72000||t===108000){const q=g.productionState().batches.find(q=>q.recipe==='mill');if(q)return Number(g.cancelProduction(q.id));}
    return 0;
  }
  for(let t=0;t<144000;t++){
    cancels+=commands(a,t);commands(b,t);a.update(1/60);b.update(1/60);
    if((t+1)%120===0){
      const v=a.productionState(),inv=a.inventoryView(),ids=new Set(v.batches.map(q=>q.id)),jobs=a.state().pawns.filter(p=>p.job?.batchId);
      if(!ledger(a)||inv.consumed.grain!==2*v.completed.mill||inv.created.flour!==2*v.completed.mill||inv.consumed.flour!==2*v.completed.bake||inv.consumed.wood!==14+v.completed.bake+a.moodState().damagedWood||inv.created.food!==8+4*v.completed.bake||inv.stacks.some(s=>s.place==='order'&&!ids.has(s.owner))||new Set(jobs.map(p=>p.job.siteId)).size!==jobs.length)throw Error('production accounting at tick '+t);
      audits++;
    }
    if((t+1)%6000===0){if(JSON.stringify(a.snapshot())!==JSON.stringify(b.snapshot()))throw Error('production replay at tick '+t);const next=make();if(!next.restore(b.snapshot()))throw Error('production reload at tick '+t);b=next;reloads++;}
  }
  const end=a.productionState().completed;
  check(audits===1200&&reloads===24&&end.mill>0&&end.bake>0&&JSON.stringify(a.snapshot())===JSON.stringify(b.snapshot()),'two-day farm-to-food replay: '+audits+' audits / '+reloads+' reloads / '+end.mill+' mill / '+end.bake+' bake / '+cancels+' cancellations');
  log(count+' production checks passed');return count;
}
const fs=require('node:fs'),path=require('node:path');
runProductionTests(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'));
