// SYS-500: injury, incapacity, death and save integrity (unmodified game core).
'use strict';
function runBodyTests(html,log=console.log){
  const source=html.split('<script>')[1].split('</script>')[0];
  const create=new Function(source.slice(source.indexOf('function createColony('),source.indexOf('// Settlement placement'))+'\nreturn createColony;')();
  const layout={camp:{x:3.5,y:3.5},starts:[{x:4.5,y:3.5},{x:4.5,y:4.5},{x:3.5,y:4.5}],sites:[],plots:[{id:'mill-1',kind:'mill',x:7.5,y:4.5},{id:'wall-1',kind:'wall',x:9.5,y:4.5}]};
  const valid=(x,y)=>x>=0&&x<20&&y>=0&&y<20,route=(x,y,tx,ty)=>[{x:Math.floor(tx),y:Math.floor(ty)}];
  const make=()=>{const g=create(layout,route,valid,()=>{},{inBounds:valid});for(const p of g.pawns){g.setPriority(p.id,'off');g.setCleanEnabled(p.id,false);}return g;};
  let count=0;const check=(ok,label)=>{if(!ok)throw Error('FAIL: '+label);count++;log('PASS: '+label);};
  const raw=g=>JSON.stringify(g.snapshot()),copy=g=>{const c=make();if(!c.restore(JSON.parse(raw(g)))||raw(c)!==raw(g))throw Error('fresh core restore differs');return c;};
  const until=(g,p,sec=90)=>{for(let i=0;i<sec*60;i++){if(p())return true;g.update(1/60);}return p();};
  const id='settler-1',p=g=>g.pawns[0],hp=g=>g.healthOf(p(g)),damage=(g,part,n)=>g.injureResident(id,part,n);
  const mint=(s,kind,n,place='stock',owner='camp',point=null)=>{s.inventory.created[kind]+=n;if(place==='stock')s.stock[kind]+=n;s.inventory.stacks.push({id:'stack-'+s.inventory.nextStackId++,kind,amount:n,place,owner,x:point?.x??null,y:point?.y??null});};
  const supplies=g=>{const s=g.snapshot();mint(s,'food',500);mint(s,'water',500);return g.restore(s);};
  const ledger=g=>g.inventoryView().summary.every(r=>r.total+r.consumed===g.inventoryView().created[r.kind]);
  const g=make(),clean=raw(g);
  check(hp(g).body.parts.length===6&&hp(g).score===100&&hp(g).moveFactor===1&&hp(g).workFactor===1,'healthy six-part model preserves prior abilities');
  for(const args of [['bad','head',10],[id,'eye',10],[id,'head',-1],[id,'head',NaN],[id,'head',101]])check(!g.injureResident(...args)&&raw(g)===clean,'invalid injury is rejected without mutation');
  check(damage(g,'leftArm',40)&&hp(g).workFactor===.8&&hp(g).moveFactor===1,'arm damage selectively reduces work');
  check(damage(g,'leftLeg',60)&&hp(g).moveFactor===.7&&hp(g).body.parts.find(q=>q.id==='leftLeg').scar===10,'leg injury reduces movement and severe wound leaves scar');
  check(hp(g).body.parts.find(q=>q.id==='leftLeg').wound===50&&hp(g).score<100,'scar is converted from injury without extra damage');
  const projected=hp(g).body;projected.parts[0].wound=100;check(p(g).body.parts.head.wound===0,'body view cannot modify model');
  check(supplies(g)&&raw(copy(g))===raw(g),'injured body persists exactly through save');
  const before=p(g).body.parts.leftLeg.wound;
  for(let i=0;i<600;i++)g.update(1/60);
  check(p(g).body.parts.leftLeg.wound<before&&p(g).body.parts.leftLeg.scar===10&&hp(g).moveFactor>.7,'natural recovery improves function but preserves scar');
  check(damage(g,'rightArm',100)&&p(g).body.parts.rightArm.missing&&hp(g).workFactor<.5,'limb loss cannot heal as ordinary wound');
  check(!damage(g,'rightArm',10)&&raw(copy(g))===raw(g),'missing limb rejects repeat damage and survives save');
  const m=make();check(m.moveResidents(id,12.5,10.5)[0].accepted,'moving resident owns a destination');
  m.update(1/60);
  check(damage(m,'torso',85)&&hp(m).body.status==='down'&&hp(m).workFactor===0&&hp(m).moveFactor===0,'serious vital wound incapacitates');
  check(!p(m).job&&!p(m).reservedStop&&!p(m).walking&&m.controlReason(p(m))==='DOWNED','incapacity cancels movement and releases destination');
  check(!m.moveResidents(id,5.5,6.5)[0].accepted&&!m.setWorkPriority(id,'build',1),'incapacitated resident rejects direct orders');
  check(raw(copy(m))===raw(m),'incapacitated moving resident roundtrips');
  check(until(m,()=>hp(m).body.status==='alive',2)&&m.controlReason(p(m))===null,'recovery re-enables movement');
  const c=make(),s=c.snapshot();mint(s,'wood',4,'ground',null,{x:8.5,y:4.5});
  check(c.restore(s)&&c.setWorkPriority(id,'haul',1)&&until(c,()=>!!p(c).cargo),'resident carries physical stack');
  const cargo={...p(c).cargo};
  check(damage(c,'head',100)&&hp(c).body.status==='dead'&&hp(c).score===0,'fatal vital wound kills resident');
  check(!p(c).job&&!p(c).cargo&&!p(c).occupiedStop&&!p(c).reservedStop&&c.groundStacks().some(q=>q.id===cargo.stackId&&q.amount===cargo.amount)&&ledger(c),'death releases stops, job and exact carried goods');
  check(c.controlReason(p(c))==='DEAD'&&!c.setWorkPriority(id,'haul',1)&&!damage(c,'head',1),'death is irreversible and orders are rejected');
  const frozen=JSON.stringify(p(c).body),food=p(c).food;
  for(let i=0;i<180;i++)c.update(1/60);
  check(JSON.stringify(p(c).body)===frozen&&p(c).food===food&&raw(copy(c))===raw(c),'dead body and needs remain stable on later ticks and restore');
  const r=make(),rs=r.snapshot();rs.plots[0].status='built';rs.plots[0].progress=12;rs.inventory.created.wood+=6;rs.inventory.consumed.wood+=6;
  check(r.restore(rs)&&r.editFarm(true,10,10,10,10,'herb').accepted&&r.setWorkPriority(id,'farm',1)&&until(r,()=>p(r).job?.type==='sow'&&p(r).job.phase==='working'),'actual cultivation job owns a field');
  check(damage(r,'leftLeg',100)&&damage(r,'rightLeg',100)&&hp(r).body.status==='down'&&!p(r).job&&!r.state().reservations.some(q=>q.pawnId===id),'bilateral loss cancels real cultivation reservation');
  const points=r.developmentState().workEarned.medical;for(let i=0;i<120;i++)r.update(1/60);
  check(r.developmentState().workEarned.medical===points&&r.setWorkPriority('settler-2','farm',1)&&until(r,()=>r.pawns[1].job?.type==='sow'),'no phantom progress and another resident can claim released field');
  const good=raw(c);
  for(const mutate of [b=>delete b.parts.leftLeg,b=>b.parts.head.missing=true,b=>b.parts.leftArm.wound=-1,b=>b.parts.leftArm.scar=31,b=>b.deathTick=null,b=>b.deathTick=1e12]){
    const bad=JSON.parse(good);mutate(bad.pawns[0].body);check(!c.restore(bad)&&raw(c)===good,'invalid body save rejected atomically');
  }
  const a=copy(r),b=copy(r);for(let i=0;i<1800;i++){a.update(1/60);b.update(1/60);if(i%300===0)check(raw(a)===raw(copy(b)),'injured deterministic replay / save checkpoint');}
  check(raw(a)===raw(b)&&ledger(a),'injured simulation retains deterministic inventory balance');
  log(count+' body checks passed');return count;
}
const fs=require('node:fs'),path=require('node:path');
runBodyTests(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'));
