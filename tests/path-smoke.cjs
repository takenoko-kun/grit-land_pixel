'use strict';
// SYS-111. Use the actual movement code and compare it against a separate
// open-rectangle clipping test and exhaustive Dijkstra, without grid bounds,
// tangent pruning, angle sweeps or caching in the reference solver.
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const source=readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');
const navigation=source.slice(source.indexOf('function nearestWalkable('),source.indexOf('function createMoveNotices('));
const makeNav=new Function('MW','MH','walkable',`
  const N=MW*MH,idx=(x,y)=>x+y*MW,clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
  ${navigation}
  return {astar,gridAstar,bodyClear,segmentClear,pathLength,continuousPath};`);
const pad=3/16;
function layer(width,height,solid){
 const blocks=new Set(solid.map(([x,y])=>y*width+x));
 const valid=(x,y)=>x>=0&&y>=0&&x<width&&y<height&&!blocks.has(Math.floor(y)*width+Math.floor(x));
 const nav=makeNav(width,height,valid);
 return {...nav,valid};
}
function independentClear(a,b,solid){
 for(const [x,y] of solid){
   let enter=0,leave=1;
   for(const [lo,start,end] of [[x,a.x,b.x],[y,a.y,b.y]]){
     const min=lo-pad,max=lo+1+pad;
     if(start===end){if(start<=min||start>=max){leave=-1;break;}continue;}
     const l=(min-start)/(end-start),r=(max-start)/(end-start);
     enter=Math.max(enter,Math.min(l,r));leave=Math.min(leave,Math.max(l,r));
   }
   if(enter+1e-9<leave)return false;
 }
 return true;
}
function oracle(start,goal,solid,width,height){
 const nodes=[start,goal];
 for(const [x,y] of solid)for(const u of [x-pad,x+1+pad])for(const v of [y-pad,y+1+pad]){
   const p={x:u,y:v};
   if(u>pad&&u<width-pad&&v>pad&&v<height-pad&&independentClear(p,p,solid))nodes.push(p);
 }
 const distance=nodes.map(()=>Infinity),closed=new Set();distance[0]=0;
 for(;;){
   let i=-1;
   for(let j=0;j<nodes.length;j++)if(!closed.has(j)&&(i<0||distance[j]<distance[i]))i=j;
   if(i===1||!Number.isFinite(distance[i]))return distance[1];
   closed.add(i);
   const p=nodes[i];
   for(let j=0;j<nodes.length;j++)if(!closed.has(j)){
     const q=nodes[j],candidate=distance[i]+Math.hypot(q.x-p.x,q.y-p.y);
     if(candidate<distance[j]&&independentClear(p,q,solid))distance[j]=candidate;
   }
 }
}
let seed=9327;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const coord=n=>Math.floor(random()*n);
for(let iteration=0;iteration<1200;iteration++){
 let w=6+coord(5),h=6+coord(5),solid=[];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(random()<.26)solid.push([x,y]);
 let start={x:.25+random()*.5,y:.25+random()*.5},goal={x:w-.5,y:h-.5};
 solid=solid.filter(([x,y])=>!((x===0&&y===0)||(x===w-1&&y===h-1)));
 const {astar,bodyClear,pathLength,valid}=layer(w,h,solid);
 const path=astar(start.x,start.y,goal.x,goal.y),actual=path.length?pathLength(start.x,start.y,path):Infinity;
 const expected=oracle(start,goal,solid,w,h);
 assert(actual===expected||Math.abs(actual-expected)<=1e-8,JSON.stringify({iteration,start,goal,solid,path,expected,actual}));
 let p=start;
 for(const t of path){
   const q={x:t.x+.5,y:t.y+.5};
   assert(independentClear(p,q,solid));assert(bodyClear(p.x,p.y,q.x,q.y,valid));p=q;
 }
}
console.log('PASS: 1,200 seeded maps match an exhaustive visibility graph (distance and reachability)');

// A single tile has an analytic three-segment solution.
const solid=[[5,5]],nav=layer(16,16,solid);
const clear=(...v)=>nav.bodyClear(...v,nav.valid);
assert(nav.segmentClear(1.5,4.9,12.5,4.9,nav.valid));
assert(!clear(1.5,4.9,12.5,4.9));
assert(clear(1.5,5-pad,12.5,5-pad));
assert(!clear(1.5,5-pad+1e-6,12.5,5-pad+1e-6));
assert(!clear(1.5,1.5,1.5,.1));
assert(clear(1.5,1.5,1.5,pad));
assert(!clear(1.5,1.5,1.5,NaN));
const route=()=>nav.astar(1.5,5.5,12.5,5.5);
const analytic=Math.hypot(3.5-pad,.5+pad)+1+2*pad+Math.hypot(6.5-pad,.5+pad);
const path=route();
assert.equal(path.length,3);
assert(Math.abs(nav.pathLength(1.5,5.5,path)-analytic)<1e-10);
path[0].x=-99;path.pop();
assert(Math.abs(nav.pathLength(1.5,5.5,route())-analytic)<1e-10);
assert.deepEqual(layer(2,2,[[1,0],[0,1]]).astar(.5,.5,1.5,1.5),[]);
const gate=Array.from({length:16},(_,y)=>[8,y]).filter(([,y])=>y!==7);
assert.deepEqual(layer(16,16,gate).astar(.5,7.5,15.5,7.5),[{x:15,y:7}]);
console.log('PASS: analytic detour, clearance, grazing, map edge, corner, narrow gate, isolated cache');

// A vertical barrier forces a detour past enough corners to exercise the sweep.
const maze=[];
for(let y=0;y<18;y++)maze.push([14,y]);
for(let y=2;y<19;y+=3)for(let x=3;x<29;x+=4)maze.push([x,y]);
const large=layer(32,22,maze),detour=large.astar(.5,5.5,31.5,5.5);
const target=oracle({x:.5,y:5.5},{x:31.5,y:5.5},maze,32,22);
assert(Math.abs(large.pathLength(.5,5.5,detour)-target)<1e-8);
console.log('PASS: occluded octants and a long barrier match the independent solver');

const core=new Function(source.slice(source.indexOf('function createColony('),source.indexOf('// Settlement placement'))+'\nreturn createColony;')();
function build(){
  const layout={camp:{x:3.5,y:4.5},starts:[5,6,7].map(y=>({x:1.5,y:y+.5})),sites:[],plots:[]};
  const g=core(layout,nav.astar,nav.valid,()=>{},{
    inBounds:(x,y)=>x>=0&&y>=0&&x<16&&y<16,
    segmentCheck:nav.bodyClear,bodyClear:clear,segmentClear:(...v)=>nav.segmentClear(...v,nav.valid)
  });
  for(const p of g.pawns){g.setPriority(p.id,'off');g.setCleanEnabled(p.id,false);}
  return g;
}
const g=build(),twin=build();
assert(g.moveResidents('settler-1',12.5,5.5)[0].accepted);
for(let i=0;i<10;i++)g.update(1/60);
const saved=JSON.stringify(g.snapshot());
assert(!Number.isInteger(g.pawns[0].path[0].x));
assert(twin.restore(JSON.parse(saved)));
assert.equal(JSON.stringify(twin.snapshot()),saved);
function reject(edit){
  const bad=JSON.parse(saved);edit(bad.pawns);
  assert(!g.restore(bad));
  assert.equal(JSON.stringify(g.snapshot()),saved);
}
reject(ps=>ps[0].path[0].x+=.01);
reject(ps=>ps[0].path.shift());
reject(ps=>{ps[0].path.at(-1).x+=5/16;ps[0].path.at(-1).y+=5/16;});
reject(ps=>{const p=ps[1];p.x=4.99;p.y=5.5;p.occupiedStop={x:4.5,y:5.5};});
for(let i=0;i<700;i++){
  const p=g.pawns[0],{x,y}=p;
  g.update(1/60);twin.update(1/60);
  assert(clear(p.x,p.y,p.x,p.y));assert(Math.hypot(p.x-x,p.y-y)<.06);
  assert(Math.abs(nav.pathLength(p.x,p.y,p.path)-Math.max(0,analytic-(11+i)*1.25/60))<1e-8);
}
assert.deepEqual(g.pawns[0].occupiedStop,{x:12.5,y:5.5});
assert.deepEqual(twin.snapshot(),g.snapshot());
console.log('PASS: fractional turns replay deterministically, unsafe paths and idle bodies rejected atomically');

const playerCode=source.slice(source.indexOf('function updatePlayer('),source.indexOf('function actorColors('));
for(const running of [false,true]){
  const player={x:1.5,y:5.5,path:route(),step:0,footstepTimer:0,running};
  const update=new Function('player','astar','walkable','bodyClear',`
    const steerHero=()=>false,colony={tickHero:()=>false,heldCart:()=>null,cartSpeed:()=>1};
    const runToggle=false,cam={},playFootstep=()=>{},updateCloth=()=>{},reveal=()=>{},elapsed=0,weather='晴れ';
    ${playerCode}
    return updatePlayer;
  `)(player,nav.astar,nav.valid,nav.bodyClear);
  for(let tick=1;tick<=260;tick++){
    update(1/60);
    const distance=nav.pathLength(player.x,player.y,player.path);
    assert(Math.abs(distance-Math.max(0,analytic-tick*(running?9.2:5.6)/60))<1e-8);
    assert(clear(player.x,player.y,player.x,player.y));
    assert.equal(player.walking,!!player.path.length);
  }
  assert.deepEqual([player.x,player.y],[12.5,5.5]);
}
console.log('PASS: player walking and running consume exact per-tick distances through turns');

// Optional timing on the actual generated map. Never gate a test on hardware speed.
if(process.argv.includes('--bench')){
  const mock=readFileSync(require('node:path').join(__dirname,'system-long-run.cjs'),'utf8');
  const boot=mock.slice(mock.indexOf('  const store=new Map();'),mock.indexOf('  const DAY_TICKS=72000'));
  const game=new Function('source','artSource',boot+'\nreturn boot().game;')(source.split('<script>')[1].split('</script>')[0],null);
  const samples=[[130,137,132,147],[130,137,187,179],[130,137,56,61],[130,137,205,64],
    [5,5,250,250],[130,137,126,72],[120,45,138,130],[9,250,250,5],[11,11,245,100]];
  for(const tiles of samples){
    const args=tiles.map(n=>n+.5);
    const begin=performance.now(),result=game.tracePath(...args),end=performance.now();
    assert(result.length>0);
    for(let i=0;i<100;i++)game.tracePath(...args);
    const cached=(performance.now()-end)/100;
    assert.deepEqual(game.tracePath(...args),result);
    console.log(tiles,result.path.length,'segments',result.length.toFixed(2),'tiles',
      (end-begin).toFixed(2),'ms first',cached.toFixed(3),'ms repeat');
  }
}
