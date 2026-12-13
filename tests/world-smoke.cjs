// M6 world, expeditions, markets, remote work and deterministic recovery.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').split('<script>')[1].split('</script>')[0];
const model=source.slice(source.indexOf('function createColony('),source.indexOf('// Settlement placement'));
// Grant the paid wheat technology only in the farming fixture. Learning the
// technology in a fresh colony is covered by development-smoke.
function factory(farming){
  const marker='const development=emptyDevelopment();';
  const src=farming?model.replace(marker,marker+"development.unlocked.push('wheat_cultivation');development.workEarned.farm=8;development.spent.farm=8;"):model;
  return new Function(src+'\nreturn createColony;')();
}
const normal=factory(false),agriculture=factory(true);
const layout={camp:{x:9.5,y:9.5},starts:[{x:8.5,y:8.5},{x:10.5,y:9.5},{x:8.5,y:10.5}],sites:[],plots:[]};
const valid=(x,y)=>x>=0&&y>=0&&x<20&&y<20;
const route=(x,y,tx,ty)=>[{x:Math.floor(tx),y:Math.floor(ty)}];
function make(farm=false,hooks={}){
  const g=(farm?agriculture:normal)(layout,route,valid,()=>{},{inBounds:valid,...hooks});
  if(!g.startCampaign('normal'))throw Error('campaign start');
  for(const p of g.pawns){g.setPriority(p.id,'off');g.setCleanEnabled(p.id,false);}
  return g;
}
function provision(g,items,pen=false){
  const s=g.snapshot();
  for(const [kind,amount] of Object.entries(items)){
    s.stock[kind]+=amount;s.inventory.created[kind]+=amount;
    s.inventory.stacks.push({id:'stack-'+s.inventory.nextStackId++,kind,amount,place:'stock',owner:'camp',x:null,y:null});
  }
  if(pen){
    const x=15.5;
    const {inventory,logistics}=s;
    inventory.created.wood+=12;inventory.consumed.wood+=12;
    logistics.depots.push({id:'log-'+logistics.nextLog++,kind:'pen',x,y:15.5,built:true,progress:12,
      targets:Object.fromEntries(Object.keys(s.stock).map(k=>[k,0]))});
  }
  if(!g.restore(s))throw Error('supply fixture rejected');
}
let checks=0;
function check(ok,label){if(!ok)throw Error('FAIL: '+label);checks++;console.log('PASS: '+label);}
const raw=g=>JSON.stringify(g.snapshot());
const tick=(g,n)=>{for(let i=0;i<n;i++)g.update(1/60);};
const act=(g,action,args={})=>g.world.command(action,args).accepted;
const a='settler-1',b='settler-2',c='settler-3',id='party-1';
const party=g=>g.world.snapshot().parties[0];
const qty=(g,owner,k)=>g.snapshot().inventory.stacks.filter(s=>s.owner===owner&&s.kind===k).reduce((n,s)=>n+s.amount,0);
function reject(g,edit,label){
  const old=raw(g),bad=g.snapshot();edit(bad);check(!g.restore(bad)&&raw(g)===old,'reject '+label+' without mutation');
}
function replay(g,n,farm=false){
  const twin=make(farm),save=g.snapshot();
  check(twin.restore(save)&&raw(twin)===raw(g),'exact world round trip');
  tick(g,n);tick(twin,n);check(raw(twin)===raw(g),'deterministic continuation after '+n+' ticks');
}
const g=make();provision(g,{wood:80,stone:20,food:10,water:10});
const trip={to:'market',ids:[a],cargo:{food:1,water:1,wood:12}};
for(const bad of [{to:'moon'},{ids:[a,a]},{ids:[a,b,c]},{ids:['absent']},{cargo:{food:1}},{cargo:{food:1,water:1,stone:21}},
                  {cargo:{food:1,water:1,wood:29}},{cargo:{food:1,water:1,wood:-1}},{cargo:{food:1,water:1,wood:.5}}]){
  const old=raw(g);check(!act(g,'dispatch',{...trip,...bad})&&raw(g)===old,'invalid departure is atomic');
}
check(g.setDraft(b,true)&&!act(g,'dispatch',{...trip,ids:[a,b],cargo:{food:2,water:2}})&&g.setDraft(b,false),'mixed drafted group cannot depart');
const newcomer=g.welcomeMigrant();
check(newcomer.accepted&&!act(g,'dispatch',{...trip,ids:[newcomer.id]}),'autonomous newcomer cannot be transferred');
check(g.moveResidents(a,4,4)[0].accepted&&act(g,'dispatch',trip),'depart while moving');
const p=g.pawns[0];
check(!g.atHome(p)&&!p.occupiedStop&&!p.reservedStop&&!p.job&&p.waitingStop,'departure releases home reservations');
check(g.stock.wood===68&&qty(g,id,'wood')===12&&!g.snapshot().inventory.consumed.wood,'transfer neither consumes nor duplicates');
check(!g.setDraft(a,true)&&!g.moveResidents(a,2,3)[0].accepted&&!act(g,'dispatch',trip),'traveler cannot receive home commands or depart twice');
check(!act(g,'trade',{id,offer:0})&&!act(g,'return',{id}),'no premature trade or return');
replay(g,917);
reject(g,s=>s.world.parties[0].ids.push(a),'duplicate owner');
reject(g,s=>s.world.parties[0].end++,'wrong trip duration');
reject(g,s=>s.world.parties[0].ids=[b],'resident still at home');
reject(g,s=>s.inventory.stacks.find(v=>v.owner===id).owner='party-88','orphan cargo');
reject(g,s=>s.world.parties[0].pack=true,'unowned pack animal');
reject(g,s=>s.world.deals[0]++,'merchant ledger mismatch');
reject(g,s=>s.world.standing=101,'invalid faction standing');
tick(g,883);
check(act(g,'trade',{id,offer:0})&&qty(g,id,'food')===7&&qty(g,id,'wood')===8&&qty(g,'market','food')===54,'physical finite barter after arrival');
check(act(g,'gift',{id})&&g.world.snapshot().standing===6,'gift costs real wood and changes standing');
check(act(g,'aid',{id})&&!act(g,'aid',{id})&&g.world.snapshot().standing===16,'relief event counted once');
check(act(g,'threat',{id})&&act(g,'threat',{id})&&g.world.hostile(),'hostility after threats');
check(!act(g,'trade',{id,offer:1}),'hostility blocks trade');
check(act(g,'gift',{id})&&act(g,'gift',{id})&&act(g,'gift',{id})&&!g.world.hostile(),'reconcile with local gifts');
check(act(g,'return',{id})&&!act(g,'return',{id}),'one return command per visit');
replay(g,1800);
check(!party(g)&&g.atHome(p)&&p.occupiedStop&&qty(g,id,'food')===0,'real arrival with an empty exclusive stop and cargo unloaded');
tick(g,7200);check(g.world.view().visiting&&act(g,'trade',{id:'home',offer:1}),'visiting merchant uses the home store');
const h=make();provision(h,{wood:60,stone:20});
check(act(h,'plan',{from:'home',to:'market'})&&act(h,'member',{id:a})&&act(h,'preset')&&act(h,'go'),'page controls create a manifest and dispatch');
const state=h.world.snapshot();state.parties.length=0;
check(party(h).ids[0]===a,'view copies do not alias the model');
tick(h,1800);check(act(h,'party',{id})&&act(h,'shop',{id})&&h.world.view().buttons.some(v=>v.action==='trade'),'arrived party can access trading controls');
const full=make();provision(full,{wood:30});
check(act(full,'dispatch',{...trip,cargo:{wood:28,food:1,water:1}}),'fill cargo to capacity');
tick(full,1800);
const old=raw(full);
check(!act(full,'trade',{id,offer:1})&&raw(full)===old,'overweight trade rejected before either side pays');
const loaded=make();provision(loaded,{wood:100,food:5,water:5},true);
check(loaded.life.command('tame',{species:'donkey'})===true,'train a real pack animal');
const heavy={...trip,cargo:{wood:43,food:1,water:1}};
check(act(loaded,'dispatch',heavy)&&loaded.world.packInUse()===1&&!act(loaded,'dispatch',{...heavy,ids:[b]}),'one donkey adds 15 slots to one party only');
replay(loaded,1800);
check(act(loaded,'return',{id}),'recall the pack animal');
tick(loaded,1800);check(!loaded.world.packInUse()&&loaded.stock.wood===100,'donkey and entire cargo available again after arrival');
let blocked=false;
const wait=make(false,{joinBlocked:()=>blocked});provision(wait,{wood:12});
check(act(wait,'dispatch',trip),'departure before a blocked return');
tick(wait,1800);blocked=true;check(act(wait,'return',{id}),'party starts return');
tick(wait,1800);
check(party(wait)&&!wait.atHome(wait.pawns[0])&&qty(wait,id,'wood')===12,'blocked destination keeps party and all supplies');
blocked=false;tick(wait,60);
check(!party(wait)&&wait.atHome(wait.pawns[0])&&wait.stock.wood===12,'retry unloading after a slot opens');
const merchant=make();provision(merchant,{wood:44});
tick(merchant,10800);
for(let i=0;i<10;i++)if(!act(merchant,'trade',{id:'home',offer:0}))throw Error('undepleted merchant stock');
const depleted=raw(merchant);
check(!qty(merchant,'market','food')&&!act(merchant,'trade',{id:'home',offer:0})&&depleted===raw(merchant),'merchant food actually runs out');
replay(merchant,2700);check(!merchant.world.view().visiting&&!act(merchant,'trade',{id:'home',offer:1}),'merchant leaves after 45 seconds');
const f=make(true);provision(f,{wood:40,stone:12,food:10,water:20});
check(act(f,'dispatch',{to:'farm',ids:[a,b],cargo:{wood:16,stone:4,food:4,water:4}}),'dispatch pioneers');
check(!act(f,'dispatch',{to:'farm',ids:[c],cargo:{food:1,water:1}}),'incoming residents reserve outpost slots');
check(!act(f,'open',{id}),'no remote construction before arrival');
tick(f,1200);check(act(f,'open',{id})&&!act(f,'open',{id}),'outpost created exactly once');
check(qty(f,'farm','wood')===8&&!party(f)&&f.world.snapshot().farm.ids.length===2&&f.snapshot().inventory.consumed.stone===4,'setup costs and remaining cargo assigned to outpost');
check(!act(f,'research')&&!act(f,'bake')&&act(f,'wall')&&qty(f,'farm','wood')===4,'outpost supports defense but no advanced production or research');
replay(f,9600,true);
check(f.world.snapshot().farm.harvests>=1&&f.world.snapshot().farm.processed>=1&&qty(f,'farm','flour')>=2,'offscreen farming and milling');
check(f.developmentState().workEarned.farm>8&&f.developmentState().workEarned.production>0,'outpost contributes to shared development');
reject(f,s=>s.world.farm.ids.push(c),'outpost above capacity');
reject(f,s=>s.world.farm.growth=999,'impossible crop growth');
check(act(f,'dispatch',{from:'farm',to:'home',ids:[a],cargo:{food:1,water:1,flour:2}}),'return with harvested goods');
replay(f,1200,true);
check(f.atHome(f.pawns[0])&&!f.atHome(f.pawns[1])&&f.stock.flour===2,'home and outpost retain distinct residents and supplies');
check(f.world.raid(0)&&f.world.underAttack()&&act(f,'reinforce')&&!act(f,'dispatch',{from:'farm',to:'home',ids:[b],cargo:{food:1,water:1}}),'outpost defense and blocked departure');
tick(f,720);check(!f.world.underAttack(),'outpost survives a small attack');
check(f.world.raid(16),'start a difficult outpost attack');
tick(f,360);
check(f.world.snapshot().farm.beds===1&&act(f,'bed')&&!act(f,'bed'),'damaged bed can be repaired with local timber exactly once');
tick(f,1200);
check(!f.world.underAttack()&&!f.world.farmOccupied()&&f.world.snapshot().farm.ids.length===0,'casualty releases farm capacity and ends attack');
check(act(f,'dispatch',{to:'farm',ids:[a,c],cargo:{food:2,water:2}}),'surviving colony can reoccupy the persistent farm');
replay(f,1200,true);
check(f.world.snapshot().farm.ids.length===2&&!party(f),'replacement farmers land without opening the farm again');
check(f.campaignState().living===2&&f.campaignState().home===0&&f.campaignState().phase==='peace','living farm prevents an early defeat');
check(f.world.raid(16),'outpost receives final raid');
tick(f,2700);
check(f.campaignState().phase==='defeat'&&!f.world.farmOccupied()&&f.world.snapshot().farm.built,'last remote death leaves an empty persistent settlement');
replay(f,1,true);
check(f.waitForSettlers(),'allow settlers back into the old world');
replay(f,1800,true);
check(f.campaignState().phase==='peace'&&f.campaignState().living===1&&f.world.snapshot().farm.built,'survival restart keeps the farm');
replay(f,60,true);
{
  const g=make();provision(g,{wood:32,stone:12,food:10,water:20});
  const s=g.snapshot();
  for(const a of s.inventory.stacks)if(a.kind==='food'){a.risk=.12;a.dry=true;}
  check(g.restore(s),'insert quality fixture');
  check(act(g,'dispatch',{to:'farm',ids:[a,b],cargo:{wood:16,stone:4,food:4,water:4}}),'launch pioneers carrying preserved food');
  check(g.snapshot().inventory.stacks.filter(a=>a.owner===id&&a.kind==='food').every(v=>v.risk===.12&&v.dry),'quality transfer');
  tick(g,1200);check(act(g,'open',{id}),'found farm');
  // Place the campaign at the onset of its third scheduled wave.
  const raid=g.snapshot();
  raid.campaign.waves=2;raid.campaign.next=1200;raid.campaign.attackAt=600;
  check(g.restore(raid),'insert upcoming raid');
  check(g.raidDue()&&g.world.underAttack(),'raid routed to farm');
  replay(g,300);replay(g,300);
  check(!g.world.underAttack()&&g.campaignState().phase==='peace','campaign returns to peace after farm defense');
}
console.log(checks+' world checks passed');
