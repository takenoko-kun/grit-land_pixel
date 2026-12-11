// SYS-500: six-part body, disability, death and ownership cleanup.
'use strict';
function runBodyTests(html,log=console.log){
 const source=html.split('<script>')[1].split('</script>')[0];
 const core=new Function(source.slice(source.indexOf('function createColony('),source.indexOf('// Settlement placement'))+'\nreturn createColony;')();
 const layout={camp:{x:3.5,y:3.5},starts:[{x:4.5,y:3.5},{x:4.5,y:4.5},{x:3.5,y:4.5}],sites:[{id:'wood-1',kind:'wood',x:7.5,y:4.5}],plots:[{id:'wall-1',kind:'wall',x:9.5,y:4.5}]};
 const valid=(x,y)=>x>=0&&x<20&&y>=0&&y<20,route=(x,y,tx,ty)=>[{x:Math.floor(tx),y:Math.floor(ty)}];
 const make=()=>{const g=core(layout,route,valid,()=>{},{inBounds:valid});for(const p of g.pawns){g.setPriority(p.id,'off');g.setCleanEnabled(p.id,false);}return g;};
 let count=0;const check=(ok,label)=>{if(!ok)throw Error('FAIL '+label);count++;log('PASS '+label);};
 const step=(g,sec)=>{for(let i=0;i<Math.round(sec*60);i++)g.update(1/60);};
 const until=(g,p,sec=90)=>{for(let i=0;i<sec*60;i++){if(p())return true;g.update(1/60);}return p();};
 const id='settler-1',body=(g,i=0)=>g.bodyState().people[i],part=(g,k,i=0)=>body(g,i).parts.find(x=>x.id===k),health=g=>g.healthOf(g.pawns[0]);
 const copy=g=>{const c=make();check(c.restore(g.snapshot()),'body snapshot restores');return c;};
 const g=make(),initial=JSON.stringify(g.snapshot());
 check(g.bodyState().living===3&&body(g).parts.length===6&&body(g).parts.every(p=>p.hp===1&&p.scar===0&&!p.missing),'six healthy major parts per founder');
 check(health(g).moveFactor===1&&health(g).workFactor===1&&health(g).score===100,'healthy body does not alter existing factors');
 const view=g.bodyState();view.people[0].parts[0].hp=0;check(part(g,'head').hp===1,'body view is a detached projection');
 for(const [who,k,d] of [['none','head',.2],[id,'finger',.2],[id,'head',NaN],[id,'head',0],[id,'head',1.1]])check(!g.applyInjury(who,k,d)&&JSON.stringify(g.snapshot())===initial,'invalid injury request is atomic');
 check(g.applyInjury(id,'leftArm',.5)&&Math.abs(health(g).workFactor-.75)<1e-9&&health(g).moveFactor===1,'arm wound selectively lowers work capacity');
 check(g.applyInjury(id,'leftLeg',.5)&&Math.abs(health(g).moveFactor-.75)<1e-9&&Math.abs(health(g).workFactor-.75)<1e-9,'leg wound selectively lowers movement');
 check(g.applyInjury(id,'head',.2)&&Math.abs(health(g).moveFactor-.75*.93)<1e-9&&Math.abs(health(g).workFactor-.75*.93)<1e-9,'head injury lowers both capacities');
 const injured=copy(g);check(JSON.stringify(injured.snapshot())===JSON.stringify(g.snapshot()),'injured body round trip exact');
 const scarred=make();check(scarred.applyInjury(id,'leftArm',.8)&&part(scarred,'leftArm').scar===.05,'severe injury records permanent scar');
 check(scarred.applyInjury(id,'leftArm',.3)&&part(scarred,'leftArm').missing&&part(scarred,'leftArm').hp===0,'limb at zero becomes missing');
 const missing=JSON.stringify(scarred.snapshot());check(!scarred.applyInjury(id,'leftArm',.2)&&JSON.stringify(scarred.snapshot())===missing,'missing limb cannot be injured again');
 const sleeper=make();check(sleeper.applyInjury(id,'rightArm',.4),'minor wound fixture');
 let sl=sleeper.snapshot();sl.pawns[0].food=100;sl.pawns[0].thirst=100;sl.pawns[0].rest=20;check(sleeper.restore(sl),'rest needs fixture');
 check(until(sleeper,()=>sleeper.pawns[0].job?.type==='rest'&&sleeper.pawns[0].job.phase==='working',20),'actual rest job starts');
 const hp=part(sleeper,'rightArm').hp;step(sleeper,1);check(part(sleeper,'rightArm').hp>hp,'minor wounds recover during actual rest');
 // Nonzero reduction preserves the same live Job and physical reservation.
 const worker=make(),w=worker.snapshot(),wall=w.plots[0];wall.status='planned';wall.materials=4;
 w.inventory.created.wood+=4;w.inventory.stacks.push({id:'stack-'+w.inventory.nextStackId++,kind:'wood',amount:4,place:'plot',owner:'wall-1',x:null,y:null});
 w.pawns[0].priorities.build=1;check(worker.restore(w)&&until(worker,()=>worker.pawns[0].job?.type==='construct'&&worker.pawns[0].job.phase==='working'),'physical wall construction fixture');
 const jobId=worker.pawns[0].job.jobId,progress=worker.plots[0].progress;worker.applyInjury(id,'leftArm',.5);
 check(worker.pawns[0].job.jobId===jobId&&worker.plots[0].progress===progress,'minor injury keeps active work and previous progress');
 step(worker,.5);check(worker.plots[0].progress>progress&&worker.plots[0].progress-progress<1,'injured worker continues at reduced rate');
 worker.applyInjury(id,'leftArm',1);worker.applyInjury(id,'rightArm',1);
 check(!worker.pawns[0].job&&health(worker).workFactor===0&&worker.plots[0].materials===4&&!worker.state().reservations.length,'both arms missing interrupt work without consuming delivered materials');
 check(worker.manualClean(id,4,3).reason==='WORK_DISABLED','manual clean cannot bypass work incapacity');
 check(worker.moveResidents(id,5,5)[0].accepted,'arms disabled but mobile resident can still move');
 const down=make();down.setWorkPriority(id,'wood',1);check(until(down,()=>down.pawns[0].job?.type==='gather'),'active gathering before severe injury');
 const srcJob=down.pawns[0].job;down.applyInjury(id,'leftLeg',1);down.applyInjury(id,'rightLeg',1);
 check(body(down).downed&&!body(down).dead&&health(down).moveFactor===0&&health(down).workFactor===0&&!down.pawns[0].job&&!down.state().reservations.some(r=>r.pawnId===id),'bilateral leg loss incapacitates and releases gathering claim');
 check(down.moveResidents(id,8,8)[0].reason==='DOWNED'&&!down.setWorkPriority(id,'haul',1)&&down.manualClean(id,4,3).reason==='DOWNED','downed direct commands refused');
 const loc={x:down.pawns[0].x,y:down.pawns[0].y};step(down,10);check(!down.pawns[0].job&&down.pawns[0].x===loc.x&&down.pawns[0].y===loc.y,'downed resident never starts relocation or life job');
 check(JSON.stringify(copy(down).snapshot())===JSON.stringify(down.snapshot()),'downed snapshot round trip');
 function cargoFixture(){const c=make(),s=c.snapshot(),stackId='stack-'+s.inventory.nextStackId++;s.inventory.created.wood+=3;s.inventory.stacks.push({id:stackId,kind:'wood',amount:3,place:'ground',owner:null,x:6.5,y:3.5});s.pawns[0].priorities.haul=1;if(!c.restore(s)||!until(c,()=>c.pawns[0].cargo?.stackId===stackId,30))throw Error('haul fixture');return {c,stackId};}
 const {c,stackId}=cargoFixture(),before=c.inventoryView().created.wood;
 check(c.applyInjury(id,'torso',1)&&body(c).dead&&c.bodyState().living===2&&health(c).score===0,'vital zero causes permanent death');
 check(!c.pawns[0].cargo&&!c.pawns[0].job&&c.groundStacks().some(s=>s.id===stackId&&s.amount===3)&&c.inventoryView().created.wood===before,'death drops exact carried stack without mint or loss');
 check(!c.state().reservations.some(r=>r.pawnId===id)&&!c.state().stopReservations.some(r=>r.pawnId===id)&&!c.inventoryView().destinationReservations.some(r=>r.pawnId===id),'death removes every outstanding work and destination reservation');
 const deadBefore=JSON.stringify(c.snapshot().pawns[0]);step(c,10);check(JSON.stringify(c.snapshot().pawns[0])===deadBefore&&!c.applyInjury(id,'head',1),'deceased resident stays immutable during ticks and further hits');
 check(c.moveResidents(id,7,7)[0].reason==='DEAD'&&!c.setCleanEnabled(id,true)&&!c.setPriority(id,'wood'),'deceased resident direct controls are rejected');
 const deadCopy=copy(c);check(JSON.stringify(deadCopy.snapshot())===JSON.stringify(c.snapshot()),'death record and dropped cargo restore exactly');
 const raw=JSON.stringify(deadCopy.snapshot());
 for(const edit of [s=>s.pawns[0].body.deathTick=null,s=>s.pawns[0].body.deathTick=s.accession.tick+1,s=>s.pawns[0].body.parts.torso.hp=.5,s=>s.pawns[0].body.parts.head.missing=true,s=>s.pawns[1].body.parts.leftLeg.hp=-1,s=>s.pawns[1].body.parts.rightArm.missing=true,s=>s.pawns[1].body.parts.head.scar=.5,s=>s.pawns[1].body.parts.leftArm.hp=.1,s=>delete s.pawns[1].body.parts.rightLeg,s=>s.pawns[0].waitingStop=true]){
   const bad=deadCopy.snapshot();edit(bad);check(!deadCopy.restore(bad)&&JSON.stringify(deadCopy.snapshot())===raw,'invalid body or death state rejected atomically');
 }
 const reservation=make(),rs=reservation.snapshot();rs.pawns[0].food=15;rs.pawns[0].thirst=100;check(reservation.restore(rs)&&until(reservation,()=>reservation.pawns[0].job?.type==='eat'),'meal quantity reservation fixture');
 const amount=reservation.stock.food;reservation.applyInjury(id,'head',1);
 check(reservation.stock.food===amount&&!reservation.inventoryView().quantityReservations.some(r=>r.pawnId===id),'death before meal consumption releases quantity reservation');
 const migrant=make();check(migrant.welcomeMigrant().accepted&&body(migrant,3).parts.every(p=>p.hp===1),'joined resident receives own healthy body');
 migrant.applyInjury('settler-4','torso',1);check(migrant.accessionState().people[3].reason==='DEAD'&&migrant.bodyState().deceased===1&&!migrant.welcomeMigrant().accepted,'deceased migrant cannot be controlled or replaced via one-person demo invitation');
 check(JSON.stringify(copy(migrant).snapshot())===JSON.stringify(migrant.snapshot()),'deceased migrant persists with identity and relationships');
 log(count+' body checks passed');return count;
}
const fs=require('node:fs'),path=require('node:path');
runBodyTests(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'));
