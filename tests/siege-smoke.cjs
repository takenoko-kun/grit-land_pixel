// SYS-800 / 801. Exercise actual campaign state and the canonical wall ledger.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').split('<script>')[1].split('</script>')[0];
const core=source.slice(source.indexOf('function createColony('),source.indexOf('// Settlement placement'));
const segment=source.slice(source.indexOf('function segmentClear('),source.indexOf('function pathLength('));
const {createColony,segmentClear}=new Function(segment+core+'\nreturn {createColony,segmentClear};')();
let passed=0;
function check(ok,label){if(!ok)throw Error('FAIL: '+label);passed++;console.log('PASS: '+label);}
const a='settler-1',b='settler-2',c='settler-3';
const layout={camp:{x:4.5,y:5.5},starts:[{x:5.5,y:5.5},{x:6.5,y:4.5},{x:4.5,y:6.5}],sites:[],
  plots:[{id:'r1',x:6.5,y:5.5,kind:'wall'},{id:'r2',x:6.5,y:6.5,kind:'wall'},{id:'gate',x:6.5,y:7.5,kind:'door'}]};
function fresh(){
  const blocked=new Set(),key=(x,y)=>Math.floor(x)+','+Math.floor(y);
  const base=(x,y)=>x>=0&&y>=0&&x<24&&y<24,valid=(x,y)=>base(x,y)&&!blocked.has(key(x,y));
  const clear=(x,y,u,v)=>segmentClear(x,y,u,v,valid);
  const route=(x,y,u,v)=>clear(x,y,u,v)?[{x:Math.floor(u),y:Math.floor(v)}]:[];
  return createColony(layout,route,valid,()=>{},{inBounds:base,baseValid:base,segmentCheck:segmentClear,segmentClear:clear,
    setWall(t,on){if(on)blocked.add(key(t.x,t.y));else blocked.delete(key(t.x,t.y));}});
}
function make(wood=28,stone=12){
  const g=fresh();
  for(const id of [a,b,c]){g.setPriority(id,'off');g.setCleanEnabled(id,false);g.setReaction(id,'ignore');}
  const s=g.snapshot(),inv=s.inventory;
  for(const p of s.plots){
    p.status='built';p.progress=g.defs[p.kind].seconds;
    inv.consumed.wood+=g.defs[p.kind].wood;inv.created.wood+=g.defs[p.kind].wood;
  }
  for(const [kind,amount] of Object.entries({wood,stone}))if(amount){
    inv.created[kind]+=amount;s.stock[kind]+=amount;
    inv.stacks.push({id:'stack-'+inv.nextStackId++,kind,amount,place:'stock',owner:'camp',x:null,y:null});
  }
  if(!g.restore(s)||!g.startCampaign('normal'))throw Error('siege fixture failed');
  return g;
}
const cmd=(g,action,id=a,plot='r1',enemy=null)=>{const r=g.siege.command(action,{id,plot,enemy});return r===true||r?.accepted===true;};
const raw=g=>JSON.stringify(g.snapshot()),state=g=>g.siege.snapshot();
function tick(g,n){for(let i=0;i<n;i++)g.update(1/60);}
function replay(g,n,label){
  const copy=fresh(),v=raw(g);
  check(copy.restore(JSON.parse(v))&&raw(copy)===v,label+' exact save');
  tick(copy,n);tick(g,n);
  check(raw(copy)===raw(g),label+' deterministic resume');
}
function reject(g,edit,label){
  const v=raw(g),bad=JSON.parse(v);
  edit(bad.siege);
  check(!g.restore(bad)&&raw(g)===v,'reject '+label+' atomically');
}
const low=make(1,0),lowState=raw(low);
check(!cmd(low,'engine')&&!cmd(low,'ladder')&&!cmd(low,'tower')&&raw(low)===lowState,'insufficient supplies leave all balances unchanged');
reject(low,s=>s.engine=true,'unpaid siege equipment');
const g=make();
check(g.siege.view().buttons.length===12&&g.siege.view().lines.length<=8,'siege controls fit a single panel');
check(cmd(g,'gate',a,'gate')&&g.plots[2].closed&&cmd(g,'gate',a,'gate')&&!g.plots[2].closed,'gate uses real door admission checks');
check(cmd(g,'ladder')&&!cmd(g,'ladder')&&g.stock.wood===26,'ladder costs two physical wood once');
check(!cmd(g,'climb')&&g.setDraft([a,b],true)&&cmd(g,'climb'),'only a drafted, adjacent defender boards');
check(!cmd(g,'climb',b),'entry reservation excludes second unit');
reject(g,s=>s.posts.push({...s.posts[0],id:b}),'duplicate high reservation');
reject(g,s=>s.posts[0].path=['missing'],'orphaned destination');
replay(g,120,'ladder entry');
check(g.siege.position(g.pawns[0]).z===42&&state(g).posts[0].top==='r1','wall occupancy has a distinct level');
check(!cmd(g,'climb',b)&&cmd(g,'walk',a,'gate'),'occupied top excludes others, connected path accepted');
reject(g,s=>s.posts[0].path=['gate'],'nonadjacent wall jump');
replay(g,60,'wall transit');
check(state(g).posts[0].top==='r2'&&cmd(g,'climb',b),'departed wall becomes available');
tick(g,60);
check(!cmd(g,'down')&&cmd(g,'ladder',a,'gate'),'only equipped exits support a descent');
check(state(g).posts[0].top==='gate'&&cmd(g,'down')&&!state(g).posts.some(r=>r.id===a),'exit restores a legal ground stop');
check(g.setDraft(b,false)&&!state(g).posts.length,'discharge releases a climbing reservation');
const tower=make();
check(tower.setDraft(a,true)&&cmd(tower,'tower')&&!cmd(tower,'climb')&&tower.stock.stone===11,'tower needs time and materials to dock');
reject(tower,s=>s.walls[0].side=4,'invalid approach route');
const start=tower.siege.markers()[0];
replay(tower,120,'tower in transit');
const mid=tower.siege.markers()[0];
check((mid.x!==start.x||mid.y!==start.y)&&!cmd(tower,'climb'),'tower moves before docking');
replay(tower,180,'tower arrival');
check(cmd(tower,'climb'),'docked tower can be boarded');tick(tower,60);
check(state(tower).posts[0].top==='r1'&&tower.spawnEnemy(8,5),'tower reaches wall top');
tick(tower,1);
check(tower.pawns[0].combat.lastAttack?.weapon==='bow'&&tower.enemies[0].hp<100,'high-level combat uses elevated position');
check(tower.injureResident(a,'head',92)&&!state(tower).posts.length,'incapacity vacates a wall');
const reserve=make();
check(cmd(reserve,'approach',c,'r2')&&reserve.pawns[2].combat.drafted,'approach enlists and reserves a reachable ground stop');
replay(reserve,150,'ground approach');
check(cmd(reserve,'ladder',c,'r2')&&cmd(reserve,'climb',c,'r2'),'crew can board from its approach destination');
const battle=make();
check(battle.setDraft(c,true)&&battle.setWeapon(c,'club')&&cmd(battle,'engine'),'siege project draws from unreserved stock');
const id=battle.spawnEnemy(5,4);
check(id&&cmd(battle,'fire',c,'r1',id)&&!cmd(battle,'fire',c,'r1',id)&&battle.stock.stone===8,'one charge and no repeats during cooldown');
check(state(battle).events.length===1&&battle.siege.markers().some(m=>m.label.includes('着弾')),'area warning before resolution');
const shot=battle.siege.markers().find(m=>m.flight).flight;
check(shot.left===180&&shot.origin.x===battle.pawns[2].x&&shot.origin.y===battle.pawns[2].y,'friendly stone starts at assigned operator');
check(!('origin' in state(battle).events[0]),'visual origin stays out of saved events');
reject(battle,s=>s.events[0].x=-1,'invalid impact point');
reject(battle,s=>s.events[0].due+=1,'invalid impact clock');
replay(battle,180,'area event');
check(state(battle).impacts===1&&battle.enemies[0].hp<=52&&battle.pawns[1].body.parts.torso.wound>0&&
  battle.pawns[2].body.parts.torso.wound===0,'area events affect both sides and spare distant units');
check(state(battle).walls.some(w=>w.id==='r1'&&w.hp===50)&&cmd(battle,'repair')&&state(battle).walls[0].hp===100,'repairs cost inventory and restore defense');
check(!battle.siege.markers().some(m=>m.label==='損傷'),'repair removes damage warning');
const assault=make();
check(assault.spawnEnemy(9,5)&&assault.spawnEnemy(7,5)&&assault.spawnEnemy(7,6)&&assault.siege.wave(),'major assault assigns three roles');
tick(assault,120);
check(state(assault).events[0]?.hostile&&state(assault).posts.length===2,'hostile crews launch and occupy separate entries');
check(assault.siege.markers().some(m=>m.flight?.origin&&m.flight.left===180),'hostile stone has a launch point');
replay(assault,120,'enemy tower and ladder');
check(state(assault).posts.some(r=>r.top&&r.id.startsWith('enemy-')),'hostiles occupy the upper level');
tick(assault,60);
check(state(assault).walls.some(w=>w.hp===50),'first hostile hit damages real defenses');
replay(assault,600,'breach');
check(state(assault).breaches>=1&&assault.plots[0].status==='empty'&&assault.snapshot().campaign.expenses.wood>=4,'breach frees a wall without granting free material');
replay(assault,5,'breached gate and wall ledger');
const gate=make();
check(cmd(gate,'gate',a,'gate')&&gate.spawnEnemy(7,7)&&gate.siege.wave(),'closed gate faces an enemy crew');
tick(gate,300);
check(state(gate).walls.some(w=>w.id==='gate'&&w.hp===50),'closed gate takes real damage');
check(gate.setDraft(a,true)&&gate.setWeapon(a,'club')&&cmd(gate,'ladder')&&cmd(gate,'climb'),'defender enters adjacent rampart');
tick(gate,480);
check(cmd(gate,'walk',a,'gate'),'reserve route across weakened gate');
tick(gate,60);
check(state(gate).posts[0].top==='r2'&&state(gate).posts[0].path[0]==='gate','gate route in motion');
replay(gate,60,'occupied wall and closed gate collapse');
check(gate.plots[2].status==='empty'&&!gate.plots[2].closed&&!state(gate).posts.length&&gate.pawns[0].occupiedStop&&
  gate.pawns[0].body.parts.torso.wound>24,'breach opens gate, invalidates reservations and returns injured occupant');
replay(gate,10,'post-fall recovery');
const high=make();
check(high.setDraft(a,true)&&high.setWeapon(a,'club')&&cmd(high,'ladder')&&cmd(high,'climb'),'guard ascends');
tick(high,120);
check(high.siege.visible(high.pawns[0],{x:7.5,y:5.5},1.5)===false&&high.siege.visible(high.pawns[0],{x:6.5,y:8.5},7)===false&&
  high.siege.visible(high.pawns[0],{x:14.5,y:5.5},7)===true,'height limits melee, respects intervening walls and extends sight');
check(high.spawnEnemy(10,9)&&high.spawnEnemy(7,6)&&high.siege.wave(),'hostile crew selects a free wall');
tick(high,240);
check(high.enemies[1]?.hp===100&&state(high).posts.some(p=>p.top==='r2'),'crew reaches the unoccupied platform');
replay(high,65,'upper level encounter');
check(high.enemies[1]?.hp<100&&high.pawns[0].body.parts.torso.wound>0,'both sides engage while on connected wall tops');
console.log(passed+' siege checks passed');
