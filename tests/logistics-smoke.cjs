// Deterministic logistics scenarios using the actual scheduler, ledger and save validator.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const create=new Function(src.slice(src.indexOf('function createColony('),src.indexOf('// Settlement placement'))+'\nreturn createColony;')();
let checks=0;
function check(ok,label){if(!ok)throw Error(label);checks++;console.log('PASS: '+label);}
const cell=(x,y)=>({x:x+.5,y:y+.5});
const valid=(x,y)=>x>=0&&y>=0&&x<42&&y<28;
const navigation=src.slice(src.indexOf('function nearestWalkable('),src.indexOf('function createMoveNotices('));
const makeNav=new Function('MW','MH','walkable',`
  const N=MW*MH,idx=(x,y)=>x+y*MW,clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
  ${navigation}
  return {astar,bodyClear,routeCache};`);
const layout={camp:cell(7,7),hub:true,starts:[cell(4,5),cell(5,5),cell(6,5)],plots:[],
  sites:['wood','stone','water','food'].map((kind,i)=>({kind,id:kind+'-1',...cell(24,i+5)}))};
function make(start=cell(8,7)){
  const avatar={...start,dir:0,step:0,path:[]};
  const blocked=new Set(),key=(x,y)=>Math.floor(y)*42+Math.floor(x);
  const walk=(x,y)=>valid(x,y)&&!blocked.has(key(x,y));
  const nav=makeNav(42,28,walk);
  const g=create(layout,nav.astar,walk,()=>{},{avatar,inBounds:valid,canPlace:valid,canFarm:valid,baseValid:valid,
    setWall(t,on){blocked[on?'add':'delete'](key(t.x,t.y));nav.routeCache.clear();},
    segmentCheck:nav.bodyClear,bodyClear:(...args)=>nav.bodyClear(...args,walk)});
  const s=g.snapshot();
  for(const k of ['wood','stone']){
    s.inventory.stacks.push({id:'stack-'+s.inventory.nextStackId++,kind:k,amount:200,owner:'camp',place:'stock',x:null,y:null});
    s.inventory.created[k]=s.stock[k]=200;
  }
  if(!g.restore(s))throw Error('fixture');
  for(const p of g.pawns)g.setPriority(p.id,'off');
  return g;
}
function wait(g,fn,seconds=180){
  for(let i=0;i<seconds*60;i++){
    if(fn())return true;
    g.tickHero(1/60,5.6);g.followCart(g.hero);g.update(1/60);
  }return fn();
}
function checkpoint(g){
  const s=JSON.parse(JSON.stringify(g.heroCheckpoint(g.snapshot())));
  if(!g.restore(s))throw Error('invalid save '+JSON.stringify(s.pawns.map(p=>p.job)));
}
// Each approach can fetch from the nearest outside edge, even on the side
// farthest from the internal inventory anchor (7,7).
for(const [x,y,tx,ty] of [[2,7,3,7],[9,7,8,7],[7,4,7,5],[6,11,6,10]]){
  const edge=make(cell(x,y)),project=edge.planLogistics('shed',14,7);
  check(project.accepted&&edge.doHero({type:'project',id:project.id})&&
    edge.hero.job.type==='freightPick'&&edge.hero.job.target.x===tx+.5&&edge.hero.job.target.y===ty+.5,
    'materials available from exterior '+[tx,ty]);
}
const g=make();
const q=id=>g.logisticsById(id);
const view=id=>g.logisticsState().find(v=>v.id===id);
const hero=(type,id)=>g.doHero({type,id})&&wait(g,()=>!g.hero.job);
check(g.footprint(g.hub).length===16&&g.footprint(g.hub).every(p=>g.placementReason('wall',p.x,p.y)==='OCCUPIED'),'all sixteen hub tiles reserve their footprint');
check(!g.planLogistics('hall',40,2).accepted&&!g.planLogistics('store',3,5).accepted,'edge and overlapping footprint blocked');
const old=g.snapshot();delete old.logistics;
check(g.restore(old)&&view('camp').items.wood===200,'pre-logistics stock restored without minting');
const legacy=make(),compact=legacy.snapshot();
compact.logistics.legacyYard=true;
if(!legacy.restore(compact)||!legacy.placeBuild('floor',4,7).accepted)throw Error('legacy floor fixture');
const occupied=legacy.snapshot();delete occupied.logistics;
check(legacy.restore(occupied)&&legacy.logisticsState()[0].size===1&&legacy.plotAt(4,7,'floor'),'old buildings inside hub preserved in compact layout');
checkpoint(legacy);
const shed=g.planLogistics('shed',14,7).id;
check(shed&&!g.planLogistics('cart',15,8).accepted&&!g.createStockpile(15,8,16,9).accepted,'all warehouse tiles exclude competing plans');
check(hero('project',shed)&&q(shed).built&&g.stock.wood===185,'hero physically supplies and completes a warehouse');
check(g.configureStore(shed,'wood',13)&&!g.configureStore(shed,'stone',88),'reject impossible combined inventory goals');
g.setWorkPriority('settler-1','haul',1);
check(wait(g,()=>g.pawns[0].job?.op==='balance'&&g.pawns[0].cargo),'automatic restock picks up at source');
checkpoint(g);
check(wait(g,()=>view(shed).items.wood===13)&&g.stock.wood===185,'restock survives reload and preserves aggregate stock');
g.setPriority('settler-1','off');
const wall=g.placeBuild('wall',16,7);
check(wall.accepted&&g.doHero({type:'build',id:wall.id})&&g.hero.job.anchor.x===14.5,'nearest source chosen from current position');
g.stopHero();g.cancelBuild(wall.id);
const cart=g.planLogistics('cart',10,5).id;
check(hero('project',cart)&&q(cart).built&&g.stock.stone===196,'cart made with timber and stone');
check(hero('hitch',cart)&&g.heldCart()===q(cart),'hero attaches shared cart');
check(hero('gather','wood-1')&&view(cart).items.wood===8,'hero harvest goes into cart');
g.setWorkPriority('settler-1','wood',1);
check(wait(g,()=>view(cart).items.wood>=12)&&view(cart).held,'second worker loads the stationary hero cart');
g.setPriority('settler-1','off');
const prior=view(cart).items.wood;
check(g.configureStore(shed,'wood',-1)&&hero('unload',shed)&&view(cart).items.wood===prior,'refused item remains in vehicle');
check(hero('hitch',cart)&&hero('unload','camp')&&!g.heldCart()&&!view(cart).used,'unload parks cart at hub');
check(!g.depotAt(q(cart).x,q(cart).y)&&Math.hypot(q(cart).x-g.hub.x,q(cart).y-g.hub.y)<1.5,'cart parks beside the hub instead of obscuring storage');
checkpoint(g);
const cart2=g.planLogistics('cart',9,8).id;
check(hero('project',cart2)&&q(cart2).built,'second vehicle has independent cargo space');
g.setWorkPriority('settler-1','wood',1);g.setWorkPriority('settler-2','haul',1);g.setWorkPriority('settler-3','haul',1);
check(wait(g,()=>g.pawns.some(p=>p.job?.op==='tow')),'hauler dispatches cart to distant gathering site');
const moving=g.pawns.find(p=>p.job?.op==='tow'),id=moving.job.vehicle;
check(!g.doHero({type:'hitch',id}),'no second driver can claim a moving cart');
checkpoint(g);
check(wait(g,()=>view(id).used>0),'haulers and gatherers load at destination');
check(wait(g,()=>g.pawns.some(p=>p.job?.op==='unload'&&p.job.vehicle===id)),'full or idle cart returns automatically');
const driver=g.pawns.find(p=>p.job?.vehicle===id);
const load=view(id).used;
g.setPriority(driver.id,'off');
check(!view(id).driver&&view(id).used===load,'interruption keeps the entire cart payload');
checkpoint(g);
check(wait(g,()=>!view(id).used&&q(id).mode==='park'),'another hauler finishes the trip');
checkpoint(g);
const bad=g.snapshot();bad.logistics.carts[1].id=cart;
check(!g.restore(bad)&&g.carts.length===2,'duplicate vehicle id rejected atomically');
const s=g.snapshot();
check(Object.keys(s.stock).every(k=>s.inventory.created[k]===s.inventory.consumed[k]+s.inventory.stacks.filter(r=>r.kind===k).reduce((n,r)=>n+r.amount,0)),'all physical items conserved across trips and interruptions');
console.log(checks+' logistics checks passed');
