/* Read-only in-game handbook. Rebuild the data snapshot only on tab entry. */
(function(root){
'use strict';
const categories={
  start:['はじめに・操作','crest'],explore:['移動・探索','map'],
  work:['仕事・建築・物流','build'],craft:['技術・農業・生産','grain'],
  health:['健康・医療・心情','heart'],life:['家族・家畜・交流','food'],
  world:['遠征・交易・農場','wood'],env:['環境・水・火災','water'],
  defense:['襲撃・防衛・クリア','shield'],save:['セーブ・開発タブ','save']
};
const shortcuts=[
  ['work-idle','住民が働かない','home'],['world-water','飲み水が足りない','water'],
  ['work-build-blocked','建築が進まない','build'],['work-growth','小麦が育たない','grain'],
  ['life-rescue','倒れた住民を助けたい','heart'],['fight-pause','襲撃で時間が止まった','shield']
];
const related={
  'first-day':['controls','work-priority','work-bed','first-week'],
  'first-week':['work-research','work-wheat','work-bread','world-first-trip'],
  'controls':['touch','where','move','time'],where:['controls','work-priority','work-build'],
  'work-idle':['work-priority','fight-dismiss','life-autonomy','life-mood'],
  'work-gather':['resources','work-haul','work-cart','world-water','world-planting'],
  'work-cart':['work-depot','work-gather','work-priority','work-haul'],
  'work-depot':['work-cart','work-storage','work-stock','work-build'],
  'work-haul':['work-cart','work-depot','work-stock'],
  'work-build-blocked':['work-stock','work-haul','work-bed','path'],
  'work-bed':['work-tech','life-rest','life-rescue'],
  'work-research':['work-tech','work-priority','work-production-stalled'],
  'work-growth':['work-wheat','world-climate','world-farm-products'],
  'work-bread':['work-production-stalled','work-tech','world-spoilage'],
  'life-food':['work-gather','work-bread','world-first-trip','life-taming'],
  'world-water':['work-priority','world-clean-water','life-poisoning'],
  'world-fire':['world-env-jobs','world-water','world-rooms'],
  'life-rescue':['life-treatment','work-bed','life-prosthetic','fight-dismiss'],
  'life-guest':['life-autonomy','life-birth','work-bed'],
  'fight-pause':['fight-draft','fight-farm','fight-dismiss','life-rescue'],
  'fight-victory':['fight-difficulty','fight-restart','fight-climb'],
  'fight-restart':['life-guest','first-day','save'],
  'world-found-farm':['world-cargo','world-farm-products','world-farm-defense'],
  'world-return':['world-cannot-leave','world-cargo','world-farm-products']
};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fold=s=>String(s).normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
const aliases=[
  ['住民','住人','村人','入植者'],['こども','子ども','子供'],['べっど','寝床','寝具'],
  ['食料','食糧','食べ物','ご飯','ごはん'],['水不足','飲み水','飲水','水がない','水が足りない'],
  ['けが','怪我','負傷'],['治療','医療','手当'],['農地','畑'],['火災','火事','消火'],
  ['防壁','城壁'],['げーむおーばー','全滅'],['せーぶ','保存'],['ほぞん','保存'],['ろ過','濾過','ろか'],
  ['きー','しょーとかっと','操作方法'],['徴兵','ちょうへい'],['仲間','住民'],['交易','貿易','売買'],
  ['襲撃','しゅうげき','敵襲'],['しごと','仕事'],['みず','水'],['ぱん','製ぱん'],['こむぎ','小麦'],
  ['建設','建築','建物','建築物','けんちく'],['動物','家畜'],['いりょう','医療'],['げーむくりあ','くりあ']
];
function terms(query){
  return [...new Set(fold(query).trim().split(/[\s、,]+/u).filter(Boolean))].map(word=>{
    const plain=word.replace(/[?。!]+$/u,'').replace(/^どうやって(.+)/u,'$1')
      .replace(/ません$/u,'ない').replace(/(?:です|のですが|んだけど)$/u,'').replace(/^住人/u,'住民');
    const synonyms=[plain,...aliases.filter(row=>row.includes(plain)).flat()].filter(Boolean);
    return [word,...new Set(synonyms.filter(v=>v!==word))];
  });
}
function indexOfArticle(a){
  const prompts=shortcuts.filter(([id])=>id===a.id).map(([,text])=>text);
  return {article:a,title:fold(a.title),topics:(a.topics||[]).map(fold),tags:[...a.tags,...prompts].map(fold),summary:fold(a.summary),
    category:fold(categories[a.cat][0]),body:fold([...a.steps,a.note,...(a.table||[]).flat()].join(' '))};
}
function weight(row,word){
  if(row.title===word)return 100;
  if(row.topics.includes(word))return 85;
  if(row.title.includes(word))return 68;
  if(row.tags.includes(word))return 62;
  if(row.tags.some(t=>t.includes(word)))return 38;
  if(row.summary.includes(word))return 31;
  if(row.body.includes(word))return 17;
  return row.category.includes(word)?8:0;
}
function search(index,query){
  const words=terms(query),hits=[];
  for(const row of index){
    let total=0;
    for(const group of words){
      let score=0;
      for(const [i,word] of group.entries())score=Math.max(score,weight(row,word)*(i===0?1:.84));
      if(!score){total=-1;break;}
      total+=score;
    }
    if(total>=0)hits.push({a:row.article,total});
  }
  return hits.sort((a,b)=>b.total-a.total).map(hit=>hit.a);
}
// Match positions are calculated on normalized text. Always escape the original slices.
function highlight(text,query){
  const s=String(text),f=fold(s);
  if(!query||f.length!==s.length)return esc(s);
  const hit=Array(s.length).fill(false);
  for(const [term] of terms(query)){
    for(let i=f.indexOf(term);i>=0;i=f.indexOf(term,i+term.length))hit.fill(true,i,i+term.length);
  }
  let out='',start=0;
  for(let i=1;i<=s.length;i++)if(hit[i]!==hit[start]){
    const part=esc(s.slice(start,i));out+=hit[start]?'<mark>'+part+'</mark>':part;start=i;
  }
  return out;
}
const goods=['古代銅貨','琥珀片','水晶片','月光草','青鳥の羽','神殿の欠片'];
const siteNames={wood:'木材',stone:'石材',food:'食料',water:'飲水'};
const pos=p=>Math.floor(p.x)+', '+Math.floor(p.y);
function enrich(articles,game,state,dev){
  const tables={
    landmarks:[['地点','座標','探索状況'],...game.map.landmarks.map(l=>[l.name,pos(l),state.discovered.includes(l.id)?'発見済み':'未発見'])],
    collect:[['収集品','座標','回収状況'],...game.collectibles.map(t=>[goods[t.type],pos(t),t.taken?'回収済み':'未回収'])],
    resources:[['資源','採集地点','現地の残量','主拠点の備蓄'],...dev.sites.map(t=>[siteNames[t.kind],pos(t),t.amount+' / '+t.max,state.colony.stock[t.kind]])]
  };
  return articles.map(a=>tables[a.id]?{...a,table:tables[a.id]}:a);
}
function warnings(state){
  const c=state.colony,p=c.pawns.filter(q=>q.body.deathTick===null),rows=[];
  if(state.saveStatus.autoSaveSuspended||state.saveStatus.lastError)rows.push(['save-error','保存状態を確認してください']);
  if(!c.campaign.active)return rows;
  if(['defeat','waiting'].includes(c.campaign.phase))return [...rows,['fight-restart','全滅後の再出発']];
  if(c.campaign.phase==='farm')rows.push(['fight-farm','農場が襲撃されています']);
  if(c.defense.enemies.length)rows.push(['fight-pause','主拠点に敵がいます']);
  if(c.environment.fires.length)rows.push(['world-fire','火災が発生しています']);
  if(p.some(q=>q.health.body.status==='down'))rows.push(['life-rescue','行動不能の住民がいます']);
  if(!c.stock.water)rows.push(['world-water','飲水の備蓄がありません']);
  if(!c.stock.food)rows.push(['life-food','食料の備蓄がありません']);
  if(!c.work.enabled)rows.push(['work-idle','通常仕事が停止中です']);
  if(!c.defense.enemies.length&&p.some(q=>q.combat.drafted))rows.push(['fight-dismiss','徴兵中の住民がいます']);
  if(p.some(q=>q.mood.type))rows.push(['life-mood','不調の住民がいます']);
  if(state.moveNotices.length)rows.push(['path','移動できなかった住民がいます']);
  return rows;
}
const paths={
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0 M15 15l6 6',
  go:'M5 12h14m-6-6 6 6-6 6',back:'M19 12H5m6 6-6-6 6-6',
  next:'M9 5l7 7-7 7',close:'M6 6l12 12M6 18 18 6',return:'M20 5v9H4m6-6-6 6 6 6',
  saved:'M6 3h12v18l-6-4-6 4z',all:'M8 5h13M8 12h13M8 19h13M3 5h.3M3 12h.3M3 19h.3',
  home:'M3 11l9-8 9 8M5 10v11h5v-7h4v7h5V10',alert:'M12 7v6m0 4h.1M12 2a10 10 0 1 0 .1 0'
};
const icon=id=>'<svg aria-hidden="true" class="wk-icon" viewBox="0 0 24 24"><path d="'+paths[id]+'"/></svg>';
// Reuse the game's own pixel palette and icons, without drawing on the live HUD.
function pixelArt({masks,colors}){
  masks.shield='.....ee ....edde ..eedrrdee eddrrrrrrdde edprrhhrrrde .dprreerhhd .dpreiehhhd .dprreerhhd ..dprrrhhd ..ddprhhdd ...ddhhdd ....dddd .....dd';
  const cache=new Map();
  return name=>{
    if(cache.has(name))return cache.get(name);
    const rows=masks[name].split(/\s+/),inks={};
    rows.forEach((row,y)=>[...row].forEach((k,x)=>{if(k!=='.')inks[k]=(inks[k]||'')+'M'+x+' '+y+'h1v1h-1z';}));
    const svg='<svg class="wk-pixel" aria-hidden="true" shape-rendering="crispEdges" viewBox="0 0 '+Math.max(...rows.map(r=>r.length))+' '+rows.length+'">'+
      Object.entries(inks).map(([k,d])=>'<path fill="'+colors[k]+'" d="'+d+'"/>').join('')+'</svg>';
    cache.set(name,svg);return svg;
  };
}
const pinsKey='grit-land-pixel-wiki-bookmarks-v1';
function create(game,doc,source,returnToGame){
  const pix=pixelArt(game.developerIcons());
  const win=doc.defaultView;
  const ids=new Set(source.map(a=>a.id));
  let pins=new Set();
  try{const data=JSON.parse(win.localStorage.getItem(pinsKey));if(Array.isArray(data))pins=new Set(data.filter(id=>ids.has(id)));}catch{}
  const pages={home:'Wiki ホーム',all:'すべての記事',saved:'しおり',...Object.fromEntries(Object.entries(categories).map(([k,v])=>[k,v[0]]))};
  let articles,index,byId,signals,started,view={page:'home',id:null,q:'',scroll:0},trail=[];
  let host=null,main,field,content,clear,answer,nav,select,visits=[];
  const star=()=>icon('saved');
  const count=k=>k==='all'?articles.length:k==='saved'?pins.size:articles.filter(a=>a.cat===k).length;
  const db=win.GritDatabase;
  if(win.location.hash==='#wiki-db')view.db='index';
  if(win.location.hash==='#wiki-chart')view.db='route';
  const mode=()=>!view.db?'guide':view.db==='route'?'route':'index';
  let model,sheets,groups,modes,dbMatches,guideHits;
  const compare=new Intl.Collator('ja',{numeric:true});
  function navigation(){
    const q=view.q;
    dbMatches=q?db.search(model,terms(q),fold):[];
    guideHits=q?search(index,q):[];
    const items=[['guide','book','攻略ガイド',guideHits.length],['index','grid','データベース',dbMatches.length],['route','map','攻略チャート']];
    modes.innerHTML=items.map(([id,art,label,n])=>`<button data-mode="${id}" aria-pressed="${id===mode()}">${pix(art)}${label}${q&&n!==undefined?' <small>'+n+'</small>':''}</button>`).join('');
    const catalog=mode()==='index';
    field.placeholder=catalog?'全データを検索　例：製粉台、木材、未発見':'キーワードや困りごとを検索　例：水が足りない';
    const links=catalog?[['index','データベース一覧'],...model.sheets.map(s=>[s.id,s.title])]:Object.entries(pages);
    select.innerHTML='<option value="search" hidden disabled>検索結果</option><option value="route" hidden disabled>攻略チャート</option>'+links.map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
    select.value=q?'search':view.db||view.page;
    if(!catalog)return false;
    const item=(id,title,img,n)=>`<button data-db="${id}" ${view.db===id&&!q?'aria-current="page"':''}>${pix(img)}<span>${title}</span><small>${n}</small></button>`;
    nav.innerHTML=item('index','データベース一覧','grid',model.sheets.length)+groups.map(([group,rows])=>
      '<h2>'+group+'</h2>'+rows.map(s=>item(s.id,s.title,s.icon,s.rows.length)).join('')).join('');
    return true;
  }
  function remember(){
    trail.push({...view,scroll:main.scrollTop});
    if(trail.length>40)trail.shift();
  }
  function database(id,record=null,q=''){
    const sheet=sheets.get(id);
    if(sheet){
      if(view.db&&!view.q&&sheets.has(view.db)){
        if(!trail.length)trail.push({page:'home',q:'',db:'index',scroll:0});
      }else remember();
    }else trail=[];
    view={page:q?'all':'home',db:id,q,scroll:0,order:null,asc:true,record,point:record??0,local:'',qty:1};
    field.value=q;
    show(true);
    if(record!==null&&!maps.includes(id))content.querySelector('[data-record="'+record+'"]')?.scrollIntoView({block:'nearest'});
  }
  function sprite(art){
    if(!art)return '';
    const [type]=art.split(':');
    const [w,h]=type==='dress'?[48,56]:type==='building'?[116,100]:type==='animal'?[80,58]:[20,20];
    return `<canvas class="wk-art wk-${type}" data-picture="${esc(art)}" width="${w}" height="${h}" aria-hidden="true"></canvas>`;
  }
  function paint(target){
    const terrain=target.querySelector('[data-terrain]');
    if(terrain)drawMap(terrain);
    for(const canvas of target.querySelectorAll('[data-picture]')){
      const [type,id]=canvas.dataset.picture.split(':');
      if(type==='dress'){
        const p=game.characterAppearance('player');
        win.__devCharacterArt.draw(canvas.getContext('2d'),p.faceId,24,54,'front-right','idle','#f4efd7',null,p.bodyId,p,id);
      }
      if(type==='item')canvas.getContext('2d').drawImage(game.fieldGuide.icon(id),0,0);
      if(type==='animal')game.fieldGuide.paintAnimalPlate(canvas,Number(id),1,'idle',0);
      if(type==='building')game.renderDeveloperBuilding(id,canvas);
    }
  }
  function dbLink(s){return `<button class="wk-ref" data-db="${s.id}">${pix(s.icon)}${s.title}${icon('next')}</button>`;}
  function guideLink(id){
    const links=model.sheets.filter(s=>s.rows.some(r=>r.article===id));
    return links.length?'<div class="wk-refs">'+links.map(dbLink).join('')+'</div>':'';
  }
  function directory(){
    const total=model.sheets.reduce((n,s)=>n+s.rows.length,0);
    const material=sheets.get('items');
    return `<div class="wk-db-title"><h2>データベース</h2><small>${model.sheets.length}分野　${total}件</small></div>
      <div class="wk-stocks"><div class="wk-stock-title">${pix('home')}${model.run.active?'主拠点の備蓄':'開始時の備蓄'}<small>品目を選ぶと入手先と用途が開きます</small></div>
      <div class="wk-stock-row">${material.rows.map(r=>`<button data-db="items" data-entry="${r.i}">${sprite(r.art)}<span>${r.values[0]}</span><b>${r.values[1]}</b></button>`).join('')}</div></div>
      ${groups.map(([group,rows])=>`<section class="wk-db-group"><h3>${group}</h3><div class="wk-catalog">
      ${rows.map(s=>`<button data-db="${s.id}">${pix(s.icon)}<span><b>${s.title}</b><small>${s.rows.length}件</small></span>${icon('next')}</button>`).join('')}</div></section>`).join('')}`;
  }
  function chart(){
    return `<div class="wk-db-title"><h2>初日から初回クリアまで</h2></div>
      <p class="wk-desc">開拓の進め方の一例です。襲撃が始まったら防衛を優先してください。初回クリアの条件は、大規模戦闘での勝利です。</p>
      <div class="wk-route">${model.route.map(([stage,tag,tip,status,a,id],i)=>`<section>
      <span class="wk-num">${String(i+1).padStart(2,'0')}</span><div class="wk-stage"><span>${tag}</span><h3>${stage}</h3>
      <p>${tip}</p><strong>${esc(status)}</strong><div class="wk-refs"><button class="wk-ref" data-article="${a}">${pix('book')}手順を読む${icon('next')}</button>${dbLink(sheets.get(id))}</div></div>
      </section>`).join('')}</div>`;
  }
  function dbSearch(){
    answer.textContent='データベース '+dbMatches.length+'件';
    return `<div class="wk-heading wk-top"><h2>データの検索結果 <small>${dbMatches.length}件</small></h2><button data-db="index">一覧へ ${icon('next')}</button></div>`+
      (dbMatches.length?'<div class="wk-results">'+dbMatches.map(({s,r})=>`<button class="wk-row" data-db="${s.id}" data-entry="${r.i}"><span class="wk-badge">${highlight(s.title,view.q)}</span>
        <span><strong>${highlight(r.values[0],view.q)}</strong><span class="wk-summary">${r.values.slice(1).map((v,i)=>s.columns[i+1]+' '+v).map(t=>highlight(t,view.q)).join(' ／ ')}</span></span>${icon('next')}</button>`).join('')+'</div>':
        '<div class="wk-empty">一致するデータがありません。短い言葉でもう一度検索してください。</div>')+
      (guideHits.length?`<div class="wk-heading"><button data-mode="guide">攻略記事を確認する（${guideHits.length}件） ${icon('go')}</button></div>`:'');
  }
  function estimate(r,n){
    const items=db.plan(r.cost,model.available,model.labels,n);
    if(!items)return '1〜999の整数で指定してください。';
    const product=r.output?' → '+r.output.label+' ×'+(r.output.count*n):'';
    return items.map(({label,need,available,missing})=>
      `<span>${label} <b>${need}</b>（未予約 ${available}）<strong class="${missing?'wk-low':''}">${missing?'あと'+missing+'必要':'材料あり'}</strong></span>`).join('')+esc(product);
  }
  function detail(r){
    const a=byId.get(r.article);
    return `<div class="wk-extra"><p>${esc(r.tip||a.summary)}</p>${r.cost?`<div class="wk-plan"><label>${r.output?'加工回数':'建築数'} <input type="number" inputmode="numeric" min="1" max="999" step="1" value="${view.qty}" data-qty></label>
      <output aria-live="polite">${estimate(r,view.qty)}</output></div>
      <small>主拠点の未予約の備蓄と比較します。運搬中の資材は含みません。ここでは注文や予約は行いません。</small>`:''}
      <button data-article="${r.article}">${pix('book')}${esc(a.title)} ${icon('next')}</button></div>`;
  }
  function grid(s){
    const words=terms(view.local);
    const rows=s.rows.filter(r=>words.every(g=>g.some(w=>fold(r.values.join(' ')).includes(w))));
    if(view.order!==null)rows.sort((l,r)=>{
      const a=l.values[view.order],b=r.values[view.order];
      const n=typeof a==='number'&&typeof b==='number'?a-b:compare.compare(a,b);
      return view.asc?n:-n;
    });
    const heads=s.columns.map((label,j)=>{
      const active=view.order===j,arrow=active?(view.asc?'↑':'↓'):'↕';
      return `<th scope="col" ${active?'aria-sort="'+(view.asc?'ascending':'descending')+'"':''}><button data-order="${j}">${label}<span aria-hidden="true">${arrow}</span></button></th>`;
    });
    const body=rows.map(r=>{
      const expanded=view.record===r.i;
      const cells=r.values.map((value,j)=>{
        const text=highlight(value,view.local);
        return j?`<td data-label="${s.columns[j]}">${text}</td>`:
          `<th scope="row"><button data-expand="${r.i}" aria-expanded="${expanded}">${sprite(r.art)}<span>${text}</span>${icon('next')}</button></th>`;
      });
      return `<tbody data-record="${r.i}"><tr class="wk-entry">${cells.join('')}</tr>${expanded?'<tr class="wk-details"><td colspan="'+s.columns.length+'">'+detail(r)+'</td></tr>':''}</tbody>`;
    });
    return `<div class="wk-count" role="status">${rows.length} / ${s.rows.length} 件</div>`+
      (rows.length?`<div class="wk-scroll-x"><table class="wk-grid" aria-label="${s.title}"><thead><tr>${heads.join('')}</tr></thead>${body.join('')}</table></div>`:
      '<div class="wk-empty">一致する項目がありません。<button data-reset-local>絞り込みを解除</button></div>');
  }
  const maps=['places','treasure','sites'];
  function atlas(s){
    if(!maps.includes(s.id))return '';
    const {x,y}=model.origin,isLocal=s.id==='sites';
    const w=isLocal?38:game.map.width,h=isLocal?38:game.map.height;
    const left=isLocal?x-19:0,top=isLocal?y-19:0;
    const coords=({x,y})=>`left:${100*(x-left)/w}%;top:${100*(y-top)/h}%`;
    const spot=s.rows[view.point]||s.rows[0];
    const marker=(p,kind,label)=>`<span class="wk-dot ${kind}" style="${coords(p)}" title="${label}"></span>`;
    const player=model.player;
    const dx=Math.floor(spot.pos.x)-Math.floor(player.x),dy=Math.floor(spot.pos.y)-Math.floor(player.y);
    const direction=[dx?(dx>0?'右':'左')+Math.abs(dx):'',dy?(dy>0?'下':'上')+Math.abs(dy):''].filter(Boolean).join('、')||'同じマス';
    const markers=s.rows.map(r=>{
      const name=r.values[0]+'（'+r.values[1]+'）';
      return `<button type="button" class="wk-pin" data-point="${r.i}" style="${coords(r.pos)}" aria-pressed="${r===spot}" aria-label="${esc(name)}" title="${esc(name)}"></button>`;
    }).join('');
    const value=isLocal?'現地の残量 '+spot.values[2]+' / '+spot.values[3]:spot.values[2];
    return `<section class="wk-atlas" aria-label="攻略マップ">
      <div class="wk-land"><canvas width="${w}" height="${h}" data-terrain="${left},${top}" aria-hidden="true"></canvas>
      ${marker(model.origin,'camp','野営地')}${marker(player,'player','旅人')}${markers}</div>
      <div class="wk-map-data"><h3>攻略マップ <small>${isLocal?'野営地周辺':'全域'}</small></h3>
      <div class="wk-map-tabs">${maps.map((k,i)=>`<button data-db="${k}" aria-pressed="${k===s.id}">${['名所','収集品','採集地点'][i]}</button>`).join('')}</div>
      <div class="wk-map-selection" aria-live="polite"><strong>${esc(spot.values[0])}</strong> <span>${esc(value)}</span>
      <p>座標 ${spot.values[1]}　／　${direction==='同じマス'?'旅人と同じ位置':'地図上で旅人から'+direction+'マス'}</p></div>
      <div class="wk-map-step"><button data-point="${(spot.i+s.rows.length-1)%s.rows.length}" aria-label="前の地点">${icon('back')}</button>
      <span>${spot.i+1} / ${s.rows.length}</span><button data-point="${(spot.i+1)%s.rows.length}" aria-label="次の地点">${icon('go')}</button></div>
      <div class="wk-legend"><span>旅人 ${Math.floor(player.x)}, ${Math.floor(player.y)}</span><span>野営地</span><span>選択中</span></div>
      <small>M の地図と同じ向きです。印を押して地点を選べます。移動はゲーム画面で行います。</small></div>
    </section>`;
  }
  function drawMap(canvas){
    const [x0,y0]=canvas.dataset.terrain.split(',').map(Number);
    const {width,height}=canvas,g=canvas.getContext('2d'),map=game.map;
    const colors=['#60835a','#456f55','#9a815c','#727e78','#336a81','#c9ab69','#be9e66'];
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const i=(y+y0)*map.width+x+x0;
      g.fillStyle=colors[map.terrain[i]];g.fillRect(x,y,1,1);
      if(map.terrain[i]!==4&&map.blocked[i]){g.fillStyle='#0a271a55';g.fillRect(x,y,1,1);}
    }
  }

  function tablePage(s){
    return `<div class="wk-trail"><button data-back>${icon('back')}戻る</button><button data-db="index">データベース一覧</button></div>
      <div class="wk-db-title">${pix(s.icon)}<h2>${s.title}</h2></div>
      <p class="wk-desc">${esc(s.summary)}</p>
      ${atlas(s)}
      <div class="wk-narrow"><label>${icon('search')}<input data-local type="text" maxlength="72" aria-label="この表を絞り込む" placeholder="この表を絞り込む" value="${esc(view.local)}"></label><span>見出しで並べ替え・項目を選んで詳細</span></div>
      <div class="wk-data">${grid(s)}</div>
      <div class="wk-heading"><h3>関連データ</h3></div><div class="wk-refs">${model.sheets.filter(t=>t.group===s.group&&s!==t).map(dbLink).join('')}</div>`;
  }
  function redrawGrid(focus=''){
    const target=content.querySelector('.wk-data'),x=target.querySelector('.wk-scroll-x')?.scrollLeft||0;
    target.innerHTML=grid(sheets.get(view.db));paint(target);
    const box=target.querySelector('.wk-scroll-x');
    if(box)box.scrollLeft=x;
    if(focus)target.querySelector(focus)?.focus({preventScroll:true});
  }
  function dbInput(e){
    const input=e.target;
    if(input.hasAttribute('data-local')){
      view.local=input.value;view.record=null;
      redrawGrid();
    }else if(input.hasAttribute('data-qty')){
      view.qty=Number.isNaN(input.valueAsNumber)?'':input.valueAsNumber;
      content.querySelector('output').innerHTML=estimate(sheets.get(view.db).rows[view.record],view.qty);
    }
  }
  function dbClick(d){
    if(d.mode){
      if(d.mode==='guide'){
        if(view.q)filter(true);else navigate('home');
      }else database(d.mode,null,d.mode==='index'?view.q:'');
    }else if('point' in d){
      view.point=Number(d.point);
      const el=content.querySelector('.wk-atlas');
      const control=doc.activeElement;
      const focus=control?.closest('.wk-map-step')?control.getAttribute('aria-label'):null;
      el.outerHTML=atlas(sheets.get(view.db));
      drawMap(content.querySelector('[data-terrain]'));
      const selector=focus?'.wk-map-step [aria-label="'+focus+'"]':'.wk-pin[aria-pressed=true]';
      content.querySelector(selector)?.focus({preventScroll:true});
    }else if(d.db)database(d.db,'entry' in d?Number(d.entry):null);
    else if('order' in d){
      const j=Number(d.order);
      view.asc=view.order!==j||!view.asc;view.order=j;
      redrawGrid('[data-order="'+j+'"]');
    }else if('expand' in d){
      const i=Number(d.expand);
      view.record=view.record===i?null:i;view.qty=1;
      if(maps.includes(view.db)){
        view.point=i;
        content.querySelector('.wk-atlas').outerHTML=atlas(sheets.get(view.db));
        drawMap(content.querySelector('[data-terrain]'));
      }
      redrawGrid('[data-expand="'+i+'"]');
      if(view.record!==null)content.querySelector('[data-record="'+i+'"]').scrollIntoView({block:'nearest'});
    }else if('resetLocal' in d){
      const input=content.querySelector('[data-local]');view.local=input.value='';input.focus();redrawGrid();
    }
  }

  function drawNavigation(){
    if(navigation())return;
    const links=keys=>keys.map(k=>'<button data-page="'+k+'" '+(!view.db&&!view.q&&view.page===k?'aria-current="page"':'')+'>'+
      (categories[k]?pix(categories[k][1]):icon(k))+'<span>'+pages[k]+'</span>'+(k==='home'?'':'<small>'+count(k)+'</small>')+'</button>').join('');
    nav.innerHTML=links(['home','all','saved'])+'<h2>カテゴリー</h2>'+links(Object.keys(categories));
  }
  function jump(id,text){
    return '<button class="wk-jump" data-article="'+id+'">'+esc(text)+icon('next')+'</button>';
  }
  function dashboard(){
    return (signals.length?'<div class="wk-alerts"><h2>'+icon('alert')+'いまの集落</h2>'+signals.map(([id,label])=>jump(id,label)).join('')+'</div>':'')+
      '<section class="wk-hero"><canvas width="640" height="360" aria-hidden="true"></canvas><div>'+
      '<div class="wk-kicker">GRIT-LAND　／　入門ガイド</div><h2>最初の1日でやること</h2>'+
      '<p>3人の住民と、食料・水の確保から最初の防衛まで。</p>'+
      '<button data-article="first-day" class="wk-cta">手順を読む '+icon('go')+'</button></div></section>'+
      '<div class="wk-heading"><h2>困ったときは</h2><button data-page="all">全'+articles.length+'記事を見る '+icon('next')+'</button></div>'+
      '<div class="wk-problems">'+shortcuts.map(([id,title,pic])=>'<button data-article="'+id+'">'+pix(pic)+'<span>'+title+'</span>'+icon('next')+'</button>').join('')+'</div>'+
      '<div class="wk-heading"><h2>すぐに引ける早見表</h2></div><div class="wk-short">'+
      [['controls','操作キー','grid'],['resources','採集地点','wood'],['work-build','建築費用','build'],['work-bread','加工レシピ','flour'],['world-trade','交換レート','map'],['fight-difficulty','襲撃の間隔','clock']].map(([id,t,p])=>'<button data-article="'+id+'">'+pix(p)+t+'</button>').join('')+'</div>'+
      (visits.length?'<div class="wk-heading"><h2>最近読んだ記事</h2></div>'+visits.map(id=>jump(id,byId.get(id).title)).join(''):'');
  }
  function list(hits,q){
    return '<div class="wk-results">'+hits.map(a=>{
      const snippet=highlight(a.summary,q);
      const extra=q&&!snippet.includes('<mark>')&&!highlight(a.title,q).includes('<mark>')&&a.steps.find(s=>highlight(s,q).includes('<mark>'));
      return '<button class="wk-row" data-article="'+a.id+'"><span class="wk-badge">'+categories[a.cat][0]+'</span>'+
        '<span><strong>'+highlight(a.title,q)+'</strong><span class="wk-summary">'+(extra?highlight(extra,q):snippet)+'</span></span>'+
        (pins.has(a.id)?star():icon('next'))+'</button>';
    }).join('')+'</div>';
  }
  function results(){
    const q=view.q,k=view.page;
    const hits=q?guideHits:k==='saved'?[...pins].reverse().map(id=>byId.get(id)):articles.filter(a=>k==='all'||a.cat===k);
    const title=q?'検索結果':pages[k];
    answer.textContent=title+' '+hits.length+'件';
    let html='<div class="wk-heading wk-top"><h2>'+title+' <small>'+hits.length+'件</small></h2><button data-page="home">ホームへ '+icon('next')+'</button></div>';
    if(hits.length)return html+list(hits,q);
    if(q&&dbMatches.length)
      html+='<div class="wk-refs"><button class="wk-ref" data-mode="index">データベースの一致 '+dbMatches.length+'件を見る '+icon('go')+'</button></div>';
    return html+'<section class="wk-empty"><h3>'+(q?'一致する記事がありません':'しおりはまだありません')+'</h3><p>'+
      (q&&dbMatches.length?'データベースに一致する項目があります。':q?'「水」「住民」「建築」など、短い言葉でもう一度検索してください。':'あとで読みたい記事を開き、見出し横の「しおり」を押してください。')+
      '</p></section><div class="wk-heading"><h2>よくある質問</h2></div>'+shortcuts.map(([id,t])=>jump(id,t)).join('');
  }
  function table(rows,q){
    const cells=(row,tag)=>'<tr>'+row.map(t=>'<'+tag+(tag==='th'?' scope="col"':'')+'>'+highlight(t,q)+'</'+tag+'>').join('')+'</tr>';
    return '<div class="wk-table"><table><thead>'+cells(rows[0],'th')+'</thead><tbody>'+rows.slice(1).map(row=>cells(row,'td')).join('')+'</tbody></table></div>';
  }
  function article(a){
    const saved=pins.has(a.id),q=trail.at(-1)?.q||'';
    const same=articles.filter(b=>a.cat===b.cat&&a!==b);
    const more=related[a.id]||same.sort((b,c)=>Math.abs(articles.indexOf(b)-articles.indexOf(a))-Math.abs(articles.indexOf(c)-articles.indexOf(a))).slice(0,3).map(b=>b.id);
    return '<article><div class="wk-trail"><button data-back>'+icon('back')+'戻る</button><button data-page="'+a.cat+'">'+categories[a.cat][0]+'</button>'+
      '<button data-pin aria-pressed="'+saved+'">'+star()+(saved?'しおり済み':'しおり')+'</button></div>'+
      '<h2>'+pix(categories[a.cat][1])+highlight(a.title,q)+'</h2><p class="wk-lead">'+highlight(a.summary,q)+'</p>'+
      '<ol>'+a.steps.map(s=>'<li>'+highlight(s,q)+'</li>').join('')+'</ol>'+
      (a.table?table(a.table,q):'')+(a.note?'<div class="wk-note">'+icon('alert')+'<span>'+highlight(a.note,q)+'</span></div>':'')+
      guideLink(a.id)+'<div class="wk-heading"><h3>関連する記事</h3></div>'+more.map(id=>jump(id,byId.get(id).title)).join('')+
      '<div class="wk-bottom"><button data-back>'+icon('back')+'戻る</button><button data-return>ゲームへ戻る '+icon('return')+'</button></div></article>';
  }
  function renderPage(){
    if(view.db==='route')return chart();
    if(view.db&&view.q)return dbSearch();
    if(view.db==='index')return directory();
    if(view.db)return tablePage(sheets.get(view.db));
    if(view.id)return article(byId.get(view.id));
    return view.page==='home'&&!view.q?dashboard():results();
  }
  function show(focus=false){
    if(sheets.has(view.db)&&view.record!=null&&!sheets.get(view.db).rows[view.record])view.record=null;
    if(field.value.trim()!==view.q)field.value=view.q;
    clear.hidden=!field.value;
    drawNavigation();
    answer.textContent='';
    content.innerHTML=renderPage();
    paint(content);
    const preview=content.querySelector('.wk-hero canvas');
    if(preview)preview.getContext('2d').drawImage(doc.getElementById('vista'),0,0);
    if(focus)content.focus({preventScroll:true});
    main.scrollTop=view.scroll;
  }
  function navigate(page,id=null){
    if(id){
      remember();
      visits=[id,...visits.filter(v=>v!==id)].slice(0,5);
    }else trail=[];
    view={page,id,q:'',scroll:0};
    field.value='';show(true);
  }
  function back(){
    view=trail.pop()||{page:'home',id:null,q:'',scroll:0};
    show(true);
  }
  function filter(guide=false){
    const db=!guide&&mode()==='index'?'index':null;
    view={page:'all',q:field.value.trim(),id:null,scroll:0,db};
    if(!view.q)view.page='home';
    trail=[];show();
  }
  function click(e){
    const b=e.target.closest('button');if(!b)return;
    const d=b.dataset;
    dbClick(d);
    if(d.article)navigate(byId.get(d.article).cat,d.article);
    if(d.page)navigate(d.page);
    if('back' in d)back();
    if('return' in d)returnToGame();
    if('clear' in d){field.value='';filter();field.focus();}
    if('pin' in d){
      const id=view.id;
      if(pins.has(id))pins.delete(id);else pins.add(id);
      const added=pins.has(id);
      b.setAttribute('aria-pressed',String(added));b.innerHTML=star()+(added?'しおり済み':'しおり');
      drawNavigation();
      answer.textContent=added?'しおりに追加しました':'しおりを外しました';
      try{win.localStorage.setItem(pinsKey,JSON.stringify([...pins]));}
      catch{answer.textContent='このブラウザには保存できないため、しおりは今回だけ有効です。';}
    }
  }
  function onKey(e){
    if(!host?.isConnected||e.isComposing||e.keyCode===229||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key==='/'&&e.target!==field){e.preventDefault();field.focus();field.select();}
    else if(e.key==='Enter'&&e.target===field&&view.q){
      e.preventDefault();content.querySelector('.wk-row, .wk-refs [data-mode]')?.click();
    }else if(e.key==='Escape'){
      e.preventDefault();e.stopPropagation();
      if(view.id)back();
      else if(view.db&&view.q)database('index');
      else if(view.db)back();
      else if(view.q||view.page!=='home')navigate('home');
      else returnToGame();
    }
  }
  function suspend(){
    if(!host)return;
    view.scroll=main.scrollTop;
    doc.removeEventListener('keydown',onKey);
    host.remove();host=null;
  }
  function open(panel){
    const state=game.getState();
    const dev=game.developerInfo();started=dev.started;
    signals=warnings(state);
    articles=enrich(source,game,state,dev);byId=new Map(articles.map(a=>[a.id,a]));
    index=articles.map(indexOfArticle);
    model=db.make(game,state,dev,articles,win.GritCharacterArt.WARDROBE);
    sheets=new Map(model.sheets.map(s=>[s.id,s]));
    groups=[...new Set(model.sheets.map(s=>s.group))].map(g=>[g,model.sheets.filter(s=>s.group===g)]);
    panel.innerHTML='<div class="wk-shell">'+
      '<div class="wk-bar"><button class="wk-brand" data-page="home">'+pix('book')+'<span>Grit-Land Wiki</span></button>'+
      '<div class="wk-search">'+icon('search')+'<input type="search" maxlength="96" autocomplete="off" aria-label="Wikiを検索" placeholder="キーワードや困りごとを検索　例：水が足りない" enterkeyhint="search">'+
      '<button data-clear aria-label="検索をクリア" hidden>'+icon('close')+'</button><kbd>/</kbd></div>'+
      '<button class="wk-return" data-return>ゲームへ戻る '+icon('return')+'</button></div>'+
      '<div class="wk-body"><aside><nav aria-label="Wikiの目次"></nav></aside>'+
      '<div class="wk-reader"><div class="wk-modes" role="group" aria-label="Wikiの表示"></div><div class="wk-scroll"><div class="wk-main">'+
      '<select aria-label="Wikiのカテゴリー"></select>'+
      '<div class="wk-answer" role="status" aria-live="polite"></div>'+
      '<main tabindex="-1" aria-label="ゲームガイド"></main>'+
      '<footer>'+(started?'Wikiを読んでいる間は時間が止まります。':'冒険を始める前にも読めます。')+'検索語を空白で区切ると、複数の条件で絞り込めます。</footer>'+
      '</div></div></div></div></div>';
    host=panel.firstElementChild;main=host.querySelector('.wk-scroll');content=host.querySelector('main');
    field=host.querySelector('input');clear=host.querySelector('[data-clear]');nav=host.querySelector('nav');
    answer=host.querySelector('[role="status"]');select=host.querySelector('select');
    modes=host.querySelector('.wk-modes');
    host.addEventListener('click',click);
    content.addEventListener('input',dbInput);
    field.addEventListener('input',()=>filter());
    select.addEventListener('change',()=>mode()==='index'?database(select.value):navigate(select.value));
    doc.addEventListener('keydown',onKey);
    show();
  }
  return {open,suspend};
}
const api={create,fold,terms,search,indexOfArticle,highlight,categories,related,shortcuts,warnings,enrich};
if(typeof module==='object'&&module.exports)module.exports=api;
else root.GritWiki=api;
})(typeof window==='undefined'?null:window);
