/* Player reference. Materialize a read-only view on entry, never modify a live object.
   Row IDs are original positions, so sorting and filtering don't change link targets. */
(function(root){
'use strict';
const round=n=>Math.round(n*100)/100;
const units=(items,labels)=>Object.entries(items).map(([k,n])=>labels[k]+' ×'+n).join(' ＋ ');
function plan(cost,available,labels,n){
  if(!Number.isInteger(n)||n<1||n>999)return null;
  return Object.entries(cost).map(([key,amount])=>({
    label:labels[key],need:amount*n,available:available[key],missing:Math.max(0,amount*n-available[key])
  }));
}
function make(game,state,dev,articles,wardrobe){
  const c=state.colony,labels=game.fieldGuide.productNames,inv=c.inventory,world=c.world,life=c.life;
  const tech=c.developmentView,production=c.productionView,run=game.campaignState();
  const sources=new Map(articles.map(a=>[a.id,a]));
  const records=id=>sources.get(id).table.slice(1);
  const reserved=new Map();
  for(const r of inv.quantityReservations)reserved.set(r.stackId,(reserved.get(r.stackId)||0)+r.amount);
  const available={...c.stock};
  for(const s of inv.stacks)if(s.place==='stock')available[s.kind]-=reserved.get(s.id)||0;
  const depot=(id,key)=>inv.stacks.reduce((sum,s)=>sum+(s.place==='world'&&s.owner===id&&s.kind===key?s.amount:0),0);
  const learned=id=>tech.unlocked.includes(id);
  const built=k=>c.plots.filter(p=>p.kind===k&&p.status==='built'&&!p.demolish).length;
  const sheets=[];
  function sheet(group,id,title,icon,summary,columns,rows){
    sheets.push({group,id,title,icon,summary,columns,rows:rows.map((r,i)=>({...r,i}))});
  }
  function row(values,article,tip='',art='',cost=null,output=null){
    return {values,article,tip,art,cost,output};
  }
  function copy(group,id,title,icon,source,summary){
    const a=sources.get(source);
    sheet(group,id,title,icon,summary,a.table[0],records(source).map(v=>row(v,source,a.note||'')));
  }
  const base='資源とものづくり',people='住民と暮らし',travel='探索と交易',nature='環境と衛生',battle='襲撃と防衛';
  const materials={
    wood:['森林の採集・交易','建築、製パン、暖房、医療','world-planting','建物（B）→ 苗木。飲水1で、野外の木は120秒後に木材8、集落の森は600秒後に最大12回復します。交易なら小麦4で木材6です。'],
    stone:['岩場の採集','農場開設、礼拝所、攻城設備','work-gather','野外の岩は8個ずつ3回採れます。岩も固定の採集地点も復活しません。川辺の農場を開くなら石材4を遠征隊に積みます。'],
    food:['採集・畜産・製パン・交易','食事、行事、給餌、移住','life-food','卵・乳・肉・乾燥パンは共通の食料に加算されます。採集地は18秒ごとに1回復します。野生の果実は赤く熟したら6個採れ、100〜240秒後に再び実ります。'],
    water:['採水・交易','飲水、植林、冷却壺、遠征','world-water','水源の残量と飲水の備蓄は別です。川から採った水は濾過か煮沸で食中毒のリスクを抑えます。'],
    grain:['小麦畑・川辺の農場','製粉、給餌、木材との交換','work-wheat','小麦栽培を習得し、畑を指定します。収穫後は運搬担当が地面の小麦を回収します。'],
    flour:['製粉台で小麦を加工','乾燥パンの材料','work-bread','小麦粉2と木材1で乾燥パンを作れます。農場で製粉した場合は主拠点へ持ち帰ります。']
  };
  sheet(base,'items','素材・資源','wood','主拠点の備蓄と用途。未予約は、備蓄から住民がすでに確保した分を引いた数です。',
    ['品目','備蓄','未予約','主な入手先','使い道'],Object.entries(materials).map(([k,[from,to,a,t]])=>
      row([labels[k],c.stock[k],available[k],from,to],a,t,'item:'+k)));
  sheet(base,'inventory','在庫の内訳','grid','現場は建築と加工に搬入済みの数です。商人の在庫や遠征隊の積荷は主拠点の備蓄に含めません。',
    ['品目','備蓄','地面','運搬中','現場','農場'],inv.summary.map(r=>row(
      [labels[r.kind],r.stock,r.ground,r.cargo,r.plot+r.order,depot('farm',r.kind)],'work-stock',
      '建築に搬入済み '+r.plot+' ／ 加工に搬入済み '+r.order+' ／ 備蓄の予約 '+(r.stock-available[r.kind])+'。備蓄区域の容量は1マスあたり'+c.stockpiles.capacityPerTile+'個です。','item:'+r.kind)));
  const gather=records('work-gather');
  sheet(base,'sites','採集地点','stone','採集地点を右クリックすると主人公が採集・運搬します。備蓄に入るのは搬入完了時です。',
    ['品目','座標','残量','上限','住民1回','主人公1回'],dev.sites.map(s=>row([labels[s.kind],Math.floor(s.x)+', '+Math.floor(s.y),s.amount,s.max,
      gather.find(v=>v[0]===(s.kind==='water'?'採水':labels[s.kind]))[2],s.kind==='food'?6:8],materials[s.kind][2],materials[s.kind][3],'item:'+s.kind)));
  const logistics=game.logisticsState();
  sheet(base,'logistics','倉庫・荷車','build','完成数と保管中の合計。荷車は積み荷の個数を表示。行を開くと必要な資材を計算できます。',
    ['設備','広さ','容量','木材','石材','完成数','保管・積載'],Object.entries(game.logisticsCatalog()).map(([k,d])=>{
      const list=logistics.filter(q=>q.kind===k&&q.built),cart=k==='cart',hub=k==='hub';
      const tip=k==='pen'?'野生動物を右クリックして捕獲。繁殖にも空きが必要です。':cart?'右クリックで連結。木材なら40個、食料なら60個まで。':hub?'初期設置。左クリックして物流ガイドを開けます。':'左クリックで品目の許可と在庫目標を指定。';
      return row([d.name,cart?'移動':d.size+'×'+d.size,cart?'40〜60':hub?'無制限':k==='pen'?d.capacity+'頭':d.capacity,d.wood||0,d.stone||0,list.length,k==='pen'?'—':list.reduce((n,q)=>n+q.used,0)],
        k==='pen'?'life-taming':cart?'work-cart':'work-depot',tip,'',hub?null:{wood:d.wood,...(d.stone?{stone:d.stone}:{})});
    }));
  const structures={
    wall:['部屋の囲い・防衛','B → 木壁。地面をドラッグして離すと連続配置できます。赤い×は除外されます。完成後は通行できません。部屋に出入りする場所には木扉を残します。','world-rooms'],
    door:['部屋の出入口','B → 木扉。開いていても部屋の境界になります。閉めるには扉のマスと移動予約を空けます。','work-doors'],
    floor:['清掃しやすい床','設備とは別の層に置けます。設備を残すときは「床のみ撤去」を選びます。','work-demolish'],
    bed:['休息・救助','最初の固定枠は 建物（B）→ 寝床 → 金色のマスで指示可能。自由配置には建築の「家具作り」が必要です。','work-bed'],
    mill:['製粉','B → 製粉台。完成後に食品生産で製粉を指示し、生産ポイントをためます。','work-bread'],
    oven:['乾燥パン','B → かまど。建てるだけなら未習得でも可能です。使用には生産の「製パン」が必要です。','work-bread']
  };
  sheet(base,'buildings','建築物','build','木材と基準作業時間を比較できます。移動・運搬時間は含みません。行を開くと複数棟の材料を計算できます。',
    ['建築物','木材','施工','解体','完成数','用途'],Object.entries(dev.defs).map(([k,b])=>{
      const [use,t,a]=structures[k];
      return row([b.label,b.wood,b.seconds+'秒',b.demolition+'秒',built(k),use],a,t,'building:'+k,{wood:b.wood});
    }));
  sheet(base,'recipes','加工レシピ','flour','主拠点での1回分。加工指示は最大'+production.limit+'件。実際の所要時間は作業者の技能や体調で変わります。',
    ['加工','設備','材料','完成品','基準時間'],production.recipes.map(r=>row(
      [r.id==='bake'?'乾燥パン':r.label,dev.defs[r.station].label,units(r.inputs,labels),labels[r.output]+' ×'+r.yield,r.seconds+'秒'],'work-bread',
      (r.id==='bake'?'製パンの習得が必要です。乾燥パンは食料に加算されます。':'製粉に技術は不要です。製粉1回で生産2.4 ptを獲得。')+' 主拠点で完了した回数は'+production.completed[r.id]+'回です。',
      'item:'+(r.id==='bake'?'bread':'flour'),r.inputs,{label:labels[r.output],count:r.yield})));
  sheet(base,'tech','技術ツリー','book','技術（T）で分野と技術を選び、左のボタンで習得。行を開くとポイントの獲得方法が分かります。',
    ['技術','分野','前提','必要pt','保有pt','状態','効果'],tech.technologies.map(t=>{
      const cat=tech.categories.find(v=>v.id===t.category);
      return row([t.label,cat.label,tech.technologies.find(n=>n.id===t.requires)?.label||'なし',t.cost,round(cat.balance),t.unlocked?'習得済み':t.affordable?'習得可能':'未習得',t.description],
        {build:'work-bed',farm:'work-wheat',production:'work-bread',medical:'work-research',gather:'work-tech'}[t.category],
        '累積獲得 '+round(cat.earned)+' pt ／ 使用済み '+round(cat.spent)+' pt。'+cat.guide);
    }));
  const crops=c.farmingView.counts;
  sheet(base,'farming','薬草と小麦','grain','薬草の在庫 '+tech.herbs+'個。畑のあるマスの気温で判定します。1回128マス、合計512マスまで指定できます。種の備蓄は不要です。',
    ['段階','条件','時間','現在のマス数'],[
    row(['種まき','農業担当・薬草は初期解放','基準4秒',crops.empty],'work-wheat','B → 薬草畑または小麦畑を指定。地形は草地・苔地・土に限られます。'),
    row(['生育中','2〜35℃で成長','薬草40秒・小麦120秒',crops.growing],'work-growth','適温を外れると成長が止まります。温度が戻れば生育が再開します。'),
    row(['成熟・収穫','農業担当が収穫','基準5秒',crops.mature],'work-wheat','基本は薬草1または小麦6。すべて加工するなら製粉3回で小麦粉6、製パン3回と木材3で食料12になります。'),
    row(['枯死','−10℃未満または42℃超','連続45秒で枯死',crops.dead],'work-growth','生育中と成熟後に判定します。枯れたマスは農業担当が再び種をまきます。')
  ]);
  sheet(people,'residents','住民名簿','home',run.active?'現在の住民と個人技能。行を開くと体調・作業内容を確認できます。':'開始前の仮の名簿です。経歴・性格・技能は新規開始時に決まります。',
    ['名前','経歴','性格','建築','農業','生産','薬草','医療'],c.people.map(p=>{
      const q=c.pawns.find(v=>v.id===p.id),m=c.moodView.people.find(v=>v.id===p.id),med=c.medicalView.people.find(v=>v.id===p.id);
      const status=q.health.body.status;
      const action=world.farm.ids.includes(p.id)?'農場':world.parties.some(t=>t.ids.includes(p.id))?'遠征中':dev.actors.find(a=>a.id===p.id)?.action;
      return row([p.name,p.backgroundLabel,p.traitLabel,...p.skills.map(s=>s.level),med.level],
        status==='down'?'life-rescue':p.membership.autonomous?'life-autonomy':'work-skills',
        status==='dead'?'死亡。名簿には引き続き記録されます。':(status==='down'?'行動不能':action)+' ／ 健康 '+round(q.health.score)+' ／ 心情 '+round(m.score)+' ／ 食事 '+round(q.food)+'％ ／ 飲水 '+round(q.thirst)+'％ ／ 休息 '+round(q.rest)+'％。'+
        (p.membership.autonomous?'自律期間は残り'+p.membership.remainingDays+'日。':'')+q.health.symptoms.map(s=>s.label).join('・'));
    }));
  const jobs={
    build:['施工・解体・資材の搬入','work-build'],haul:['地面の物資回収・薪や水の補充','work-haul'],wood:['木材の採集','work-gather'],stone:['石材の採集','work-gather'],
    food:['食料の採集','life-food'],water:['採水・濾過・煮沸・砂集め','world-water'],clean:['清掃区域内の汚れ除去','work-clean'],farm:['種まき・収穫','work-wheat'],
    production:['製粉・製パン・乾燥保存','work-bread'],doctor:['手当て・搬送・処置','life-treatment']
  };
  sheet(people,'work','仕事と担当','build','通常仕事は現在'+(c.work.enabled?'稼働中':'停止中')+'。数値は設定上の優先度です。1が最優先で、同じ数なら上の行から選びます。自律中の判断や不在は別です。',
    ['仕事','作業内容','設定中の住民'],c.work.columns.map(({id,label})=>{
      const list=c.work.residents.flatMap(p=>{
        const n=id==='clean'?(p.cleanEnabled?'ON':''):p.priorities[id];
        return n&&c.pawns.find(q=>q.id===p.id).body.deathTick===null?[p.name+' '+n]:[];
      });
      return row([label,jobs[id][0],list.join('、')||'設定なし'],jobs[id][1],id==='clean'?'掃除は住民のON／OFFと清掃区域の優先順位を組み合わせます。':'仕事（Z）。優先度を変えても現在の仕事は原則続きます。');
    }));
  sheet(people,'traits','経歴・性格','heart','通常の初期技能はLv.1〜4で、対応する経歴があると＋2。親から技能を継承した子どもには追加補正があります。',
    ['名称','区分','補正','活かし方'],[
      ...[['大工見習い','建築','建物を多く建てる時期に'],['農家','農業','種まきと収穫に'],['手仕事','生産','製粉・製パンに'],['学び舎出身','薬草','薬草の栽培に']].map(([n,k,t])=>row([n,'経歴',k+'の初期Lv.＋2',t],'work-skills','個人の技能は60 XPで1レベル上昇。上限はLv.10です。分野の発展ポイントとは別です。')),
      row(['働き者','性格','対象作業の速度＋8％','建築・農業・生産・薬草・掃除に'],'work-skills','薬草栽培は農業と薬草の平均速度を使います。'),
      row(['穏やか','性格','目標心情＋4','負担の多い時期の安定に'],'life-mood'),
      row(['きれい好き','性格','清潔度の係数が5から9に','身の回りを優先的に清掃'],'work-clean','清潔度が低い場所では心情が下がりやすくなります。')
  ]);
  sheet(people,'animals','動物図鑑','food','Bで飼育柵を建て、野生動物を右クリックで捕獲します。迎える費用は食料1。給餌1回は60秒、小麦か食料を2頭ごとに1使います。',
    ['種類','野生','飼育','給餌の残り','産物・効果','狩猟'],game.fieldGuide.livestock.map(([key,name,,product],i)=>{
      const h=life.herd[key];
      const benefit=records('life-products').find(v=>v[0]===name)[1];
      return row([name,h.wild,h.count,h.fed+'秒',product,'食料＋'+game.fieldGuide.meatYield[key]],'life-products',
        benefit+'。同種2頭以上と柵の空きがあれば給餌3回ごとに繁殖。'+(h.count?'現在の給餌費用は'+Math.ceil(h.count/2)+'個です。':'まず1頭迎えましょう。'),'animal:'+i);
    }));
  sheet(people,'family','加入・家族','home','J → 暮らしから進めます。人員の上限は死亡者も含め48人分です。',
    ['段階','必要な条件・費用','待ち時間・周期'],[
      row(['移住・保護','寝床、食料2・飲水1','加入の相談まで60秒'],'life-guest','次の受け入れは前回保護から120秒後。要救助者・捕虜は断ることがあります。'),
      row(['自律期間','外から加入した住民','40日間'],'life-autonomy','自律期間中は個人の仕事や移動を直接指示できません。'),
      row(['交際','友好度12以上の大人2人','候補になれば開始可能'],'life-marriage','親族や交際中の人、自律中の人は候補になりません。'),
      row(['結婚','交際中・友好度25以上','交際から30秒'],'life-marriage'),
      row(['出産準備','夫婦の友好度10以上、食料2・飲水2','90秒後に判定'],'life-birth','両親を主拠点に戻し、野営地の周囲に空きマスを確保します。'),
      row(['学習','食事・飲水各20％以上、休息10％以上','1分ごとに最大5回'],'life-learning','世話のできる大人を主拠点に残します。選んだ技能が1上がります。'),
      row(['成人','集落で生まれた子ども','出生から6分'],'life-learning')
  ]);
  copy(people,'events','交流・行事','snack','life-culture','友好度を上げたいときの費用と効果。礼拝所は木材4・石材2で建てられます。');
  sheet(people,'health','体調・医療','heart','C → 人物・技能で各住民の状態を確認します。食事などのゲージと、蓄積した症状は別です。',
    ['状態','条件・目安','回復・対処'],[
      ...records('life-fatigue').map(([n,v])=>row([n,v.split(/\d/)[0]+'10％以下で悪化',v+'で回復開始'],'life-fatigue')),
      row(['食中毒','食事や水の汚染','床の清掃、水の浄化'],'life-poisoning'),
      row(['寒暑による消耗','0℃未満・33℃超','0〜33℃で回復'],'world-climate'),
      row(['自然回復','食事・飲水35％以上、休息30％以上','傷が毎秒0.2回復'],'life-injury','主拠点で搬送中でない場合。後遺症や欠損は自然に回復しません。'),
      row(['手当て','傷が5以上','医療担当・基準6秒'],'life-treatment','処置の速さと効果は医療技能と患者の足元の清潔度で変わります。'),
      row(['行動不能','頭か胴の損傷85以上など','救助担当と寝床を確保'],'life-rescue','両腕または両脚を失い、義肢もない場合も行動不能になります。頭か胴の損傷が100になると死亡します。'),
      row(['木製義肢','手足の欠損・木材'+c.medicalView.woodCost,'処置予約・基準16秒'],'life-prosthetic')
    ]);
  sheet(people,'mood','心情と記憶','rest','心情が25％未満で30秒続くと不調に。記憶による目標心情の補正は合計で−16〜＋16です。',
    ['出来事','目標心情','持続'],[['食事',6],['飲水',4],['寝床で休息',8],['地面で休息',3],['食中毒',-12]].map(([s,n])=>
      row([s,n>0?'＋'+n:n,c.moodView.rules.memorySeconds+'秒'],'life-mood','不調による仕事休止・静養・物の破損は30秒間。食事・飲水・休息は続けられます。')));
  copy(travel,'places','名所・座標','map','landmarks','未発見の場所も含みます。M で地図を確認し、旅人を近くまで移動させてください。');
  copy(travel,'treasure','収集品','focus','collect','全6種、各4個。旅人が近づくと自動で回収します。集落の備蓄とは別です。');
  sheet(travel,'trade','交易品・交換比率','wood','ハシバ交易所と訪問商人は在庫を共有。180秒ごとに45秒滞在します。商人の在庫は日替わりで回復しません。',
    ['渡す','受け取る','必要な空き枠','商人の残数','取引済み'],records('world-trade').map((v,i)=>{
      const key=['food','water','wood'][i],stock=world.opened?depot('market',key):[60,64,30][i];
      return row([...v,labels[key]+' '+stock,world.deals[i]+'回'],'world-trade',
        '交換1回で友好度＋1。主拠点での取引は商人の来訪中、現地の取引は遠征隊の積荷を使います。','item:'+key);
    }));
  copy(travel,'diplomacy','外交と友好度','book','world-diplomacy','現在の友好度は'+world.standing+'。−30以下で敵対し、商人の訪問と取引が停止します。');
  copy(travel,'routes','遠征ルート','map','world-return','1隊1〜2人で1人あたり30個まで運べます。ロバの同行で1隊あたり15個増えます。');
  sheet(travel,'outpost','川辺の農場','home','現在は'+(world.farm.built?'開設済み':'未開設')+'。資材は現地で使うため、遠征隊の積荷に入れます。',
    ['操作','現地での費用','効果'],[
      row(['農場を開設','木材8・石材4','寝床2台・製粉台1台'],'world-found-farm','派遣時には別に人数分の食料と飲水を確認してください。'),
      row(['防壁建設','木材4','防御3回分を追加'],'world-farm-defense','平時に建設します。防壁は最大9枚です。'),
      row(['寝床修理','木材2','1台を復旧、最大2台'],'world-farm-defense'),
      row(['防衛支援','木材2','防御2回分を追加'],'fight-farm','襲撃中のみ選べます。')
    ]);
  sheet(nature,'seasons','暦・季節','sun','1日は1倍速で20分、1期10日、1年40日。外気温は基準から日内で約±5℃動き、降雨時は3℃下がります。',
    ['地域','第1期','第2期','第3期','第4期'],records('world-climate').map(([name,pattern],i)=>{
      const values=['春 17℃','夏 32℃','秋 13℃','冬 −5℃'];
      const seq=i<2?pattern.split(' → ').map(s=>values.find(t=>t.startsWith(s))):Array(4).fill(i===2?'夏 36℃':'冬 −13℃');
      return row([name,...seq],'world-climate','住民の消耗は0〜33℃で回復。小麦の生育には2〜35℃が必要です。');
    }));
  copy(nature,'water','水源・回復周期','water','world-water','採水地点の残量が上限に達するまでの回復周期。雨が降っている間は井戸でも川でも同じ速さです。');
  copy(nature,'purify','水質・浄化','sip','world-clean-water','川からの採水には食中毒のリスクがあります。濾過・煮沸は1回につき最大4個が対象です。');
  copy(nature,'food','食料の保存','food','world-spoilage','乾燥保存は1回最大3個で劣化速度が通常の8％に。冷却壺は飲水1につき300秒、備蓄8個分に有効です。');
  copy(nature,'services','環境作業','rain','world-env-jobs','J → 環境で作業を有効にします。担当は 仕事（Z）で決めます。消火当番は J → 環境で個別に指定します。');
  sheet(nature,'cleaning','床材・汚れ','grid','清掃に必要な作業量は汚れの量と係数を掛けて合計し、床材の倍率を掛けた値です。',
    ['種類','清潔度への影響','清掃の作業量','雨による軽減'],[
      ['木床','基礎 ＋0.2','×1','—'],['踏み固め','基礎 0','×1.3','—'],['土','基礎 −0.1','×1.6','—'],
      ['塵','1単位 −0.6','1単位 5','なし'],['泥','1単位 −1','1単位 8','あり'],['嘔吐物','1単位 −1.5','1単位 10','あり']
    ].map(v=>row(v,'work-clean','清掃区域は一度に512マスまで。木床を敷くと掃除の時間を短縮できます。')));
  copy(battle,'difficulty','難易度・襲撃','shield','fight-difficulty','開始から2日ごとに戦力段階が1上がります。主拠点の敵は通常最大5人、大規模戦闘は最大8人。4回ごとに大規模戦闘です。');
  copy(battle,'responses','住民の自衛行動','home','fight-reaction','住民を選択して未徴兵時の対応を切り替えます。複数選択で対応が異なると「混在」と表示されます。');
  sheet(battle,'walls','防壁・昇降設備','build','J → 攻城戦で管理します。建築に必要な木材は主拠点の備蓄から確保します。',
    ['設備・操作','費用','特徴'],[
      row(['木壁','木材'+dev.defs.wall.wood,'通行を遮断。完成すると防壁になる'],'fight-damage','耐久が0になると崩壊します。','building:wall'),
      row(['木扉','木材'+dev.defs.door.wood,'開閉できる門。通行中は閉鎖不可'],'work-doors','','building:door'),
      row(['防壁の補修','木材2','耐久100未満の防壁を100まで回復'],'fight-damage'),
      ...records('fight-climb').map(v=>row(v,'fight-climb'))
    ]);
  sheet(base,'products','加工品・畜産物','flour','加工品や家畜から得たものが、どこに加算されるかを確認できます。卵・乳・肉の数は食料と別には管理されません。',
    ['産物','入手方法','加算先・効果'],[
      ['bread','小麦粉2＋木材1をかまどで加工','食料＋4','work-bread'],
      ['egg','給餌を終えた鶏1羽','食料＋2','life-products'],
      ['milk','給餌を終えた山羊1頭','食料＋3','life-products'],
      ['meat','鹿1頭','食料＋3','life-food'],
      ['wool','給餌を終えた羊1頭','羊毛＋2（現在 '+life.wool+'）','life-products'],
      ['blanket','羊毛4で「毛布を織る」','参加した大人の心情＋4、120秒','life-products']
    ].map(([key,from,to,id])=>row([labels[key],from,to],id,'','item:'+key)));
  sheet(base,'tools','道具・装身具','build','開発タブの「キャラクター → 道具と産物」にある絵見本。個別の製造や装備操作はありません。',
    ['名称','分類','関連する項目'],[
      ['sack','運搬','犬の運搬支援','life-products'],['pack','運搬','ロバの遠征同行','world-cargo'],
      ['sickle','作業道具','小麦の収穫','work-wheat'],['pick','作業道具','石材の採集','work-gather'],
      ['hatchet','作業道具','木材の採集','work-gather'],['hammer','作業道具','建築','work-build'],
      ['broom','作業道具','掃除','work-clean'],['bucket','作業道具','採水','world-water'],
      ...['tunic','hat','coat','vest','boots'].map(k=>[k,'衣服の見本','衣服・装備','developer'])
    ].map(([key,kind,ref,a])=>row([labels[key],kind,ref],a,'絵見本のため、この道具を備蓄したり住民に渡したりする必要はありません。','item:'+key)));
  const dress={
    traveler:'旅人の通常時',field:'種まき、収穫、食料・水の採集',artisan:'建築、解体、生産、石材の採集',
    shepherd:'木材の採集',scholar:'学者の衣装',winter:'外気温5℃以下',guard:'徴兵・自衛行動中',medic:'医療・救助中'
  };
  sheet(people,'outfits','衣服・装備','crest','衣装は作業・気温に応じて自動で変化します。守備・医療の服が防寒着より優先されます。見た目による能力補正はありません。',
    ['衣装','主な表示条件','頭部','服'],Object.entries(game.fieldGuide.outfitNames).map(([id,name])=>{
      const piece=wardrobe.find(p=>p.id===id);
      return row([name,dress[id],piece.hat,piece.garment],'developer','開発タブの「キャラクター → 衣服・装備」で、別の住民や向き、歩く姿も比較できます。','dress:'+id);
    }));
  sheet(nature,'facilities','生活設備・改良','home','作業ごとに必要な材料と効果です。木壁・木扉で囲んだ完成済みの部屋が、暖房や断熱の前提になります。',
    ['設備・操作','費用','効果・目安','場所'],[
      ['断熱','木材3','部屋の熱が逃げにくくなる','環境','world-heating'],
      ['薪暖房','木材1','1回300秒','環境','world-heating'],
      ['冷却壺','飲水1','1回300秒・食料8個分','環境','world-spoilage'],
      ['植林','飲水1','600秒後に木材が最大12回復','環境','world-planting'],
      ['礼拝所','木材4・石材2','礼拝や祭りを開く','暮らし','life-culture'],
      ['備蓄区域','なし','1マスあたり'+c.stockpiles.capacityPerTile+'個','建築','work-storage']
    ].map(([name,cost,effect,where,a])=>row([name,cost,effect,where],a)));

  const center=p=>({x:Math.floor(p.x)+.5,y:Math.floor(p.y)+.5});
  const points={places:game.map.landmarks,treasure:game.collectibles,sites:dev.sites};
  for(const s of sheets){
    if(points[s.id])for(const r of s.rows)r.pos=center(points[s.id][r.i]);
  }
  const route=[
    ['備蓄を回す','初日','仕事（Z）で食料・採水と運搬を確認。食料と飲水が備蓄に戻るまで、大きな工事は控えます。','食料 '+c.stock.food+' ／ 飲水 '+c.stock.water,'work-priority','items'],
    ['最初の寝床を作る','初日','木材6が集まったら 建物（B）→「寝床」で金色のマスをクリックします。画面外なら「初期位置に建てる」を押します。最初の固定枠は家具作りを習得する前から使えます。','使用できる寝床 '+built('bed')+'台','work-bed','buildings'],
    ['薬草畑で農業と医療を育てる','生産','Bで薬草畑を指定。5マス種まき後、技術（T）で小麦栽培と薬草療法を習得できます。','薬草 '+tech.herbs+'個 ／ 小麦栽培 '+(learned('wheat_cultivation')?'習得済み':'未習得'),'work-research','tech'],
    ['小麦をパンに変える','生産','農業担当で小麦を育てます。製粉4回で製パンを習得し、かまどを建てます。小麦2と木材1から食料4が目安です。','小麦畑 '+c.farmingView.tiles.filter(t=>!t.crop).length+'マス ／ 製パン '+(learned('baking')?'習得済み':'未習得'),'work-bread','recipes'],
    ['最初の襲撃に備える','防衛','襲撃が来たら、どの段階でも防衛を優先。時間が止まっている間に住民の配置を決め、撃退後は徴兵を解除して治療を確認します。','襲撃 '+run.waves+'回 ／ 住民 '+run.living+'人','fight-pause','difficulty'],
    ['人手と食料源を増やす','発展','寝床を増設し、平時に移住者を迎えます。動物は同種を2頭そろえると繁殖を始められます。','飼育 '+Object.values(life.herd).reduce((s,h)=>s+h.count,0)+'頭','life-guest','animals'],
    ['遠征と農場を開拓する','発展','ハシバ交易所へ木材を運んで食料や水と交換。川辺の農場には同じ隊に木材8・石材4を積んで向かいます。','川辺の農場 '+(world.farm.built?'開設済み':'未開設'),'world-first-trip','trade'],
    ['大規模戦闘で初勝利','クリア','4回ごとの大規模戦闘で勝利すると初回クリア。収集品や技術のコンプリートは不要です。クリアした世界でも引き続き開拓できます。',run.firstClear===null?'未クリア':'達成済み ／ 大規模戦闘 '+run.majorWins+'勝','fight-victory','walls']
  ];
  return {sheets,available,labels,route,run,origin:center(dev.camp),player:center(state.player)};
}
// Keep table cells searchable individually. Cross-column matches use the same AND semantics as the guide.
function search(model,words,fold){
  const hits=[];
  for(const s of model.sheets)for(const r of s.rows){
    const key=fold(r.values[0]),title=fold(s.title);
    const body=fold([s.group,...s.columns,...r.values.slice(1),r.tip].join(' '));
    let total=0;
    for(const group of words){
      let score=0;
      for(const [i,word] of group.entries()){
        const raw=key===word?100:key.includes(word)?70:title.includes(word)?50:body.includes(word)?20:0;
        score=Math.max(score,raw*(i ? .8 : 1));
      }
      if(!score){total=-1;break;}
      total+=score;
    }
    if(total>=0)hits.push({s,r,total});
  }
  return hits.sort((a,b)=>b.total-a.total);
}
const api={make,search,plan};
if(typeof module==='object'&&module.exports)module.exports=api;
else root.GritDatabase=api;
})(typeof window==='undefined'?null:window);
