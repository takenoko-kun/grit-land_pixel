// SYS-E01–04. Headless save, clock, material and service checks.
'use strict';
function runEnvironmentTests(html,log=console.log){
  const source=html.split('<script>')[1].split('</script>')[0];
  const core=source.slice(source.indexOf('function createColony('),source.indexOf('// Settlement placement'));
  const create=new Function(core+'\nreturn createColony;')();
  const id='settler-1',point=(x,y)=>({x:x+.5,y:y+.5}),valid=(x,y)=>x>=0&&y>=0&&x<24&&y<24;
  const route=(x,y,a,b)=>valid(a,b)?[{x:Math.floor(a),y:Math.floor(b)}]:[];
  function make(active=true){
    const g=create({camp:point(8,8),starts:[point(8,9),point(10,9),point(11,9)],
      sites:[{id:'water-1',kind:'water',...point(7,9)},{id:'wood-1',kind:'wood',...point(7,8)}],plots:[]},
      route,valid,()=>{},{inBounds:valid});
    if(active)g.startCampaign('normal');
    for(const p of g.pawns){g.setPriority(p.id,'off');g.setCleanEnabled(p.id,false);}
    return g;
  }
  let n=0;
  const check=(ok,label)=>{if(!ok)throw Error('FAIL: '+label);n++;log('PASS: '+label);};
  const tick=(g,t=1,rain=false)=>{for(let i=0;i<t;i++)g.update(1/60,rain);};
  const until=(g,test,t=1200)=>{while(t--&&!test())tick(g);return !!test();};
  const state=g=>JSON.stringify(g.snapshot());
  function resume(g,label){
    const h=make();check(h.restore(g.snapshot())&&state(h)===state(g),label+' restored');
    tick(g,400);tick(h,400);check(state(h)===state(g),label+' replay');
  }
  function fixture(g,edit){
    const s=g.snapshot();edit(s);
    if(!g.restore(s))throw Error('invalid fixture');
  }
  const disabled=make(false),d=disabled.environment.calendar,day=72000;
  check(!disabled.environment.command('river')&&disabled.restore(disabled.snapshot()),'inactive colony unchanged');
  check([0,10,20,30].map(k=>d(k*day,'north').season).join('')==='春夏秋冬'&&d(40*day,'north').year===2&&
    d(0,'south').season==='秋'&&d(0,'hot').season==='夏'&&d(0,'cold').season==='冬','regional seasons and forty-day year');
  const wet=make(),dry=make();wet.sites[0].amount=dry.sites[0].amount=0;
  tick(wet,360,true);tick(dry,360);
  check(wet.sites[0].amount===1&&dry.sites[0].amount===0&&wet.stock.water===12,'rain replenishes a source without minting stock');
  tick(dry,480);check(dry.sites[0].amount===1,'dry weather permits source recovery');
  const g=make(),e=g.environment;
  e.command('river');e.command('filter');g.setWorkPriority(id,'water',1);
  check(until(g,()=>g.pawns[0].job?.type==='envFetch'),'river extraction and filter reservation');
  resume(g,'reserved water');
  check(g.snapshot().inventory.stacks.some(q=>q.kind==='water'&&q.place==='stock'&&q.risk===.06),'filtered delivery retains its own quality');
  const food=make();food.environment.command('dry');food.setWorkPriority(id,'production',1);
  check(until(food,()=>food.pawns[0].job?.type==='envUse'&&food.pawns[0].cargo?.kind==='food'),'drying moves real cargo');
  resume(food,'drying cargo');
  check(food.snapshot().inventory.stacks.some(q=>q.dry&&q.age>0)&&food.stock.food+ (food.pawns[0].cargo?.amount||0)===8,'drying conserves quantity and age');
  const ice=make(),warm=make();
  for(const h of [ice,warm])fixture(h,s=>{s.inventory.stacks.find(q=>q.kind==='food').age=3599;});
  for(let i=0;i<3;i++)ice.environment.command('climate');
  tick(ice,180);tick(warm,180);
  check(ice.stock.food===8&&warm.stock.food===0&&warm.environment.snapshot().spoiled===8,'cold stops spoilage and warm stock is debited');
  check(ice.healthOf(ice.pawns[0]).symptoms.some(q=>q.id==='thermal')&&ice.farmState().temperature<0,'exposure updates health and crop temperature');
  const fire=make();
  fixture(fire,s=>{s.environment.fires.push({...point(9,8),age:12});});
  tick(fire,60);
  check(!fire.pawns[0].job&&fire.environment.markers().length===1,'fire does not override OFF');
  fire.environment.command('duty',{id});
  check(until(fire,()=>fire.pawns[0].job?.service==='fire'&&fire.pawns[0].cargo),'large fire requires a water carrier');
  resume(fire,'fire and cargo');
  check(fire.stock.water===11&&fire.environment.snapshot().extinguished===1,'large fire consumes a single unit');
  const small=make();fixture(small,s=>{s.environment.fires.push({...point(8,10),age:0});});
  small.environment.command('duty',{id});tick(small,550);
  check(small.stock.water===12&&!small.environment.markers().length,'small fire needs no supplies');
  const pottery=make();
  pottery.environment.command('cool');pottery.setWorkPriority(id,'haul',1);
  check(until(pottery,()=>pottery.environment.snapshot().wet>0)&&pottery.stock.water===11,'cooler consumes the shared water supply');
  const age=pottery.snapshot().inventory.stacks.find(q=>q.kind==='food').age;
  tick(pottery,60);
  check(pottery.snapshot().inventory.stacks.find(q=>q.kind==='food').age-age<1,'pot cooling slows spoilage');
  const addWood=(s,n)=>{
    s.inventory.stacks.push({id:'stack-'+s.inventory.nextStackId++,kind:'wood',amount:n,place:'stock',owner:'camp',x:null,y:null});
    s.inventory.created.wood+=n;s.stock.wood+=n;
  };
  const stove=make();
  fixture(stove,s=>{
    addWood(s,6);
    const water=s.inventory.stacks.find(q=>q.kind==='water');water.amount-=4;
    s.inventory.stacks.push({...water,id:'stack-'+s.inventory.nextStackId++,amount:4,risk:.18});
  });
  check(stove.environment.command('mix')&&stove.snapshot().inventory.stacks.filter(q=>q.kind==='water').every(q=>q.risk>0&&q.risk<.18),
    'only deliberate mixing lowers clean water quality');
  stove.environment.command('boil');stove.setWorkPriority(id,'water',1);
  check(until(stove,()=>stove.environment.snapshot().processed===4)&&stove.stock.wood===5&&
    stove.snapshot().inventory.stacks.some(q=>q.kind==='water'&&!q.risk&&q.amount===4),'boiling consumes wood and stores clean water');
  const sand=make();sand.environment.command('dig');sand.setWorkPriority(id,'water',1);
  check(until(sand,()=>sand.pawns[0].job?.type==='envSupply'),'sand gathering begins at the river bank');
  resume(sand,'sand collection');
  check(until(sand,()=>sand.environment.snapshot().sand>0),'sand stored on return to camp');
  sand.environment.command('dig');sand.setWorkPriority(id,'water',0);
  fixture(sand,s=>s.environment.fires.push({...point(9,8),age:12}));
  sand.environment.command('duty',{id});
  check(until(sand,()=>sand.environment.snapshot().extinguished===1)&&sand.environment.snapshot().sand===1&&sand.stock.water===12,
    'stored sand can replace water in a large fire');
  const house=make();
  fixture(house,s=>{
    addWood(s,8);
    const shape=[[14,13],[13,14],[15,14],[14,15]];
    for(const [x,y] of shape){
      const kind=x===15?'door':'wall';
      s.plots.push({id:'plot-'+s.nextPlotId++,kind,...point(x,y),status:'built',materials:0,
        progress:house.defs[kind].seconds,closed:kind==='door',demolish:false,demolishProgress:0});
      s.inventory.created.wood+=4;s.inventory.consumed.wood+=4;
    }
    s.environment.roof=['14,14'];s.environment.temperatures={'14,14':15};
  });
  check(!Object.hasOwn(house.snapshot().environment,'roof')&&house.environment.view().lines.some(l=>l.includes('室内 1マス')),
    'legacy roof migrates to room area without saved roof state');
  const rain=make();
  check(rain.restore(house.snapshot()),'room restores without roof data');
  fixture(rain,s=>s.environment.fires.push({...point(14,14),age:1},{...point(16,14),age:1}));
  tick(rain,60,true);
  check(rain.environment.fireAt(14.5,14.5)?.age===2&&!rain.environment.fireAt(16.5,14.5),'rain affects outdoor fires only');
  for(let i=0;i<3;i++)house.environment.command('climate');
  house.environment.command('heat');house.setWorkPriority(id,'haul',1);
  check(house.environment.indoors(14,14)&&house.environment.view().roomCount===1&&house.environment.command('insulate'),
    'wall and door enclosure with insulation');
  check(until(house,()=>house.environment.snapshot().fuel>0)&&house.stock.wood===4,'heating and insulation consume real wood');
  tick(house,1800);
  const indoor=()=>house.environment.temperatureAt(point(14,14)),beforeOpening=indoor();
  check(beforeOpening>8&&house.farmState().temperature<0,'heated interior stays warmer than outdoors');
  house.setDoorClosed('plot-3',false);tick(house,240);
  check(indoor()<beforeOpening,'open door increases heat loss');
  resume(house,'heated room');
  house.setWorkPriority(id,'build',1);
  for(const k of ['plot-1','plot-2','plot-4']){
    check(house.requestDemolish(k)&&until(house,()=>!house.plots.some(b=>b.id===k),2400),'wall dismantled');
    check(!house.environment.indoors(14,14)&&!house.environment.view().roomCount,'gap removes indoor protection immediately');
    if(k==='plot-1'){
      const legacy=house.snapshot();legacy.environment.roof=['14,14'];
      check(house.restore(legacy)&&!house.environment.indoors(14,14)&&!Object.hasOwn(house.environment.snapshot(),'roof'),
        'retained legacy roof over an open room cannot restore shelter');
    }
  }
  const regular=create({camp:point(8,8),starts:[point(8,9),point(10,9),point(11,9)],
      sites:[{id:'water-1',kind:'water',...point(7,9)},{id:'food-1',kind:'food',...point(7,8)}],plots:[]},
      route,valid,()=>{},{inBounds:valid});
  regular.startCampaign('normal');
  tick(regular,day*2);
  const result=regular.snapshot();
  check(result.inventory.created.water>36&&result.inventory.consumed.water>36&&result.pawns.every(p=>p.conditions.dehydration===0),
    'two days of actual gathering and drinking beyond the initial water reserve');
  check(regular.restore(result),'long-run source, stock and jobs restore together');
  const before=state(small);
  for(const corrupt of [s=>s.environment.fires.push({...point(9,9),age:63}),s=>s.environment.roof=['6,7'],
      s=>s.environment.stress[id]=Infinity,s=>s.environment.fireDuty[id]=7,s=>s.inventory.stacks[0].age=-1]){
    const bad=small.snapshot();corrupt(bad);check(!small.restore(bad)&&state(small)===before,'malformed save rejected atomically');
  }
  log(n+' environment checks passed');return n;
}
const fs=require('node:fs'),path=require('node:path');
runEnvironmentTests(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'));
