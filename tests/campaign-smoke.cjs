// SYS-503 / 802 / 803. The real frame scheduler runs on the generated map in colony-smoke.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const core=html.slice(html.indexOf('function createColony('),html.indexOf('// Settlement placement'));
const factory=s=>new Function(s+'\nreturn createColony;')();
const create=factory(core);
let count=0;
function check(ok,label){assert.ok(ok,label);console.log('PASS: '+label);count++;}
const layout={camp:{x:17.5,y:16.5},starts:[{x:17.5,y:17.5},{x:18.5,y:17.5},{x:17.5,y:18.5}],plots:[],sites:[]};
const valid=(x,y)=>x>=0&&y>=0&&x<36&&y<36;
function fresh(builder=create){
  const stops=[];
  const g=builder(layout,(x,y,u,v)=>valid(u,v)?[{x:Math.floor(u),y:Math.floor(v)}]:[],valid,()=>{},
    {baseValid:valid,inBounds:valid,pauseWorld(s){stops.push(s);}});
  g.stops=stops;
  return g;
}
function advance(g,n){for(let i=0;i<n;i++)g.update(1/60);}
function clone(g,builder=create){
  const h=fresh(builder);
  assert.equal(h.restore(JSON.parse(JSON.stringify(g.snapshot()))),true);
  assert.deepEqual(h.snapshot(),g.snapshot());return h;
}
function bad(g,edit,label){
  const before=g.snapshot(),v=structuredClone(before);edit(v);
  check(!g.restore(v),'reject '+label);assert.deepEqual(g.snapshot(),before);
}
function lose(g){
  for(const p of g.pawns)if(!g.dead(p))assert.ok(g.injureResident(p.id,'torso',100));
  g.checkDefeat();
}
let stock;
for(const [name,seconds,size,limit] of [['easy',900,1,3],['normal',600,2,7],['hard',420,3,12]]){
  const g=fresh();
  check(!g.startCampaign('invalid')&&!g.startCampaign('__proto__')&&g.startCampaign(name,235)&&!g.startCampaign('hard'),'lock difficulty '+name);
  const s=g.snapshot();stock??=s.stock;assert.deepEqual(s.stock,stock);
  check(s.pawns.length===3&&new Set(s.pawns.map(p=>p.person.trait)).size===3,'three distinct founders, same resources '+name);
  check(!g.raidDue()&&g.campaignState().next===seconds*60,'initial grace '+name);
  s.accession.tick=seconds*60-1;assert.ok(g.restore(s));assert.ok(!g.raidDue());advance(g,1);
  check(g.raidDue()&&!g.raidDue()&&g.enemies.length===size&&g.stops.length===1,'scheduled exactly once '+name);
  const h=clone(g);advance(g,120);advance(h,120);
  assert.deepEqual(h.snapshot(),g.snapshot());
  check(h.campaignState().waves===1,'reload during attack '+name);
  const future=fresh();future.startCampaign(name);
  const late=future.snapshot();late.accession.tick=72000*40;late.campaign.next=late.accession.tick;
  check(future.restore(late)&&future.campaignState().upcoming.stage===limit&&future.raidDue()&&future.enemies.length<=5,'stage ceiling '+name);
}
{
  const camp=fresh();camp.startCampaign('easy');
  const s=camp.snapshot(),inv=s.inventory;
  for(let i=0;i<110;i++){
    const row={id:'stack-'+inv.nextStackId++,kind:'water',amount:1,place:'stock',owner:'camp',x:null,y:null};
    if(i%2)row.risk=.18;
    inv.stacks.push(row);inv.created.water++;s.stock.water++;
  }
  s.accession.tick=3599;
  check(camp.restore(s),'restore multi-lot water reserves');
  advance(camp,1);
  const water=camp.snapshot().inventory.stacks.filter(q=>q.place==='stock'&&q.kind==='water');
  check(water.length===2&&water.find(q=>q.risk)?.amount===55&&camp.stock.water===122,'consolidation retains quantities and separates quality');
  clone(camp);
}
const g=fresh();g.startCampaign('hard');
const late=g.snapshot();late.accession.tick=144000;late.campaign.next=144000;
late.campaign.waves=3;late.campaign.attackAt=118800;
check(g.restore(late)&&g.raidDue()&&g.campaignState().major&&g.enemies.length===7,'fourth wave deploys a large battle');
const started=clone(g);
bad(started,s=>s.campaign.major=false,'unmarked major attack');
bad(started,s=>s.campaign.waves=-1,'negative wave number');
bad(started,s=>s.campaign.firstClear=500,'unearned victory');
bad(started,s=>s.campaign.next=Number.MAX_SAFE_INTEGER,'invalid future timer');
bad(started,s=>s.campaign.expenses.stone=1,'unbacked expense');
bad(started,s=>s.campaign.history.ticks=1,'unearned time on archived roster');
bad(started,s=>s.campaign.phase='waiting','waiting with survivors');
bad(started,s=>s.campaign.critical['settler-500']=12,'unknown critically ill resident');
const withdrawal=started.snapshot();
withdrawal.campaign.attackAt=withdrawal.accession.tick-10799;
assert.ok(started.restore(withdrawal));advance(started,1);
check(started.campaignState().phase==='peace'&&!started.campaignState().majorWins&&!started.enemies.length,'timeout does not award victory');
clone(started);
check(g.injureResident('settler-1','torso',90)&&g.campaignState().living===3&&!g.checkDefeat(),'incapacity alone is not defeat');
lose(g);
const c=g.campaignState();
check(c.phase==='defeat'&&c.scores.length===1&&c.scores[0].days===2&&!c.majorWins&&!g.enemies.length,'score and defeat recorded once');
check(!g.raidDue()&&!g.checkDefeat()&&!g.manage('campaign','dismiss'),'cannot continue an ended battle');
const h=clone(g);advance(h,120);
check(h.campaignState().tick===144000&&h.manage('campaign','restart')&&!h.waitForSettlers(),'freeze until one explicit restart');
advance(h,1799);const again=clone(h);
check(h.campaignState().living===0&&h.campaignState().phase==='waiting','wait retained until final tick');
advance(h,1);advance(again,1);assert.deepEqual(h.snapshot(),again.snapshot());
const p=h.pawns.at(-1);
check(h.campaignState().living===1&&h.campaignState().phase==='peace'&&p.membership.origin==='resettled'&&!h.controlReason(p)&&h.setDraft(p.id,true),'accept orders immediately');
check(h.campaignState().scores.length===1&&h.campaignState().survivalDays===0&&h.campaignState().day===3,'reset survival, preserve calendar');
clone(h);
bad(h,s=>s.campaign.scores[0].days=100,'fabricated score');
bad(h,s=>s.campaign.scores[0].end=s.accession.tick,'overlapping score periods');
bad(h,s=>s.pawns.at(-1).membership.origin='rescue','visitor impersonating a resettler');
// Force the technical history rollover without simulating 45 full generations.
const compact=factory(core.replace('const CAMPAIGN_LIMIT=48;','const CAMPAIGN_LIMIT=5;'));
const generations=fresh(compact);generations.startCampaign('easy');
for(let i=0;i<4;i++){
  advance(generations,60);lose(generations);assert.ok(generations.waitForSettlers());
  clone(generations,compact);advance(generations,1800);clone(generations,compact);
  check(generations.campaignState().living===1&&generations.campaignState().scores.length===i+1,'return after defeat '+(i+1));
}
check(generations.campaignState().history.residents===2&&generations.pawns.length===5,'retired rosters do not block resettlement');
console.log(count+' campaign checks passed');
