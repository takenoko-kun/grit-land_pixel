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
    return {width:1280,height:720,style:{setProperty(k,v){this[k]=v;}},events,hidden:false,textContent:'',attrs:{},children:[],getContext(){return ctx;},getBoundingClientRect(){return {left:0,top:0,width:1280,height:720}},addEventListener(k,f){events[k]=f;},getAttribute(k){return this.attrs[k]??null;},setAttribute(k,v){this.attrs[k]=String(v);},appendChild(c){this.children.push(c);c.parent=this;},remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);}};
  }
  const document={getElementById(id){return nodes[id]??=canvas(id);},createElement(){return canvas('offscreen');}},win={};
  const storage=new Map();
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function btoa(raw){let s='';for(let i=0;i<raw.length;i+=3){const n=(raw.charCodeAt(i)<<16)|((i+1<raw.length?raw.charCodeAt(i+1):0)<<8)|(i+2<raw.length?raw.charCodeAt(i+2):0);s+=alphabet[n>>18]+alphabet[(n>>12)&63]+(i+1<raw.length?alphabet[(n>>6)&63]:'=')+(i+2<raw.length?alphabet[n&63]:'=');}return s}
  function atob(s){let out='';for(let i=0;i<s.length;i+=4){const n=(alphabet.indexOf(s[i])<<18)|(alphabet.indexOf(s[i+1])<<12)|(Math.max(0,alphabet.indexOf(s[i+2]))<<6)|Math.max(0,alphabet.indexOf(s[i+3]));out+=String.fromCharCode(n>>16);if(s[i+2]!=='=')out+=String.fromCharCode((n>>8)&255);if(s[i+3]!=='=')out+=String.fromCharCode(n&255);}return out}
  win.document=document;
    if(artSource&&html.includes('src="art/character-art.js"'))new Function('window','module',artSource)(win,undefined);
    const setViewport=new Function('document','window','innerWidth','innerHeight','addEventListener','requestAnimationFrame','localStorage','performance','btoa','atob',source+'\nreturn (w,h)=>{innerWidth=w;innerHeight=h;};')(document,win,1280,720,(k,f)=>handlers[k]=f,()=>{frameCalls++},{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},{now:()=>0},btoa,atob);
    const resize=(w,h)=>{setViewport(w,h);handlers.resize();render();};
  const g=win.__game;
  const render=()=>{draws.world.length=draws.ui.length=0;return g.step(0)};
  render();
  check(frameCalls===1,'initial game loop scheduled');
  check(draws.ui.some(d=>d.name==='setTransform'&&d.args[0]===2),'UI canvas uses 2x native resolution');
  check(draws.ui.some(d=>d.name==='fillText'&&d.args[0]==='周辺地図')&&draws.ui.some(d=>d.name==='fillText'&&d.args[0]==='住民  3'),'minimap and resident roster drawn');
  check(!draws.world.some(d=>d.name==='fillText'),'HUD text is separate from pixel-art world canvas');
  check(draws.world.some(d=>d.name==='drawImage'),'procedural cached tree sprites drawn');
  if(artSource){
    const icons=draws.ui.filter(d=>d.name==='drawImage'&&d.args[0]?.width===16&&d.args[0]?.height===16);
    check(icons.length===4&&new Set(icons.map(d=>d.args[0])).size===4,'main HUD draws distinct shared native resource icons');
  }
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
  const anchor=g.screenToWorld(800,400);nodes.game.events.wheel(wheel);const after=g.screenToWorld(800,400);
  check(prevented&&g.getState().camera.zoom===1.25&&Math.hypot(after.x-anchor.x,after.y-anchor.y)<.001,'wheel zoom anchors cursor world position');
  render();nodes.game.events.wheel({...wheel,clientX:1200,clientY:150});check(g.getState().camera.zoom===1.25,'wheel over minimap leaves zoom unchanged');
  g.setZoom(1);key('f');g.step(120);render();
  const touch=(type,id,x,y)=>nodes.game.events[type]({pointerType:'touch',pointerId:id,button:0,clientX:x,clientY:y});
  const cam0=g.getState().camera;touch('pointerdown',1,600,360);touch('pointermove',1,680,360);touch('pointerup',1,680,360);
  const cam1=g.getState().camera;check(!cam1.following&&cam1.x!==cam0.x&&g.getState().player.pathLength===0,'touch drag pans without issuing movement');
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
  // v0.16: portrait/need/status projections and unchanged command/simulation state.
  if(artSource){
    const art=win.GritCharacterArt,recordingDoc={createElement(){const pixels=[];return {width:0,height:0,pixels,getContext(){return {fillStyle:'',fillRect(x,y,w,h){pixels.push([x,y,w,h,this.fillStyle]);}};}};}};
    const icons=art.createCharacterArt(recordingDoc),faces=art.FACE_DESIGNS.map(f=>icons.portrait(f.id,{hair:'dark'}));
    check(faces.length===10&&faces.every(c=>c.width===17&&c.height===14&&c.pixels.every(([x,y,w,h,ink])=>x>=0&&y>=0&&x+w<=17&&y+h<=14&&typeof ink==='string')),'approved ten portraits fit native head pixel cells');
    check(new Set(faces.map(c=>JSON.stringify(c.pixels))).size===10,'ten approved faces remain individually distinct in HUD');
    check(icons.portrait('F01',{hair:'dark'})===faces[0]&&JSON.stringify(icons.portrait('F01',{hair:'auburn'}).pixels)!==JSON.stringify(faces[0].pixels),'portrait cache reuses head/hair pair and respects hair color');
    const portraits=()=>draws.ui.filter(d=>d.name==='drawImage'&&d.args[0]?.width===17&&d.args[0]?.height===14);
    g.setSpeed(0);render();
    const baseline=JSON.stringify(g.colonyState()),roster=g.colonyState().pawns;
    check(portraits().length===roster.length,'HUD draws individual portraits for all existing residents');
    const meterLabels=['食','水','休','健'];check(meterLabels.every(k=>draws.ui.filter(d=>d.name==='fillText'&&d.args[0]===k).length===roster.length),'HUD labels four distinct resident meters');
    nodes.game.events.pointermove({pointerType:'mouse',clientX:70,clientY:636-(32+40*roster.length)+35});render();
    check(draws.ui.some(d=>d.name==='fillText'&&String(d.args[0]).startsWith(roster[0].name+' / '))&&draws.ui.some(d=>d.name==='fillText'&&String(d.args[0]).startsWith('健康 ')&&String(d.args[0]).includes('心情 ')),'hover reveals actual resident needs, health and mood');
    check(JSON.stringify(g.colonyState())===baseline,'HUD draw and hover leave all colony state unchanged');
    click(70,636-(32+40*roster.length)+35);render();check(g.getState().colonyOpen&&portraits().length===roster.length,'existing HUD click opens resident manager with same portraits');
    click(700,568);render();check(g.getState().workTab&&portraits().length===roster.length,'work manager identifies the same residents with portraits');
    key('escape');render();
    const joined=g.welcomeMigrant();check(joined.accepted,'fourth resident admitted through existing game command');render();
    check(portraits().length===4&&draws.ui.some(d=>d.name==='fillText'&&d.args[0]==='住民  4')&&portraits().every(d=>d.args[2]>=0&&d.args[2]+d.args[4]<=636),'four-person roster remains within HUD and above bottom toolbar');
    if(typeof g.demoInjury==='function'){
      check(g.demoInjury(roster[0].id,'leftArm',40),'existing developer injury event for HUD verification');render();
      const health=g.healthState().find(p=>p.id===roster[0].id),now=g.colonyState().pawns[0];
      check(draws.ui.some(d=>d.name==='fillText'&&d.args[0]===Math.round(health.score)+'%'&&d.args[1]===336)&&draws.ui.some(d=>d.name==='fillText'&&d.args[0]===now.name&&d.fill==='#e5c080'),'injury changes visible health value and warning without changing work rules');
    }
    nodes.game.events.pointermove({pointerType:'mouse',clientX:700,clientY:400});render();
  }
  // Visit the actual temple vicinity; rendering paths for architecture must not throw.
  const temple=g.map.landmarks.find(l=>l.id==='temple');
  const accepted=g.goTo(temple.x,temple.y+4);
  check(accepted.accepted,'temple approach remains reachable');
  g.setSpeed(6);g.step(600);g.setSpeed(0);g.setTime('day');g.setZoom(1.5);render();
  check(g.getState().discovered.includes('temple'),'temple discovery unchanged');
  check(draws.world.filter(d=>d.name==='lineTo').length>100,'landmark vicinity renders polygonal detail at zoom');

  // v0.16.2: responsive native UI with the actual game running on a mocked DOM.
  const node=id=>document.getElementById(id),tap=id=>node(id).events.click();
  check(node('compact-ui').hidden,'native small-screen panel hidden on desktop');
  g.setSpeed(0);render();const beforeSmall=JSON.stringify(g.colonyState()),tickBefore=g.getState().simTick;
  resize(390,844);
  check(!node('compact-ui').hidden&&node('compact-ui').getAttribute('data-layout')==='portrait'&&!node('compact-body').hidden,'portrait uses expanded compact panel');
  check(Math.abs(parseFloat(node('stage').style.top)-720*390/1280/2)<.01&&parseFloat(node('compact-ui').style.top)>720*390/1280,'portrait menu stays below unaltered 16:9 stage');
  check(node('compact-residents').children.length===g.colonyState().pawns.length&&node('compact-residents').children.every(r=>r.textContent.includes('食事 ')&&r.textContent.includes('健康 ')&&r.textContent.includes('心情 ')),'native resident detail includes actual four needs and mood');
  check(node('compact-speed-0').getAttribute('aria-pressed')==='true'&&node('compact-stock').textContent.includes('飲水 '),'native speed and stock reflect actual state');
  check(JSON.stringify(g.colonyState())===beforeSmall&&g.getState().simTick===tickBefore,'resizing and native HUD rendering do not mutate simulation');
  tap('compact-speed-2');check(g.getState().simSpeed===2&&node('compact-speed-2').getAttribute('aria-pressed')==='true','native speed button routes to existing speed command');
  tap('compact-speed-0');check(g.getState().simSpeed===0,'native stop button');
  tap('compact-zoom-reset');tap('compact-zoom-in');check(g.getState().camera.zoom===1.25&&node('compact-zoom-reset').textContent==='125%','native zoom control changes existing camera zoom');
  tap('compact-zoom-out');check(g.getState().camera.zoom===1,'native zoom out');
  tap('compact-touch-mode');check(g.getState().camera.touchMoveMode&&node('compact-touch-mode').textContent==='タップ：移動','native toggle changes existing tap mode');
  tap('compact-touch-mode');check(!g.getState().camera.touchMoveMode,'native tap selection restored');
  tap('compact-colony');check(g.getState().colonyOpen,'native resident manager navigation');
  tap('compact-map');check(g.getState().mapOpen&&!g.getState().colonyOpen,'native map navigation closes competing modal');
  tap('compact-inventory');check(g.getState().inventoryOpen&&!g.getState().mapOpen,'native journal navigation');
  tap('compact-close-view');check(!g.getState().inventoryOpen&&!g.getState().mapOpen&&!g.getState().colonyOpen,'native close command');
  tap('compact-save');check(storage.has('grit-land-pixel-save-v'+g.getState().saveStatus.version)&&g.getState().simTick===tickBefore,'native save uses existing save path without advancing time');
  tap('compact-toggle');check(node('compact-body').hidden&&node('compact-toggle').getAttribute('aria-expanded')==='false','portrait panel collapses');
  tap('compact-toggle');check(!node('compact-body').hidden,'portrait panel reopens');
  resize(844,390);check(node('compact-ui').getAttribute('data-layout')==='landscape'&&node('compact-body').hidden,'landscape starts with compact panel folded');
  tap('compact-toggle');check(!node('compact-body').hidden,'landscape drawer opens on demand');
  if(typeof g.configureDeveloperView==='function'){
    g.configureDeveloperView('characters',52,false);check(node('compact-ui').hidden,'native game controls disappear on developer tab');
    g.configureDeveloperView('game',52,false);render();check(!node('compact-ui').hidden,'native game controls return on game tab');
  }
  resize(1280,720);check(node('compact-ui').hidden&&node('stage').style.top.includes('50%'),'desktop layout restored after orientation changes');
  const stateAfter=JSON.stringify(g.colonyState());tap('compact-speed-6');
  check(g.getState().simSpeed===0&&JSON.stringify(g.colonyState())===stateAfter,'hidden desktop native controls cannot issue commands');
  // v0.16.4: native detailed management uses exactly the existing commands.
  resize(390,844);if(node('compact-body').hidden)tap('compact-toggle');
  tap('compact-colony');check(g.getState().colonyOpen&&!node('compact-manager').hidden,'native detailed management opens');
  const children=n=>[n,...(n.children||[]).flatMap(children)];
  const actionButton=action=>['compact-manager-people','compact-manager-tools','compact-manager-list'].flatMap(id=>children(node(id))).find(n=>n.getAttribute?.('data-action')===action);
  const act=action=>{const b=actionButton(action);if(!b)throw Error('missing native action '+action);b.events.click();return b;};
  const readOnly=JSON.stringify(g.colonyState()),tick=g.getState().simTick;
  tap('compact-tab-stock');check(g.getState().stockTab&&node('compact-manager-list').children.length===g.inventoryState().summary.length,'native inventory includes every actual item type');
  if(artSource)check(node('compact-manager-list').children.every(row=>row.children.some(c=>c.getAttribute?.('data-item-icon')&&c.width===16&&c.height===16)),'native stock cards use the same resource sprite dimensions');
  tap('compact-tab-work');check(g.getState().workTab&&node('compact-manager-list').children.length===g.workState().columns.length,'native work screen contains all current job columns including medical');
  const founder=g.workState().residents.find(p=>p.membership.canCommand);
  check(!!founder,'commandable resident exists');
  act('compact-work-select:'+founder.id);
  const oldDoctor=founder.priorities.doctor,doctor=actionButton('work-cell:'+founder.id+':doctor');
  render();check(doctor===actionButton('work-cell:'+founder.id+':doctor'),'stable native control survives rendering');
  check(JSON.stringify(g.colonyState())===readOnly&&g.getState().simTick===tick,'browsing native management leaves authoritative state unchanged');
  act('work-cell:'+founder.id+':doctor');
  check(g.workState().residents.find(p=>p.id===founder.id).priorities.doctor===(oldDoctor+1)%5,'medical work priority uses existing command');
  const cleanBefore=g.workState().residents.find(p=>p.id===founder.id).cleanEnabled;
  act('clean-enabled:'+founder.id);check(g.workState().residents.find(p=>p.id===founder.id).cleanEnabled!==cleanBefore,'native cleaning toggle uses existing command');
  const enabled=g.workState().enabled;act('work-toggle');check(g.workState().enabled!==enabled,'native work master toggle');act('work-toggle');
  const auto=g.workState().residents.find(p=>p.membership.autonomous);
  if(auto){
    act('compact-work-select:'+auto.id);const locked=actionButton('work-cell:'+auto.id+':doctor'),profile=JSON.stringify(g.workState().residents.find(p=>p.id===auto.id).priorities);
    check(locked.disabled,'autonomous resident controls visibly locked');locked.events.click();
    check(JSON.stringify(g.workState().residents.find(p=>p.id===auto.id).priorities)===profile,'locked native control cannot alter settings');
  }
  tap('compact-tab-medical');check(g.getState().medicalTab&&node('compact-manager-list').children.length===6,'native medical detail shows six body parts');
  act('medical-select:'+founder.id);
  const part='rightLeg';check(g.demoInjury(founder.id,part,100),'existing injury event creates missing limb for native management test');render();
  const order='medical-order:'+founder.id+':prosthetic:'+part;
  check(!!actionButton(order)&&!actionButton(order).disabled,'native prosthetic order offered for missing limb');
  act(order);check(g.medicalState().people.find(p=>p.id===founder.id).order?.mode==='prosthetic','native prosthetic order enters real medical queue');
  check(actionButton(order).disabled,'duplicate procedure disabled');
  act('medical-cancel:'+founder.id);check(!g.medicalState().people.find(p=>p.id===founder.id).order,'native procedure cancellation uses existing medical queue');
  g.demoInjury(founder.id,'leftArm',20);render();const resting=g.medicalState().people.find(p=>p.id===founder.id).resting;
  act('medical-rest:'+founder.id);check(g.medicalState().people.find(p=>p.id===founder.id).resting!==resting,'native recuperation command');
  act('medical-rest:'+founder.id);
  tap('compact-tab-research');check(g.getState().developmentTab&&node('compact-manager-list').children.length===g.developmentState().categories.length,'native research shows actual categories');
  act('research:build');check(g.developmentState().researchCategory==='build','native research starts existing category');act('research-stop');
  check(g.developmentState().researchCategory===null,'native research stops');
  tap('compact-tab-build');check(g.getState().buildTab&&!!actionButton('build-mode:wall'),'native building plans and tools available');
  if(!g.developmentState().technologies.find(t=>t.id==='wheat_cultivation').unlocked)check(actionButton('build-mode:farm-add').disabled,'unlearned farm placement is disabled');
  const plan=g.colonyState().plots.slice(g.getState().buildPage*2,g.getState().buildPage*2+2).find(p=>p.status==='empty'&&g.canPlaceBuild(p.kind,p.x,p.y).accepted);
  if(plan){act('plan:'+plan.id);check(g.colonyState().plots.find(p=>p.id===plan.id).status==='planned','native existing plot plan');act('cancel:'+plan.id);check(g.colonyState().plots.find(p=>p.id===plan.id).status==='empty','native plot cancellation');}
  const stale=actionButton('build-mode:wall');act('build-mode:wall');
  check(g.getState().buildMode==='wall'&&!g.getState().colonyOpen&&!node('compact-placement').hidden,'native build tool hands off to map placement');
  stale.events.click();check(g.getState().buildMode==='wall','hidden old manager action is inert');
  tap('compact-placement-back');check(g.getState().buildTab&&g.getState().colonyOpen&&g.getState().buildMode===null,'return from map placement to building manager');
  tap('compact-manager-close');check(!g.getState().colonyOpen&&node('compact-manager').hidden,'native manager close');
  resize(844,390);tap('compact-toggle');tap('compact-colony');tap('compact-tab-build');act('build-mode:wall');
  check(g.getState().buildMode==='wall'&&node('compact-body').hidden,'landscape drawer folds to expose map for placement');
  tap('compact-toggle');tap('compact-placement-exit');check(g.getState().buildMode===null,'native placement exit');
  resize(1280,720);
  // v0.16.3: compare reference and optimized rendering at identical game state.
  g.setSpeed(0);g.setTime('day');g.setWeather('晴れ');g.setZoom(1);
  const perfBefore=JSON.stringify(g.colonyState()),exploredBefore=exploredCount();
  const stats=mode=>{check(g.setRenderOptimization(mode),'developer render mode switch '+mode);render();return g.renderDiagnostics();};
  const ref=stats(false),opt=stats(true);render();const warm=g.renderDiagnostics();
  check(ref.tilesDrawn===opt.tilesDrawn&&ref.objectsDrawn===opt.objectsDrawn,'optimized culling keeps all visible tiles and objects');
  check(opt.tileCandidates<ref.tileCandidates/3&&opt.objectCandidates<ref.objectCandidates,'isometric bounds and scenery buckets reduce candidates');
  check(warm.textureHits>0&&warm.textureMisses===0&&warm.textureEntries<=warm.textureLimit,'warm static terrain atlas is reused and bounded');
  check(warm.textureLimit===2048&&warm.textureEntries>0,'fixed atlas storage capacity');
  for(const z of [.75,1,1.25,1.5,2]){
    g.setZoom(z);g.setRenderOptimization(false);render();const a=g.renderDiagnostics();
    g.setRenderOptimization(true);render();const b=g.renderDiagnostics();
    check(a.tilesDrawn===b.tilesDrawn&&a.objectsDrawn===b.objectsDrawn,'same scene culling at zoom '+z);
    check([1,2].includes(z)?b.textureHits+b.textureMisses>0:b.textureHits+b.textureMisses===0,'preserve vector rasterization at fractional zoom '+z);
  }
  g.setZoom(1);g.setTime('night');render();const night=g.renderDiagnostics();
  check(night.textureMisses>0&&night.textureHits===0,'palette change invalidates cached land details');
  render();check(g.renderDiagnostics().textureMisses===0,'night palette warmed without rebuilding land');
  g.setWeather('雨');render();check(g.renderDiagnostics().textureMisses>0,'weather palette change invalidates atlas');
  g.setWeather('晴れ');g.setTime('day');render();
  check(JSON.stringify(g.colonyState())===perfBefore&&exploredCount()===exploredBefore,'render path, zoom, palette and atlas never change colony or discovery');
  check(!g.setRenderOptimization('no')&&g.renderDiagnostics().optimized,'invalid diagnostic mode rejected');
  // Camera pan to edge: no change in visible count or depth traversal.
  key('a');g.step(900);handlers.keyup({key:'a'});g.setRenderOptimization(false);render();const edgeRef=g.renderDiagnostics();
  g.setRenderOptimization(true);render();const edgeOpt=g.renderDiagnostics();
  check(edgeRef.tilesDrawn===edgeOpt.tilesDrawn&&edgeRef.objectsDrawn===edgeOpt.objectsDrawn,'culling agrees near map boundary');
  log(passes+' visual integration checks passed (mocked Canvas/DOM; not screenshot validation).');return passes;
}
const fs = require('node:fs');
const path = require('node:path');
runVisualSmoke(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),console.log,fs.readFileSync(path.join(__dirname,'..','art','character-art.js'),'utf8'));
