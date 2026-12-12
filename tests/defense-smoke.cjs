// SYS-502. Run the game's simulation and line-of-sight code without a renderer.
'use strict';
function runDefenseTests(html,log=console.log){
  const source=html.split('<script>')[1].split('</script>')[0];
  const segment=source.slice(source.indexOf('function segmentClear('),source.indexOf('function pathLength('));
  const core=source.slice(source.indexOf('function createColony('),source.indexOf('// Settlement placement'));
  const {createColony,segmentClear}=new Function(segment+core+'\nreturn {createColony,segmentClear};')();
  const layout={camp:{x:9.5,y:10.5},starts:[{x:10.5,y:10.5},{x:11.5,y:10.5},{x:10.5,y:11.5}],
    sites:[{id:'wood-1',kind:'wood',x:6.5,y:10.5}],plots:[]};
  const ids=['settler-1','settler-2','settler-3'],[a,b,c]=ids;
  const inBounds=(x,y)=>x>=0&&y>=0&&x<24&&y<24;
  // A flat map or two flat halves separated by an impassable column.
  function make(divided=false){
    const valid=(x,y)=>inBounds(x,y)&&(!divided||Math.floor(x)!==13);
    const sight=(x,y,tx,ty)=>segmentClear(x,y,tx,ty,valid);
    const route=(x,y,tx,ty)=>sight(x,y,tx,ty)?[{x:Math.floor(tx),y:Math.floor(ty)}]:[];
    const g=createColony(layout,route,valid,()=>{},{inBounds,segmentClear:sight,segmentCheck:segmentClear});
    for(const id of ids){g.setPriority(id,'off');g.setCleanEnabled(id,false);}
    return g;
  }
  let count=0;
  const check=(ok,label)=>{if(!ok)throw Error('FAIL: '+label);count++;log('PASS: '+label);};
  const raw=g=>JSON.stringify(g.snapshot()),pos=p=>[p.x,p.y].join(',');
  const tick=(g,n=1)=>{for(let t=0;t<n;t++)g.update(1/60);};
  const until=(g,test,n=600)=>{for(let t=0;t<n&&!test();t++)tick(g);return test();};
  const stopsUnique=g=>{
    const claims=[...g.pawns,...g.enemies].flatMap(p=>[p.occupiedStop,p.reservedStop]).filter(Boolean);
    return new Set(claims.map(pos)).size===claims.length;
  };
  function replay(g,n,label){
    const twin=make(),save=raw(g);
    check(twin.restore(JSON.parse(save))&&raw(twin)===save,label+' restores exactly');
    for(let t=0;t<n;t++){
      tick(g);tick(twin);
      if(!stopsUnique(g))throw Error(label+' double-booked stop at tick '+t);
    }
    check(raw(twin)===raw(g),label+' continues deterministically with exclusive stops');
  }
  function reject(g,label,edit){
    const save=raw(g),bad=JSON.parse(save);edit(bad);
    check(!g.restore(bad)&&raw(g)===save,'atomic save rejection: '+label);
  }

  // Orders are valid even on a peaceful map. Releasing a draft reevaluates work.
  const g=make(),first=g.pawns[0];
  check(g.defenseState().drafted===0&&g.pawns.every(p=>p.combat.reaction==='flee'&&!p.combat.drafted),'founder defense defaults');
  check(g.setWorkPriority(a,'wood',1)&&until(g,()=>first.job?.type==='gather'),'active job reserves a gathering site');
  const job=first.job.jobId,working=raw(g);
  check(!g.orderAttack([a,b],'unknown')&&!g.setDraft([a,'unknown'],true)&&raw(g)===working,'bad target or resident retains work and reservations');
  reject(g,'ordinary work and draft together',s=>s.pawns[0].combat.drafted=true);
  check(g.setDraft(a,true)&&g.defenseState().drafted===1&&!first.job&&!first.reservedStop&&!g.state().reservations.length,'draft interrupts the job and releases its claims');
  check(g.manualClean(a,3,3).reason==='DEFENDING'&&!g.medicalState().people[0].canRest,'guard cannot start manual work or recuperation');
  check(g.setDraft(ids,true)&&g.defenseState().drafted===3,'draft a mixed group before enemies arrive');
  check(g.moveResidents(ids,7,6).every(r=>r.accepted)&&g.pawns.every(p=>p.reservedStop)&&stopsUnique(g),'group deployment reserves separate stops');
  const reservedSave=raw(g);
  check(!g.spawnEnemy(7,6)&&!g.spawnEnemy(10,10)&&!g.spawnEnemy(-1,2)&&raw(g)===reservedSave,'spawn cannot steal a reserved or occupied tile, or leave the map');
  tick(g,20);replay(g,300,'group deployment');
  check(g.pawns.every(p=>p.occupiedStop&&!p.job&&!p.reservedStop)&&g.defenseState().drafted===3,'deployed residents hold position without choosing work');
  check(g.setDraft([b,c],false)&&g.defenseState().drafted===1&&g.setDraft(a,false)&&g.defenseState().drafted===0,'release updates the derived count immediately');
  check(until(g,()=>first.job?.type==='gather')&&first.job.jobId!==job&&first.priorities.wood===1,'return to a newly selected job under the original priorities');

  const migrant=make(),join=migrant.welcomeMigrant(),group=[a,join.id];
  check(join.accepted&&migrant.autonomous(migrant.pawns[3]),'newcomer is autonomous');
  const threat=migrant.spawnEnemy(7,10),before=raw(migrant);
  reject(migrant,'flight without movement',v=>v.pawns[0].combat.response='flee');
  check(threat&&!migrant.setDraft(group,true)&&!migrant.orderAttack(group,threat)&&!migrant.setWeapon(group,'club')&&
    !migrant.setReaction(group,'ignore')&&raw(migrant)===before,'mixed autonomous commands fail before mutating any founder');
  reject(migrant,'drafting an autonomous resident',s=>s.pawns[3].combat.drafted=true);
  check(until(migrant,()=>migrant.pawns[3].combat.response==='flee',90)&&migrant.defenseState().drafted===0,'CPU newcomer can respond without player control');
  replay(migrant,50,'autonomous flight');
  reject(migrant,'scripted move disguised as autonomous flight',s=>s.pawns[3].job.orderId=1);
  reject(migrant,'autonomous weapon override',s=>s.pawns[3].combat.weapon='club');

  const m=make(),walker=m.pawns[0],far=m.spawnEnemy(22,22);
  check(far&&m.orderAttack([a,b],far)&&m.defenseState().drafted===2&&walker.combat.target===far,'targeting an enemy drafts the group and records its target');
  tick(m,30);
  check(pos(walker)===pos(layout.starts[0])&&!walker.combat.lastAttack&&m.enemies[0].hp===100,'out-of-range defenders never chase');
  check(m.moveResidents(a,4,4)[0].accepted&&!walker.combat.target,'deployment clears a previous explicit target');
  const reserved=()=>JSON.stringify([walker.job,walker.path,walker.reservedStop]),previous=reserved();
  check(m.orderAttack(a,far)&&walker.combat.target===far&&m.moveResidents(a,4,4)[0].accepted&&
    !walker.combat.target&&previous===reserved(),'repeating a destination clears the target without replacing the route or stop');
  check(m.orderAttack(a,far)&&m.cancelResidentAction(a)&&!walker.combat.target&&!walker.reservedStop,'cancel deployment clears the attack and move reservation');
  check(m.orderAttack(a,far)&&m.cancelResidentAction(a)&&!walker.combat.target&&walker.combat.drafted,'cancel a stationary target while staying drafted');
  check(m.moveResidents(a,4,4)[0].accepted&&m.setDraft(a,false)&&!walker.reservedStop&&!walker.job,'release abandons active deployment');
  check(m.injureResident(b,'torso',90)&&m.defenseState().drafted===0&&!m.pawns[1].combat.target,'incapacity clears draft and target');
  reject(m,'incapacitated defender',s=>s.pawns[1].combat.drafted=true);
  const disabled=raw(m);
  check(!m.setDraft([a,b],true)&&!m.orderAttack([a,b],far)&&raw(m)===disabled,'downed member rejects the entire order');
  check(m.setDraft(c,true)&&m.injureResident(c,'head',100)&&!m.setDraft(c,true)&&m.defenseState().drafted===0,'death clears draft and prevents reenlistment');
  reject(m,'dead defender',s=>s.pawns[2].combat.drafted=true);
  replay(m,30,'incapacity and death during pursuit');
  const mood=make(),low=mood.snapshot();
  low.pawns[0].mood.score=10;low.pawns[0].mood.low=mood.moodState().rules.lowSeconds-.01;
  check(mood.restore(low)&&mood.setDraft(a,true)&&mood.moveResidents(a,3,4)[0].accepted,'deployed resident approaches a breakdown');
  tick(mood);
  check(mood.controlReason(mood.pawns[0])==='BREAKDOWN'&&!mood.defenseState().drafted&&!mood.pawns[0].reservedStop&&
    !mood.setDraft([a,b],true),'breakdown releases defense orders and suspends new commands');
  replay(mood,30,'breakdown');

  // Real material reservations, cargo and patient claims must survive interruptions.
  const haul=make(),s=haul.snapshot();
  s.inventory.created.wood+=4;
  s.inventory.stacks.push({id:'stack-'+s.inventory.nextStackId++,kind:'wood',amount:4,place:'ground',owner:null,x:5.5,y:8.5});
  check(haul.restore(s)&&haul.setWorkPriority(a,'haul',1)&&until(haul,()=>haul.pawns[0].cargo),'real cargo in transit');
  const stack=haul.pawns[0].cargo.stackId,enemy=haul.spawnEnemy(21,21);
  check(haul.orderAttack(a,enemy)&&!haul.pawns[0].cargo&&!haul.inventoryView().destinationReservations.length&&
    haul.groundStacks().some(q=>q.id===stack&&q.amount===4)&&haul.inventoryView().consumed.wood===0,'auto-draft drops the original stack and releases its destination');
  replay(haul,10,'automatic draft with released cargo');
  for(const id of [a,b]){
    const care=make();
    check(care.injureResident(a,'leftArm',40)&&care.setWorkPriority(b,'doctor',1)&&until(care,()=>care.pawns[1].job?.patientId===a),'treatment starts before draft of '+id);
    check(care.setDraft(id,true)&&!care.pawns[1].job&&!care.medicalState().people[0].doctor,'drafting '+id+' releases treatment immediately');
    replay(care,60,'interrupted treatment for '+id);
    check(!care.pawns[1].job&&care.setDraft(id,false)&&until(care,()=>care.pawns[1].job?.patientId===a),'care resumes only after discharge of '+id);
  }

  const bow=make(),archer=bow.pawns[0],friend=bow.pawns[1];
  bow.setReaction([b,c],'ignore');
  const target=bow.spawnEnemy(16,10);
  check(target&&bow.setWeapon(a,'bow')&&bow.setDraft(a,true)&&until(bow,()=>archer.combat.lastAttack,90),'stationary defender automatically fires at a visible threat');
  const shot=archer.combat.lastAttack;
  check(shot.weapon==='bow'&&shot.dx>0&&shot.tick<=bow.snapshot().accession.tick&&bow.enemies[0].hp<100&&
    bow.healthOf(friend).score===100,'an ally between archer and enemy takes no friendly damage');
  const hp=bow.enemies[0].hp;
  replay(bow,10,'attack cooldown and direction');
  check(bow.enemies[0].hp===hp,'save and resume does not reset cooldown');
  reject(bow,'future attack tick',v=>v.pawns[0].combat.lastAttack.tick=v.accession.tick+1);
  reject(bow,'zero-length attack direction',v=>Object.assign(v.pawns[0].combat.lastAttack,{dx:0,dy:0}));
  reject(bow,'invalid attack kind',v=>v.pawns[0].combat.lastAttack.weapon='other');
  reject(bow,'invalid enemy health',v=>v.defense.enemies[0].hp=-1);
  reject(bow,'duplicate enemy identity',v=>v.defense.enemies.push({...v.defense.enemies[0]}));
  reject(bow,'out-of-map enemy',v=>v.defense.enemies[0].x=-1);
  reject(bow,'pursuit path missing its destination',v=>v.defense.enemies[0].path=[]);
  reject(bow,'pursuit path claims a resident stop',v=>{
    const enemy=v.defense.enemies[0],stop=v.pawns[0].occupiedStop;
    enemy.reservedStop={...stop};enemy.path=[{x:Math.floor(stop.x),y:Math.floor(stop.y)}];
  });
  const projected=bow.defenseState();
  projected.people[0].lastAttack.tick=0;projected.enemies[0].path.length=0;
  check(archer.combat.lastAttack.tick>0&&bow.enemies[0].path.length>0,'view data cannot mutate attack timing or pursuit');
  check(bow.orderAttack(ids,target)&&until(bow,()=>!bow.enemies.length,900)&&bow.pawns.every(p=>p.combat.target===null)&&
    bow.defenseState().drafted===3,'enemy defeat clears targets without discharging defenders');
  check(!bow.orderAttack(ids,target)&&!bow.state().stopReservations.some(r=>r.pawnId===target)&&
    !bow.state().stopOccupancy.some(r=>r.pawnId===target),'defeated enemy leaves no target or stop claims');
  replay(bow,60,'post-combat guard duty');

  for(const [y,hit] of [[7,1],[10,0]]){
    const pair=make();pair.setReaction([b,c],'ignore');
    pair.spawnEnemy(14,y);
    const rear=pair.spawnEnemy(16,10);
    check(pair.orderAttack(a,rear)&&until(pair,()=>pair.pawns[0].combat.lastAttack,90)&&
      pair.enemies[hit].hp<100&&pair.enemies[1-hit].hp===100,
      hit?'explicit target takes priority over a nearer enemy':'an intervening hostile intercepts the shot');
  }
  const march=make();
  march.setReaction([b,c],'ignore');march.setDraft(a,true);march.spawnEnemy(16,10);
  check(march.moveResidents(a,10,8)[0].accepted,'deployment under threat');
  tick(march,15);
  check(march.pawns[0].reservedStop&&!march.pawns[0].combat.lastAttack&&until(march,()=>march.pawns[0].combat.lastAttack,100)&&
    !march.pawns[0].job&&pos(march.pawns[0])==='10.5,8.5','defender waits for arrival before engaging');

  const wall=make(true);
  check(wall.setDraft(ids,true)&&wall.spawnEnemy(15,10),'opponents on opposite sides of a barrier');
  tick(wall,180);
  check(wall.enemies[0].hp===100&&wall.enemies[0].x>=14&&wall.pawns.every(p=>!p.combat.lastAttack&&wall.healthOf(p).score===100),'impassable terrain blocks fire and pursuit');
  const club=make();
  club.setReaction([b,c],'ignore');
  check(club.setWeapon(a,'club')&&club.setDraft(a,true)&&club.spawnEnemy(5,10),'melee defender holds a position');
  tick(club,10);
  check(!club.pawns[0].combat.lastAttack&&club.enemies[0].hp===100,'melee does not reach distant threats');
  check(until(club,()=>club.pawns[0].combat.lastAttack?.weapon==='club')&&club.enemies[0].hp<100,'melee engages once the enemy approaches');
  check(until(club,()=>club.healthOf(club.pawns[0]).body.parts.some(p=>p.severity>0)),'enemy contact produces a real body injury');
  reject(club,'hostile attack with unsupported equipment',v=>v.defense.enemies[0].lastAttack.weapon='bow');
  replay(club,180,'melee and injury');

  const change=make();
  change.setReaction([b,c],'ignore');change.setDraft(a,true);change.spawnEnemy(9,9);
  check(until(change,()=>change.pawns[0].combat.lastAttack?.weapon==='bow')&&change.setWeapon(a,'club')&&
    change.setDraft(a,false)&&change.setDraft(a,true),'change equipment and redraft while an enemy is adjacent');
  const firstHit=change.enemies[0].hp;
  replay(change,90,'equipment change');
  check(change.enemies[0].hp===firstHit&&until(change,()=>change.pawns[0].combat.lastAttack?.weapon==='club',90),
    'change of equipment preserves the previous attack wait before the next hit');

  const response=make(),[fighter,runner,worker]=response.pawns;
  check(response.setReaction(a,'fight')&&response.setReaction(c,'ignore')&&response.setWorkPriority(c,'wood',1)&&
    until(response,()=>worker.job?.type==='gather'),'individual response profiles and real civilian work');
  const workId=worker.job.jobId;
  check(response.spawnEnemy(15,10)&&until(response,()=>fighter.combat.response==='fight'&&runner.combat.response==='flee',90),'fight and flee trigger independently');
  check(!worker.combat.response&&worker.job?.jobId===workId&&response.defenseState().drafted===0,'ignore keeps the same job and self-defense never counts as a draft');
  check(runner.reservedStop&&!runner.combat.lastAttack&&pos(fighter)===pos(layout.starts[0]),'flight reserves a destination while counterattack stays put');
  const escape=pos(runner.reservedStop);
  replay(response,15,'simultaneous reactions');
  check(runner.reservedStop&&pos(runner.reservedStop)===escape&&!runner.combat.lastAttack&&
    until(response,()=>fighter.combat.lastAttack,90),'flight keeps its stop and only the counterattacker fires');
  reject(response,'unknown reaction',v=>v.pawns[2].combat.reaction='other');
  reject(response,'response conflicts with reaction',v=>v.pawns[1].combat.reaction='ignore');
  reject(response,'drafted while fleeing',v=>v.pawns[1].combat.drafted=true);
  reject(response,'unknown weapon',v=>v.pawns[0].combat.weapon='other');
  reject(response,'unknown target',v=>v.pawns[0].combat.target='missing');
  check(response.setDraft(b,true)&&!runner.combat.response&&!runner.reservedStop,'draft overrides active flight');
  const exposed=make();
  check(exposed.setReaction(ids,'ignore')&&exposed.spawnEnemy(9,11)&&until(exposed,()=>exposed.pawns.some(p=>exposed.healthOf(p).score<100))&&
    exposed.pawns.every(p=>!p.combat.response&&!p.combat.lastAttack),'ignore grants no protection from injury');
  log(count+' defense checks passed');return count;
}
const fs=require('node:fs'),path=require('node:path');
runDefenseTests(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'));
