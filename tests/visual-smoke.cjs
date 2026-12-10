// Grit-Land visual integration regression checks. Run: node tests/visual-smoke.cjs
// Mocked Canvas/DOM. Real-browser screenshot and performance checks remain separate.
'use strict';
function runVisualSmoke(html,log){
  const source=html.split('<script>')[1].split('</script>')[0];
  let passes=0;const check=(cond,label)=>{if(!cond)throw Error('FAIL: '+label);passes++;log('PASS: '+label)};
  const handlers={},nodes={},draws={world:[],ui:[]};let frameCalls=0;
  function canvas(id){
    const events={},records=id==='game'?draws.world:id==='interface'?draws.ui:null;
    const ctx=new Proxy({globalAlpha:1,fillStyle:'',strokeStyle:'',measureText(s){return {width:String(s).length*8}},createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}}},{get(t,k){if(k in t)return t[k];return (...args)=>{if(records&&['fillText','setTransform','fillRect','stroke','drawImage','clearRect'].includes(k))records.push({name:k,args:args.slice(0,5),fill:t.fillStyle,stroke:t.strokeStyle});};},set(t,k,v){t[k]=v;return true}});
    return {width:1280,height:720,style:{},events,getContext(){return ctx;},getBoundingClientRect(){return {left:0,top:0,width:1280,height:720}},addEventListener(k,f){events[k]=f;}};
  }
  const document={getElementById(id){return nodes[id]??=canvas(id);},createElement(){return canvas('offscreen');}},win={};
  const storage=new Map();
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function btoa(raw){let s='';for(let i=0;i<raw.length;i+=3){const n=(raw.charCodeAt(i)<<16)|((i+1<raw.length?raw.charCodeAt(i+1):0)<<8)|(i+2<raw.length?raw.charCodeAt(i+2):0);s+=alphabet[n>>18]+alphabet[(n>>12)&63]+(i+1<raw.length?alphabet[(n>>6)&63]:'=')+(i+2<raw.length?alphabet[n&63]:'=');}return s}
  function atob(s){let out='';for(let i=0;i<s.length;i+=4){const n=(alphabet.indexOf(s[i])<<18)|(alphabet.indexOf(s[i+1])<<12)|(Math.max(0,alphabet.indexOf(s[i+2]))<<6)|Math.max(0,alphabet.indexOf(s[i+3]));out+=String.fromCharCode(n>>16);if(s[i+2]!=='=')out+=String.fromCharCode((n>>8)&255);if(s[i+3]!=='=')out+=String.fromCharCode(n&255);}return out}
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
  click(640,335);check(g.getState().selected[0]==='player','player selection uses visible body');
  click(600,90);check(g.getState().selected.length===0,'empty terrain deselects');
  click(1200,150);check(g.getState().mapOpen,'minimap opens map overlay');key('escape');render();
  key('g');render();check(g.getState().showGrid&&draws.world.some(d=>d.name==='stroke'&&d.stroke==='#e4edbb40'),'grid toggle renders optional tile outlines');
  key('g');render();check(!g.getState().showGrid&&!draws.world.some(d=>d.name==='stroke'&&d.stroke==='#e4edbb40'),'grid can be hidden again');
  key('d');g.step(30);handlers.keyup({key:'d'});check(!g.getState().camera.following,'manual camera pan detaches follow');
  key('f');g.step(60);check(g.getState().camera.following,'F restores player following');
  const p=g.getState().player;check(g.goTo(p.x,p.y).accepted&&g.getState().player.pathLength===0,'same tile move is harmless');
  render();click(700,670,2);check(g.getState().player.pathLength===0,'right-click HUD does not move player');
  const destination=[[p.x+2,p.y],[p.x-2,p.y],[p.x,p.y+2],[p.x,p.y-2]].find(([x,y])=>g.goTo(x,y).accepted&&g.getState().player.pathLength>0);check(!!destination,'path exists in starting area');render();
  check(draws.world.some(d=>d.name==='stroke'&&d.stroke==='#f5dc94'),'movement target marker rendered');
  g.setTime('day');render();const dayColors=new Set(draws.world.filter(d=>d.name==='fillRect').map(d=>d.fill));
  g.setTime('night');render();const nightColors=new Set(draws.world.filter(d=>d.name==='fillRect').map(d=>d.fill));
  check([...dayColors].some(c=>!nightColors.has(c)),'time palette changes world rendering');
  log(passes+' visual integration checks passed (mocked Canvas/DOM; not screenshot validation).');return passes;
}
const fs = require('node:fs');
const path = require('node:path');
runVisualSmoke(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),console.log);
