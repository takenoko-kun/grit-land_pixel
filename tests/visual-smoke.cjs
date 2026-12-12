// Grit-Land visual integration regression checks. Run: node tests/visual-smoke.cjs
// Mocked Canvas/DOM. Real-browser screenshot and performance checks remain separate.
'use strict';
function runVisualSmoke(html,log,artSource=''){
  const source=html.split('<script>')[1].split('</script>')[0];
  let passes=0;const check=(cond,label)=>{if(!cond)throw Error('FAIL: '+label);passes++;log('PASS: '+label)};
  const handlers={},nodes={},draws={world:[],ui:[]};let frameCalls=0;
  function canvas(id){
    const events={},records=id==='game'?draws.world:id==='interface'?draws.ui:null;
    const ctx=new Proxy({globalAlpha:1,fillStyle:'',strokeStyle:'',measureText(s){return {width:String(s).length*8}},createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}}},{get(t,k){if(k in t)return t[k];return (...args)=>{if(records&&['fillText','setTransform','fillRect','stroke','drawImage','clearRect','scale','translate','lineTo','fill'].includes(k))records.push({name:k,args:args.slice(0,5),fill:t.fillStyle,stroke:t.strokeStyle});};},set(t,k,v){t[k]=v;return true}});
    return {width:1280,height:720,style:{},events,getContext(){return ctx;},getBoundingClientRect(){return {left:0,top:0,width:1280,height:720}},addEventListener(k,f){events[k]=f;}};
  }
  const document={getElementById(id){return nodes[id]??=canvas(id);},createElement(){return canvas('offscreen');}},win={};
  const storage=new Map();
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function btoa(raw){let s='';for(let i=0;i<raw.length;i+=3){const n=(raw.charCodeAt(i)<<16)|((i+1<raw.length?raw.charCodeAt(i+1):0)<<8)|(i+2<raw.length?raw.charCodeAt(i+2):0);s+=alphabet[n>>18]+alphabet[(n>>12)&63]+(i+1<raw.length?alphabet[(n>>6)&63]:'=')+(i+2<raw.length?alphabet[n&63]:'=');}return s}
  function atob(s){let out='';for(let i=0;i<s.length;i+=4){const n=(alphabet.indexOf(s[i])<<18)|(alphabet.indexOf(s[i+1])<<12)|(Math.max(0,alphabet.indexOf(s[i+2]))<<6)|Math.max(0,alphabet.indexOf(s[i+3]));out+=String.fromCharCode(n>>16);if(s[i+2]!=='=')out+=String.fromCharCode((n>>8)&255);if(s[i+3]!=='=')out+=String.fromCharCode(n&255);}return out}
  win.document=document;
    if(artSource&&html.includes('src="art/character-art.js"'))new Function('window','module',artSource)(win,undefined);
    new Function('document','window','innerWidth','innerHeight','addEventListener','requestAnimationFrame','localStorage','performance','btoa','atob',source)(document,win,1280,720,(k,f)=>handlers[k]=f,()=>{frameCalls++},{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},{now:()=>0},btoa,atob);
  const g=win.__game;
  const render=()=>{draws.world.length=draws.ui.length=0;return g.step(0)};
  render();
  check(frameCalls===1,'initial game loop scheduled');
  check(draws.ui.some(d=>d.name==='setTransform'&&d.args[0]===2),'UI canvas uses 2x native resolution');
  check(draws.ui.some(d=>d.name==='fillText'&&d.args[0]==='周辺地図')&&draws.ui.some(d=>d.name==='fillText'&&d.args[0]==='住民  3'),'minimap and resident roster drawn');
  check(!draws.world.some(d=>d.name==='fillText'),'HUD text is separate from pixel-art world canvas');
  check(draws.world.some(d=>d.name==='drawImage'),'procedural cached tree sprites drawn');
  const exploredCount=()=>g.map.explored.reduce((a,b)=>a+b,0),before=exploredCount();
  render();check(exploredCount()===before,'rendering unexplored terrain does not reveal map');
  const key=k=>handlers.keydown({key:k,repeat:false,preventDefault(){}});
  const click=(x,y,button=0,shiftKey=false)=>nodes.game.events.pointerdown({button,clientX:x,clientY:y,shiftKey});
  const resources=g.resourceNodes(),workSites=g.getState().workSites;
  check(['tree','rock','berry'].every(k=>resources.some(o=>o.kind===k))&&[...resources,...workSites].every(o=>o.x%1===.5&&o.y%1===.5),'wild resources and settlement gathering sites share tile-center coordinates');
  check(resources.filter(o=>o.kind!=='berry').every(o=>g.map.blocked[Math.floor(o.y)*g.map.width+Math.floor(o.x)]===1),'trees and rocks still block their original tile');
  click(640,335);check(g.getState().selected[0]==='player','player selection uses visible body');
  click(600,90);check(g.getState().selected.length===0,'empty terrain deselects');
  click(1200,150);check(g.getState().mapOpen,'minimap opens map overlay');key('escape');render();
  key('g');render();check(g.getState().showGrid&&draws.world.some(d=>d.name==='stroke'&&d.stroke==='#e4edbb40'),'grid toggle renders optional tile outlines');
  key('g');render();check(!g.getState().showGrid&&!draws.world.some(d=>d.name==='stroke'&&d.stroke==='#e4edbb40'),'grid can be hidden again');
  key('d');g.step(30);handlers.keyup({key:'d'});check(g.getState().camera.following&&g.getState().player.x===g.getState().camera.x,'WASD keeps the player centered');
  key('f');g.step(60);check(g.getState().camera.following,'F preserves hero camera');
  const p=g.getState().player;check(g.goTo(p.x,p.y).accepted&&g.getState().player.pathLength===0,'same tile move is harmless');
  render();click(700,670,2);check(g.getState().player.pathLength===0,'right-click HUD does not move player');
  const destination=[[p.x+2,p.y],[p.x-2,p.y],[p.x,p.y+2],[p.x,p.y-2]].find(([x,y])=>g.goTo(x,y).accepted&&g.getState().player.pathLength>0);check(!!destination,'path exists in starting area');render();
  check(draws.world.some(d=>d.name==='stroke'&&d.stroke==='#f5dc94'),'movement target marker rendered');
  g.setTime('day');render();const dayColors=new Set(draws.world.filter(d=>d.name==='fillRect').map(d=>d.fill));
  g.setTime('night');render();const nightColors=new Set(draws.world.filter(d=>d.name==='fillRect').map(d=>d.fill));
  check([...dayColors].some(c=>!nightColors.has(c)),'time palette changes world rendering');

  // Camera zoom is independent of the HUD, collision and saved discovery.
  g.goTo(g.getState().player.x,g.getState().player.y);key('0');render();
  check(g.getState().camera.zoom===1,'zero restores normal zoom');
  key('+');render();check(g.getState().camera.zoom===1.25&&draws.world.some(d=>d.name==='scale'&&d.args[0]===1.25),'keyboard zoom scales world canvas');
  check(draws.ui.some(d=>d.name==='setTransform'&&d.args[0]===2)&&!draws.ui.some(d=>d.name==='scale'&&d.args[0]===1.25),'HUD scale independent of camera');
  click(1238,267);render();check(g.getState().camera.zoom===1.5,'zoom-in HUD button');
  click(1144,267);render();check(g.getState().camera.zoom===1.25,'zoom-out HUD button');
  click(1188,267);render();check(g.getState().camera.zoom===1,'zoom percentage button resets');
  check(g.setZoom(9)===2&&g.setZoom(.1)===.75,'zoom bounded to 75–200 percent');
  check(g.setZoom(NaN)===.75,'invalid zoom rejected');
  for(const z of [.75,1,1.5,2]){
    g.setZoom(z);
    const world=g.getState().player,screen=g.worldToScreen(world.x+.5,world.y+1.5),inverse=g.screenToWorld(screen.x,screen.y);
    check(Math.abs(inverse.x-world.x-.5)<.05&&Math.abs(inverse.y-world.y-1.5)<.05,'world/screen round-trip at '+z);
  }
  render();const q=g.worldToScreen(p.x,p.y);click(q.x,q.y-48);check(g.getState().selected[0]==='player','zoomed player sprite selection');
  g.setZoom(1);render();nodes.start.events.click();let prevented=false;
  const wheel={clientX:800,clientY:400,deltaY:-1,preventDefault(){prevented=true;}};
  const anchor=g.screenToWorld(640,360);nodes.game.events.wheel(wheel);const after=g.screenToWorld(640,360);
  check(prevented&&g.getState().camera.zoom===1.25&&Math.hypot(after.x-anchor.x,after.y-anchor.y)<.001,'wheel zoom anchors the protagonist');
  render();nodes.game.events.wheel({...wheel,clientX:1200,clientY:150});check(g.getState().camera.zoom===1.25,'wheel over minimap leaves zoom unchanged');
  g.setZoom(1);key('f');g.step(120);render();
  const touch=(type,id,x,y)=>nodes.game.events[type]({pointerType:'touch',pointerId:id,button:0,clientX:x,clientY:y});
  const cam0=g.getState().camera;touch('pointerdown',1,600,360);touch('pointermove',1,680,360);touch('pointerup',1,680,360);
  const cam1=g.getState().camera;check(cam1.following&&cam1.x===cam0.x&&g.getState().player.pathLength===0,'touch drag cannot detach the camera');
  touch('pointerdown',1,550,360);touch('pointerdown',2,650,360);touch('pointermove',2,750,360);touch('pointerup',2,750,360);touch('pointerup',1,550,360);
  check(g.getState().camera.zoom>1&&g.getState().camera.zoom<=2,'pinch changes zoom');
  key('0');key('f');g.step(120);render();
  click(1180,300);check(g.getState().camera.touchMoveMode,'touch movement mode button');
  const playerNow=g.getState().player;
  const target=[[playerNow.x+2,playerNow.y],[playerNow.x-2,playerNow.y],[playerNow.x,playerNow.y+2],[playerNow.x,playerNow.y-2]].find(([x,y])=>g.isWalkable(x,y));
  check(!!target,'touch move target available');
  const dest=g.worldToScreen(...target);touch('pointerdown',1,dest.x,dest.y);touch('pointerup',1,dest.x,dest.y);
  check(g.getState().player.pathLength>0,'tap in movement mode issues path');
  g.goTo(g.getState().player.x,g.getState().player.y);render();click(1180,300);check(!g.getState().camera.touchMoveMode,'touch selection mode restored');
  const pos=g.worldToScreen(g.getState().player.x,g.getState().player.y);touch('pointerdown',1,pos.x,pos.y-24);touch('pointerup',1,pos.x,pos.y-24);
  check(g.getState().selected[0]==='player','tap selects actor');
  touch('pointerdown',1,600,360);touch('pointercancel',1,600,360);check(g.getState().player.pathLength===0,'cancelled touch cannot move player');
  // Visit the actual temple vicinity; rendering paths for architecture must not throw.
  const temple=g.map.landmarks.find(l=>l.id==='temple');
  const accepted=g.goTo(temple.x,temple.y+4);
  check(accepted.accepted,'temple approach remains reachable');
  g.setSpeed(6);g.step(600);g.setSpeed(0);g.setTime('day');g.setZoom(1.5);render();
  check(g.getState().discovered.includes('temple'),'temple discovery unchanged');
  check(draws.world.filter(d=>d.name==='lineTo').length>100,'landmark vicinity renders polygonal detail at zoom');

  log(passes+' visual integration checks passed (mocked Canvas/DOM; not screenshot validation).');return passes;
}
const fs = require('node:fs');
const path = require('node:path');
runVisualSmoke(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),console.log,fs.readFileSync(path.join(__dirname,'..','art','character-art.js'),'utf8'));
