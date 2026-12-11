
'use strict';
function runMedicalTests(html,log=console.log){
 const source=html.split('<script>')[1].split('</script>')[0],core=new Function(source.slice(source.indexOf('function createColony('),source.indexOf('// Settlement placement'))+'\nreturn createColony;')();
 const layout={camp:{x:3.5,y:3.5},starts:[{x:4.5,y:3.5},{x:4.5,y:4.5},{x:3.5,y:4.5}],sites:[],plots:[]};
 const valid=(x,y)=>x>=0&&x<20&&y>=0&&y<20,route=(x,y,tx,ty)=>[{x:Math.floor(tx),y:Math.floor(ty)}];
 const make=()=>{const g=core(layout,route,valid,()=>{},{inBounds:valid});for(const p of g.pawns){g.setPriority(p.id,'off');g.setCleanEnabled(p.id,false);}return g;};
 let count=0;const check=(ok,label)=>{if(!ok)throw Error('FAIL: '+label);count++;log('PASS: '+label);};
 const step=(g,sec)=>{for(let i=0;i<Math.round(sec*60);i++)g.update(1/60);};
 const until=(g,p,sec=90)=>{for(let i=0;i<sec*60;i++){if(p())return true;g.update(1/60);}return p();};
 const raw=g=>JSON.stringify(g.snapshot()),copy=g=>{const c=make();if(!c.restore(g.snapshot())||raw(c)!==raw(g))throw Error('medical replay restore');return c;};
 const id='settler-1',doc='settler-2',other='settler-3',patient=g=>g.pawns[0],doctor=g=>g.pawns[1],view=g=>g.medicalState();
 const supplies=(g,wood=0)=>{const s=g.snapshot();for(const [k,n] of [['food',100],['water',100],['wood',wood]])if(n){s.inventory.created[k]+=n;s.stock[k]+=n;s.inventory.stacks.push({id:'stack-'+s.inventory.nextStackId++,kind:k,amount:n,place:'stock',owner:'camp',x:null,y:null});}return g.restore(s);};
 const ledger=g=>g.inventoryView().summary.every(r=>r.total+r.consumed===g.inventoryView().created[r.kind]);
 const a=make();check(a.workState().columns.some(c=>c.id==='doctor')&&a.pawns.every(p=>p.priorities.doctor===0),'doctor is a separate OFF-by-default priority');
 check(supplies(a)&&a.injureResident(id,'leftArm',60)&&a.setRecuperation(id,true),'injured patient chooses recuperation');
 const n=patient(a).body.parts.leftArm.wound;step(a,4);
 check(view(a).treated===0&&patient(a).body.parts.leftArm.wound<n&&view(a).workers.length===0,'medical OFF never forces assignment');
 check(a.setWorkPriority(doc,'doctor',1)&&a.setWorkPriority(other,'doctor',1),'two eligible doctors');
 check(until(a,()=>view(a).workers.length===1),'actual doctor claims patient');
 check(view(a).people[0].doctor===doc&&view(a).workers.length===1,'one doctor owns patient even with two enabled');
 const c=copy(a);step(a,8);step(c,8);check(raw(a)===raw(c),'in-flight treatment restores and replays exactly');
 check(view(a).treated>0&&patient(a).body.parts.leftArm.wound<n-10&&doctor(a).medical.xp>0,'treatment accelerates wound recovery and grows medical skill');
 check(patient(a).body.parts.leftArm.scar===10,'treatment preserves permanent scar');
 const p=make();check(supplies(p,4)&&p.injureResident(id,'leftLeg',100)&&p.queueSurgery(id,'prosthetic','leftLeg'),'prosthetic order on missing limb');
 check(!p.queueSurgery(id,'prosthetic','rightLeg')&&!p.queueSurgery(id,'prosthetic','head'),'invalid / duplicate surgery rejected');
 check(p.setWorkPriority(doc,'doctor',1)&&until(p,()=>doctor(p).job?.type==='medicalFetch'),'doctor reserves real wood');
 check(p.woodReserved()===4&&p.inventoryView().quantityReservations.some(q=>q.pawnId===doc&&q.amount===4),'prosthetic materials are quantity-reserved');
 const fetch=copy(p);check(raw(fetch)===raw(p),'fetch save validates');
 check(until(p,()=>doctor(p).job?.type==='medicalTreat'&&doctor(p).cargo?.amount===4),'doctor physically carries four wood');
 const cargo=copy(p);check(raw(cargo)===raw(p),'in-flight cargo save validates');
 const stockBefore=p.inventoryView().consumed.wood;check(p.setWorkPriority(doc,'doctor',0)&&!doctor(p).cargo&&p.groundStacks().some(s=>s.kind==='wood'&&s.amount===4)&&p.inventoryView().consumed.wood===stockBefore,'doctor OFF drops real materials without spending');
 check(p.setWorkPriority(doc,'doctor',1)&&until(p,()=>view(p).prostheses===1,90),'prosthetic completes after interruption');
 check(patient(p).body.parts.leftLeg.prosthetic&&patient(p).body.parts.leftLeg.missing&&p.healthOf(patient(p)).moveFactor>.5&&p.healthOf(patient(p)).moveFactor<1,'partial capability restored without regrowing limb');
 check(p.inventoryView().consumed.wood===4&&ledger(p)&&!p.queueSurgery(id,'prosthetic','leftLeg'),'material consumed once; duplicate operation rejected');
 check(raw(copy(p))===raw(p),'prosthetic and paid wood save exactly');
 const d=make();check(supplies(d,4)&&d.injureResident(id,'leftLeg',100)&&d.injureResident(id,'rightLeg',100)&&d.down(patient(d)),'bilateral loss incapacitates');
 check(d.queueSurgery(id,'prosthetic','leftLeg')&&d.setWorkPriority(doc,'doctor',1)&&until(d,()=>view(d).prostheses===1,90),'incapacitated patient receives prosthesis');
 check(!d.down(patient(d))&&d.healthOf(patient(d)).moveFactor>0,'one prosthesis restores partial mobility after bilateral loss');
 const q=make();check(supplies(q)&&q.injureResident(id,'rightArm',80)&&q.queueSurgery(id,'amputate','rightArm')&&q.setWorkPriority(doc,'doctor',1),'explicit abstract surgery scheduled');
 check(until(q,()=>view(q).amputations===1,90)&&patient(q).body.parts.rightArm.missing,'surgery produces missing limb');
 const cancel=make();check(supplies(cancel,4)&&cancel.injureResident(id,'leftArm',100)&&cancel.queueSurgery(id,'prosthetic','leftArm')&&cancel.setWorkPriority(doc,'doctor',1)&&until(cancel,()=>doctor(cancel).cargo?.amount===4),'patient movement interruption fixture');
 check(cancel.moveResidents(id,9,9)[0].accepted&&!doctor(cancel).job&&!doctor(cancel).cargo&&cancel.groundStacks().some(s=>s.kind==='wood'&&s.amount===4),'patient movement cancels doctor and returns material');
 const kill=make();check(supplies(kill,4)&&kill.injureResident(id,'leftLeg',100)&&kill.queueSurgery(id,'prosthetic','leftLeg')&&kill.setWorkPriority(doc,'doctor',1)&&until(kill,()=>doctor(kill).cargo?.amount===4),'death interruption fixture');
 check(kill.injureResident(id,'head',100)&&!doctor(kill).job&&!doctor(kill).cargo&&view(kill).prostheses===0&&ledger(kill),'patient death releases treatment claim and material');
 const stable=raw(p);for(const edit of [s=>s.medical.prostheses++,s=>s.pawns[0].medical.level=11,s=>s.pawns[0].medical.xp=-1,s=>s.pawns[0].body.parts.head.prosthetic=true,s=>s.pawns[0].medical.order={mode:'prosthetic',part:'leftLeg'}]){const s=p.snapshot();edit(s);check(!p.restore(s)&&raw(p)===stable,'invalid medical save rejected atomically');}

 const rescueLayout={...layout,plots:[{id:'bed-1',kind:'bed',x:10.5,y:8.5}]};
 const rescueMake=()=>{const g=core(rescueLayout,route,valid,()=>{},{inBounds:valid});for(const p of g.pawns){g.setPriority(p.id,'off');g.setCleanEnabled(p.id,false);}return g;};
 function rescueFixture(){
   const g=rescueMake(),s=g.snapshot();s.plots[0].status='built';s.plots[0].progress=12;s.inventory.created.wood+=6;s.inventory.consumed.wood+=6;
   if(!g.restore(s)||!supplies(g,4)||!g.injureResident(id,'leftLeg',100)||!g.injureResident(id,'rightLeg',100))throw Error('rescue setup');return g;
 }
 const rc=rescueFixture();check(rc.setWorkPriority(doc,'doctor',1)&&until(rc,()=>doctor(rc).job?.type==='rescuePickup'),'doctor reserves bed and downed patient');
 check(rc.state().reservations.some(q=>q.siteId==='bed-1'&&q.pawnId===doc),'rescue owns the same bed reservation as rest');
 const pr=rescueMake();check(pr.restore(rc.snapshot())&&raw(pr)===raw(rc),'pickup roundtrip');
 check(until(rc,()=>doctor(rc).job?.type==='rescueCarry'&&doctor(rc).job.phase==='moving'),'physical rescue carry starts');
 check(rc.carriedBy(patient(rc))?.id===doc&&patient(rc).x===doctor(rc).x&&patient(rc).y===doctor(rc).y&&!patient(rc).occupiedStop&&patient(rc).waitingStop,'carried patient follows doctor without duplicate stop');
 const rr=rescueMake();check(rr.restore(rc.snapshot())&&raw(rr)===raw(rc),'carry roundtrip');
 const startX=patient(rc).x,startY=patient(rc).y;step(rc,1);step(rr,1);
 check(raw(rr)===raw(rc)&&(patient(rc).x!==startX||patient(rc).y!==startY)&&patient(rc).x===doctor(rc).x&&patient(rc).y===doctor(rc).y,'carry physically moves with deterministic replay');
 check(until(rc,()=>view(rc).rescued===1,90),'patient is delivered to bed');
 check(patient(rc).x===10.5&&patient(rc).y===8.5&&patient(rc).occupiedStop&&rc.down(patient(rc))&&!rc.carriedBy(patient(rc))&&ledger(rc),'bed delivery preserves patient and ledger');
 check(rc.queueSurgery(id,'prosthetic','leftLeg')&&until(rc,()=>view(rc).prostheses===1,90)&&!rc.down(patient(rc)),'rescued patient receives surgery and returns to mobility');
 const drop=rescueFixture();check(drop.setWorkPriority(doc,'doctor',1)&&until(drop,()=>doctor(drop).job?.type==='rescueCarry'&&doctor(drop).job.phase==='moving'),'rescue interruption fixture');
 step(drop,.5);const pos={x:doctor(drop).x,y:doctor(drop).y};check(drop.setWorkPriority(doc,'doctor',0)&&!drop.carriedBy(patient(drop))&&patient(drop).x===pos.x&&patient(drop).y===pos.y&&!drop.state().reservations.some(q=>q.siteId==='bed-1'),'interrupted rescue drops patient at actual position and releases bed');
 check(rescueMake().restore(drop.snapshot()),'interrupted rescue saves safely');
 const death=rescueFixture();check(death.setWorkPriority(doc,'doctor',1)&&until(death,()=>doctor(death).job?.type==='rescueCarry'),'carrier injury fixture');step(death,.2);
 check(death.injureResident(doc,'head',100)&&!death.carriedBy(patient(death))&&!death.state().reservations.some(q=>q.siteId==='bed-1')&&death.down(patient(death)),'carrier death releases patient and bed');
 check(rescueMake().restore(death.snapshot()),'carrier death roundtrip');
 const cancelBed=rescueFixture();check(cancelBed.setWorkPriority(doc,'doctor',1)&&until(cancelBed,()=>doctor(cancelBed).job?.type==='rescueCarry'),'bed demolition fixture');
 check(cancelBed.requestDemolish('bed-1')&&!cancelBed.carriedBy(patient(cancelBed))&&!cancelBed.state().reservations.some(q=>q.siteId==='bed-1'),'bed demolition cancels rescue without teleport');
 const forged=rescueFixture();check(forged.setWorkPriority(doc,'doctor',1)&&until(forged,()=>doctor(forged).job?.type==='rescueCarry'),'forged carry fixture');
 const stableCarry=raw(forged);for(const mutate of [s=>s.pawns[0].x+=1,s=>s.pawns[1].job.patientId='settler-3',s=>s.pawns[1].job.siteId=null,s=>s.pawns[0].waitingStop=false]){const s=forged.snapshot();mutate(s);check(!forged.restore(s)&&raw(forged)===stableCarry,'invalid carry save rejected atomically');}
 log(count+' medical checks passed');return count;
}
const fs=require('node:fs'),path=require('node:path');
runMedicalTests(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'));
