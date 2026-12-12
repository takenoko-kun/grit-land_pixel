// SYS-402: resident roster, autonomous work and calendar, safe save.
'use strict';
function runAccessionTests(html,log=console.log){
  // Fixture: earlier feature regressions assume their technologies are learned.
  // Seed only initial knowledge/paid points in the test source. The separate
  // development-smoke suite tests the unmodified, initially locked game.
  html=html.replace('const development=emptyDevelopment();',"const development=emptyDevelopment();for(const [id,t] of Object.entries(technologies).slice(0,3)){development.unlocked.push(id);development.workEarned[t.category]=t.cost;development.spent[t.category]=t.cost;}");
 const source=html.split('<script>')[1].split('</script>')[0],core=new Function(source.slice(source.indexOf('function createColony('),source.indexOf('// Settlement placement'))+'\nreturn createColony;')();
 const layout={camp:{x:3.5,y:3.5},starts:[{x:4.5,y:3.5},{x:4.5,y:4.5},{x:3.5,y:4.5}],sites:[{id:'wood-1',kind:'wood',x:6.5,y:4.5},{id:'food-1',kind:'food',x:6.5,y:6.5},{id:'water-1',kind:'water',x:6.5,y:8.5}],plots:[]};
 const valid=(x,y)=>x>=0&&x<20&&y>=0&&y<20,route=(x,y,tx,ty)=>[{x:Math.floor(tx),y:Math.floor(ty)}];
 const make=(demo=false,walk=valid)=>{const g=core(layout,route,walk,()=>{},{inBounds:valid,allowDemoUnlock:demo});for(const p of g.pawns){g.setPriority(p.id,'off');g.setCleanEnabled(p.id,false);}return g;};
 let count=0;const check=(ok,label)=>{if(!ok)throw Error('FAIL: '+label);count++;log('PASS: '+label);};
 const step=(g,sec)=>{for(let i=0;i<Math.round(sec*60);i++)g.update(1/60);};
 const until=(g,p,sec=90)=>{for(let i=0;i<sec*60;i++){if(p())return true;g.update(1/60);}return p();};
 const info=g=>g.accessionState().people.find(p=>p.origin==='migration');
 const id='settler-4',g=make(),old=g.snapshot();check(g.accessionState().people.every(p=>p.canCommand)&&!g.accessionState().joined,'founders directly controllable at start');
 step(g,2);const before=g.snapshot(),joined=g.welcomeMigrant();
 check(joined.accepted&&joined.id===id&&g.pawns.length===4,'welcome one physical new resident');
 const a=info(g);check(a.joinedTick===120&&a.unlockTick-a.joinedTick===2880000&&a.remainingDays===40&&a.autonomous&&!a.canCommand,'exact 40 game-day accession deadline');
 check(JSON.stringify(g.inventoryView().created)===JSON.stringify(before.inventory.created)&&JSON.stringify(g.stock)===JSON.stringify(before.stock),'joining never creates free items');
 check(g.moodState().relations.length===6&&g.moodState().relations.filter(r=>r.b===id).every(r=>r.value===0),'newcomer has one neutral relation to each founder');
 check(g.pawns.every(p=>p.occupiedStop)&&new Set(g.pawns.map(p=>p.occupiedStop.x+','+p.occupiedStop.y)).size===4,'spawn respects exclusive stops');
 const after=JSON.stringify(g.snapshot());check(!g.welcomeMigrant().accepted&&JSON.stringify(g.snapshot())===after,'prototype invitation limit does not mutate existing roster');
 check(!g.setWorkPriority(id,'haul',0)&&!g.setPriority(id,'off')&&!g.setCleanEnabled(id,false)&&g.manualClean(id,4,3).reason==='AUTONOMOUS'&&!g.cancelMove(id)&&!g.cancelResidentAction(id),'all individual work and action commands reject autonomy');
 check(g.moveResidents(id,7,7)[0].reason==='AUTONOMOUS'&&JSON.stringify(g.snapshot())===after,'direct movement refusal is side-effect free');
 check(!g.demoUnlock(id)&&info(g).autonomous,'release core refuses debug shortcut');
 const re=make();check(re.restore(g.snapshot())&&JSON.stringify(re.snapshot())===JSON.stringify(g.snapshot()),'fresh three-resident core restores dynamic four-person roster');
 check(re.restore(old)&&re.pawns.length===3&&re.moodState().relations.length===3&&!re.inventoryView().stacks.some(s=>s.owner===id),'older snapshot of same schema removes newcomer atomically');
 check(re.restore(g.snapshot())&&re.pawns.length===4,'restoring a later roster works again');
 const original=JSON.stringify(g.pawns[3].priorities);g.setWorkEnabled(false);check(until(g,()=>['gather','haulPickup','deliver','construct','sow','harvest','produce','productionFetch','clean'].includes(g.pawns[3].job?.type),15),'CPU chooses real ordinary work while global work disabled');
 check(JSON.stringify(g.pawns[3].priorities)===original&&g.pawns.slice(0,3).every(p=>!['gather','haulPickup','deliver'].includes(p.job?.type)),'CPU preserves personal setting and global stop applies to founders');
 const workId=g.pawns[3].job.jobId;g.setWorkEnabled(true);g.setWorkEnabled(false);check(g.pawns[3].job.jobId===workId,'global stop does not cancel autonomous active job');
 const save=g.snapshot(),c=make();check(c.restore(save)&&JSON.stringify(c.snapshot())===JSON.stringify(save),'autonomous job and reservations restore while global work off');
 step(g,30);step(c,30);check(JSON.stringify(c.snapshot())===JSON.stringify(g.snapshot())&&g.inventoryView().created.water+g.inventoryView().created.wood+g.inventoryView().created.food>before.inventory.created.water+before.inventory.created.wood+before.inventory.created.food,'CPU work produces real inventory with deterministic replay');
 check(JSON.stringify(g.pawns[3].priorities)===original,'CPU never overwrites saved personal priority');
 const late=g.snapshot();late.accession.tick=late.pawns[3].membership.unlockTick-2;
 check(c.restore(late),'deadline boundary fixture');c.update(1/60);check(info(c).autonomous&&info(c).remainingTicks===1,'one tick before deadline still locked');
 const prev=JSON.stringify(c.pawns[3].priorities);c.update(1/60);check(!info(c).autonomous&&info(c).remainingTicks===0&&info(c).canCommand,'exact tick unlocks commands');
 check(JSON.stringify(c.pawns[3].priorities)===prev&&c.setWorkPriority(id,'farm',1),'unlock retains player profile and permits edits');
 check(c.pawns[3].job===null||['eat','drink','rest','settle'].includes(c.pawns[3].job.type),'global-off unlock releases ordinary jobs and retains life maintenance');
 const end=c.snapshot(),endRaw=JSON.stringify(end);for(const edit of [s=>s.pawns[3].membership.unlockTick--,s=>s.pawns[3].membership.joinedTick=s.accession.tick+1,s=>s.pawns[3].membership.origin='founder',s=>s.pawns[0].membership.origin='migration',s=>s.pawns[3].id='settler-8',s=>s.social.relations.pop(),s=>delete s.production.foodborne[id],s=>s.accession.tick=-1,s=>s.pawns[3].membership.demoUnlocked=true]){
   const bad=c.snapshot();edit(bad);check(!c.restore(bad)&&JSON.stringify(c.snapshot())===endRaw,'corrupt membership, roster or owner rejected atomically');
 }
 const demo=make(true);check(demo.welcomeMigrant().accepted&&demo.demoUnlock(id)&&!info(demo).autonomous&&info(demo).demoUnlocked,'explicit developer shortcut unlocks with flag');
 const ds=demo.snapshot();check(ds.accession.tick===0&&ds.pawns[3].membership.unlockTick===2880000,'debug unlock does not change calendar or deadline');
 const demoCopy=make(true);check(demoCopy.restore(ds)&&JSON.stringify(demoCopy.snapshot())===JSON.stringify(ds),'debug unlock flag round trips');
 check(!make().restore(ds),'release core rejects debug-only unlock saves');
 const blocked=make(false,(x,y)=>valid(x,y)&&[[3,3],[4,3],[4,4],[3,4]].some(([a,b])=>Math.floor(x)===a&&Math.floor(y)===b));
 // Camp may have an open fourth tile; consume it with a stop reservation.
 blocked.moveResidents('settler-1',3.5,3.5);const bs=JSON.stringify(blocked.snapshot());
 check(!blocked.welcomeMigrant().accepted&&JSON.stringify(blocked.snapshot())===bs,'no free spawn stop rejects without generating identity or items');

 // After the natural deadline the explicit demo flag remains valid as
 // provenance, including if the test player continues for a year.
 const elapsed=demo.snapshot();elapsed.accession.tick=elapsed.pawns[3].membership.unlockTick+1;
 check(demoCopy.restore(elapsed)&&info(demoCopy).demoUnlocked&&!info(demoCopy).autonomous,'demo unlock provenance survives the natural deadline');

 // Newcomer enters the actual shared labour/needs/social/inventory simulation.
 const x=make(),y0=x.snapshot();
 y0.pawns.forEach(p=>{p.food=100;p.thirst=100;p.rest=100;});
 check(x.restore(y0),'two-day newcomer fixture');
 x.setWorkEnabled(false);x.editFarm(true,8,4,9,5);
 check(x.welcomeMigrant().accepted,'newcomer joins with ordinary work off');
 let y=make();check(y.restore(x.snapshot()),'four-person replay fixture');
 let audits=0,reloads=0,ordinary=0,life=0,commands=0,denied=0;
 const profile=JSON.stringify(x.pawns[3].priorities);
 const mint=(g,kind,n)=>{const s=g.snapshot();s.inventory.created[kind]+=n;s.stock[kind]+=n;s.inventory.stacks.push({id:'stack-'+s.inventory.nextStackId++,kind,amount:n,place:'stock',owner:'camp',x:null,y:null});if(!g.restore(s))throw Error('resupply');};
 function command(g,t){
   if(t===18000){mint(g,'food',100);mint(g,'water',100);}
   if(t===36000)g.setWorkEnabled(true);
   if(t===72000)g.setWorkEnabled(false);
   if(t===90000)g.setWorkEnabled(true);
   if(t===108000)g.setWorkEnabled(false);
   if(t%18000===0){const a=g.moveResidents(id,8,8)[0];if(a.accepted)throw Error('newcomer move bypass');return a.reason;}
   return null;
 }
 const jobs=['gather','haulPickup','deliver','construct','demolish','sow','harvest','produce','productionFetch','productionDeliver','clean'];
 for(let t=0;t<144000;t++){
   const a=command(x,t),b=command(y,t);if(a!==b)throw Error('command mismatch');if(a){commands++;if(a==='AUTONOMOUS'||a==='BREAKDOWN')denied++;}
   x.update(1/60);y.update(1/60);
   if((t+1)%120===0){
     const s=x.state(),p=s.pawns.find(p=>p.id===id),m=info(x),stops=[...s.stopOccupancy,...s.stopReservations];
     if(!m.autonomous||m.remainingTicks!==m.unlockTick-s.accession.tick||JSON.stringify(p.priorities)!==profile||s.pawns.length!==4||s.social.relations.length!==6||new Set(stops.map(t=>t.x+','+t.y)).size!==stops.length||s.inventory.summary.some(v=>v.total+v.consumed!==s.inventory.created[v.kind]))throw Error('four-person invariant at '+t);
     if(jobs.includes(p.job?.type))ordinary++;if(['eat','drink','rest'].includes(p.job?.type))life++;
     if(p.job?.type==='move'||p.job?.type==='clean'&&p.job.cleanMode==='manual')throw Error('direct job bypass');
     audits++;
   }
   if((t+1)%6000===0){if(JSON.stringify(x.snapshot())!==JSON.stringify(y.snapshot()))throw Error('newcomer replay at '+t);const next=make();if(!next.restore(y.snapshot()))throw Error('newcomer reload at '+t);y=next;reloads++;}
 }
 check(audits===1200&&reloads===24&&ordinary>0&&life>0&&commands===denied&&JSON.stringify(x.snapshot())===JSON.stringify(y.snapshot())&&info(x).remainingDays===38,'two-day autonomous roster replay: '+audits+' audits / '+reloads+' reloads / '+ordinary+' work observations / '+life+' life observations / '+denied+' rejected direct commands / 38 days left');
 log(count+' accession checks passed');return count;
}
const fs=require('node:fs'),path=require('node:path');
runAccessionTests(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'));
