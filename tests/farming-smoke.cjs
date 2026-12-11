// SYS-302 standalone core regression; no DOM or dependencies.
'use strict';
function runFarmTests(html,log=console.log){
  const source=html.split('<script>')[1].split('</script>')[0];
  const core=new Function(source.slice(source.indexOf('function createColony('),source.indexOf('// Settlement placement'))+'\nreturn createColony;')();
  const layout={camp:{x:2.5,y:2.5},starts:[{x:3.5,y:2.5},{x:3.5,y:3.5},{x:2.5,y:3.5}],sites:[]};
  const valid=(x,y)=>x>=0&&x<20&&y>=0&&y<20;
  const make=()=>{const g=core(layout,(x,y,tx,ty)=>[{x:Math.floor(tx),y:Math.floor(ty)}],valid,()=>{},{inBounds:valid,canFarm:(x,y)=>Math.floor(x)!==19,canPlace:(x,y)=>x<18});for(const p of g.pawns){g.setPriority(p.id,'off');g.setCleanEnabled(p.id,false);}return g;};
  let count=0;const check=(ok,label)=>{if(!ok)throw Error('FAIL: '+label);count++;log('PASS: '+label);};
  function step(g,s){for(let i=0;i<Math.round(s*60);i++)g.update(1/60);}
  function until(g,p,s=20){for(let i=0;i<s*60;i++){if(p())return true;g.update(1/60);}return p();}
  const copy=g=>{const c=make();check(c.restore(g.snapshot()),'valid farming snapshot restores');return c;};
  let g=make();
  check(g.editFarm(true,5,5,6,5).changed===2&&g.editFarm(true,5,5,6,5).changed===0,'rectangular fields and idempotence');
  check(!g.editFarm(true,1,2,2,2).accepted&&g.farmTiles().length===2,'atomic rejection on occupied camp');
  check(!g.editFarm(true,18,1).accepted&&!g.editFarm(true,19,1).accepted&&!g.editFarm(true,0,0,19,19).accepted,'unexplored/soil/limit checks');
  check(!g.placeBuild('floor',5,5).accepted&&!g.createStockpile(6,5,6,5).accepted,'farm conflicts with construction and storage');
  g.setWorkPriority('settler-1','farm',1);g.setWorkPriority('settler-2','farm',1);
  check(until(g,()=>g.pawns.filter(p=>p.job?.type==='sow').length===2),'exclusive sow jobs');
  check(new Set(g.pawns.filter(p=>p.job?.type==='sow').map(p=>p.job.siteId)).size===2,'one farmer per tile');
  let c=copy(g);
  check(JSON.stringify(g.snapshot())===JSON.stringify(c.snapshot()),'in-flight sow snapshot is exact');
  step(g,12);step(c,12);
  check(JSON.stringify(g.snapshot())===JSON.stringify(c.snapshot())&&g.farmState().counts.growing===2,'sowing and deterministic replay');
  g.setWorkEnabled(false);const growth=g.farmTiles()[0].growth;
  g.setFarmTemperature(0);step(g,15);check(g.farmTiles()[0].growth===growth,'outside growing range pauses growth');
  g.setFarmTemperature(-11);step(g,30);check(g.farmTiles()[0].exposure>29,'extreme exposure accumulates');
  c=copy(g);g.setFarmTemperature(20);step(g,1);check(g.farmTiles()[0].exposure===0&&g.farmTiles()[0].growth>growth,'normal temperature resets continuous exposure');
  step(c,16);check(c.farmState().counts.dead===2&&c.inventoryView().created.grain===0,'continuous extreme temperature kills crops without yield');
  g.setFarmTemperature(20);step(g,120);check(g.farmState().counts.mature===2,'adequate temperature yields mature wheat even with normal jobs stopped');
  g.setWorkEnabled(true);check(until(g,()=>g.pawns.some(p=>p.job?.type==='harvest')),'mature crop assigned to farmer');
  c=copy(g);check(g.editFarm(false,5,5,6,5).changed===2&&!g.pawns.some(p=>['sow','harvest'].includes(p.job?.type)),'removing field releases active claims');
  check(until(c,()=>c.inventoryView().created.grain===12,35),'two harvests mint exactly twelve grain');
  c.setWorkEnabled(false);
  const grain=c.inventoryView().totals.grain;
  check(grain===12&&c.stock.food===c.inventoryView().summary.find(v=>v.kind==='food').stock&&c.inventoryView().consumed.grain===0,'grain is distinct physical inventory, not edible food');
  check(c.editFarm(false,5,5,6,5).accepted&&c.inventoryView().totals.grain===grain,'removal preserves harvested stacks');
  c.setWorkPriority('settler-3','haul',1);c.setWorkEnabled(true);
  check(until(c,()=>c.stock.grain===12,50),'existing logistics hauls all grain into storage');
  const s=c.snapshot(),raw=JSON.stringify(s);s.farming.tiles=[{id:'farm-2,2',x:2.5,y:2.5,stage:'mature',growth:120,exposure:0}];
  check(!c.restore(s)&&JSON.stringify(c.snapshot())===raw,'invalid overlapping farm rejected atomically');
  g=make();g.editFarm(true,5,5);let bad=g.snapshot();bad.farming.tiles[0].growth=1;check(!g.restore(bad),'invalid empty growth rejected');
  bad=g.snapshot();bad.farming.tiles.push({...bad.farming.tiles[0]});check(!g.restore(bad),'duplicate farm cell rejected');
  log(count+' farming checks passed');return count;
}
const fs=require('node:fs'),path=require('node:path');
runFarmTests(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'));
