// SYS-008. Exercise the same task scheduler, ledger, construction and crops as residents.
'use strict';
const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const source=html.split('<script>')[1].split('</script>')[0];
const create=new Function(source.slice(source.indexOf('function createColony('),source.indexOf('// Settlement placement'))+'\nreturn createColony;')();
const layout={camp:{x:3.5,y:4.5},starts:[{x:3.5,y:3.5},{x:2.5,y:4.5},{x:4.5,y:4.5}],
  sites:['wood','food','stone','water'].map((kind,i)=>({id:kind+'-1',kind,x:8.5+i,y:4.5})),
  plots:[{id:'bed-1',kind:'bed',x:5.5,y:6.5}]};
const valid=(x,y)=>x>=0&&y>=0&&x<18&&y<18;
function make(){
  const avatar={x:3.5,y:4.5,dir:0,step:0,path:[]};
  const g=create(layout,(x,y,u,v)=>[{x:Math.floor(u),y:Math.floor(v)}],valid,()=>{},
    {avatar,inBounds:valid,canPlace:valid,canFarm:valid,node:id=>id==='oak'?{x:9.5,y:2.5,kind:'tree'}:null});
  g.setWorkEnabled(false);
  return g;
}
let checks=0;
function check(ok,label){if(!ok)throw Error('FAIL: '+label);checks++;console.log('PASS: '+label);}
const g=make();
function ticks(n){for(let i=0;i<n;i++){g.tickHero(1/60,5.6);g.update(1/60);}}
function until(predicate){for(let i=0;i<1800&&!predicate();i++)ticks(1);return !!predicate();}
function finish(){if(!until(()=>!g.hero.job))throw Error('stuck '+JSON.stringify(g.heroInfo()));}
function task(type,id){return g.doHero({type,id});}
function checkpoint(){
  const copy=make();
  if(!copy.restore(JSON.parse(JSON.stringify(g.heroCheckpoint(g.snapshot())))))throw Error('invalid checkpoint '+JSON.stringify(g.heroInfo()));
  return copy;
}
check(g.pawns.length===3&&task('gather','wood-1'),'protagonist accepts work with ordinary work disabled, outside the population');
ticks(30);
check(Math.abs(g.hero.x-6.3)<1e-7,'walk is 5.6 tiles per second');
check(until(()=>g.hero.job?.phase==='working'),'arrived at the chosen resource');
ticks(89);
check(g.hero.job.type==='gather'&&g.sites[0].amount===40,'gathering never produces items early');
ticks(1);
check(g.hero.job.type==='haulPickup'&&g.sites[0].amount===32,'one and a half seconds harvests one eight-unit load');
check(until(()=>g.hero.cargo?.amount===8),'gathering continues through pickup');
const copy=checkpoint();
check(copy.groundStacks()[0].amount===8&&g.hero.cargo.amount===8,'checkpoint conserves all cargo without disturbing play');
finish();
check(g.stock.wood===8&&!g.hero.cargo,'delivery credits physical stock exactly once');
check(task('gather','food-1')&&until(()=>g.hero.cargo?.amount===6),'food carrying limit doubles to six');
g.stopHero();
const food=g.groundStacks().find(s=>s.kind==='food');
check(food.amount===6&&!g.hero.job&&!g.hero.cargo&&task('haul',food.id),'cancellation puts cargo down and permits pickup');
finish();
check(g.planBuild('bed-1')&&task('build','bed-1')&&until(()=>g.hero.cargo?.amount===6),'single trip supplies all six wood for a bed');
finish();
check(g.plots[0].status==='built'&&g.stock.wood===2,'delivery chains into actual construction');
check(task('forage','oak'),'wild tree accessible');finish();
check(!task('forage','oak')&&g.stock.wood===10,'harvested tree cannot duplicate its output');
const mill=g.placeBuild('mill',7,7);
check(mill.accepted&&task('build',mill.id),'select a particular mill blueprint');finish();
check(!task('research',mill.id)&&g.editFarm(true,6,10,10,10,'herb').accepted,'mill no longer offers research, herbs need no unlock');
for(const herb of g.farmTiles()){check(task('farm',herb.id),'hero sows herbs');finish();}
check(g.unlockTechnology('wheat_cultivation')&&g.unlockTechnology('herbal'),'five sown tiles fund both disciplines');
check(g.editFarm(false,6,10,10,10).accepted,'clear herb plot');
check(g.editFarm(true,6,9).accepted,'valid farm placement');
const f=g.farmAt(6,9);
check(task('farm',f.id),'start sowing');finish();
ticks(121*60);
check(f.stage==='mature'&&task('farm',f.id),'harvest a mature tile');finish();
check(g.stock.grain===6&&f.stage==='empty','crop yield is preserved, all six carried in one trip');
check(g.queueProduction(mill.id,'mill').accepted&&task('produce',mill.id),'work a queued recipe');finish();
check(g.productionState().completed.mill===1&&g.groundStacks().some(s=>s.kind==='flour'&&s.amount===2),'finished milling with physical materials');
g.emitDirt('dust',4,6,.5);
check(g.doHero({type:'clean',x:4,y:6}),'clean without compelling any resident');finish();
check(until(()=>!g.pawns[0].job),'wait for the patient to finish eating');
check(g.injureResident('settler-1','leftLeg',15)&&g.setRecuperation('settler-1',true)&&task('care','settler-1'),'treat a stationary patient');finish();
check(g.medicalState().treated===1,'treatment completed');
check(g.requestDemolish(mill.id)&&task('build',mill.id),'take on demolition');finish();
check(!g.plots.find(t=>t.id===mill.id)&&g.inventorySummary().every(r=>r.total+r.consumed===g.inventoryView().created[r.kind]),'conservation after demolition');
checkpoint();
const r=make();
r.setWorkEnabled(true);r.update(1/60);
const prior=r.pawns[0].job;
check(prior?.siteId==='wood-1'&&!r.doHero({type:'gather',id:'wood-1'})&&prior===r.pawns[0].job,'busy sites cannot be taken from residents');
console.log(checks+' hero checks passed');
