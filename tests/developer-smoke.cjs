// Run: node tests/developer-smoke.cjs
'use strict';
function runDeveloperSmoke(html,artSource,devSource,releaseSource,log){
  // Fixture: earlier feature regressions assume their technologies are learned.
  // Seed only initial knowledge/paid points in the test source. The separate
  // development-smoke suite tests the unmodified, initially locked game.
  html=html.replace('const development=emptyDevelopment();',"const development=emptyDevelopment();for(const [id,t] of Object.entries(technologies)){development.unlocked.push(id);development.workEarned[t.category]=t.cost;development.spent[t.category]=t.cost;}");
  let passed=0;
  const check=(condition,label)=>{if(!condition)throw Error('FAIL '+label);passed++;log('PASS: '+label);};
  function compileModule(source){const m={exports:{}};new Function('module','require',source)(m,()=>{throw Error('unexpected require');});return m.exports;}
  const runtime=compileModule(artSource),dev=compileModule(devSource),release=compileModule(releaseSource);
  // Use real Base64 round trips, including when running in the isolated test runner.
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function b64encode(raw){
    let out='';for(let i=0;i<raw.length;i+=3){
      const n=(raw.charCodeAt(i)<<16)|((raw.charCodeAt(i+1)||0)<<8)|(raw.charCodeAt(i+2)||0);
      out+=alphabet[(n>>18)&63]+alphabet[(n>>12)&63]+(i+1<raw.length?alphabet[(n>>6)&63]:'=')+(i+2<raw.length?alphabet[n&63]:'=');
    }return out;
  }
  function b64decode(raw){
    let out='';for(let i=0;i<raw.length;i+=4){
      const n=(alphabet.indexOf(raw[i])<<18)|(alphabet.indexOf(raw[i+1])<<12)|(Math.max(0,alphabet.indexOf(raw[i+2]))<<6)|Math.max(0,alphabet.indexOf(raw[i+3]));
      out+=String.fromCharCode((n>>16)&255);
      if(raw[i+2]!=='=')out+=String.fromCharCode((n>>8)&255);if(raw[i+3]!=='=')out+=String.fromCharCode(n&255);
    }return out;
  }
  function boot(source,withTools=true,query='',initialStorage=null){
    const events={},nodes={},storage=new Map(initialStorage||[]),intervals=[],worldDraws=[],actorDraws=[];let scheduled=null,now=0;
    function element(tag='div',attrs={}){
      const el={tagName:tag.toUpperCase(),attrs:{...attrs},events:{},children:[],parsed:[],style:{setProperty(k,v){this[k]=v;}},dataset:{},hidden:'hidden' in attrs,checked:'checked' in attrs,width:Number(attrs.width)||1280,height:Number(attrs.height)||720,id:attrs.id||'',textContent:'',value:attrs.value||'',tabIndex:0,
        getContext(){return this.ctx??=(new Proxy({globalAlpha:1,fillStyle:'',measureText(t){return {width:String(t).length*8};},createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};}},{get(t,k){if(k in t)return t[k];return (...args)=>{if(k==='fillRect'||k==='drawImage'){el.ops??=[];if(el.id==='game'&&k==='drawImage')worldDraws.push(args[0]);if(el.ops.length<10000)el.ops.push({k,args,color:t.fillStyle});}};},set(t,k,v){t[k]=v;return true;}}));},
        getBoundingClientRect(){return {left:0,top:0,width:this.width,height:this.id==='dev-header'?52:this.height};},
        addEventListener(k,f){this.events[k]=f;},setAttribute(k,v){this.attrs[k]=String(v);},hasAttribute(k){return k in this.attrs;},getAttribute(k){return this.attrs[k]??null;},focus(){},blur(){},appendChild(c){this.children.push(c);if(c.id)nodes[c.id]=c;},
        matches(sel){if(sel[0]==='#')return this.id===sel.slice(1);const m=sel.match(/^(?:([a-z]+))?\[([^=\]]+)(?:="([^"]*)")?\]$/);return !!(m&&(!m[1]||this.tagName===m[1].toUpperCase())&&this.hasAttribute(m[2])&&(m[3]===undefined||this.getAttribute(m[2])===m[3]));},
        closest(sel){return this.matches(sel)?this:null;},
        querySelectorAll(sel){const found=[];for(const c of [...this.children,...this.parsed]){if(c.matches(sel))found.push(c);found.push(...c.querySelectorAll(sel));}return found;},
        querySelector(sel){return this.querySelectorAll(sel)[0]||null;}
      };
      for(const [k,v] of Object.entries(attrs))if(k.startsWith('data-'))el.dataset[k.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=v;
      let markup='';
      Object.defineProperty(el,'innerHTML',{get(){return markup;},set(s){
        markup=s;el.parsed=[];
        const rx=/<(header|section|button|canvas|select|input|div|span|nav)\b([^>]*?)>/g;let m;
        while((m=rx.exec(s))){const at={};const rx2=/([a-zA-Z][\w-]*)(?:="([^"]*)")?/g;let a;while((a=rx2.exec(m[2])))at[a[1]]=a[2]??'';if(at.id||Object.keys(at).some(k=>k.startsWith('data-')))el.parsed.push(element(m[1],at));}
      }});
      return el;
    }
    const doc={head:element('head'),body:element('body'),createElement:tag=>element(tag),getElementById(id){if(id==='developer-tools')return nodes[id]||null;return nodes[id]??=element('canvas',{id});}};
    const win={document:doc,location:{search:query},addEventListener(k,f){events['win-'+k]=f;},setInterval(f){intervals.push(f);}};
    if(source.includes('src="art/character-art.js"')){
      new Function('window','module',artSource)(win,undefined);
      const factory=win.GritCharacterArt.createCharacterArt;
      win.GritCharacterArt.createCharacterArt=(...args)=>{const art=factory(...args),draw=art.draw;art.draw=function(...a){actorDraws.push(a.slice(1));return draw.apply(this,a);};return art;};
    }
    const sourceJS=source.split('<script>')[1].split('</script>')[0];
    new Function('document','window','innerWidth','innerHeight','addEventListener','requestAnimationFrame','localStorage','performance','btoa','atob',sourceJS)(doc,win,1280,720,(k,f)=>events[k]=f,f=>{scheduled=f;},{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},{now:()=>now},b64encode,b64decode);
    if(withTools){const params=class{constructor(s){this.s=s;}has(k){return this.s.replace(/^\?/,'').split('&').some(p=>p.split('=')[0]===k);}};
      new Function('window','URLSearchParams','module',devSource)(win,params,undefined);
    }
    return {game:win.__game,win,doc,nodes,events,storage,intervals,worldDraws,actorDraws,advance(ms){now+=ms;const fn=scheduled;scheduled=null;fn(now);}};
  }
  const a=boot(html),g=a.game,root=a.doc.getElementById('developer-tools'),panel=root.querySelector('#dev-panel'),ws=a.win.__devWorkspace;
  check(!!root&&!!ws,'developer UI is mounted outside the game stage');
  check(root.querySelectorAll('[data-tab]').map(x=>x.dataset.tab).join(',')==='game,characters,buildings,info','four external tabs in requested order');
  check(panel.hidden&&g.developerInfo().tab==='game'&&a.nodes.stage.style.top.includes('26px'),'game is default and viewport reserves header height');
  a.nodes.start.events.click();
  a.advance(100);const t0=g.getState().simTick;
  check(t0>0,'normal game ticks');
  check(a.worldDraws.some(c=>c.width===48&&c.height===56),'normal gameplay uses adopted stick-limb sprites before any face trial');
  const click=(el)=>root.events.click({target:el});
  click(root.querySelector('#dev-tab-characters'));
  check(ws.active==='characters'&&!panel.hidden&&a.nodes.stage.style.display==='none','character tab replaces game viewport without reload');
  check(panel.querySelectorAll('canvas[data-sprite]').length===20&&runtime.FACE_DESIGNS.length===10,'ten face cards with enlarged face and native full-body preview');
  check(panel.querySelectorAll('canvas[data-head]').length===10&&new Set(runtime.FACE_DESIGNS.map(d=>d.id)).size===10,'ten individually labelled head previews');
  check(panel.querySelectorAll('canvas[data-person]').length===4,'four actual character identity cards');
  check(panel.querySelectorAll('canvas[data-direction]').length===8&&panel.querySelectorAll('canvas[data-walk-frame]').length===8,'eight view and eight frame preview cells');
  check(panel.querySelector('[data-character-live]').innerHTML.includes('リナ'),'actual resident data displayed immediately');
  a.advance(100);check(g.getState().simTick===t0,'inspection pauses simulation without changing speed');
  check(g.getState().simSpeed===1,'original speed retained');
  const input=panel.querySelector('[data-live-run]');input.checked=true;root.events.change({target:input});a.advance(100);
  check(g.getState().simTick>t0&&g.developerInfo().live,'optional live simulation works while tab is open');
  input.checked=false;root.events.change({target:input});const t1=g.getState().simTick;
  const stateBefore=JSON.stringify(g.colonyState());
  for(const id of ['A','B','C','D'])for(const face of ['front','right','left','back'])for(const pose of ['idle','walk-a','walk-b','carry','carry-a','carry-b']){
    const sprite=a.win.__devCharacterArt.frame(id,face,pose,'#f4efd7','stone');
    if(!sprite||sprite.width!==48||sprite.height!==56||!sprite.ops?.some(op=>op.k==='fillRect')||sprite.ops.some(op=>op.k==='fillRect'&&(op.args[0]<0||op.args[1]<0||op.args[0]+op.args[2]>48||op.args[1]+op.args[3]>56)))throw Error('invalid sprite '+[id,face,pose].join('/'));
  }
  check(true,'96 design/direction/pose combinations render within 48×56 sprite cells');
  const art=a.win.__devCharacterArt;
  function pixelMap(sprite){
    const out=new Array(sprite.width*sprite.height).fill(null);
    for(const op of sprite.ops)if(op.k==='fillRect'){const [x,y,w,h]=op.args;for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)out[yy*sprite.width+xx]=op.color;}
    return out;
  }
  const signature=id=>JSON.stringify(pixelMap(art.frame(id,'front','idle')));
  check(art.anchor.x===24&&art.anchor.y===54,'shared native foot anchor at 24,54');
  check(new Set(runtime.FACE_DESIGNS.map(d=>signature(d.id))).size===10,'ten distinct front-view face designs');
  let trials=0;
  for(const d of runtime.FACE_DESIGNS)for(const body of ['A','B','C','D'])for(const face of ['front','right','left','back'])for(const pose of ['idle','walk-a','walk-b','carry','carry-a','carry-b']){
    const sprite=art.frame(d.id,face,pose,'#f4efd7','stone',body),base=art.frame('F01',face,pose,'#f4efd7','stone',body);
    const pixels=pixelMap(sprite),original=pixelMap(base),headEnd=({A:38,B:45,C:33,D:36})[body];
    if(!pixels.slice(53*48,54*48).some(Boolean)||pixels.slice(54*48).some(Boolean))throw Error('face trial lost foot anchor '+d.id+'/'+body+'/'+face+'/'+pose);
    if(JSON.stringify(pixels.slice(headEnd*48))!==JSON.stringify(original.slice(headEnd*48)))throw Error('face trial altered body '+d.id+'/'+body+'/'+face+'/'+pose);
    trials++;
  }
  check(trials===960,'all 960 face/body/direction/pose trials retain clothing, limbs and foot anchors below the head');
  check(runtime.FACE_DESIGNS.every(d=>art.has(d.id)),'all ten approved faces available in normal runtime');
  const profiles=['player','settler-1','settler-2','settler-3'].map(id=>({id,...g.characterAppearance(id)}));
  check(new Set(profiles.map(p=>p.faceId)).size===4,'all four initial characters have distinct approved faces');
  check(new Set(profiles.map(p=>p.heightPx)).size===3&&new Set(profiles.map(p=>p.bodyWidth)).size===3,'initial characters span three heights and three body builds');
  check(new Set(profiles.map(p=>p.hair)).size===4,'four distinct initial hair colours');
  check(profiles.every(p=>JSON.stringify(g.characterAppearance(p.id))===JSON.stringify(runtime.appearanceFor(p.id))),'runtime and gallery use the same individual profiles');
  check(runtime.directionFor(0)==='back-left'&&runtime.directionFor(1)==='back'&&runtime.directionFor(2)==='back-right'&&runtime.directionFor(3)==='right'&&runtime.directionFor(4)==='front-right'&&runtime.directionFor(5)==='front'&&runtime.directionFor(6)==='front-left'&&runtime.directionFor(7)==='left','eight isometric world directions map to correct screen views');
  check(new Set(Array.from({length:8},(_,i)=>runtime.animationPose(true,(i+.5)*Math.PI/4))).size===8&&new Set(Array.from({length:8},(_,i)=>runtime.animationPose(true,(i+.5)*Math.PI/4,true))).size===8,'all eight walking and hauling animation phases selectable');
  let checks=0;
  for(const p of profiles){
    const front=pixelMap(art.frame(p.faceId,'front','idle','#f4efd7',null,p.bodyId,p));
    check(54-Math.floor(front.findIndex(Boolean)/48)===p.heightPx,'actual native standing height '+p.id);
    check(new Set(runtime.DIRECTIONS.map(dir=>JSON.stringify(pixelMap(art.frame(p.faceId,dir,'idle','#f4efd7',null,p.bodyId,p))))).size===8,'eight distinct idle directions '+p.id);
    for(const direction of runtime.DIRECTIONS){
      const walked=new Set(),carried=new Set();
      for(const pose of ['idle','carry',...Array.from({length:8},(_,i)=>'walk-'+i),...Array.from({length:8},(_,i)=>'carry-'+i)]){
        const sprite=art.frame(p.faceId,direction,pose,'#f4efd7','stone',p.bodyId,p),pixels=pixelMap(sprite);
        if(!pixels.slice(53*48,54*48).some(Boolean)||pixels.slice(54*48).some(Boolean)||sprite.ops.some(op=>op.k==='fillRect'&&(op.args[0]<0||op.args[1]<0||op.args[0]+op.args[2]>48||op.args[1]+op.args[3]>56)))throw Error('individual frame bounds '+p.id+'/'+direction+'/'+pose);
        if(pose.startsWith('walk-'))walked.add(JSON.stringify(pixels));if(pose.startsWith('carry-'))carried.add(JSON.stringify(pixels));checks++;
      }
      if(walked.size!==8||carried.size!==8)throw Error('duplicate individual frames '+p.id+'/'+direction+' '+walked.size+'/'+carried.size);
    }
  }
  check(checks===576,'576 actual individual frames: eight directions, eight distinct walk/haul frames and planted feet');
  const bodyWidths=Object.keys(runtime.BUILDS).map(build=>{const p={...runtime.appearanceFor('player'),build};const pix=pixelMap(art.frame('F01','front','idle','#f4efd7',null,'A',p));return pix.slice(40*48,41*48).filter(Boolean).length;});
  check(bodyWidths[0]<bodyWidths[1]&&bodyWidths[1]<bodyWidths[2],'body builds change actual pixel width independently of face and height');
  check(panel.querySelectorAll('canvas[data-life-action]').length===15,'fifteen life and work preview cards');
  check(runtime.ACTIONS.length===15&&new Set(runtime.ACTIONS.map(a=>a.id)).size===15,'fifteen named life poses');

  // v0.17.2: independently resolved body/head display layers only.
  {
    const before=JSON.stringify(g.colonyState()),tick=g.getState().simTick,styles=dev.createWardrobeArt(a.doc,runtime);
    check(dev.WARDROBE_BODIES.length===5&&dev.WARDROBE_HEADS.length===4&&panel.querySelectorAll('canvas[data-wardrobe-card]').length===11,'eleven clothing, headpiece, chest and cloak candidates');
    check(panel.querySelectorAll('canvas[data-wardrobe-main]').length===2&&panel.querySelectorAll('canvas[data-wardrobe-direction]').length===8&&panel.querySelectorAll('canvas[data-wardrobe-phase]').length===8,'wardrobe before/after, eight views and eight phases');
    const pairs=dev.WARDROBE_BODIES.flatMap(b=>dev.WARDROBE_HEADS.map(h=>b.id+'/'+h.id));
    const poses=['idle','walk-0','walk-3','carry-4','chop-2','sleep-3','rest-6'];
    let frames=0,variants=new Set();
    for(const p of profiles)for(const dir of runtime.DIRECTIONS)for(const pose of poses){
      const base=art.frame(p.faceId,dir,pose,'#f4efd7','wood',p.bodyId,p),basePixels=pixelMap(base);
      const none=styles.frame(p.faceId,dir,pose,'#f4efd7','wood',p.bodyId,p,'none/none');
      if(JSON.stringify(pixelMap(none))!==JSON.stringify(basePixels))throw Error('none layer alters base pixels');
      for(const key of pairs){
        const spr=styles.frame(p.faceId,dir,pose,'#f4efd7','wood',p.bodyId,p,key),pix=pixelMap(spr);
        if(spr.width!==48||spr.height!==56||!pix.some(Boolean)||spr.ops.some(op=>op.k==='fillRect'&&(op.args[0]<0||op.args[1]<0||op.args[0]+op.args[2]>48||op.args[1]+op.args[3]>56)))throw Error('invalid styled frame '+[p.id,dir,pose,key].join('/'));
        if(!runtime.isReclining(pose)&&(!pix.slice(53*48,54*48).some(Boolean)||pix.slice(54*48).some(Boolean)||JSON.stringify(pix.slice(49*48))!==JSON.stringify(basePixels.slice(49*48))))throw Error('styled frame alters foot anchor '+[p.id,dir,pose,key].join('/'));
        if(p.id==='player'&&dir==='front-right'&&pose==='idle')variants.add(pix.join('|'));
        frames++;
      }
    }
    check(frames===4480&&variants.size===20,'4480 combinations render in bounds, all 20 layer combinations distinct; original foot anchors preserved');
    const p=profiles[0],frame=(key,dir='front',pose='idle',light='#f4efd7')=>styles.frame(p.faceId,dir,pose,light,'wood',p.bodyId,p,key);
    const base=pixelMap(frame('none/none')),body=pixelMap(frame('mail/none')),hat=pixelMap(frame('none/helmet')),both=pixelMap(frame('mail/helmet'));
    check(body.some((v,i)=>v!==base[i])&&hat.some((v,i)=>v!==base[i]),'body and head layers each independently alter pixels');
    check(base.every((v,i)=>both[i]===(hat[i]!==v?hat[i]:body[i])),'head and body layers compose without unintended overlap');
    const facePixels=pixelMap(art.portrait(p.faceId,p));
    check(JSON.stringify(pixelMap(styles.portrait(p.faceId,p)))===JSON.stringify(facePixels),'wardrobe keeps approved portrait pixels unchanged');
    check(frame('wool/cap')===frame('wool/cap')&&frame('wool/cap')!==frame('mail/cap')&&frame('wool/cap','front','idle','#8490aa')!==frame('wool/cap'),'wardrobe cache distinguishes layers and lighting');
    check(frame('unknown/cap')===null&&frame('wool/unknown')===null&&frame('none/none/none')===null&&art.frame(p.faceId,'front','idle','#f4efd7',null,p.bodyId,p,'mail/helmet')===null,'unknown styles and style requests to normal renderer rejected');
    let phases=0;
    for(const prof of profiles)for(const dir of runtime.DIRECTIONS)for(const motion of ['walk','carry','hammer','eat','sleep','rest']){
      const sig=new Set();
      for(let i=0;i<8;i++){const spr=styles.frame(prof.faceId,dir,motion+'-'+i,'#f4efd7','wood',prof.bodyId,prof,'mail/helmet');sig.add(pixelMap(spr).join('|'));phases++;}
      if((motion==='walk'||motion==='carry')&&sig.size!==8)throw Error('styled motion lost distinct phases '+prof.id+'/'+dir+'/'+motion);
    }
    check(phases===1536,'1536 full motion phase combinations preserve eight distinct walk and carry frames');
    const live=panel.querySelector('canvas[data-wardrobe-main="styled"]'),fixed=panel.querySelectorAll('canvas[data-wardrobe-phase]')[4];
    const bodySelect=panel.querySelector('[data-wardrobe-body]'),headSelect=panel.querySelector('[data-wardrobe-head]'),dirSelect=panel.querySelector('[data-wardrobe-dir]'),motionSelect=panel.querySelector('[data-wardrobe-motion]');
    bodySelect.value='mail';root.events.change({target:bodySelect});headSelect.value='helmet';root.events.change({target:headSelect});
    dirSelect.value='back-left';root.events.change({target:dirSelect});motionSelect.value='carry';root.events.change({target:motionSelect});
    check(live.dataset.wardrobeDrawn.endsWith('|mail/helmet')&&fixed.dataset.wardrobeDrawn.includes('|back-left|carry-4|'),'wardrobe selectors update native composed preview and fixed phases');
    const staticOps=fixed.ops.length,movingOps=live.ops.length;a.intervals[1]();
    check(staticOps===fixed.ops.length&&live.ops.length>movingOps,'fixed wardrobe phase is reused while live preview animates');
    bodySelect.value='invalid';root.events.change({target:bodySelect});
    check(live.dataset.wardrobeDrawn.endsWith('|mail/helmet'),'invalid selection ignored');
    click(panel.querySelectorAll('[data-action]').find(b=>b.dataset.action==='wardrobe-reset'));
    check(bodySelect.value==='none'&&headSelect.value==='none'&&live.dataset.wardrobeDrawn.endsWith('|none/none'),'wardrobe reset returns original appearance');
    const armorSelect=panel.querySelector('[data-wardrobe-armor]'),cloakSelect=panel.querySelector('[data-wardrobe-cloak]');
    bodySelect.value='linen';root.events.change({target:bodySelect});armorSelect.value='plate';root.events.change({target:armorSelect});cloakSelect.value='travel';root.events.change({target:cloakSelect});
    check(live.dataset.wardrobeDrawn.endsWith('|linen/none/plate/travel'),'independent armor and cloak controls compose on clothing');
    let layered=0,motionFrames=0;
    for(const prof of profiles)for(const dir of runtime.DIRECTIONS){
      const baseline=pixelMap(styles.frame(prof.faceId,dir,'idle','#f4efd7','wood',prof.bodyId,prof,'none/none'));
      for(const b of dev.WARDROBE_BODIES)for(const h of dev.WARDROBE_HEADS)for(const a of dev.WARDROBE_ARMORS)for(const c of dev.WARDROBE_CLOAKS){
        const key=dev.wardrobeKey(b.id,h.id,a.id,c.id),spr=styles.frame(prof.faceId,dir,'idle','#f4efd7','wood',prof.bodyId,prof,key),pix=pixelMap(spr);
        if(spr.ops.some(op=>op.k==='fillRect'&&(op.args[0]<0||op.args[1]<0||op.args[0]+op.args[2]>48||op.args[1]+op.args[3]>56))||JSON.stringify(pix.slice(49*48))!==JSON.stringify(baseline.slice(49*48)))throw Error('layered bounds/feet '+prof.id+'/'+dir+'/'+key);
        layered++;
      }
      for(const motion of ['walk','carry','chop','sleep','rest'])for(let i=0;i<8;i++){
        const pose=motion+'-'+i,base=pixelMap(styles.frame(prof.faceId,dir,pose,'#f4efd7','wood',prof.bodyId,prof,'none/none')),spr=styles.frame(prof.faceId,dir,pose,'#f4efd7','wood',prof.bodyId,prof,'linen/helmet/plate/travel'),pix=pixelMap(spr);
        if(spr.ops.some(op=>op.k==='fillRect'&&(op.args[0]<0||op.args[1]<0||op.args[0]+op.args[2]>48||op.args[1]+op.args[3]>56))||!runtime.isReclining(pose)&&JSON.stringify(base.slice(53*48))!==JSON.stringify(pix.slice(53*48)))throw Error('layered action bounds/foot contact '+prof.id+'/'+dir+'/'+pose);
        motionFrames++;
      }
    }
    check(layered===5760,'180 four-layer selections across four profiles and eight directions retain native bounds and feet');
    check(motionFrames===1280,'1280 stacked action frames retain bounds and foot contact');
    const tunic=pixelMap(frame('linen/none')),plate=pixelMap(frame('linen/none/plate/none')),cloak=pixelMap(frame('linen/none/none/travel')),stacked=pixelMap(frame('linen/helmet/plate/travel'));
    check(new Set([tunic,plate,cloak,stacked].map(v=>v.join('|'))).size===4,'armor and cloak independently change the same outfit');
    check(frame('linen/cap/unknown/travel')===null&&frame('linen/cap/plate/unknown')===null,'unknown armor or cloak rejected');
    click(panel.querySelectorAll('[data-action]').find(b=>b.dataset.action==='wardrobe-reset'));
    check(armorSelect.value==='none'&&cloakSelect.value==='none'&&live.dataset.wardrobeDrawn.endsWith('|none/none'),'reset removes all four layers');
    check(JSON.stringify(g.colonyState())===before&&g.getState().simTick===tick,'wardrobe previews do not alter colony state or time');
  }

  // v0.17.1: strictly developer-only animal studies, native pixel geometry.
  const animals=dev.ANIMAL_STUDIES,animalArt=dev.createAnimalArt(a.doc),animalState=JSON.stringify(g.colonyState()),animalTick=g.getState().simTick;
  check(animals.length===10&&new Set(animals.map(s=>s.id)).size===10,'ten distinct real animal design candidates');
  check(panel.querySelectorAll('canvas[data-animal-study]').length===10&&panel.querySelectorAll('canvas[data-animal-direction]').length===8&&panel.querySelectorAll('canvas[data-animal-phase]').length===8,'animal catalog, eight directions and eight phase previews');
  check(panel.querySelectorAll('canvas[data-animal-live]').length===1&&panel.querySelectorAll('canvas[data-animal-scale]').length===1,'animal live preview and human scale reference');
  let animalFrames=0;const speciesSignatures=new Set();
  for(const s of animals){
    const dirSignatures=new Set();
    for(const [dir] of dev.ANIMAL_DIRECTIONS){
      const standing=dev.animalPixels(s.id,dir,'idle',0);dirSignatures.add(standing.join('|'));
      for(const action of s.actions){
        const phases=new Set();
        for(let p=0;p<8;p++){
          const px=dev.animalPixels(s.id,dir,action,p);
          if(px.length!==dev.ANIMAL_W*dev.ANIMAL_H||!px.some(Boolean)||px.some(c=>c!==null&&!/^#[0-9a-f]{6}$/i.test(c)))throw Error('invalid animal frame '+[s.id,dir,action,p].join('/'));
          if(px.slice(0,dev.ANIMAL_W).some(Boolean)||px.slice(-dev.ANIMAL_W).some(Boolean))throw Error('animal reaches cell edge');
          phases.add(px.join('|'));animalFrames++;
        }
        if((action==='move'||action==='fly')&&phases.size<5)throw Error('too few animated poses '+s.id+'/'+dir+'/'+action+'/'+phases.size);
      }
      const sprite=animalArt.frame(s.id,dir,'idle',0);
      if(JSON.stringify(pixelMap(sprite))!==JSON.stringify(standing))throw Error('animal pixel raster diverges '+s.id+'/'+dir);
    }
    if(dirSignatures.size!==8)throw Error('animal directions not distinct '+s.id+'/'+dirSignatures.size);
    speciesSignatures.add(dev.animalPixels(s.id,'front-right','idle',0).join('|'));
  }
  check(animalFrames===2496,'2496 valid animal species-direction-action-phase combinations');
  check(speciesSignatures.size===10,'ten distinct animal silhouettes');
  check(true,'all eight idle directions differ per species and native canvas matches exact pixel masks');
  const cached=animalArt.frame('deer','front-right','move',0);
  check(cached===animalArt.frame('deer','front-right','move',0),'animal frame cache reuses identical sprite');
  check(animalArt.frame('unknown','front','idle',0)===null&&animalArt.frame('dog','front','fly',0)===null&&animalArt.frame('deer','bad','idle',0)===null&&animalArt.frame('deer','front','idle',8)===null,'unknown species, direction, action and phase rejected');
  let cacheFrames=0;
  outer:for(const s of animals)for(const [dir] of dev.ANIMAL_DIRECTIONS)for(const action of s.actions)for(let p=0;p<8;p++){
    animalArt.frame(s.id,dir,action,p);if(++cacheFrames>animalArt.limit+20)break outer;
  }
  check(animalArt.size===animalArt.limit&&animalArt.limit===384,'animal preview sprite cache is bounded');
  const animalSelect=panel.querySelector('[data-animal-choice]'),animalAction=panel.querySelector('[data-animal-action]'),animalDir=panel.querySelector('[data-animal-direction-select]');
  animalSelect.value='butterfly';root.events.change({target:animalSelect});
  check(animalAction.value==='fly'&&animalAction.innerHTML.includes('飛翔')&&!animalAction.innerHTML.includes('採食'),'species change only offers supported animation actions');
  animalDir.value='back-left';root.events.change({target:animalDir});ws.drawCharacters();
  check(panel.querySelector('canvas[data-animal-live]').dataset.animalDrawn.startsWith('butterfly|back-left|fly|'),'live animal direction and flight update');
  animalAction.value='rest';root.events.change({target:animalAction});
  check(panel.querySelector('canvas[data-animal-live]').dataset.animalDrawn.startsWith('butterfly|back-left|rest|'),'animal action preview changes without gameplay');
  check(JSON.stringify(g.colonyState())===animalState&&g.getState().simTick===animalTick,'animal preview leaves simulation and save data unchanged');
  animalSelect.value='deer';root.events.change({target:animalSelect});

  const jobCases=[
    ['gather','wood','chop'],['gather','stone','mine'],['gather','food','forage'],['gather','water','draw-water'],
    ['construct',null,'hammer'],['demolish',null,'demolish'],['clean',null,'sweep'],['eat',null,'eat'],['drink',null,'drink'],['rest',null,'rest'],['sow',null,'sow'],['harvest',null,'harvest'],['produce','mill','mill'],['produce','oven','bake']
  ];
  for(const [type,kind,expected] of jobCases){
    check(runtime.actionFor({type,phase:'working',siteId:null},kind)===expected,'working '+expected+' maps to correct art');
    if(runtime.actionFor({type,phase:'moving',siteId:null},kind)!==null)throw Error('working art during transit '+type);
  }
  check(runtime.actionFor({type:'rest',phase:'working',siteId:'bed-1'},null)==='sleep','reserved bed selects sleep instead of ground rest');
  check(runtime.actionFor({type:'construct',phase:'working',cleanWork:0},null)==='sweep','pre-furniture cleaning selects broom, not hammer');
  check(runtime.actionFor({type:'construct',phase:'moving',cleanWork:2},null)===null,'moving preclean has no work pose');
  check(runtime.activityPose({walking:true,step:0,cargo:{kind:'wood'},job:{type:'construct',phase:'working'}},null,1)==='carry-0','walking/hauling remains higher priority than work gesture');
  check(runtime.activityPose({walking:false,job:{type:'move',phase:'working'}},null,1)==='idle','manual movement stop never displays work tool');
  check(runtime.activityPose({walking:false,job:{type:'gather',phase:'moving'}},'wood',1)==='idle','waiting during transit never swings a tool');
  check(new Set(Array.from({length:8},(_,i)=>runtime.activityPose({job:{type:'clean',phase:'working'}},null,(i+.1)/8))).size===8,'work animation traverses eight phases');
  let lifeFrames=0;
  for(const p of profiles)for(const action of runtime.ACTIONS)for(const direction of runtime.DIRECTIONS){
    const signatures=new Set();
    for(let i=0;i<8;i++){
      const pose=action.id+'-'+i,sprite=art.frame(p.faceId,direction,pose,'#f4efd7',null,p.bodyId,p),pixels=pixelMap(sprite);
      const ops=sprite.ops.filter(o=>o.k==='fillRect');
      if(!ops.length||ops.some(o=>{const [x,y,w,h]=o.args;return x<0||y<0||x+w>48||y+h>56;}))throw Error('invalid life frame '+p.id+'/'+direction+'/'+pose);
      const b=art.bounds(p.faceId,p.bodyId,p,pose);
      if(ops.some(o=>{const [x,y,w,h]=o.args;return x<24-b.halfWidth||x+w-1>24+b.halfWidth||y<54-b.height||y+h-1>54+b.bottom;}))throw Error('life hit bounds '+p.id+'/'+direction+'/'+pose);
      if(runtime.isReclining(pose)){
        if(ops.some(o=>o.args[1]<30||o.args[1]+o.args[3]>54))throw Error('rest pose not aligned with ground/bed '+pose);
      }else if(!pixels.slice(53*48,54*48).some(Boolean)||pixels.slice(54*48).some(Boolean))throw Error('work pose loses foot anchor '+pose);
      signatures.add(JSON.stringify(pixels));lifeFrames++;
    }
    if(signatures.size<(action.id==='rest'||action.id==='sleep'?2:4))throw Error('insufficient distinct art '+action.id+'/'+direction);
  }
  check(lifeFrames===3840,'3840 life-action frames stay within sprite and selection bounds with planted standing feet');
  const toolProfiles=profiles[0],toolColors={chop:'#b4bdb5',mine:'#b4bdb5',hammer:'#b4bdb5',demolish:'#b99a5d',sweep:'#d9be80',eat:'#e1b974',drink:'#a8d2d3','draw-water':'#a8d2d3',sow:'#e1b974',harvest:'#b4bdb5',mill:'#b99a5d',bake:'#b9824c'};
  for(const [action,ink] of Object.entries(toolColors)){
    const p=toolProfiles;check(Array.from({length:8},(_,i)=>pixelMap(art.frame(p.faceId,'right',action+'-'+i,'#f4efd7',null,p.bodyId,p))).some(pixels=>pixels.includes(ink)),'tool pixels visible '+action);
  }
  const p0=profiles[0];
  for(const dir of runtime.DIRECTIONS){const a=art.frame(p0.faceId,dir,'carry-0','#f4efd7','grain',p0.bodyId,p0),b=art.frame(p0.faceId,dir,'carry-0','#f4efd7','wood',p0.bodyId,p0);check(JSON.stringify(pixelMap(a))!==JSON.stringify(pixelMap(b)),'grain sheaf differs from wood cargo '+dir);}
  for(const dir of runtime.DIRECTIONS){const a=art.frame(p0.faceId,dir,'carry-0','#f4efd7','flour',p0.bodyId,p0),b=art.frame(p0.faceId,dir,'carry-0','#f4efd7','grain',p0.bodyId,p0);check(JSON.stringify(pixelMap(a))!==JSON.stringify(pixelMap(b)),'flour sack differs from grain cargo '+dir);}
  const lifeBefore=JSON.stringify(g.colonyState());
  const lifeButton=panel.querySelectorAll('[data-action]').find(b=>b.dataset.action==='preview-life'&&b.dataset.id==='sweep');
  click(lifeButton);
  check(panel.querySelector('[data-preview-pose]').value==='sweep'&&a.actorDraws.some(d=>String(d[4]).startsWith('sweep-')),'gallery button selects sweep and uses shared renderer');
  check(JSON.stringify(g.colonyState())===lifeBefore&&g.getState().simTick===t1,'life gallery is read-only and does not advance clock');
  const lifeGame=boot(html,false).game,seen=new Set();lifeGame.planBuild('bed-1');lifeGame.setSpeed(6);
  for(let i=0;i<100;i++){
    lifeGame.step(30);const info=lifeGame.developerInfo(),state=lifeGame.colonyState();
    for(const p of state.pawns){const v=info.actors.find(a=>a.id===p.id).visual;
      const action=runtime.actionFor(p.job,info.sites.find(s=>s.id===p.job?.siteId)?.kind);
      if(p.job?.phase==='moving'&&runtime.ACTIONS.some(a=>v.pose.startsWith(a.id+'-')))throw Error('actual moving job has stationary work art');
      if(action&&v.pose.startsWith(action+'-'))seen.add(action);
      if(v.bed){const bed=state.plots.find(b=>b.id===p.job?.siteId);if(!bed||bed.x!==v.x||bed.y!==v.y||p.job.type!=='rest')throw Error('sleep art not placed at reserved bed');}
    }
  }
  check(seen.has('chop')&&seen.has('mine')&&seen.has('forage'),'actual generated-world gather jobs select matching work motions');
  log('LIFE_ACTIONS_OBSERVED '+JSON.stringify([...seen]));
  // Real generated-world farming integration; art is not allowed to alter biology or jobs.
  const farmBoot=boot(html,false),fg=farmBoot.game,playerPos=fg.getState().player;
  let tile=null;
  for(let y=Math.floor(playerPos.y)-5;y<=Math.floor(playerPos.y)+5&&!tile;y++)
    for(let x=Math.floor(playerPos.x)-5;x<=Math.floor(playerPos.x)+5&&!tile;x++)
      if(fg.canPlaceFarm(x,y).accepted)tile={x,y};
  check(!!tile&&fg.editFarm(true,tile.x,tile.y).accepted,'real farm tile for visual integration');
  for(const p of fg.colonyState().pawns){fg.setColonyPriority(p.id,'off');fg.setCleanEnabled(p.id,false);}
  fg.setWorkPriority('settler-1','farm',1);fg.setSpeed(6);
  const farmMotions=new Set(),bio=new Set();
  for(let i=0;i<100;i++){
    fg.step(30);const state=fg.colonyState(),farm=fg.farmingState(),info=fg.developerInfo();
    for(const f of farm.tiles)bio.add(f.stage);
    for(const p of state.pawns){
      const v=info.actors.find(a=>a.id===p.id).visual;
      if(['sow','harvest'].includes(p.job?.type)){
        if(p.job.phase==='working'){
          if(!v.pose.startsWith(p.job.type+'-'))throw Error('farm working motion not routed: '+p.job.type);
          farmMotions.add(p.job.type);
        }else if(/^(sow|harvest)-/.test(v.pose))throw Error('stationary farm pose during transit');
      }
    }
    if(state.inventory.created.grain>=6)break;
  }
  check(farmMotions.has('sow')&&farmMotions.has('harvest'),'real farm jobs reach both sow and harvest animations');
  check(bio.has('growing')&&bio.has('mature')&&fg.colonyState().inventory.created.grain>=6,'real crop growth and harvested grain observed');
  const beforeFarm=JSON.stringify(fg.colonyState()),farmTick=fg.getState().simTick;
  fg.step(0);check(JSON.stringify(fg.colonyState())===beforeFarm&&fg.getState().simTick===farmTick,'farm drawing never advances biology or mutates inventory');
  check(fg.developerInfo().farming.tiles.length===1,'developer farm view reads real field data');
  fg.setWorkPriority('settler-1','farm',0);fg.setWorkPriority('settler-1','haul',1);
  let grainSeen=false;
  for(let i=0;i<30;i++){
    farmBoot.actorDraws.length=0;fg.step(10);
    if(farmBoot.actorDraws.some(a=>a[6]==='grain'&&String(a[4]).startsWith('carry'))){grainSeen=true;break;}
  }
  check(grainSeen,'actual harvested wheat hauling uses the grain sprite');
  const beforeRender=JSON.stringify(lifeGame.colonyState()),tickBefore=lifeGame.getState().simTick;
  lifeGame.step(0);check(JSON.stringify(lifeGame.colonyState())===beforeRender&&lifeGame.getState().simTick===tickBefore,'world work rendering is read-only');
  const frontHeights=[];
  for(const id of ['A','B','C','D']){
    const front=art.frame(id,'front','idle'),pix=pixelMap(front),occupied=pix.map((c,i)=>c?i:-1).filter(i=>i>=0),ys=occupied.map(i=>Math.floor(i/48));
    frontHeights.push(Math.max(...ys)-Math.min(...ys)+1);
    const lowerLeg=pix.slice(50*48,51*48).filter(Boolean),shoeTips=pix.slice(53*48,54*48).filter(Boolean);
    check(lowerLeg.length===(id==='C'?4:2)&&lowerLeg.every(c=>['#303b32','#232d29'].includes(c)),'art '+id+' lower legs consist only of thin rods');
    check(shoeTips.length===6,'art '+id+' has two tiny three-pixel shoe tips');
    const rods=pix.filter(c=>['#303b32','#232d29'].includes(c));
    check(rods.length>12,'art '+id+' has independently drawn line limbs');
    check(Math.min(...ys)>0&&Math.max(...ys)>=52&&Math.max(...ys)<=55,'art '+id+' fits native canvas and reaches foot baseline');
    const frames=['idle','walk-a','walk-b','carry','carry-a','carry-b'].map(p=>JSON.stringify(pixelMap(art.frame(id,'front',p))));
    check(new Set(frames).size===6,'art '+id+' has six distinct action frames');
    check(new Set(['front','right','back','left'].map(f=>JSON.stringify(pixelMap(art.frame(id,f,'idle'))))).size===4,'art '+id+' has four distinct directional views');
    check(JSON.stringify(pixelMap(art.frame(id,'front','idle','#98a8bf')))!==JSON.stringify(pix),'art '+id+' reacts to light palette');
    check(art.frame(id,'front','idle')===front,'art '+id+' cached frame reused');
    check(JSON.stringify(pixelMap(art.frame(id,'front','carry','#f4efd7','stone')))!==JSON.stringify(pixelMap(art.frame(id,'front','carry','#f4efd7','food'))),'art '+id+' displays resource-specific cargo');
  }
  check(new Set(frontHeights).size>=3,'silhouettes have distinct native heights, not only costume swaps');
  for(const id of ['A','B','C','D'])for(const face of ['front','right','left','back'])for(const pose of ['idle','walk-a','walk-b','carry','carry-a','carry-b']){
    const sprite=art.frame(id,face,pose),pixels=pixelMap(sprite);
    if(!pixels.slice(53*48,54*48).some(Boolean)||pixels.slice(54*48).some(Boolean))throw Error('foot anchor lost '+id+'/'+face+'/'+pose);
  }
  check(true,'all 96 stick-limb frames retain a planted shoe and transparent space beneath');
  check(art.frame('invalid','front','idle')===null,'invalid art id rejected');
  check(new Set(['A','B','C','D'].map(signature)).size===4,'four genuinely different pixel graphics');
  check(!g.setDeveloperAppearance('missing','A')&&!g.setDeveloperAppearance('player','Z'),'unknown appearance or actor rejected');
  const selected=panel.querySelector('[data-actor]');selected.value='settler-1';root.events.change({target:selected});
  const tryButton=panel.querySelectorAll('[data-action]').find(b=>b.dataset.action==='try-look'&&b.dataset.id==='F07');
  click(tryButton);
  check(ws.active==='game'&&panel.hidden&&g.developerInfo().appearance['settler-1']==='F07','try-on applies only chosen actor and returns to game');
  check(JSON.stringify(g.colonyState())===stateBefore,'try-on changes no colony simulation data');
  a.worldDraws.length=0;g.step(0);
  check(a.worldDraws.some(c=>c.width===48&&c.height===56),'same candidate sprite renderer actually drawn in world');
  check(a.actorDraws.some(d=>d[0]==='F07'&&d[7]==='C'&&d[8]?.build==='slim'&&d[8]?.height==='tall'),'face trial preserves selected individual body and proportions in world renderer');
  check(g.getState().simTick===t1,'tab switching does not advance logical clock');
  a.advance(100);check(g.getState().simTick>t1,'return to game resumes simulation');
  const current=JSON.stringify(g.colonyState());click(root.querySelector('#dev-tab-buildings'));
  check(panel.querySelectorAll('canvas[data-building]').length===dev.BUILDINGS.length,'actual building graphics catalog renders all supported types');
  // v0.17.3: real inventory kinds and provisional item artwork stay separate.
  {
    const kinds=runtime.ITEM_ART.map(s=>s.id),itemArt=runtime.createItemArt(a.doc),studies=dev.itemStudies(runtime),before=JSON.stringify(g.colonyState()),tick=g.getState().simTick;
    check(kinds.length===6&&kinds.every(k=>Object.hasOwn(g.colonyState().stock,k)),'six shared resource icons match actual stock types');
    check(studies.length===29&&new Set([...runtime.ITEM_ART,...studies.map(s=>s.spec)].map(s=>runtime.itemPixels(s).join('|'))).size===35,'35 distinct resource and prototype item masks');
    check(panel.querySelectorAll('canvas[data-item-icon]').length===6&&panel.querySelectorAll('canvas[data-item-stack]').length===6&&panel.querySelectorAll('canvas[data-item-carry]').length===6&&panel.querySelectorAll('canvas[data-item-study]').length===29&&panel.querySelectorAll('canvas[data-item-pose]').length===18,'actual resource context previews and separate tool and equipment catalog');
    check(kinds.every(k=>{const sprite=itemArt.frame(k);return sprite.width===16&&sprite.height===16&&sprite.ops.every(o=>o.k!=='fillRect'||o.args[0]>=0&&o.args[1]>=0&&o.args[0]+o.args[2]<=16&&o.args[1]+o.args[3]<=16)&&pixelMap(sprite).some(Boolean);}), 'all native item sprites remain inside 16px cells');
    check(itemArt.frame('wood')===itemArt.frame('wood')&&itemArt.frame('wood','#8599b5')!==itemArt.frame('wood')&&itemArt.frame('sword')===null,'resource cache is light-specific and rejects prototype IDs');
    let total=0;
    for(const p of profiles)for(const dir of runtime.DIRECTIONS)for(let phase=0;phase<8;phase++){
      const distinct=new Set();
      for(const k of kinds){
        const sprite=art.frame(p.faceId,dir,'carry-'+phase,'#f4efd7',k,p.bodyId,p),px=pixelMap(sprite);
        if(sprite.ops.some(o=>o.k==='fillRect'&&(o.args[0]<0||o.args[1]<0||o.args[0]+o.args[2]>48||o.args[1]+o.args[3]>56))||!px.slice(53*48,54*48).some(Boolean)||px.slice(54*48).some(Boolean))throw Error('item carry bounds');
        distinct.add(px.join('|'));total++;
      }
      if(distinct.size!==6)throw Error('indistinct resource cargo '+dir+'/'+phase);
    }
    check(total===1536,'1536 actual resource carrying frames retain all six distinctions and foot anchors');
    const stackCards=panel.querySelectorAll('canvas[data-item-stack]');
    check(stackCards.every(c=>c.ops.some(o=>o.k==='drawImage'&&o.args[0]?.width===16&&o.args[0]?.height===16)),'actual ground previews use common item sprites');
    const loose=panel.querySelectorAll('canvas[data-item-study-ground]');
    check(loose.length===29&&loose.every(c=>{const spec=studies.find(s=>s.id===c.dataset.itemStudyGround).spec,icon=panel.querySelectorAll('canvas[data-item-study]').find(d=>d.dataset.itemStudy===c.dataset.itemStudyGround),original=pixelMap(icon),px=pixelMap(c);return original.every((v,i)=>px[(Math.floor(i/16)+4)*32+8+i%16]===v)&&runtime.itemPixels(spec).some(Boolean);}), 'all 29 prototype loose items reuse exactly the same icon pixels');
    check(studies.filter(s=>s.pose?.startsWith('wardrobe:')).length===11,'all eleven wardrobe designs have separate item icons and actual worn previews');
    const oven=a.doc.createElement('canvas');oven.width=168;oven.height=156;
    check(g.renderDeveloperBuilding('oven-ready',oven)&&oven.ops.some(o=>o.k==='drawImage'&&o.args[0]?.width===16&&o.args[0]?.height===16),'production station flour sack uses shared item sprite');
    check(studies.every(s=>!Object.hasOwn(g.colonyState().stock,s.id)&&!itemArt.has(s.id)),'prototype items do not become inventory kinds');
    check(JSON.stringify(g.colonyState())===before&&g.getState().simTick===tick,'item catalog leaves colony and time unchanged');
  }
  check(panel.querySelector('[data-building-live]').innerHTML.includes('木壁'),'actual plot data displayed');
  check(panel.querySelectorAll('canvas[data-interior-study]').length===6&&dev.INTERIOR_STUDIES.length===6,'six separate developer-only interior studies');
  check(panel.querySelector('[data-architecture-live]').innerHTML.includes('42px'),'native architecture scale displayed');
  const room=panel.querySelectorAll('canvas[data-interior-study]').find(c=>c.dataset.interiorStudy==='room-cutaway');
  check(room.ops.some(o=>o.k==='drawImage'),'room study composites actual existing building assets');
  check(dev.INTERIOR_STUDIES.every(([id])=>!dev.BUILDINGS.some(b=>b[0]===id)),'prototype furniture stays separate from actual construction catalog');
  const js=html.split('<script>')[1].split('</script>')[0];
  const overlap=new Function(js.slice(js.indexOf('const ARCHITECTURE_ART='),js.indexOf('function architectureCutaways('))+'\nreturn architectureOverlap;')();
  const person={x:0,y:0,depth:1,height:36,halfWidth:10,bottom:5};
  check(overlap({x:0,y:16,depth:2},person)&&!overlap({x:0,y:16,depth:0},person)&&!overlap({x:80,y:16,depth:2},person)&&!overlap({x:0,y:100,depth:2},person),'cutaway only for a foreground structure with overlapping projected actor bounds');
  check(g.developerInfo().architecture.scale.doorClear>=36&&g.developerInfo().architecture.scale.wallHeight===42,'longest character fits the shared door lintel scale');
  {
    check(dev.LIGHT_STUDIES.length===5&&panel.querySelectorAll('canvas[data-light-preview]').length===10,'five lighting conditions show identical wall and character subjects');
    check(dev.SEASON_STUDIES.length===4&&panel.querySelectorAll('canvas[data-season-study]').length===4&&!g.developerInfo().lighting.seasonLinked,'four season studies explicitly disconnected from simulation');
    const seasonCards=panel.querySelectorAll('canvas[data-season-study]');
    check(seasonCards.every(c=>c.ops.some(o=>o.k==='fillRect'))&&new Set(seasonCards.map(c=>JSON.stringify(c.ops))).size===4,'four distinct procedural season samples draw pixel detail');
    const lightCode=new Function(js.slice(js.indexOf('function lightTileKey('),js.indexOf('// Quantized palette cache'))+'\nreturn {sampleLocalLight,makeLightBlockers};')();
    const source={x:.5,y:.5,radius:4,strength:.8,tone:'warm'},clear=new Set();
    const near=lightCode.sampleLocalLight(1.5,.5,[source],clear),far=lightCode.sampleLocalLight(3.5,.5,[source],clear);
    check(near.warm>far.warm&&far.warm>0&&lightCode.sampleLocalLight(4.5,.5,[source],clear).warm===0,'local light falls off smoothly and ends at radius');
    const wall={x:1.5,y:.5,kind:'wall',status:'built'},door={...wall,kind:'door',closed:true};
    const blocked=lightCode.makeLightBlockers([wall,door,{...wall,status:'planned'},{...wall,kind:'door',closed:false}]);
    check(blocked.size===1&&lightCode.sampleLocalLight(2.5,.5,[source],blocked).warm===0&&lightCode.sampleLocalLight(1.5,.5,[source],blocked).warm>0,'wall blocks beyond itself but its own face remains illuminated');
    check(lightCode.sampleLocalLight(2.5,.5,[source],lightCode.makeLightBlockers([door])).warm===0&&lightCode.sampleLocalLight(2.5,.5,[source],lightCode.makeLightBlockers([{...door,closed:false},{...wall,status:'planned'}])).warm>0,'closed door occludes and open door or blueprint passes light');
    const mixed=lightCode.sampleLocalLight(.5,.5,[source,{...source,tone:'cool'},source],clear);
    check(mixed.warm>0&&mixed.cool>0&&mixed.warm+mixed.cool<=.900001,'mixed warm and cool sources have a bounded intensity');
    const tg=boot(html,false),lg=tg.game;
    lg.setTime('night');lg.setWeather('晴れ');tg.actorDraws.length=0;lg.step(0);
    const liveLight=lg.developerInfo(),litActor=liveLight.lighting.actors.find(x=>x.warm>0.08);
    check(liveLight.lighting.sources.some(s=>s.kind==='camp')&&!!litActor,'real explored camp illuminates nearby starting residents');
    check(tg.actorDraws.some(x=>x[0]===liveLight.actors.find(a=>a.id===litActor.id).profile.faceId&&x[5]===litActor.tone),'actual world actor uses computed night local-light tint');
    const before=lg.getState(),lightBefore=JSON.stringify(lg.developerInfo().lighting);
    const canvas=tg.doc.createElement('canvas');canvas.width=120;canvas.height=112;const tones=[];
    for(const [mode] of dev.LIGHT_STUDIES){
      tg.actorDraws.length=0;check(lg.renderDeveloperBuilding('person',canvas,mode),'shared character renderer lighting preview '+mode);
      tones.push(tg.actorDraws.at(-1)[5]);
    }
    check(new Set(tones).size===5,'five distinct character light tones');
    const afterPreview=lg.getState();
    check(before.simTick===afterPreview.simTick&&before.timeMode===afterPreview.timeMode&&before.weather===afterPreview.weather&&JSON.stringify(lg.developerInfo().lighting)===lightBefore,'lighting preview restores ambient state and diagnostics');
    check(!lg.renderDeveloperBuilding('person',canvas,'invalid'),'invalid lighting mode rejected');
    const startPos=lg.getState().player,terrain=lg.map.terrain;
    let moved=false;
    for(let dy=-4;dy<=4&&!moved;dy++)for(let dx=-4;dx<=4&&!moved;dx++){
      if(Math.abs(dx)+Math.abs(dy)<3)continue;
      const x=Math.floor(startPos.x)+dx,y=Math.floor(startPos.y)+dy,kind=terrain[y*lg.map.width+x];
      if(kind!==undefined&&kind!==3&&kind!==4&&lg.isWalkable(x+.5,y+.5)&&lg.goTo(x+.5,y+.5).accepted)moved=true;
    }
    check(moved,'reachable ground route for footprint integration');
    lg.setSpeed(6);
    for(let i=0;i<20&&!lg.developerInfo().lighting.footprintsByActor.player;i++)lg.step(6);
    const traces=lg.developerInfo().lighting;
    check(traces.footprintsByActor.player>0&&traces.footprints<=traces.trailLimit,'actual movement produces bounded player footprints');
    lg.setSpeed(0);const traceState=JSON.stringify(lg.colonyState()),traceTick=lg.getState().simTick;
    lg.step(60);
    check(lg.developerInfo().lighting.footprints===traces.footprints&&JSON.stringify(lg.colonyState())===traceState&&lg.getState().simTick===traceTick,'paused rendering preserves footprint count and simulation state');
    const currentPos=lg.getState().player;lg.goTo(currentPos.x,currentPos.y);lg.setWeather('雨');lg.setSpeed(1);lg.step(180);
    check(!lg.developerInfo().lighting.footprintsByActor.player,'rain removes old player footprints within three simulated seconds');
    const saved=lg.save(),restored=saved&&lg.load();
    check(restored&&lg.developerInfo().lighting.footprints===0,'cosmetic trail history resets on save restore');
  }
  check(panel.querySelector('[data-production-live]').innerHTML.includes('小麦粉'),'live production diagnostics in building tab');
  check(JSON.stringify(g.colonyState())===current,'catalog drawing is read-only');
  check(!g.renderDeveloperBuilding('unknown',a.doc.createElement('canvas')),'invalid building preview rejected');
  click(root.querySelector('#dev-tab-info'));
  check(panel.querySelector('[data-info-metrics]').innerHTML.includes('シミュレーションTick')&&panel.querySelector('[data-info-stock]').innerHTML.includes('木材')&&panel.querySelector('[data-info-landmarks]').innerHTML.includes('古代神殿'),'live diagnostics show actual metrics, stock and landmarks');
  check(panel.querySelector('[data-info-lighting]').innerHTML.includes('季節：未連動'),'live lighting and season dependency diagnostics');
  const paused=g.getState().simTick;const camera=JSON.stringify(g.getState().camera);
  a.events.keydown({key:'w',repeat:false,preventDefault(){}});a.advance(100);
  check(g.getState().simTick===paused&&JSON.stringify(g.getState().camera)===camera,'game hotkeys are inactive on debug tabs');
  check(g.save()&&!JSON.parse(a.storage.get('grit-land-pixel-save-v17')).appearance&&!JSON.parse(a.storage.get('grit-land-pixel-save-v17')).developerLooks,'experimental appearance not stored in save');
  const reloaded=boot(html,true,'',a.storage);
  check(profiles.every(({id,...p})=>JSON.stringify(reloaded.game.characterAppearance(id))===JSON.stringify(p)),'persistent actor IDs recover identical profiles after fresh boot and saved game load');
  check(Object.keys(reloaded.game.developerInfo().appearance).length===0,'temporary face trials do not persist across reload');
  click(root.querySelector('#dev-tab-characters'));
  click(panel.querySelectorAll('[data-action]').find(b=>b.dataset.action==='reset-all'));
  check(Object.keys(g.developerInfo().appearance).length===0,'reset all restores original character graphics');
  check(!ws.setTab('invalid')&&ws.active==='characters','invalid tab rejected');
  click(root.querySelector('#dev-tab-game'));
  check(a.nodes.stage.style.display===''&&panel.hidden,'game viewport visible again');
  const without=boot(html,true,'?release=1');
  check(!without.doc.getElementById('developer-tools')&&!without.win.__devCharacterArt&&without.nodes.stage.style.top==='50%','release preview does not mount tabs or reserve header');
  const built=release.buildRelease(html,artSource);
  check(!built.includes('src="dev/debug-tools.js"')&&built.includes('const DEVELOPER_TOOLS = false;'),'release export excludes dev script and disables hooks');
  check(!built.includes('const INTERIOR_STUDIES=')&&!built.includes('function renderInteriorStudy('),'furniture and roof prototype renderer excluded from standalone release');
  check(!built.includes('const WARDROBE_BODIES=')&&!built.includes('const WARDROBE_ARMORS=')&&!built.includes('const WARDROBE_CLOAKS=')&&!built.includes('function wardrobeLayer(')&&!built.includes('data-wardrobe-body'),'provisional wardrobe assets and controls excluded from standalone release');
  check(built.includes('const ITEM_ART=')&&!built.includes('const ITEM_STUDIES=')&&!built.includes('function studyMask('),'release keeps shared real resource art and omits provisional items');
  check(!built.includes('const ANIMAL_STUDIES=')&&!built.includes('function animalPixels(')&&!built.includes('data-animal-study'),'unimplemented animal studies are absent from standalone product');
  check(!built.includes('const SEASON_STUDIES=')&&!built.includes('function renderSeasonStudy(')&&built.includes('function sampleLocalLight(')&&built.includes('function updateFootprints('),'release retains actual environment rendering but excludes seasonal prototypes');
  check(!built.includes('src="art/character-art.js"')&&built.includes('global.GritCharacterArt=exported')&&built.includes('const FACE_DESIGNS='),'standalone release embeds accepted art and all ten approved faces');
  const prod=boot(built,false);
  check(prod.game.developerInfo()===null&&!prod.game.configureDeveloperView('info',52,false)&&!prod.game.setDeveloperAppearance('player','A'),'release build refuses developer hooks');
  check(prod.game.renderDiagnostics()===null&&!prod.game.setRenderOptimization(false),'release always uses optimized renderer and hides A/B controls');
  prod.nodes.start.events.click();prod.advance(100);
  check(prod.game.getState().simTick>0&&prod.nodes.stage.style.top==='50%','release game remains playable without dev tools');
  check(prod.worldDraws.some(c=>c.width===48&&c.height===56),'standalone release renders adopted stick limbs');
  check(profiles.every(({id,...p})=>JSON.stringify(prod.game.characterAppearance(id))===JSON.stringify(p)),'standalone release retains identical individual profiles');
  check(prod.win.GritCharacterArt.FACE_DESIGNS.length===10&&prod.win.GritCharacterArt.DIRECTIONS.length===8,'release contains approved faces and eight directions');
  log(passed+' developer workspace checks passed (DOM/Canvas mocked; actual browser review separate).');
  return passed;
}
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
runDeveloperSmoke(...['index.html','art/character-art.js','dev/debug-tools.js','scripts/build-release.cjs'].map(p=>fs.readFileSync(path.join(root,p),'utf8')),console.log);
