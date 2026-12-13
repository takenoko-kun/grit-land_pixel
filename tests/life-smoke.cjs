// SYS-700–703. Run with node tests/life-smoke.cjs. No browser or timer required.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const source=html.slice(html.indexOf('function createColony('),html.indexOf('// Settlement placement'));
const createColony=new Function(source+'\nreturn createColony;')();
const valid=(x,y)=>x>=0&&y>=0&&x<32&&y<32;
const route=(x,y,tx,ty)=>[{x:Math.floor(tx),y:Math.floor(ty)}];
const layout={camp:{x:10.5,y:10.5},starts:[{x:10.5,y:9.5},{x:11.5,y:9.5},{x:11.5,y:10.5}],
  sites:[],plots:[{id:'bed-1',kind:'bed',x:8.5,y:10.5}]};
let passed=0;
function check(ok,label){
  if(!ok)throw Error('FAIL: '+label);
  console.log('PASS: '+label);passed++;
}
function stock(s,kind,n,ground=false){
  s.inventory.created[kind]+=n;if(!ground)s.stock[kind]+=n;
  s.inventory.stacks.push({id:'stack-'+s.inventory.nextStackId++,kind,amount:n,place:ground?'ground':'stock',
    owner:ground?null:'camp',x:ground?12.5:null,y:ground?10.5:null});
}
function make(supplied=false,seed=null,town=layout){
  const g=createColony(town,route,valid,()=>{},{inBounds:valid});
  g.startCampaign('normal',seed);g.setWorkEnabled(false);
  if(supplied){
    const s=g.snapshot();
    stock(s,'wood',18);stock(s,'stone',12);stock(s,'grain',18);stock(s,'food',100);stock(s,'water',100);
    s.plots[0].status='built';s.plots[0].progress=12;
    s.inventory.created.wood+=6;s.inventory.consumed.wood+=6;
    for(const x of [15.5,22.5]){
      const {inventory,logistics}=s;
      inventory.created.wood+=12;inventory.consumed.wood+=12;
      logistics.depots.push({id:'log-'+logistics.nextLog++,kind:'pen',x,y:15.5,built:true,progress:12,
        targets:Object.fromEntries(Object.keys(s.stock).map(k=>[k,0]))});
    }
    if(!g.restore(s))throw Error('life fixture rejected');
  }
  return g;
}
const send=(g,action,args={})=>{const r=g.life.command(action,args);return r===true||r?.accepted===true;};
const tick=(g,n)=>{for(let i=0;i<n;i++)g.update(1/60);};
const wait=(g,seconds)=>tick(g,seconds*60);
const raw=g=>JSON.stringify(g.snapshot());
function reload(g,label){
  const h=make();
  check(h.restore(g.snapshot())&&raw(h)===raw(g),label+' restores identically');return h;
}
function reject(g,label,edit){
  const before=raw(g),s=g.snapshot();edit(s.life,s);
  check(!g.restore(s)&&raw(g)===before,label+' rejected atomically');
}
// Early villages had no pen records, five herd rows and a separate deer count.
const formerVillage=make(true);
check(send(formerVillage,'tame',{species:'hen'})&&send(formerVillage,'hunt'),'legacy herd and meat fixture');
const legacy=formerVillage.snapshot();
legacy.logistics.depots=[];legacy.logistics.nextLog=1;
legacy.inventory.created.wood-=24;legacy.inventory.consumed.wood-=24;
legacy.life.deer=legacy.life.herd.deer.wild;delete legacy.life.herd.deer;
for(const row of Object.values(legacy.life.herd)){delete row.slots;delete row.hunted;}
const migrated=make();
check(migrated.restore(legacy)&&migrated.life.snapshot().herd.deer.hunted===1&&migrated.life.snapshot().herd.hen.count===1,'legacy animals migrate without loss');
check(send(migrated,'feed',{species:'hen'})&&!send(migrated,'tame',{species:'goat'}),'old animals can eat but new captures require a pen');
check(migrated.planLogistics('pen',15,15).accepted&&!send(migrated,'tame',{species:'goat'}),'unfinished pens provide no space');
reload(migrated,'legacy conversion with pen blueprint');
const range=make(true);
for(const [species,amount] of Object.entries({hen:1,goat:3,sheep:3,dog:2,donkey:4,deer:3})){
  const before=range.stock.food;
  check(send(range,'hunt',{species,slot:1})&&!send(range,'hunt',{species,slot:1})&&range.stock.food===before+amount,'single payout for '+species);
}
reload(range,'hunted animal slots');
reject(range,'invented wild animal',v=>v.herd.deer.slots|=2);
reject(range,'unearned meat',v=>v.herd.dog.hunted--);
const ranch=make(true);
for(const species of ['hen','goat','sheep','dog','donkey','deer']){
  check(send(ranch,'tame',{species})&&send(ranch,'tame',{species}),'pair of '+species);
}
const full=raw(ranch);
check(!send(ranch,'tame',{species:'deer'})&&full===raw(ranch),'full enclosure does not charge or remove wildlife');
for(let i=0;i<3;i++){send(ranch,'feed',{species:'deer'});wait(ranch,60);}
check(ranch.life.snapshot().herd.deer.cycles===3&&ranch.life.snapshot().herd.deer.count===2,'no breeding beyond capacity');
reload(ranch,'full enclosures');
const pair={a:'settler-1',b:'settler-2'};
const family=make(true);
const greeting=raw(family);
check(!send(family,'court',pair)&&!send(family,'birth',pair)&&raw(family)===greeting,'no premature pairing or birth');
check(send(family,'shrine')&&family.stock.wood===14&&family.stock.stone===10,'chapel paid from shared stock');
check(!send(family,'shrine')&&send(family,'meal')&&send(family,'prayer'),'one chapel, meal and worship');
check(family.moodState().relations[0].value===17&&family.life.moodBonus(family.pawns[0])===9,'worship and meal affect relations and mood');
const once=raw(family);
check(!send(family,'meal')&&!send(family,'prayer')&&raw(family)===once,'ritual cooldowns prevent duplicate charges and effects');
check(send(family,'court',pair)&&!send(family,'marry',pair),'courtship before marriage');
check(send(family,'festival')&&family.moodState().relations[0].value===37,'community festival changes ties');
check(!send(family,'court',{a:pair.a,b:'settler-3'}),'exclusive partnerships');
wait(family,30);
check(send(family,'marry',pair)&&!send(family,'marry',pair),'marriage at the time boundary');
check(send(family,'birth',pair)&&!send(family,'birth',pair),'one pending birth');
const beforeBirth=reload(family,'pre-birth family');
const otherSeed=make(false,29);
check(otherSeed.restore(family.snapshot()),'restore family inside a different launch');
wait(family,90);wait(beforeBirth,90);wait(otherSeed,90);
check(family.pawns.length===4&&raw(family)===raw(beforeBirth),'birth with deterministic inheritance and a unique resident');
check(raw(otherSeed)===raw(family),'restored seed controls subsequent births across launches');
const outcomes=new Set();
for(const seed of [1,2,3,4]){
  const g=make(true,seed);
  send(g,'meal');send(g,'court',pair);send(g,'shrine');send(g,'festival');wait(g,30);
  send(g,'marry',pair);send(g,'birth',pair);wait(g,90);
  const c=g.life.snapshot().children[0];
  outcomes.add([c.trait,c.mentor,c.skill,c.inherited].join('/'));
}
check(outcomes.size>1,'different campaign seeds vary inherited traits and abilities');
const infant=family.pawns[3],id=infant.id;
check(family.life.child(infant)&&infant.membership.origin==='birth'&&!family.autonomous(infant),'childhood differs from outsider autonomy');
check(!family.setDraft(id,true)&&!family.moveResidents(id,6,7)[0].accepted&&!family.setWorkPriority(id,'build',1),'no direct work or defense commands to a child');
check(send(family,'study',{id,skill:'build'})&&!send(family,'study',{id,skill:'invalid'}),'select a childhood activity');
const old=infant.person.skills.build.level;
wait(family,60);
check(infant.person.skills.build.level===old+1&&family.life.snapshot().children[0].lessons.build===1,'a cared-for lesson grows the chosen skill');
const replay=reload(family,'partially educated child');
reject(family,'missing parent',v=>v.children[0].a='settler-99');
reject(family,'wrong birth tick',v=>v.children[0].born++);
reject(family,'fabricated completed education',v=>v.children[0].lessons.farm=5);
reject(family,'duplicate spouse',v=>v.pairs.push({...v.pairs[0]}));
reject(family,'changed inherited ability',v=>v.children[0].inherited=99);
reject(family,'null child record',v=>v.children[0]=null);
reject(family,'child with adult work experience',(v,s)=>s.pawns[3].person.skills.build.xp=5);
check(send(family,'study',{id,skill:'farm'})&&send(replay,'study',{id,skill:'farm'}),'switch educational focus after recovery');
tick(family,300*60-1);tick(replay,300*60-1);
check(family.life.child(infant)&&raw(family)===raw(replay),'matching needs and care through the final childhood tick');
tick(family,1);
check(!family.life.child(infant)&&family.setWorkPriority(id,'farm',1)&&family.setDraft(id,true),'adult born here can work and receive commands immediately');
check(!send(family,'court',{a:pair.a,b:id}),'parent cannot pair with child');
reload(family,'adult descendant');
const farm=make(true),s=farm.snapshot();
stock(s,'stone',3,true);check(farm.restore(s),'real haul fixture');
for(const species of ['hen','goat','sheep','dog','donkey']){
  check(send(farm,'tame',{species})&&send(farm,'tame',{species})&&!send(farm,'tame',{species}),'finite wild stock of '+species);
  check(send(farm,'feed',{species})&&!send(farm,'feed',{species}),'one ration at a time for '+species);
}
const herd=reload(farm,'feeding herd');
wait(herd,60);wait(farm,60);
check(raw(farm)===raw(herd),'replayable animal work and production');
check(farm.life.packCount()===2&&farm.life.snapshot().carried===3&&farm.stock.stone===15,'donkeys available and dog moves the original three stones');
check(farm.life.snapshot().wool===4&&farm.stock.food===108,'species-specific milk, eggs and wool');
check(send(farm,'weave')&&farm.life.snapshot().wool===0&&!send(farm,'weave'),'blanket spends wool once');
for(let i=0;i<2;i++){send(farm,'feed',{species:'hen'});wait(farm,60);}
check(farm.life.snapshot().herd.hen.count===3,'breeding needs a pair and three completed cycles');
check([1,2,3].every(()=>send(farm,'hunt'))&&!send(farm,'hunt')&&farm.life.snapshot().meat===9,'finite wildlife, meat recorded once');
check(!send(farm,'attack',{species:'dog'}),'no combat command for livestock');
reload(farm,'animal products');
reject(farm,'unknown household field',v=>v.invalid=1);
reject(farm,'negative animals',v=>v.herd.goat.count=-1);
reject(farm,'extra pack animals',v=>v.herd.donkey.count=15);
reject(farm,'premature production',v=>v.herd.hen.cycles++);
reject(farm,'future meal',v=>v.meal=1e9);
const guests=make(true);
check(!send(guests,'invite',{kind:'captive'})&&send(guests,'invite',{kind:'migration'}),'hospitality and distinct joining routes');
check(!send(guests,'persuade'),'newcomer gets time to rest');
wait(guests,60);
check(send(guests,'persuade')&&guests.autonomous(guests.pawns[3]),'outside arrival keeps the one-year autonomy rule');
wait(guests,60);
check(send(guests,'invite',{kind:'rescue'}),'rescue separated from recruitment');
const copy=reload(guests,'sheltered visitor');
wait(guests,60);wait(copy,60);
check(send(guests,'persuade')&&send(copy,'persuade')&&raw(guests)===raw(copy),'visitor decision is never rerolled by loading');
const afterRaid=guests.snapshot();
afterRaid.campaign.waves=1;afterRaid.campaign.attackAt=60;
check(guests.restore(afterRaid),'post-raid hospitality fixture');
wait(guests,60);
check(send(guests,'invite',{kind:'captive'}),'offer a bed to one captive after a raid');
const willing=guests.life.snapshot().guest.willing,prior=guests.pawns.length;
wait(guests,60);
check(send(guests,'persuade')&&guests.pawns.length===prior+Number(willing)&&
      (!willing||guests.pawns.at(-1).membership.origin==='captive'&&guests.autonomous(guests.pawns.at(-1))),'respect the captive decision and autonomy');
wait(guests,60);
check(!send(guests,'invite',{kind:'captive'}),'same raid cannot produce a second captive');
reload(guests,'post-raid settlement');
for(const section of ['guests','family','animals','culture']){
  const state=raw(guests);send(guests,'section',{section});
  const v=guests.life.view();
  check(v.lines.length&&v.buttons.length&&raw(guests)===state,'read-only controls for '+section);
}
// Optional longer run. Supply the test town directly to exercise ordinary
// living costs separately from gathering balance and enemy wave tests.
if(process.argv.includes('--population')){
  const town={...layout,starts:Array.from({length:18},(_,i)=>({x:8.5+i%6,y:7.5+Math.floor(i/6)}))};
  const g=make(true,null,town),s=g.snapshot();
  for(const k of ['food','water'])stock(s,k,400);
  check(g.restore(s)&&g.setWorkEnabled(true),'18-resident work fixture');
  for(const species of ['hen','dog','donkey'])check(send(g,'tame',{species})&&send(g,'feed',{species}),'feed '+species);
  check(g.world.command('dispatch',{to:'farm',ids:['settler-3','settler-4'],cargo:{wood:10,stone:4,food:12,water:12}}).accepted&&
        g.world.packInUse()===1,'two pioneers depart with a donkey');
  check(send(g,'invite',{kind:'migration'})&&send(g,'meal')&&send(g,'court',pair)&&send(g,'shrine')&&send(g,'festival'),'host a migrant while courting');
  wait(g,30);
  check(g.world.command('open',{id:'party-1'}).accepted&&g.world.packInUse()===0,'pioneers settle and release the donkey');
  check(send(g,'marry',pair)&&send(g,'birth',pair),'prepare a family while the farm operates');
  wait(g,30);check(send(g,'persuade'),'resident 19 joins as an outsider');
  wait(g,60);
  check(g.campaignState().living===20&&g.campaignState().home===18&&g.life.child(g.pawns[19])&&
        g.autonomous(g.pawns[18]),'20 residents include the farm, an outsider and a child');
  const started=Date.now();
  for(let n=0;n<10;n++){
    send(g,'feed',{species:'hen'});
    wait(g,120);
    const h=make(false,null,town);
    check(h.restore(g.snapshot())&&raw(h)===raw(g)&&g.campaignState().living===20,'20 living, save checkpoint '+(n+1));
  }
  console.log('20 residents, farm and animals, 72000 simulation ticks including 10 save checks in '+(Date.now()-started)+' ms');
  check(g.world.snapshot().farm.ids.length===2&&!g.life.child(g.pawns[19])&&g.autonomous(g.pawns[18]),'child grew up before outside autonomy ended');
  check(send(g,'invite',{kind:'migration'}),'new invitation at 20 residents');
  wait(g,60);
  check(send(g,'persuade')&&g.campaignState().living===21,'no hard 20-resident limit');
}
console.log(passed+' family and livestock checks passed');
