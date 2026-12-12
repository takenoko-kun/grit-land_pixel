// SYS-404: focused cross-system transitions using unmodified game logic.
'use strict';
function runM4Transitions(html,log=console.log){
  const source=html.split('<script>')[1].split('</script>')[0];
  const create=new Function(source.slice(source.indexOf('function createColony('),source.indexOf('// Settlement placement'))+'\nreturn createColony;')();
  const layout={camp:{x:3.5,y:3.5},starts:[{x:4.5,y:3.5},{x:4.5,y:4.5},{x:3.5,y:4.5}],sites:[],plots:[{id:'mill-1',kind:'mill',x:7.5,y:4.5},{id:'oven-1',kind:'oven',x:7.5,y:6.5}]};
  const valid=(x,y)=>x>=0&&x<20&&y>=0&&y<20,route=(x,y,tx,ty)=>[{x:Math.floor(tx),y:Math.floor(ty)}];
  const make=()=>{const g=create(layout,route,valid,()=>{},{inBounds:valid});for(const p of g.pawns){g.setPriority(p.id,'off');g.setCleanEnabled(p.id,false);}return g;};
  let count=0;const check=(ok,label)=>{if(!ok)throw Error('FAIL: '+label);count++;log('PASS: '+label);};
  const raw=g=>JSON.stringify(g.snapshot()),copy=g=>{const c=make();if(!c.restore(JSON.parse(raw(g)))||raw(c)!==raw(g))throw Error('fresh core restore differs');return c;};
  const until=(g,p,sec=90)=>{for(let i=0;i<sec*60;i++){if(p())return true;g.update(1/60);}return p();};
  const life=['eat','drink','rest','settle'],id='settler-4';
  const member=g=>g.accessionState().people.find(p=>p.id===id);
  const xp=g=>JSON.stringify(g.snapshot().pawns[0].person.skills.farm);
  const g=make(),s=g.snapshot();
  // Paid physical stations and finite supplies; no seeded knowledge/XP.
  for(const p of s.plots){p.status='built';p.progress=p.kind==='mill'?12:16;const n=p.kind==='mill'?6:8;s.inventory.created.wood+=n;s.inventory.consumed.wood+=n;}
  for(const [kind,n] of [['food',500],['water',500],['wood',80]]){
    s.inventory.created[kind]+=n;s.stock[kind]+=n;s.inventory.stacks.push({id:'stack-'+s.inventory.nextStackId++,kind,amount:n,place:'stock',owner:'camp',x:null,y:null});
  }
  check(g.restore(s)&&g.developmentState().unlocked.length===0,'paid stations and initially locked knowledge');
  check(g.welcomeMigrant().accepted&&g.editFarm(true,10,10,10,10,'herb').accepted&&g.setWorkPriority('settler-1','farm',1),'four residents with selected cultivation');
  check(until(g,()=>g.pawns[0].job?.type==='sow'&&g.pawns[0].job.phase==='working'),'founder reaches shared cultivation field');
  for(let i=0;i<60;i++)g.update(1/60);
  check(g.pawns[0].job?.type==='sow'&&g.developmentState().workEarned.medical>0,'actual cultivation has generated nonzero points before interruption');
  // Force the threshold only in a save fixture, then let actual update release the job.
  const low=g.snapshot(),p=low.pawns[0];p.food=0;p.thirst=0;p.rest=15;p.conditions={starvation:100,dehydration:100,exhaustion:100};p.mood.score=10;p.mood.low=29.99;low.social.randomState=0;
  check(g.restore(low),'active-cultivation low mood fixture');
  const skill=xp(g),points=g.developmentState().workEarned.medical;
  g.update(1/60);
  check(g.moodState().people[0].type==='stop'&&g.pawns[0].job?.type!=='sow'&&!g.state().reservations.some(r=>r.pawnId==='settler-1'&&r.siteId===g.farmTiles()[0].id)&&xp(g)===skill&&g.developmentState().workEarned.medical===points,'breakdown releases cultivation before awarding additional XP or points');
  check(g.pawns[0].priorities.farm===1&&raw(copy(g))===raw(g),'breakdown preserves cultivation priority and combined save');
  check(until(g,()=>g.pawns[3].job?.type==='sow'&&g.pawns[3].job.phase==='working',90),'autonomous resident takes released cultivation field');
  const profile=JSON.stringify(g.pawns[3].priorities),job=g.pawns[3].job.jobId;
  check(g.setWorkEnabled(false)&&g.pawns[3].job.jobId===job,'global OFF leaves ongoing autonomous cultivation intact');
  const active=g.snapshot(),bad=JSON.parse(JSON.stringify(active));bad.pawns[3].job.wrongCategory='farm';
  check(!g.restore(bad)&&raw(g)===JSON.stringify(active),'inconsistent cultivation category rejected atomically with autonomous job');
  // Separate exact-boundary fixture; natural 40-day advancement is covered by
  // m4-integration.cjs --year. Do not change gameplay or use demo unlock.
  const late=g.snapshot();late.accession.tick=late.pawns[3].membership.unlockTick-2;
  check(g.restore(late),'deadline fixture during autonomous cultivation with global work OFF');
  const other=copy(g);g.update(1/60);other.update(1/60);
  check(member(g).remainingTicks===1&&member(g).autonomous&&raw(g)===raw(other),'one tick before membership deadline still autonomous');
  const before=g.developmentState().workEarned.medical;
  g.update(1/60);other.update(1/60);
  check(!member(g).autonomous&&member(g).remainingTicks===0&&raw(g)===raw(other)&&(!g.pawns[3].job||life.includes(g.pawns[3].job.type))&&!g.state().reservations.some(r=>r.siteId===g.farmTiles()[0].id&&r.pawnId===id)&&g.developmentState().workEarned.medical===before,'deadline cancels CPU cultivation when work OFF without extra points; exact replay');
  check(JSON.stringify(g.pawns[3].priorities)===profile&&g.setWorkPriority(id,'farm',1)&&raw(copy(g))===raw(g),'newly controllable resident retains profile, accepts commands and saves');
  log(count+' M4 transition checks passed');return count;
}
const fs=require('node:fs'),path=require('node:path');
runM4Transitions(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'));
