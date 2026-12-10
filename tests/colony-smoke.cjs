// Grit-Land colony smoke and regression tests. Run: node tests/colony-smoke.cjs
// No third-party packages required. Canvas and DOM are mocked; this does not replace a real browser test.
'use strict';
function runTests(html, log){
  const source=html.split('<script>')[1].split('</script>')[0];
  let count=0;
  function check(ok,label){if(!ok)throw Error('FAIL: '+label);count++;log('PASS: '+label);}
  const core=new Function(source.slice(source.indexOf('function createColony('),source.indexOf('// Settlement placement'))+'\nreturn createColony;')();
  const fixture={camp:{x:.5,y:.5},starts:Array.from({length:3},()=>({x:.5,y:.5})),sites:[{id:'wood-1',kind:'wood',x:1.5,y:.5},{id:'stone-1',kind:'stone',x:2.5,y:.5},{id:'food-1',kind:'food',x:3.5,y:.5}]};
  const route=(x,y,tx,ty)=>[{x:Math.floor(tx),y:Math.floor(ty)}], sim=()=>core(fixture,route,()=>true);
  const run=(s,seconds)=>{for(let i=0;i<seconds*60;i++)s.update(1/60);};
  let s=sim();run(s,12);check(s.stock.wood>0&&s.stock.stone>0&&s.stock.food>8,'gather / carry / deliver');
  s=sim();s.setPriority('settler-2','wood');s.setPriority('settler-3','off');run(s,1);
  check(s.state().reservations.filter(r=>r.siteId==='wood-1').length===1&&s.pawns.filter(p=>p.job?.type==='gather').length===1,'exclusive reservation');
  s.setPriority(s.state().reservations[0].pawnId,'off');check(s.state().reservations.length===0,'cancellation releases reservation');
  s=sim();run(s,4);const before=s.snapshot();check(before.pawns[0].cargo?.kind==='wood','cargo exists before delivery');
  const restored=sim();check(restored.restore(before),'restore snapshot');restored.pawns.forEach(p=>restored.setPriority(p.id,'off'));run(restored,8);
  const expected=before.stock.wood+before.pawns[0].cargo.amount;check(restored.stock.wood===expected,'saved cargo delivered once');run(restored,8);check(restored.stock.wood===expected,'no duplicate delivery');
  s=sim();const hungry=s.snapshot();hungry.stock.food=1;hungry.pawns.forEach(p=>{p.food=25;p.priority='off';});s.restore(hungry);run(s,1);
  check(s.state().mealsReserved===1&&s.stock.food===1,'reserve last meal without consuming');run(s,3);check(s.stock.food===0&&s.pawns.filter(p=>p.food>35).length===1,'consume last meal once');
  s=sim();const tired=s.snapshot();tired.pawns.forEach(p=>{p.rest=15;p.priority='off';});s.restore(tired);run(s,8);check(s.pawns.every(p=>p.rest>=90),'rest recovery');
  s=core(fixture,()=>[],()=>true);run(s,2);check(s.state().reservations.length===0&&s.stock.wood===0,'unreachable job reserves nothing');
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function btoa(raw){let out='';for(let i=0;i<raw.length;i+=3){const n=(raw.charCodeAt(i)<<16)|((i+1<raw.length?raw.charCodeAt(i+1):0)<<8)|(i+2<raw.length?raw.charCodeAt(i+2):0);out+=alphabet[n>>18]+alphabet[(n>>12)&63]+(i+1<raw.length?alphabet[(n>>6)&63]:'=')+(i+2<raw.length?alphabet[n&63]:'=');}return out;}
  function atob(raw){let out='';for(let i=0;i<raw.length;i+=4){const n=(alphabet.indexOf(raw[i])<<18)|(alphabet.indexOf(raw[i+1])<<12)|(Math.max(0,alphabet.indexOf(raw[i+2]))<<6)|Math.max(0,alphabet.indexOf(raw[i+3]));out+=String.fromCharCode(n>>16);if(raw[i+2]!=='=')out+=String.fromCharCode((n>>8)&255);if(raw[i+3]!=='=')out+=String.fromCharCode(n&255);}return out;}
  const store=new Map();
  function boot(){
    const events={},nodes={};
    function canvas(){
      const handlers={};
      const ctx=new Proxy({measureText(t){return {width:String(t).length*8};},createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};}},{get(t,k){return k in t?t[k]:()=>{};},set(t,k,v){t[k]=v;return true;}});
      return {width:1280,height:720,style:{},handlers,getContext(){return ctx;},getBoundingClientRect(){return {left:0,top:0,width:1280,height:720};},addEventListener(k,f){handlers[k]=f;}};
    }
    const doc={getElementById(k){return nodes[k]??=canvas();},createElement(){return canvas();}},win={};
    new Function('document','window','innerWidth','innerHeight','addEventListener','requestAnimationFrame','localStorage','performance','btoa','atob',source)(doc,win,960,540,(k,f)=>events[k]=f,()=>{},{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},{now:()=>0},btoa,atob);
    return {game:win.__game,doc,events};
  }
  const a=boot(),g=a.game;check(g.getState().colony.pawns.length===3,'full game starts with three residents');
  check(g.getState().reachable.every(l=>l.reachable),'all seven landmarks remain reachable');
  const first=g.step(35*60);check(first.colony.stock.wood>0&&first.colony.stock.stone>0&&first.colony.stock.food>8,'real generated terrain and pathfinding: delivery');
  check(first.colony.pawns.every(p=>p.food>=0&&p.food<=100&&p.rest>=0&&p.rest<=100),'need values bounded');
  const key=k=>a.events.keydown({key:k,repeat:false,preventDefault(){}});
  key('c');check(g.getState().colonyOpen,'C opens settlement management');g.step(1);
  a.doc.getElementById('game').handlers.pointerdown({button:0,clientX:800,clientY:270,shiftKey:false});
  check(g.colonyState().pawns[0].priority==='stone','work priority UI click');
  key('m');check(g.getState().mapOpen&&!g.getState().colonyOpen,'map and settlement overlays are exclusive');
  check(g.save(),'save succeeds');const savedState=g.colonyState();
  const b=boot().game;check(JSON.stringify(b.colonyState().stock)===JSON.stringify(savedState.stock),'reload preserves stock');check(b.colonyState().pawns[0].priority==='stone','reload preserves priorities');
  const legacy=JSON.parse(store.get('grit-land-pixel-save'));delete legacy.colony;store.set('grit-land-pixel-save',JSON.stringify(legacy));
  check(boot().game.colonyState().stock.food===8,'legacy save receives initial colony');
  check(a.doc.getElementById('stage').style.transform.includes('scale(0.75)'),'stage fits a 960x540 viewport');
  log(count+' checks passed (Canvas/DOM mocked; no visual or audio validation).');
  return count;
}
const fs = require('node:fs');
const path = require('node:path');
runTests(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),console.log);
