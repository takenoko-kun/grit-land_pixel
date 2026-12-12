// SYS-504. Use the real campaign clock and enemy AI, including the automatic pause.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const script=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').split('<script>')[1].split('</script>')[0];
const core=script.slice(script.indexOf('function createColony('),script.indexOf('// Settlement placement'));
const segment=script.slice(script.indexOf('function segmentClear('),script.indexOf('function pathLength('));
const {createColony,segmentClear}=new Function(segment+core+'\nreturn {createColony,segmentClear};')();
// With the slower walk, place the doctor and ward near the gathering site.
const layout={camp:{x:8.5,y:10.5},starts:[{x:10.5,y:10.5},{x:13.5,y:9.5},{x:6.5,y:11.5}],
  sites:[{id:'wood-1',kind:'wood',x:12.5,y:10.5}],plots:[{id:'ward',kind:'bed',x:13.5,y:8.5}]};
const valid=(x,y)=>x>=0&&y>=0&&x<30&&y<30;
const clear=(x,y,u,v)=>segmentClear(x,y,u,v,valid);
const route=(x,y,u,v)=>clear(x,y,u,v)?[{x:Math.floor(u),y:Math.floor(v)}]:[];
let pauses=0,checks=0;
function make(){
  return createColony(layout,route,valid,()=>{},{inBounds:valid,baseValid:valid,segmentCheck:segmentClear,
    segmentClear:clear,pauseWorld(){pauses++;}});
}
function check(ok,label){if(!ok)throw Error('FAIL: '+label);checks++;console.log('PASS: '+label);}
const g=make(),[patient,doctor,guard]=g.pawns;
for(const p of g.pawns){g.setPriority(p.id,'off');g.setCleanEnabled(p.id,false);g.setReaction(p.id,'ignore');}
// Prepare one bed and reserves. All timing, wounds, enemy HP and care come from play.
const s=g.snapshot(),inv=s.inventory;
s.plots[0].status='built';s.plots[0].progress=g.defs.bed.seconds;
inv.consumed.wood+=g.defs.bed.wood;inv.created.wood+=g.defs.bed.wood;
for(const kind of ['food','water']){
  inv.created[kind]+=100;s.stock[kind]+=100;
  inv.stacks.push({id:'stack-'+inv.nextStackId++,kind,amount:100,place:'stock',owner:'camp',x:null,y:null});
}
check(g.restore(s)&&g.startCampaign('hard'),'supplied settlement starts on hard difficulty');
const due=g.campaignState().next;
function step(game=g){game.update(1/60);}
function advance(n){for(let i=0;i<n;i++)step();}
// Run the exact speed loop used by frameTick, with the renderer left out.
const frameStart=script.indexOf('function frameTick(');
const frame=new Function('colony','simSpeed','dt','tick',script.slice(
  script.indexOf('for(let i=0;i<simSpeed',frameStart),script.indexOf('updatePalette()',frameStart)));
const raw=game=>JSON.stringify(game.snapshot());
function replay(label,n=6){
  const v=raw(g),copy=make();
  check(copy.restore(JSON.parse(v))&&raw(copy)===v,label+' round-trip');
  for(let i=0;i<n;i++){step();step(copy);}
  check(raw(g)===raw(copy),label+' deterministic continuation');
}
function until(predicate,seconds,label){
  for(let i=0;i<seconds*60&&!predicate();i++)step();
  check(predicate(),label);
}
advance(due-90);
check(g.setWorkPriority(patient.id,'wood',1),'worker assigned before raid');
advance(88);
check(!g.raidDue()&&!pauses,'no premature trigger');
frame(g,6,1/60,()=>step());
check(g.campaignState().tick===due&&pauses===1&&g.enemies.length===3&&
  g.campaignState().phase==='attack','6x frame stops on exact scheduled raid tick');
check(!g.raidDue()&&pauses===1&&g.enemies.length===3,'opening the encounter twice cannot duplicate a wave');
replay('paused raid',60);
advance(27*60);
check(patient.job?.type==='gather'&&patient.body.parts.head.wound>0&&
  g.enemies.some(e=>e.lastAttack),'real attackers injure worker on a gathering job');
check(g.setDraft(guard.id,true),'guard deployed during the attack');
until(()=>g.down(patient),20,'incoming attacks incapacitate the worker');
check(!patient.job&&!patient.cargo&&!patient.reservedStop&&!g.state().reservations.some(r=>r.pawnId===patient.id)&&
  !g.setDraft(patient.id,true),'incapacity interrupts work and releases reservations');
replay('incapacity');
check(g.setWorkPriority(doctor.id,'doctor',1),'enable care under attack');
until(()=>doctor.job?.type==='rescuePickup',3,'doctor claims the downed worker');
check(doctor.job.patientId===patient.id&&g.state().reservations.some(r=>r.pawnId===doctor.id&&r.siteId==='ward'),
  'rescue reserves the patient and the available bed');
until(()=>g.carriedBy(patient)===doctor,8,'doctor starts carrying');
const active=raw(g),forged=JSON.parse(active);
forged.pawns[1].job.patientId=guard.id;
check(!g.restore(forged)&&raw(g)===active,'invalid rescue save rejected without interrupting combat');
const x=patient.x;
replay('carry during raid',30);
check(patient.x!==x&&patient.x===doctor.x&&patient.y===doctor.y&&!patient.occupiedStop&&patient.waitingStop,
  'carried patient moves without a duplicate stop');
until(()=>g.medicalState().rescued===1,10,'delivery to bed');
check(patient.x===layout.plots[0].x&&patient.y===layout.plots[0].y&&patient.occupiedStop&&
  patient.medical.resting&&!g.carriedBy(patient),'patient admitted for recuperation');
until(()=>doctor.job?.type==='medicalTreat'&&doctor.job.phase==='working',8,'doctor begins bedside treatment');
const part=patient.body.parts[doctor.job.medicalPart],before=part.wound;
replay('bedside treatment',60);
until(()=>g.medicalState().treated===1,20,'completed treatment');
check(before-part.wound>8&&doctor.medical.xp>0&&!g.down(patient),'treatment reduces the wound and patient regains mobility');
check(g.setDraft(doctor.id,true),'doctor joins guard after treatment');
until(()=>g.campaignState().phase==='peace',45,'guard and doctor repel the wave before its timeout');
check(!g.enemies.length&&g.pawns.every(p=>!g.dead(p))&&g.campaignState().waves===1&&pauses===1,'all residents survive one scheduled wave');
check(g.setDraft([doctor.id,guard.id],false)&&g.setWorkPriority(doctor.id,'doctor',0)&&
  g.setRecuperation(patient.id,false),'stand down and end recuperation');
until(()=>patient.job?.type==='gather',100,'former patient returns to the assigned job');
check(patient.job.siteId==='wood-1'&&patient.priorities.wood===1&&!patient.medical.resting,'original work priority and site retained');
replay('return to work',60);
const timber=g.sites[0].amount;
until(()=>g.sites[0].amount<timber,150,'recovered worker completes a gathering cycle');
check(g.inventoryView().summary.every(r=>r.total+r.consumed===g.inventoryView().created[r.kind]),'resource totals balance after interrupted work');
console.log(checks+' raid and medical integration checks passed');
