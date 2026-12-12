/* Developer-only workspace. This script is excluded from release builds.
   It is deliberately separate from the game's Canvas HUD and saved data. */
(function(global){
'use strict';
// Individual character previews use the same approved faces, proportions and animation as gameplay.
const FW=48,FH=56,ANCHOR_X=24,ANCHOR_Y=54;
// The ten approved faces now live in the product runtime, not in the dev-only file.
function createCharacterArt(doc,runtime){
 if(!runtime?.createCharacterArt)throw Error('runtime character renderer unavailable');
 return runtime.createCharacterArt(doc);
}
const TABS=[['game','ゲーム'],['characters','キャラクター'],['buildings','建物'],['info','各種情報'],['wiki','Wiki']];
const BUILDINGS=[
 ['camp','野営地','集落'],['wall','木壁','建築'],['wall-v','木壁・別方向','建築'],['wall-cutaway','木壁・上部透過','建築'],['wall-v-cutaway','木壁・別方向の上部透過','建築'],['door-cutaway','閉扉・上部透過','建築'],['door-v','閉扉・別方向','建築'],['wall-corner','連結木壁・角','建築'],['floor','木床','建築'],['door','木扉・開','建築'],['door-closed','木扉・閉','建築'],['bed','木製寝床','家具'],
 ['wall-plan','木壁・設計図','施工'],['wall-materials','木壁・資材搬入','施工'],['wall-progress','木壁・施工中','施工'],['wall-demolish','木壁・解体中','施工'],['bed-plan','寝床・設計図','施工'],['floor-plan','木床・設計図','施工'],['door-plan','木扉・設計図','施工'],
 ['water','飲水地点','資源'],['wood-site','木材採集地','資源'],['stone-site','石材採集地','資源'],['food-site','食料採集地','資源'],['wood-stack','木材','資源'],['stone-stack','石材','資源'],['food-stack','食料','資源'],['water-stack','水','資源'],['grain-stack','収穫した小麦・麦束','農業'],['flour-stack','小麦粉・布袋','食品生産'],['food-risk','食料・リスク表示','食品生産'],
 ['mill','製粉台','食品生産'],['mill-plan','製粉台・設計図','食品生産'],['mill-materials','製粉台・材料待ち','食品生産'],['mill-ready','製粉台・準備完了','食品生産'],['mill-active','製粉台・加工中','食品生産'],['mill-paused','製粉台・中断中','食品生産'],['oven','かまど','食品生産'],['oven-plan','かまど・設計図','食品生産'],['oven-materials','かまど・材料待ち','食品生産'],['oven-ready','かまど・準備完了','食品生産'],['oven-active','かまど・加工中','食品生産'],['oven-paused','かまど・中断中','食品生産'],
 ['farm-empty','小麦畑・耕地／収穫後','農業'],['farm-sown','小麦・播種直後','農業'],['farm-sprout','小麦・発芽','農業'],['farm-growing','小麦・生育中','農業'],['farm-ripening','小麦・出穂','農業'],['farm-mature','小麦・成熟','農業'],['farm-dead','小麦・枯死','農業'],
 ['temple','古代神殿','遺跡'],['ruins','崩壊した回廊','遺跡'],['shrine','森の祠','遺跡'],['plaza','石像の広場','遺跡'],['statue','石像','遺跡'],['stone','石柱','遺跡'],['bridge','木製の橋','地物'],['crystalGarden','水晶の庭園','地物'],['waterfall','白霧の滝','地物'],['fern','シダ','植生'],['reed','葦','植生'],['lantern','ランタン','地物']
];
// Developer-only design studies. No construction, room, inventory or save state.
// Released game omits this entire renderer. Runtime assets retain their real native scale.
const INTERIOR_STUDIES=Object.freeze([
 ['table','木製テーブル','家具試作'],['chair','木製椅子','家具試作'],['shelf','収納棚','家具試作'],
 ['window','木枠の窓','建築試作'],['room-cutaway','室内・手前の壁を透過','室内試作'],['room-walls','室内・壁を通常表示','室内試作']
]);
function renderInteriorStudy(g,kind,w,h,drawAsset){
  if(!INTERIOR_STUDIES.some(s=>s[0]===kind))return false;
  const ink={dark:'#493a2d',shade:'#6f5037',mid:'#986c45',light:'#be9661',edge:'#d0b281',glass:'#759b9b',glassHi:'#b4d5c9',ground:'#304b37'};
  const P=(x,y)=>(u,v,z=0)=>[x+u-v,y+(u+v)*.5-z];
  function poly(points,fill,stroke=null){
    g.beginPath();g.moveTo(Math.round(points[0][0]),Math.round(points[0][1]));
    for(let i=1;i<points.length;i++)g.lineTo(Math.round(points[i][0]),Math.round(points[i][1]));g.closePath();
    if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=1;g.stroke();}
  }
  function line(p,q,c){g.beginPath();g.moveTo(Math.round(p[0]),Math.round(p[1]));g.lineTo(Math.round(q[0]),Math.round(q[1]));g.strokeStyle=c;g.lineWidth=1;g.stroke();}
  function ip(p,points,c,s=null){poly(points.map(a=>p(...a)),c,s);}
  function block(p,u,v,U,V,z,Z,top=ink.light,left=ink.mid,right=ink.shade){
    ip(p,[[u,V,z],[U,V,z],[U,V,Z],[u,V,Z]],left,ink.dark);
    ip(p,[[U,v,z],[U,V,z],[U,V,Z],[U,v,Z]],right,ink.dark);
    ip(p,[[u,v,Z],[U,v,Z],[U,V,Z],[u,V,Z]],top,ink.dark);
    line(p(u,V,Z),p(U,V,Z),ink.edge);
  }
  function furniture(p,id){
    if(id==='table'){
      for(const u of [-10,7])for(const v of [-8,5])block(p,u,v,u+3,v+3,0,16);
      block(p,-10,5,10,8,8,10,ink.mid,ink.shade,ink.dark);
      block(p,-12,-9,12,9,16,19);
      for(const v of [-4,1,6])line(p(-11,v,19.2),p(11,v,19.2),ink.shade);
      for(const u of [-9,1])line(p(u,-6,19.2),p(u+6,-6,19.2),ink.edge);
    }else if(id==='chair'){
      for(const u of [-6,4])for(const v of [-6,4])block(p,u,v,u+2,v+2,0,9);
      block(p,-7,-7,7,7,9,11);
      for(const v of [-6,4])block(p,-7,v,-5,v+2,11,25);
      for(const z of [16,21])block(p,-7,-6,-5,6,z,z+3);
    }else if(id==='shelf'){
      block(p,-10,-6,10,-4,4,27,ink.mid,ink.shade,ink.dark);
      for(const u of [-10,8])block(p,u,-6,u+2,6,0,28);
      for(const z of [3,14,25])block(p,-10,-6,10,6,z,z+2);
      // Decorative bowls, not stored goods.
      for(const [u,z,c] of [[-5,5,'#9eac98'],[1,16,'#c5ae85'],[5,5,'#ac895e']])block(p,u,-2,u+4,3,z,z+4,c,ink.shade,ink.dark);
    }else if(id==='window'){
      block(p,-12,-4,12,4,0,15,ink.mid,ink.shade,ink.dark);
      block(p,-12,-4,12,4,32,42,ink.light,ink.mid,ink.shade);
      block(p,-12,-4,-7,4,15,32);block(p,7,-4,12,4,15,32);
      block(p,-8,-4,8,4,14,17);block(p,-8,-4,8,4,30,33);
      ip(p,[[-7,3.8,17],[7,3.8,17],[7,3.8,30],[-7,3.8,30]],ink.glass,ink.dark);
      line(p(0,4,17),p(0,4,30),ink.dark);line(p(-7,4,24),p(7,4,24),ink.dark);
      line(p(-6,4.1,28),p(-2,4.1,28),ink.glassHi);line(p(2,4.1,28),p(6,4.1,28),ink.glassHi);
      for(const u of [-11,8]){block(p,u,4,u+3,6,17,30,ink.mid,ink.light,ink.shade);for(const z of [21,26])line(p(u,6,z),p(u+3,6,z),ink.shade);}
    }
  }
  g.clearRect(0,0,w,h);g.imageSmoothingEnabled=false;
  if(!kind.startsWith('room-')){
    const p=P(w/2,h-24);
    ip(p,[[-12,-12,0],[12,-12,0],[12,12,0],[-12,12,0]],ink.ground);
    furniture(p,kind);return true;
  }
  const cutaway=kind==='room-cutaway',cx=w/2,cy=h/2+24;
  const tile=(u,v)=>[cx+(u-v)*24,cy+(u+v-4)*12];
  for(let depth=0;depth<=8;depth++)for(let u=0;u<=4;u++){
    const v=depth-u;if(v<0||v>4)continue;drawAsset('floor',...tile(u,v));
  }
  for(let depth=0;depth<=8;depth++)for(let u=0;u<=4;u++){
    const v=depth-u;if(v<0||v>4)continue;
    const [x,y]=tile(u,v),p=P(x,y),edge=u===0||v===0||u===4||v===4,front=u===4||v===4;
    if(edge){
      if(v===4&&u===2){drawAsset(cutaway?'door-cutaway':'door-closed',x,y);continue;}
      if(u===2&&v===0){furniture(p,'window');continue;}
      const id=u===0||u===4?'wall-v':'wall';
      drawAsset(cutaway&&front?id+'-cutaway':id,x,y);
      // Cosmetic corner posts, a part of this layout study only.
      if((u===0||u===4)&&(v===0||v===4))block(p,-4,-4,4,4,0,cutaway&&front?8:42,ink.mid,ink.shade,ink.dark);
      continue;
    }
    if(u===1&&v===1)drawAsset('bed',x,y);
    else if(u===1&&v===2)furniture(p,'shelf');
    else if(u===3&&v===1)drawAsset('mill',x,y);
    else if(u===3&&v===2)drawAsset('oven',x,y);
    else if(u===2&&v===2)furniture(p,'table');
    else if(u===2&&v===3)furniture(p,'chair');
    else if(u===2&&v===1)drawAsset('person',x,y);
  }
  return true;
}
// Fixed lighting comparisons call the production renderer. Seasonal samples
// are developer-only art prototypes: no calendar, crop or temperature changes.
const LIGHT_STUDIES=Object.freeze([
 ['night','月明かり・局所光なし'],['camp','焚き火・暖色'],['lantern','ランタン・暖色'],['crystal','水晶・寒色'],['oven','稼働中かまど・暖色']
]);
const SEASON_STUDIES=Object.freeze([['spring','春・若葉と花'],['summer','夏・深い緑'],['autumn','秋・紅葉と落ち葉'],['winter','冬・積雪と枯れ枝']]);
function renderSeasonStudy(g,kind,w,h){
  if(!SEASON_STUDIES.some(s=>s[0]===kind))return false;
  const pal={
    spring:{ground:['#8eaa67','#9cb675','#829e60'],grass:'#668c55',leaf:['#4b7049','#729b5a','#9ebe73','#c7d694'],bark:'#6f5541',accent:'#e4bdc7'},
    summer:{ground:['#718f55','#7f9d5c','#69874f'],grass:'#4a7346',leaf:['#294c3c','#416e42','#699749','#98b462'],bark:'#68503b',accent:'#e2d091'},
    autumn:{ground:['#a5945f','#b3a16a','#918651'],grass:'#8a774e',leaf:['#734a39','#a3603d','#c78d4c','#e5b562'],bark:'#72513c',accent:'#c56e40'},
    winter:{ground:['#b5c7c3','#c6d5d0','#9fbbb8'],grass:'#839b99',leaf:['#536b66','#6d8780','#a3b9b3','#e2ece5'],bark:'#746b62',accent:'#e7efeb'}
  }[kind];
  const cx=w/2,cy=h-47;
  const hash=(x,y,s)=>{let a=Math.imul(x+71,374761393)^Math.imul(y+113,668265263)^Math.imul(s+13,1274126177);a=Math.imul(a^(a>>>13),1274126177);return ((a^(a>>>16))>>>0)/4294967296;};
  const rect=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(a)),Math.max(1,Math.round(b)));};
  function poly(points,c){g.beginPath();g.moveTo(Math.round(points[0][0]),Math.round(points[0][1]));for(let i=1;i<points.length;i++)g.lineTo(Math.round(points[i][0]),Math.round(points[i][1]));g.closePath();g.fillStyle=c;g.fill();}
  function line(x,y,X,Y,c,width=1){g.beginPath();g.moveTo(Math.round(x),Math.round(y));g.lineTo(Math.round(X),Math.round(Y));g.strokeStyle=c;g.lineWidth=width;g.stroke();}
  const p=(u,v)=>[cx+(u-v)*24,cy+(u+v-2)*12];
  g.clearRect(0,0,w,h);g.imageSmoothingEnabled=false;
  // Same native 48×24 tile scale as game. Hand-placed path through a 3×3 patch.
  for(let sum=0;sum<=4;sum++)for(let u=0;u<3;u++){
    const v=sum-u;if(v<0||v>=3)continue;const [x,y]=p(u,v),base=pal.ground[(u+v)%3],path=u===2;
    poly([[x-24,y],[x,y-12],[x+24,y],[x,y+12]],path?(kind==='winter'?'#aab8b2':'#b29a72'):base);
    for(let j=0;j<8;j++){
      const ox=Math.floor(hash(u,v,j)*30-15),oy=Math.floor((hash(v,j,u)*2-1)*(8-Math.abs(ox)*.29));
      rect(x+ox,y+oy,2+j%2,1,path?(kind==='winter'?'#d9e4df':'#8e7856'):pal.grass);
      if(!path&&j%3===0){rect(x+ox,y+oy-2,1,2,pal.grass);if(kind==='spring'||kind==='autumn')rect(x+ox-1,y+oy-3,3,2,pal.accent);}
    }
  }
  function tree(x,y,small=false){
    const k=small?.67:1,tx=x,ty=y;
    poly([[tx-8*k,ty],[tx-4*k,ty-5*k],[tx-3*k,ty-46*k],[tx-6*k,ty-60*k],[tx,ty-68*k],[tx+4*k,ty-50*k],[tx+4*k,ty-6*k],[tx+10*k,ty]],pal.bark);
    line(tx-1*k,ty-3*k,tx-1*k,ty-55*k,kind==='winter'?'#b1a89b':'#a27c53',2);
    for(const [dx,dy,X,Y] of [[0,-24,-21,-46],[0,-31,22,-54],[-1,-42,-16,-70],[1,-46,12,-78]]){
      line(tx+dx*k,ty+dy*k,tx+X*k,ty+Y*k,pal.bark,3);
      if(kind==='winter'){line(tx+X*k,ty+Y*k,tx+(X-7)*k,ty+(Y-10)*k,pal.bark,1);rect(tx+X*k-2,ty+Y*k-1,5,2,pal.accent);}
    }
    const clusters=kind==='winter'?[[-18,-46,13,6],[17,-54,12,5],[-13,-69,10,5],[10,-78,9,4]]:[[-23,-43,20,16],[23,-46,22,18],[-21,-63,22,18],[20,-65,20,20],[-6,-74,24,20],[9,-86,18,17],[-2,-55,27,18]];
    for(const [i,[ox,oy,rx,ry]] of clusters.entries()){
      const x0=tx+ox*k,y0=ty+oy*k,points=[];
      for(let j=0;j<10;j++){const a=j*Math.PI/5,r=.84+hash(i,j,kind.length)*.24;points.push([x0+Math.cos(a)*rx*k*r,y0+Math.sin(a)*ry*k*r]);}
      poly(points,pal.leaf[0]);poly(points.map(([xx,yy])=>[x0+(xx-x0)*.82,y0+(yy-y0)*.72-2*k]),pal.leaf[1]);
      for(let j=0;j<11;j++){
        const a=hash(j,i,17)*Math.PI*2,r=Math.sqrt(hash(i,j,31))*.78;
        const X=x0+Math.cos(a)*rx*k*r,Y=y0+Math.sin(a)*ry*k*r-2*k;
        rect(X,Y,3*k,2*k,pal.leaf[j%3===0?3:2]);
        if(kind==='spring'&&j%4===0)rect(X,Y-1,2,2,pal.accent);
      }
    }
  }
  tree(...p(0,0),true);tree(...p(1,1),false);
  for(let i=0;i<12;i++){
    const [x,y]=p(i%2,2),ox=Math.round(hash(i,3,53)*28-14),oy=Math.round(hash(5,i,27)*12-6);
    if(kind==='autumn'){rect(x+ox,y+oy,3,1,pal.accent);rect(x+ox+1,y+oy+1,2,1,pal.leaf[3]);}
    else if(kind==='winter'){rect(x+ox,y+oy,5,2,pal.leaf[3]);}
    else if(i%2===0){rect(x+ox,y+oy-2,1,3,pal.grass);rect(x+ox-1,y+oy-3,3,2,pal.accent);}
  }
  return true;
}
const esc=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number.isFinite(n)?n.toLocaleString('ja-JP'):'—';
const pct=n=>Number.isFinite(n)?Math.round(n)+'%':'—';
const pos=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)?Math.floor(p.x)+', '+Math.floor(p.y):'—';
const labels={flour:'小麦粉',production:'生産',mill:'製粉台',oven:'かまど',grain:'小麦',farm:'農業',sow:'種まき',harvest:'収穫',wood:'木材',stone:'石材',food:'食料',water:'飲水',off:'休業',build:'建築',camp:'野営地',gather:'採集',deliver:'運搬',eat:'食事',drink:'飲水',rest:'休息',buildDeliver:'資材運搬',buildWork:'施工'};
const tr=values=>'<tr>'+values.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>';
function table(headers,rows){return '<div class="dev-table-wrap"><table><thead><tr>'+headers.map(x=>'<th scope="col">'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+(rows.length?rows.join(''):'<tr><td colspan="'+headers.length+'">該当データなし</td></tr>')+'</tbody></table></div>';}
// These two studies never enter the colony, its roster or the release file.
function studyWings(c,kind,t,dir,night){
  const g=c.getContext('2d'),bird=kind==='bluebird',flap=[0,1,2,3,3,2,1,0][t];
  const x=40+Math.round(Math.cos(dir*Math.PI/4)*3),y=26+Math.round(Math.sin(t*Math.PI/4)*2);
  const colors={x:'#1b2937',s:'#1f475d',b:'#26809b',l:'#57c6ce',w:'#fff2c6',m:'#ab4940',r:'#e77a3b',y:'#ffcc58'};
  function dab(u,v,ink){g.fillStyle=colors[ink];g.fillRect(x+u,y+v,1,1);}
  function stamp(u,v,rows){rows.forEach((row,j)=>{for(let i=0;i<row.length;i++)if(row[i]!=='.')dab(u+i,v+j,row[i]);});}
  for(let j=0;j<58;j++){
    g.fillStyle=j<30?'#86bfc3':j<38?'#628268':'#6a924c';g.fillRect(0,j,80,1);
  }
  for(let j=0;j<80;j++){
    const h=Math.floor(Math.sin(j*.2+dir)*3+Math.sin(j*2)*1.5);
    g.fillStyle='#547665';g.fillRect(j,29+h,1,6-h);
    g.fillStyle=j%2?'#54783e':'#9aa858';g.fillRect(j,44+(j*79)%14,2,2);
    if(j%7===0){g.fillStyle=j%3?'#fee78a':'#f7edd0';g.fillRect(j,43+(j*79)%14,2,2);}
  }
  g.save();if(dir>=3&&dir<=5){g.translate(80,0);g.scale(-1,1);}
  if(bird){
    stamp(-10,-4,['........xxxxx','.......xllbbbx','xxx...xbbsbwxx','xbbsxxbbbsbxxxy','.xsbbllbbbsrry','xxssssbbssrwy','.xxx..xsswwx','.......xxxx']);
    const wings=[['xx','xbsx','xllbsx','.xllbsx','..xssbbx','...xssbbx','....xsssx'],['xx','xllbsxx','.xsllbbxx','..xxssssx'],['....xxxxx','..xllbbbx','xsbbsssx','xxxxxxx'],['.....xxxx','....xblbx','...xsbbx','..xsbsx','.xsbsx','xxssx','xxx']];
    stamp(-9,[-7,-3,0,0][flap],wings[flap]);
  }else{
    for(const side of [-1,1]){
      const w=[7,6,3,1][flap];
      for(let j=-6;j<=5;j++)for(let i=1;i<=w;i++){
        const r=i/w;if(r>(j<1?.98-j*.06:.86)-Math.abs(j-1)*.025&&i>1||j<r*-4-2||j>6-r*3)continue;
        dab(side*i,j,r>.78||j===1||j===-5?'x':r>.48||j===-3?'r':'y');
        if(r>.74&&(j===-3||j===3))dab(side*i,j,'w');
      }
      dab(side,-3,'x');dab(2*side,-4,'x');
    }
    for(let j=-2;j<=3;j++)dab(0,j,'x');
  }
  g.restore();
  if(night){g.fillStyle="#16274373";g.fillRect(0,0,80,58);}
}
// A neutral stretch of the old road, with one shared backdrop for each
// lighting condition. The sprite is rendered at native scale over it.
const changingRoom=[];
function drawFittingRoom(g,night,doc){
  const i=Number(night);
  if(changingRoom[i]){g.drawImage(changingRoom[i],0,0);return;}
  const c=doc.createElement('canvas');c.width=96;c.height=60;
  const b=c.getContext('2d');
  function dot(x,y,w,h,ink){b.fillStyle=ink;b.fillRect(Math.floor(x),Math.floor(y),w,h);}
  const sky=night?['#192b44','#263c54','#344d61','#435b6a']:['#95b8b5','#a8c6bb','#c2d3ba','#d9dab6'];
  sky.forEach((ink,n)=>dot(0,n*7,96,7,ink));
  for(let k=0;k<14;k++)dot(k*31%96,k*37%19,night?1:5+(k*7)%13,1,night?'#c8deb9':'#f4e7be80');
  for(let x=0;x<96;x++){
    const y=20+Math.sin(x*.103)*4+Math.sin(x*.39)*1.6+(x*29%5)*.34;
    dot(x,y,1,27,night?'#2a4655':'#86a79c');
    dot(x,29+Math.sin(x*.129+1.7)*4,1,18,night?'#203a45':'#65897e');
  }
  for(let k=0;k<34;k++){
    const x=k*71%96,h=5+k*31%9,y=35-(k*13%5)+Math.floor(6*Math.sin(x*.034));
    const ink=night?'#192f39':'#4e7265';
    for(let z=0;z<h;z++){
      const w=Math.floor(z*.23+z%4*.32);
      dot(x-w,y-h+z,1+w*2,11,ink);
    }
  }
  dot(0,42,96,18,night?'#243e3f':'#738755');dot(0,48,96,12,night?'#445059':'#b29872');
  for(let x=0;x<96;x++){
    const edge=44+Math.floor(4*Math.abs(x-48)/48)+x*37%3;
    dot(x,edge,1,6,night?'#3e4c53':'#b29872');
  }
  for(let j=0;j<120;j++){
    const x=j*59%96,y=45+j*23%15;
    dot(x,y,1+j%3,1,j%2?'#1b28332b':'#ffeba02f');
  }
  for(const x of [0,86]){
    dot(x,0,10,48,night?'#162431':'#403c31');
    dot(x+1,0,6,46,night?'#2e3941':'#735942');
    dot(x+1,0,1,46,night?'#3e4750':'#997552');
    for(const y of [5,39,43]){
      dot(x, y,10,3,night?'#0d1a22':'#373831');
      dot(x+1,y,8,1,night?'#364451':'#888065');
    }
    for(let j=0;j<18;j++)dot(x-2+j*11%15,51-(j*11%7),1+j%2,2+j%6,night?'#162d31':j%2?'#637e43':'#395840');
  }
  dot(37,53,22,3,'#1e2a2e55');dot(40,52,16,5,'#192d313e');
  changingRoom[i]=c;g.drawImage(c,0,0);
}
const guideStyle=`
#developer-tools .enemy-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:14px 0}
#developer-tools .enemy-tabs b{font-size:12px;margin-left:5px;color:#eac584}
#developer-tools .enemy-tabs button[aria-pressed=true]{background:#365649;border-color:#f2c774;color:#fff2cb}
#developer-tools .enemy-gallery{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.35fr);gap:18px;align-items:start}
#developer-tools .village-line{display:grid;gap:10px;margin:14px 0}
#developer-tools .village-line.moods{grid-template-columns:repeat(auto-fit,minmax(108px,1fr))}
#developer-tools .village-line.stock{grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));max-width:1110px;margin-inline:auto}
#developer-tools .village-line canvas{width:100%;height:auto;display:block;image-rendering:pixelated}
#developer-tools .village-line.moods figcaption{justify-content:center;padding:7px 0 2px}
#developer-tools .enemy-gallery.flights{grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));max-width:1100px}
#developer-tools .enemy-focus{margin:0;padding:6px;background:#142521;border:1px solid #b49a60;box-shadow:inset 0 0 0 3px #263b34}
#developer-tools .enemy-focus figcaption{display:flex;align-items:center;gap:10px;padding:10px;flex-wrap:wrap;color:#d7c595;font-size:13px}
#developer-tools .enemy-focus strong{font-size:20px;color:#ffdda1;margin-right:auto}
#developer-tools .enemy-gallery canvas{width:100%;height:auto;display:block;image-rendering:pixelated;cursor:inherit}
#developer-tools .enemy-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}
#developer-tools .enemy-grid.six{grid-template-columns:repeat(3,minmax(0,1fr))}
#developer-tools .enemy-grid button{padding:3px;min-width:0;display:block;border-radius:3px;line-height:1.4}
#developer-tools .enemy-grid span{display:block;font-size:13px;padding:6px 0;overflow-wrap:anywhere}
#developer-tools .enemy-grid button[aria-pressed=true]{color:#fff0bd;border-color:#ffcc70;background:#61482f;box-shadow:0 0 0 1px #efc77c}
#developer-tools .enemy-info{color:#bdd4c4;font-size:13px}
@media(max-width:1000px){#developer-tools .enemy-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:720px){#developer-tools .enemy-gallery{grid-template-columns:minmax(0,1fr);gap:10px}#developer-tools .enemy-tabs button{padding:6px}}

#developer-tools .guide-tabs{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:14px}
#developer-tools .guide-tabs button{font-size:15px;padding:9px 18px;border-radius:3px}
#developer-tools .guide-tabs button[data-sheet][aria-pressed=true]{background:#dec18a;color:#222f2b;border-color:#f4d9a5;font-weight:bold}
#developer-tools .field-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;margin:18px 0}
#developer-tools .field-plate{margin:0;padding:8px;border:1px solid #4d6557;background:#1c322e;box-shadow:0 3px #0d1719}
#developer-tools .field-plate canvas{display:block;image-rendering:pixelated;width:100%;height:auto;max-width:320px;cursor:default;margin:auto}
#developer-tools .field-plate figcaption{display:flex;align-items:center;justify-content:space-between;gap:5px;padding:11px 6px 5px;color:#f6d69c;font-weight:bold;font-size:17px}
#developer-tools .field-plate small{font-size:13px;font-weight:normal;color:#bfccba}
#developer-tools .wardrobe-set{grid-template-columns:repeat(4,minmax(0,1fr))}
#developer-tools .wardrobe-set canvas{width:100%;height:auto;aspect-ratio:8/5}
#developer-tools .wares{grid-template-columns:repeat(auto-fit,minmax(114px,1fr));gap:10px}
#developer-tools .wares canvas{width:72px;height:72px;margin:6px auto}
#developer-tools .wares figcaption{justify-content:center;font-size:15px}
#developer-tools .wildlife-set{grid-template-columns:repeat(3,minmax(0,1fr))}
@media(min-width:1120px){
#developer-tools .wildlife-set{grid-template-columns:repeat(6,minmax(0,1fr))}
#developer-tools .wildlife-set figcaption{padding:8px 1px 4px;font-size:16px}
#developer-tools .wildlife-set small{font-size:12px}
}
#developer-tools .enemy-set,#developer-tools .wildlife-set.enlarged{grid-template-columns:repeat(3,minmax(0,1fr))}
#developer-tools [data-frame]{min-width:3em;font-variant-numeric:tabular-nums;color:#f6d69c}
#developer-tools .study-list{display:grid;grid-template-columns:repeat(2,minmax(0,250px));gap:14px}
@media(max-width:700px){
#developer-tools .field-grid.enemy-set,#developer-tools .wildlife-set.enlarged{grid-template-columns:1fr}
#developer-tools .field-plate figcaption{flex-wrap:wrap}
}
@media(max-width:920px){#developer-tools .field-grid{grid-template-columns:repeat(auto-fit,minmax(165px,1fr))}
#developer-tools .wares{grid-template-columns:repeat(auto-fit,minmax(100px,1fr))}}
`;

const css=[guideStyle,
 '#developer-tools{--bg:#152321;--panel:#1e302b;--line:#41564b;--accent:#d5bb80;--text:#e8e9db;--muted:#a8baad;position:fixed;inset:0 0 auto;z-index:20;background:var(--bg);color:var(--text);font-family:"Yu Gothic",Meiryo,"Noto Sans JP",system-ui,sans-serif;font-size:14px;line-height:1.5;box-shadow:0 2px 10px #0006;}',
 '#developer-tools *{box-sizing:border-box} #developer-tools [hidden]{display:none!important}',
 '#dev-header{min-height:52px;display:flex;align-items:end;gap:12px;padding:8px 14px 0;border-bottom:1px solid var(--line);background:var(--bg);flex-wrap:wrap;}',
 '.dev-brand{align-self:center;display:flex;align-items:center;gap:8px;margin-right:3px;font-weight:700;letter-spacing:.04em;white-space:nowrap}.dev-brand small{font-size:10px;color:var(--accent);border:1px solid #766848;padding:1px 5px;border-radius:3px}',
 '#dev-tabs{display:flex;gap:4px;align-items:end;flex:1;min-width:0}.dev-tab{border:1px solid var(--line);border-bottom:0;background:#25362f;color:#c5d0c3;border-radius:5px 5px 0 0;padding:8px 18px;font:inherit;white-space:nowrap;cursor:pointer}.dev-tab[aria-selected="true"]{background:#394b38;color:#f6e3ae;border-color:#8c996d;box-shadow:inset 0 2px var(--accent);font-weight:700}.dev-tab:hover{background:#405148}.dev-head-note{align-self:center;color:var(--muted);font-size:11px;padding-bottom:3px;white-space:nowrap}',
 '#dev-panel{position:fixed;inset:var(--dev-header,52px) 0 0;background:#12201d;overflow:auto;overscroll-behavior:contain;padding:20px 24px 32px;scrollbar-color:#516758 #172522;}',
 '.dev-content{max-width:1500px;margin:auto}.dev-title{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:18px}.dev-title h1{font-size:25px;margin:0 0 5px;color:#f3e5bd}.dev-title p{margin:0;color:var(--muted);font-size:13px}.dev-controls{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.dev-controls label[hidden]{display:none}.dev-controls label{display:flex;align-items:center;gap:6px;color:#c6d3c7;white-space:nowrap}',
 '#developer-tools button:not(.dev-tab),#developer-tools select{font:inherit;color:var(--text);background:#31463a;border:1px solid #64765f;padding:7px 10px;border-radius:4px;cursor:pointer}#developer-tools button:not(.dev-tab):hover{background:#435740}#developer-tools button:focus-visible,#developer-tools select:focus-visible,#developer-tools input:focus-visible{outline:2px solid #e6cd8d;outline-offset:2px}',
 '.dev-status{color:#cdd8c7;font-size:12px;white-space:nowrap}.dev-section{margin-top:24px}.dev-section h2{font-size:17px;margin:0 0 10px;color:#eadbb1}.dev-muted{font-size:12px;color:var(--muted)}',
 '.dev-card{background:var(--panel);border:1px solid var(--line);border-radius:7px;padding:13px;min-width:0}.dev-card h2,.dev-card h3{margin:0 0 6px;color:#f2e5c2;font-size:16px}.dev-card p{font-size:13px;color:#b8c9ba;margin:6px 0}.dev-chip{display:inline-block;border:1px solid #71815c;color:#e1cd97;padding:2px 6px;border-radius:3px;font-size:12px;margin-right:6px}',
 '.dev-character-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.dev-char-row{display:grid;grid-template-columns:260px minmax(0,1fr);gap:12px}.dev-sprite-field{height:248px;background:repeating-linear-gradient(135deg,#253b2c 0 14px,#293f30 14px 28px);border:1px solid #4c6250;border-radius:4px;display:flex;align-items:center;justify-content:center;gap:12px}.dev-sprite-field figure,.dev-frames figure{margin:0;text-align:center}.dev-sprite-field figcaption,.dev-frames figcaption{font-size:10px;color:#c6d4c3}.dev-sprite-field canvas,.dev-frames canvas{display:block;width:48px;height:56px;image-rendering:pixelated;cursor:default;margin:auto}.dev-sprite-field canvas[data-large]{width:192px;height:224px}.dev-frames canvas{width:96px;height:112px}.dev-frames{display:flex;gap:12px;align-items:center;justify-content:space-around;padding:7px 4px;margin:9px 0;background:#182a23;border-radius:4px;flex-wrap:wrap}.dev-swatch{display:inline-block;width:16px;height:16px;margin-right:4px;border:1px solid #ffffff28;border-radius:2px;vertical-align:middle}.dev-try{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px}.dev-try button{font-weight:600}.dev-applied{font-size:12px;color:#dfcc96}',
 '.dev-face-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(235px,1fr));gap:12px}.dev-face-card{display:flex;flex-direction:column}.dev-face-card p{flex:1;min-height:39px}.dev-face-visual{height:130px;display:flex;align-items:center;justify-content:center;gap:12px;background:#2c4534;border:1px solid #4b6651;border-radius:4px;margin-top:5px}.dev-face-visual figure{margin:0;text-align:center}.dev-face-visual canvas{display:block;width:48px;height:56px;margin:auto;image-rendering:pixelated;cursor:default}.dev-face-visual canvas[data-head]{width:126px;height:96px}.dev-face-visual figcaption{font-size:11px;color:#c6d4c3;margin-top:4px}.dev-face-card .dev-try{margin-top:4px}.dev-face-card .dev-try button{width:100%;font-size:12px}',
 '.dev-individual-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px}.dev-individual-visual{height:184px;display:flex;align-items:center;justify-content:center;gap:5px;background:#2c4534;border-radius:4px}.dev-individual-visual canvas{width:144px;height:168px;image-rendering:pixelated;cursor:default}.dev-motion-grid{display:grid;grid-template-columns:repeat(8,minmax(64px,1fr));gap:6px;margin:8px 0;overflow:auto}.dev-motion-grid figure{margin:0;text-align:center;background:#263c2e;border:1px solid #4b6651;border-radius:4px;padding:5px 0}.dev-motion-grid canvas{display:block;width:96px;height:112px;max-width:100%;object-fit:contain;image-rendering:pixelated;margin:auto;cursor:default}.dev-motion-grid figcaption{font-size:11px;color:#d9e0cd}',
 '.dev-light-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}.dev-light-pair{display:grid;grid-template-columns:1fr 1fr;gap:4px}.dev-light-pair figure{margin:0;text-align:center}.dev-light-pair canvas{width:100%;height:auto;display:block;image-rendering:pixelated;background:#182b35;border:1px solid #41564b}.dev-light-pair figcaption{font-size:11px;color:#a8baad}.dev-season-card canvas{display:block;width:220px;height:auto;max-width:100%;margin:auto;image-rendering:pixelated;background:#273c2e;border:1px solid #455e4b}',
 '.dev-interior-rooms{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:12px}.dev-interior-room canvas{display:block;width:360px;height:auto;max-width:100%;image-rendering:pixelated;background:#304536;border:1px solid #455e4b;margin:auto}.dev-interior-room p{font-size:12px;color:#b7c9b7}',
 '.dev-building-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(178px,1fr));gap:10px}.dev-building-card canvas{width:168px;height:156px;max-width:100%;object-fit:contain;background:#273c2e;border:1px solid #455e4b;border-radius:4px;image-rendering:pixelated;cursor:default;margin:0 auto 8px}.dev-building-card h3{font-size:14px}.dev-building-card p{font-size:11px;margin:3px 0}',
 '.dev-table-wrap{overflow:auto;border:1px solid var(--line);border-radius:5px}.dev-table-wrap table{width:100%;border-collapse:collapse;text-align:left;font-size:13px;white-space:nowrap}.dev-table-wrap th{background:#293d32;color:#d6e0cb;font-weight:600}.dev-table-wrap td,.dev-table-wrap th{padding:8px 10px;border-bottom:1px solid #354b40}.dev-table-wrap tr:last-child td{border-bottom:0}.dev-table-wrap tbody tr:nth-child(even){background:#1c2c26}',
 '.dev-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px}.dev-metric{background:var(--panel);border:1px solid var(--line);padding:12px;border-radius:5px}.dev-metric span{font-size:12px;color:var(--muted);display:block}.dev-metric strong{font-size:23px;color:#f1e4b9;font-weight:600;font-variant-numeric:tabular-nums}.dev-info-cols{display:grid;grid-template-columns:1fr 1fr;gap:16px}.dev-release-link{color:#d5bd84;text-decoration:underline}',
 '@media(max-width:900px){.dev-head-note{display:none}.dev-character-grid{grid-template-columns:1fr}#dev-panel{padding:14px}.dev-info-cols{grid-template-columns:1fr}.dev-tab{padding:8px 12px}}',
 '@media(max-width:600px){#dev-header{padding:5px 6px 0;gap:4px}.dev-brand{font-size:11px}#dev-tabs{flex:0 0 100%;gap:3px}.dev-tab{flex:1;padding:7px 4px;font-size:12px;text-align:center}.dev-title h1{font-size:20px}.dev-char-row{grid-template-columns: minmax(0,1fr)}.dev-sprite-field{gap:4px}.dev-frames{gap:5px}.dev-frames canvas{width:72px;height:84px}.dev-building-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.dev-info-cols{display:block}}'
].join('\n');
function createWorkspace(game,doc,win){
  if(!game?.developerInfo?.()||doc.getElementById('developer-tools'))return null;
  const art=createCharacterArt(doc,win.GritCharacterArt);win.__devCharacterArt=art;
  let active='game',live=false,targetId='player',face='front',previewPose='idle',animTick=0,headerHeight=52;
  const root=doc.createElement('div');root.id='developer-tools';
  const style=doc.createElement('style');style.textContent=css;doc.head.appendChild(style);
  root.innerHTML='<header id="dev-header"><div class="dev-brand">GRIT-LAND <small>DEV</small></div><nav id="dev-tabs" role="tablist" aria-label="開発専用タブ">'+TABS.map(([id,label])=>'<button id="dev-tab-'+id+'" class="dev-tab" type="button" data-tab="'+id+'" role="tab" aria-controls="dev-panel" aria-selected="'+(id==='game')+'" tabindex="'+(id==='game'?'0':'-1')+'">'+label+'</button>').join('')+'</nav><span class="dev-head-note">開発専用 · 製品版では非表示</span></header><section id="dev-panel" role="tabpanel" aria-label="開発情報" hidden></section>';
  doc.body.appendChild(root);
  const header=root.querySelector('#dev-header'),panel=root.querySelector('#dev-panel');
  let wiki=null;
  function syncLayout(){
    headerHeight=Math.ceil(header.getBoundingClientRect().height)||52;
    root.style.setProperty('--dev-header',headerHeight+'px');
    game.configureDeveloperView(active,headerHeight,live);
  }
  function controls(){
    return '<div class="dev-controls"><label><input type="checkbox" data-live-run '+(live?'checked':'')+'> ゲーム進行を続ける</label><span class="dev-status" data-run-status></span></div>';
  }
  function top(title,description){return '<div class="dev-title"><div><h1>'+title+'</h1><p>'+description+'</p></div>'+controls()+'</div>';}
  function actorOptions(){
    return game.developerInfo().actors.map(a=>'<option value="'+esc(a.id)+'" '+(a.id===targetId?'selected':'')+'>'+esc(a.name)+'</option>').join('');
  }
  function frameCanvas(d,head=false){
    return '<canvas width="'+(head?21:FW)+'" height="'+(head?16:FH)+'" data-sprite="'+d.id+'" '+(head?'data-head':'data-anim')+' aria-label="'+esc(d.name)+(head?' 顔の拡大':' ゲーム実サイズ')+'"></canvas>';
  }
  const book=win.GritBestiary,plates=book?.create(doc),landscapes=new Map();
  let section=0,chosen=0;
  const sizes=['集落の襲撃に登場','外見の先行公開','外見の先行公開','外見の先行公開','以前の襲撃者'];
  function enemyList(){
    const tabs=book.groups.concat('旧デザイン').map((label,i)=>{
      const count=i===4?3:book.entries.filter(e=>e.group===i).length;
      return '<button data-section="'+i+'" aria-pressed="'+(section===i)+'">'+label+' <b>'+count+'</b></button>';
    }).join('');
    const list=section===4?['紅の頭巾','葡萄色の頭巾','朱の頭巾'].map((name,i)=>({index:34+i,name})):book.entries.filter(e=>e.group===section);
    return '<nav class="enemy-tabs" aria-label="敵の分類">'+tabs+'</nav><div class="enemy-gallery">'+
      '<figure class="enemy-focus"><canvas width="224" height="146" data-focus></canvas>'+
      '<figcaption><span data-index></span><strong data-name></strong><span data-size></span></figcaption></figure>'+
      '<div><div class="enemy-grid'+(section===3?' six':'')+'">'+list.map(e=>'<button data-entry="'+e.index+'" aria-pressed="'+(chosen===e.index)+'">'+
      '<canvas width="88" height="62" data-raider="'+e.index+'"></canvas><span>'+e.name+'</span></button>').join('')+
      '</div><p class="enemy-info">'+(section===0?'外見が変わっても、戦闘能力は同じです。':section===3?'先行公開。左の人影と大きさを比較できます。':section===4?'以前の襲撃者は待機と歩行に対応しています。':'本編の出現条件と能力は未設定です。')+'</p></div></div>';
  }
  function landscape(){
    const key=section*2+Number(night);
    if(landscapes.has(key))return landscapes.get(key);
    const c=doc.createElement('canvas');c.width=224;c.height=146;
    const g=c.getContext('2d'),r=(x,y,w,h,t)=>{g.fillStyle=t;g.fillRect(Math.floor(x),Math.floor(y),w,h);};
    let seed=567+section;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const sky=night?['#152344','#243661','#364875','#52628a','#8498a9']:section===3?
      ['#809fb1','#bdbdc1','#f1c39d','#ffda99','#fff0bf']:['#8ac2c6','#a5d2c7','#c3dfc7','#e7edc1','#fff0c5'];
    for(let i=0;i<5;i++)r(0,i*16,224,20,sky[i]);
    for(let j=-12;j<=12;j++){const w=Math.round(Math.sqrt(150-j*j));r(164-w,31+j,w*2,1,night?'#ecffe2':'#fff2b6');}
    for(let i=0;i<70;i++)r(rand()*224,rand()*65,night?1:4+Math.floor(rand()*26),1,night?'#fff4cc87':'#ffe9c556');
    for(let i=0;i<3;i++){
      const t=(night?['#354867','#253951','#16293c']:section===3?['#ae8b84','#897875','#586659']:['#82aaa0','#679475','#45725a'])[i];
      for(let x=0;x<224;x++){
        const y=62+i*14+Math.sin(x*.044+i*3)*9+Math.sin(x*.14)*3+rand()*3;
        r(x,y,1,62,t);
        if(i&&rand()<.22)for(let j=0;j<14;j++)r(x-j*.25,y+j-13,1+Math.floor(j*.5),3,t);
      }
      if(i===1)for(const x of [16,29,186,194]){
        const y=34+Math.floor(rand()*24);r(x,y,11,62,t);
        for(let k=0;k<3;k++)r(x+k*4,y-3,3,4,t);
        for(let k=0;k<3;k++)r(x+4,y+4+k*9,2,4,sky[3]);
      }
    }
    r(0,97,224,49,night?'#263b4b':section===3?'#a99763':'#99b65e');
    for(let i=0;i<1800;i++){
      const x=rand()*224,y=98+rand()*47;
      r(x,y,1+Math.floor(rand()*6),1,rand()>.46?'#38493232':'#ffe78b38');
    }
    for(let j=-12;j<=12;j++){
      const w=roundWidth(j);r(112-w,123+j,2*w,1,night?'#46535d':section===3?'#d5b57c':'#e0cc90');
    }
    function roundWidth(j){return Math.round(69*Math.sqrt(1-j*j/155));}
    for(let j=0;j<410;j++)r(50+rand()*124,114+rand()*19,1+Math.floor(rand()*4),1,rand()<.5?'#7453312e':'#ffe8a43c');
    for(let j=0;j<2;j++)for(let i=0;i<165;i++){
      const x=rand()*37,y=145-rand()*x*.58;
      r(j?224-x:x,y,2,24,rand()>.35?'#182831':'#324948');
    }
    if(!night)for(let j=0;j<48;j++){
      const x=5+rand()*214,y=106+rand()*38;
      if(x>43&&x<182&&y>109&&y<138)continue;
      r(x,y,1,3,'#637d44');r(x-1,y-1,3,2,j%3?'#fff4cb':'#ffc288');r(x,y,1,1,'#db9741');
    }
    landscapes.set(key,c);return c;
  }
  function paintEnemy(c,i,phase,focus){
    const e=book.entries[i],g=c.getContext('2d'),w=c.width,h=c.height;
    const a=e?plates.frame(i,orientation,enemyPose,phase,night,attackSlot):catalogue.raiderFrame(i-34,orientation,enemyPose==='idle'?8:phase);
    const base=e?a.height-12:44,large=e?.group===3,animal=e?.group===2;
    const scale=focus?(large?1:animal?2:2.5):(large?.5:1);
    const x=w/2,y=focus?122:52;
    g.imageSmoothingEnabled=false;g.drawImage(landscape(),0,0,w,h);
    if(focus&&large){
      const ref=plates.frame(0,1,'idle',0,night);
      // Crown / wing heights relative to a 34px standing human in the front-right idle pose.
      const ratio=[55,72,94,94,73,81][i-28]/(34*e.scale);
      g.globalAlpha=.72;g.drawImage(ref,26-ref.width*ratio/2,y-(ref.height-12)*ratio,ref.width*ratio,ref.height*ratio);g.globalAlpha=1;
    }
    const radius=focus?(animal?27:23):11;
    g.fillStyle='#17202888';g.fillRect(x-radius,y-1,radius*2,3);g.fillRect(x-radius*.7,y-2,radius*1.4,5);
    g.drawImage(a,Math.round(x-a.width*scale/2),Math.round(y-base*scale),Math.round(a.width*scale),Math.round(a.height*scale));
  }
  function updateMoves(){
    const control=panel.querySelector('[data-setting="attackSlot"]');
    if(!control)return;
    const e=book.entries[chosen];
    control.parentElement.hidden=!e||enemyPose!=='attack';
    control.innerHTML=e?e.attacks.map((a,i)=>'<option value="'+i+'">'+(i+1)+' · '+a.name+'</option>').join(''):'';
    control.value=String(attackSlot);
  }
  function updateEnemy(){
    updateMoves();
    const e=book.entries[chosen],b=panel.querySelector('[data-entry="'+chosen+'"]');
    for(const item of panel.querySelectorAll('[data-entry]'))item.setAttribute('aria-pressed',String(item===b));
    panel.querySelector('[data-index]').textContent=e?'No. '+String(chosen+1).padStart(2,'0'):'旧版';
    panel.querySelector('[data-name]').textContent=b.textContent;
    panel.querySelector('[data-size]').textContent=section===3?'人間の約'+e.scale+'倍':sizes[section];
    panel.querySelector('[data-focus]').setAttribute('aria-label',b.textContent+'の拡大表示');
  }
  const catalogue=game.fieldGuide;
  let cargoFill=2,span=2,attackSlot=0,sheet='people',orientation=1,enemyPose='walk',largeAnimals=false,animalPose='idle',sequence=true,night=false,walk=true;
  const dirs=['right','front-right','front','front-left','left','back-left','back','back-right'];
  const directions=['右','右下','下','左下','左','左上','上','右上'];
  function guideNav(){
    if(!catalogue)return '';
    return '<nav class="guide-tabs" aria-label="見本の種類">'+[['people','人物'],['community','暮らし'],['enemies','敵'],['flights','発射物'],['wildlife','動物'],['clothes','衣服・装備'],['goods','道具と産物']].map(([id,name])=>
      '<button data-sheet="'+id+'" aria-pressed="'+(sheet===id)+'">'+name+'</button>').join('')+'</nav>';
  }
  function flightGuide(){
    return top('発射物','本編の矢と投石をゆっくり再生します。向きや距離を変えて見比べられます。')+guideNav()+
      '<div class="dev-controls"><label>向き <select data-setting="orientation">'+directions.map((v,i)=>'<option value="'+i+'" '+(orientation===i?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+
      '<label>距離 <select data-setting="span">'+['近距離','中距離','遠距離'].map((v,i)=>'<option value="'+i+'" '+(span===i?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+
      '<label>照明 <select data-setting="night"><option value="day">昼</option><option value="night" '+(night?'selected':'')+'>夜</option></select></label>'+
      '<label><input data-setting="sequence" type="checkbox" '+(sequence?'checked':'')+'> アニメーション</label>'+
      '<button data-action="next-frame">1コマ進む</button><span data-frame></span></div>'+
      '<div class="enemy-gallery flights">'+['弓矢','投石'].map((v,i)=>'<figure class="enemy-focus"><canvas width="224" height="146" data-flight="'+i+'" aria-label="'+v+'"></canvas><figcaption><strong>'+v+'</strong>'+(i?'攻城戦・着地の土ぼこり':'住民・命中のきらめき')+'</figcaption></figure>').join('')+'</div>';
  }
  function drawFlights(phase){
    const a=orientation*Math.PI/4,r=[30,53,77][span],dx=Math.round(r*Math.cos(a)),dy=Math.round(.27*r*Math.sin(a));
    const x=112-dx,y=110-dy,u=112+dx,v=110+dy;
    const info=game.developerInfo(),p=info.actors.find(q=>q.id===targetId)||info.actors[0],look=p.profile;
    for(const c of panel.querySelectorAll('[data-flight]')){
      const g=c.getContext('2d'),stone=+c.dataset.flight===1;
      g.imageSmoothingEnabled=false;g.drawImage(landscape(),0,0);
      const box=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
      for(const [cx,cy] of [[x,y],[u,v]])box(cx-11,cy-1,23,3,'#271f2255');
      if(stone){
        box(x-10,y-14,21,13,'#48352a');box(x-9,y-13,19,8,'#955e3d');
        for(let j=0;j<3;j++)box(x-9,y-13+j*4,19,1,'#d6a162');
        for(const z of [-1,1]){box(x+z*7-2,y-7,5,7,'#48352a');box(x+z*7-1,y-6,3,4,'#c58b4c');}
        box(x-1,y-21,3,8,'#4b382f');box(x+2,y-21,6,4,'#eb7653');
        for(let j=0;j<16;j++)box(u+Math.round(13*Math.cos(j*.393)),v+Math.round(5*Math.sin(j*.393)),2,1,'#ffdf84');
      }else{
        const enemy=plates.frame(0,(orientation+4)%8,phase>=21?'hit':'idle',phase>=21?Math.min(7,phase-21):phase%8,night);
        g.drawImage(enemy,u-enemy.width/2,v-enemy.height+12);
        art.draw(g,info.appearance[p.id]||look.faceId,x,y,dirs[orientation],phase<16?'bow-'+phase:'idle',night?'#899dc7':'#f4efd7',null,look.bodyId,look);
      }
      const start=stone?0:9,end=stone?25:21;
      const hand=stone?0:orientation>=3&&orientation<=5?-10:10;
      art.drawFlight(g,x+hand,y-(stone?18:Math.round(look.heightPx*.47)),u,v-(stone?0:16),(phase-start)/(end-start),stone,(phase-end)/7);
    }
  }
  const expressions=[['happy','上機嫌'],['hungry','空腹'],['tired','あくび'],['sleep','寝返り'],['fear','逃走'],['hurt','負傷'],['talk','会話'],['wipe','作業のあと']];
  const freightArt=[['hub','村の中心'],['hall','大型倉庫'],['cart','共有荷車']];
  function communityHTML(){
    const choose=(id,name,options,value)=>'<label>'+name+' <select data-setting="'+id+'">'+options.map((s,i)=>'<option value="'+i+'" '+(i===value?'selected':'')+'>'+s+'</option>').join('')+'</select></label>';
    return top('村の暮らし','人物の表情と物流の動きを見比べられます。見本の積載量は本編の在庫に影響しません。')+guideNav()+
      '<div class="dev-controls"><label>人物 <select data-actor>'+actorOptions()+'</select></label>'+
      choose('orientation','向き',directions,orientation)+choose('fill','積載量',['空','少量','満載'],cargoFill)+
      choose('twilight','照明',['昼','夜'],Number(night))+
      '<label><input data-setting="sequence" type="checkbox" '+(sequence?'checked':'')+'> アニメーション</label><button data-action="next-frame">1コマ進む</button><span data-frame></span></div>'+
      '<div class="village-line moods">'+expressions.map(([id,name])=>'<figure class="enemy-focus"><canvas width="68" height="57" data-emote="'+id+'"></canvas><figcaption>'+name+'</figcaption></figure>').join('')+'</div>'+
      '<div class="village-line stock">'+freightArt.map(([id,name])=>'<figure class="enemy-focus"><canvas width="232" height="164" data-freight="'+id+'"></canvas><figcaption><strong>'+name+'</strong></figcaption></figure>').join('')+'</div>';
  }
  function showCommunity(phase){
    const info=game.developerInfo(),who=info.actors.find(a=>a.id===targetId)||info.actors[0],profile=who.profile;
    const light=night?'#afaac9':'#f4efd7';
    for(const c of panel.querySelectorAll('[data-emote]')){
      const g=c.getContext('2d'),e=c.dataset.emote;
      g.imageSmoothingEnabled=false;g.drawImage(landscape(),78,78,68,57,0,0,68,57);
      const sleep=e==='sleep',walk=e==='happy'||e==='hurt'||e==='fear';
      const pose=sleep?'sleep-'+phase:walk?'walk-'+phase:'idle';
      g.fillStyle='#32273b66';g.fillRect(24,sleep?40:45,20,3);
      art.draw(g,info.appearance[who.id]||profile.faceId,34,46,dirs[orientation],pose,light,null,profile.bodyId,profile,null,e+'-'+phase);
      if(sleep){
        g.fillStyle=night?'#abc7db':'#fff9cf';const v=phase%4;
        g.fillRect(44,24-v,3,1);g.fillRect(45,25-v,1,1);g.fillRect(44,26-v,3,1);
      }
    }
    for(const c of panel.querySelectorAll('[data-freight]')){
      game.renderDeveloperBuilding(c.dataset.freight,c,night?'night':null,{phase,fill:cargoFill});
      const g=c.getContext('2d');g.save();g.globalCompositeOperation='destination-over';
      g.drawImage(landscape(),0,0,c.width,c.height);g.restore();
    }
  }
  function guideHTML(){
    if(sheet==='community')return communityHTML();
    if(sheet==='flights')return flightGuide();
    const enemies=sheet==='enemies',dress=sheet==='clothes',items=sheet==='goods';
    const title=enemies?'敵図鑑　34種':dress?'衣服・装備':items?'道具と産物':'動物';
    const text=enemies?'絵を選ぶと拡大できます。向きと動作をそろえて比較できます。':dress?'人物・向き・動作を揃えて見比べます。衣装は表示専用で、能力には影響しません。':items?'備蓄・産物・作業道具と衣装の絵見本です。食肉・卵・乳は「食料」に合算されます。':'飼育できる5種と野生の鹿。運搬時の荷袋と荷鞍は犬とロバで確認できます。';
    let html=top(title,text)+guideNav();
    const card=(data,w,h,label,extra='')=>'<figure class="field-plate"><canvas '+data+' width="'+w+'" height="'+h+'"></canvas><figcaption>'+label+(extra?'<small>'+extra+'</small>':'')+'</figcaption></figure>';
    if(items)return html+'<div class="field-grid wares">'+Object.entries(catalogue.productNames).map(([k,label])=>card('data-ware="'+k+'"',20,20,label)).join('')+'</div>';
    const choice=(id,name,arr,sel)=>'<label>'+name+' <select data-setting="'+id+'">'+arr.map(([k,v])=>'<option value="'+k+'"'+(k===sel?' selected':'')+'>'+v+'</option>').join('')+'</select></label>';
    html+='<div class="dev-controls">'+(dress?'<label>人物 <select data-actor>'+actorOptions()+'</select></label>':'')+
      choice('orientation','向き',directions.map((v,i)=>[i,v]),orientation)+
      (enemies?choice('enemyPose','動作',section===4?[['idle','待機'],['walk','歩行']]:Object.entries(book.poses),enemyPose):dress?choice('walk','姿勢',[['yes','歩行'],['no','待機']],walk?'yes':'no'):
        choice('pose','動作',[['idle','待機'],['walk','歩行'],['feed','採食'],['work','運搬・歩行']],animalPose))+
      (enemies?'<label hidden>攻撃パターン <select data-setting="attackSlot"></select></label>':'')+
      choice('night','照明',[['day','昼'],['night','夜']],night?'night':'day')+
      '<label><input data-setting="sequence" type="checkbox" '+(sequence?'checked':'')+'> アニメーション</label>'+
      (dress?'':'<button data-action="next-frame">1コマ進む</button><span data-frame></span>')+
      (sheet==='wildlife'?'<label><input data-setting="large" type="checkbox" '+(largeAnimals?'checked':'')+'> 拡大表示</label>':'')+'</div>';
    if(enemies)return html+enemyList();
    if(dress)return html+'<div class="field-grid wardrobe-set">'+Object.entries(catalogue.outfitNames).map(([k,label])=>{
      const m=win.GritCharacterArt.WARDROBE.find(t=>t.id===k);
      return card('data-outfit="'+k+'"',96,60,label,m?.hat||'');
    }).join('')+'</div>';
    return html+'<div class="field-grid wildlife-set'+(largeAnimals?' enlarged':'')+'">'+catalogue.livestock.map(([k,name,kind,yieldText],i)=>card('data-fauna="'+i+'"',80,58,name,yieldText)).join('')+
      '</div><h2>飛ぶ生き物の試作</h2><p class="dev-muted">開発画面だけの動きの見本です。ゲーム中には出現しません。</p><div class="study-list">'+
      card('data-flying="bluebird"',80,58,'青い小鳥','試作')+card('data-flying="butterfly"',80,58,'蝶','試作')+'</div>';
  }
  function drawGuide(){
    const frames=sheet==='flights'?32:sheet==='enemies'&&enemyPose==='attack'?16:8;
    const phase=animTick%frames;
    const count=panel.querySelector('[data-frame]');
    const still=sheet==='enemies'&&section===4&&enemyPose==='idle';
    if(count){
      count.textContent=still?'静止':(phase+1)+' / '+frames;
      panel.querySelector('[data-action="next-frame"]').disabled=still;
    }
    if(sheet==='community')return showCommunity(phase);
    if(sheet==='flights')return drawFlights(phase);
    if(sheet==='enemies'){
      const focus=panel.querySelector('[data-focus]');
      if(!focus.getAttribute('aria-label'))updateEnemy();
      paintEnemy(focus,chosen,phase,true);
      for(const c of panel.querySelectorAll('canvas[data-raider]'))paintEnemy(c,+c.dataset.raider,phase,false);
    }else if(sheet==='goods'){
      for(const c of panel.querySelectorAll('canvas[data-ware]')){
        if(c.dataset.ready)continue;
        c.getContext('2d').drawImage(catalogue.icon(c.dataset.ware),0,0);c.dataset.ready='1';
      }
    }else if(sheet==='wildlife'){
      for(const c of panel.querySelectorAll('canvas[data-fauna]'))catalogue.paintAnimalPlate(c,+c.dataset.fauna,orientation,animalPose,phase,!night);
      for(const c of panel.querySelectorAll('canvas[data-flying]'))studyWings(c,c.dataset.flying,phase,orientation,night);
    }else{
      const profile=art.appearanceFor(targetId);if(!profile)return;
      const pose=walk?'walk-'+phase:'idle';
      for(const c of panel.querySelectorAll('canvas[data-outfit]')){
        const g=c.getContext('2d');drawFittingRoom(g,night,doc);
        art.draw(g,profile.faceId,48,54,dirs[orientation],pose,night?'#8599b5':'#f4efd7',null,profile.bodyId,profile,c.dataset.outfit);
      }
    }
  }
  function characterHTML(){
    if(sheet!=='people')return guideHTML();
    const people=game.developerInfo().actors;
    const dirs=[['front','下'],['front-right','右下'],['right','右'],['back-right','右上'],['back','上'],['back-left','左上'],['left','左'],['front-left','左下']];
    return top('キャラクター','顔10種類と棒状の手足を正式採用。住民ごとに顔・身長・体型・髪色が異なります。')+guideNav()+
    '<div class="dev-controls"><label>試着する人物 <select data-actor>'+actorOptions()+'</select></label><label>向き <select data-face>'+dirs.map(([id,n])=>'<option value="'+id+'" '+(face===id?'selected':'')+'>'+n+'</option>').join('')+'</select></label><label>動作 <select data-preview-pose>'+[['idle','待機'],['walk','歩行（8コマ）'],['carry','運搬'],['carry-walk','運搬歩行（8コマ）'],['bow','攻撃・弓'],['club','攻撃・棍棒'],...art.actions.map(a=>[a.id,a.label+'（'+a.tool+'）'])].map(([id,n])=>'<option value="'+id+'" '+(previewPose===id?'selected':'')+'>'+n+'</option>').join('')+'</select></label><button data-action="reset-look">元の顔に戻す</button><button data-action="reset-all">全員を元に戻す</button></div>'+
    '<section class="dev-section"><h2>現在の人物・個体差</h2><p class="dev-muted">同じ縮尺で比較できます。下の向き・動作の設定は全身表示に共通です。</p><div class="dev-individual-grid">'+people.map(a=>{
      const p=a.profile;if(!p)return '';
      const d=art.getDesign(p.faceId);
      return '<article class="dev-card dev-individual"><h3>'+esc(a.name)+'</h3><div class="dev-individual-visual"><canvas width="'+FW+'" height="'+FH+'" data-person="'+esc(a.id)+'" aria-label="'+esc(a.name)+'の全身"></canvas><span class="dev-muted">'+esc(p.heightPx)+'px</span></div><p>'+esc(p.faceId)+' · '+esc(d?.name||'')+'</p><p>'+esc(p.heightLabel)+' / '+esc(p.buildLabel)+' / '+esc(p.hairLabel)+'</p></article>';
    }).join('')+'</div></section>'+
    '<section class="dev-section"><h2>8方向・動作アニメーション</h2><p class="dev-muted">選択人物の8方向と、選択動作の8位相を比較。食事・飲水・休息は同じ絵を一部保持して自然に動かします。</p><div class="dev-motion-grid">'+dirs.map(([id,n])=>'<figure><canvas width="'+FW+'" height="'+FH+'" data-direction="'+id+'"></canvas><figcaption>'+n+'</figcaption></figure>').join('')+'</div><div class="dev-motion-grid">'+Array.from({length:8},(_,i)=>'<figure><canvas width="'+FW+'" height="'+FH+'" data-walk-frame="'+i+'"></canvas><figcaption>コマ '+(i+1)+'</figcaption></figure>').join('')+'</div></section>'+
    '<section class="dev-section"><h2>生活・作業モーション一覧</h2><p class="dev-muted">実Job連動の15動作。道具・姿勢は表示専用で、資源・装備・作業速度を変更しません。</p><div class="dev-individual-grid">'+art.actions.map(a=>'<article class="dev-card dev-individual"><h3>'+esc(a.label)+'</h3><div class="dev-individual-visual"><canvas width="'+FW+'" height="'+FH+'" data-life-action="'+a.id+'" aria-label="'+esc(a.label)+'"></canvas></div><p>'+esc(a.tool)+'</p><button data-action="preview-life" data-id="'+a.id+'">8コマを確認</button></article>').join('')+'</div></section>'+
    '<section class="dev-section"><h2>採用済みの顔 F01–F10</h2><p class="dev-muted">顔の拡大と全身実サイズを比較。試着は一時的な顔変更のみで、体型・髪色・能力・セーブは変わりません。</p><div class="dev-face-grid">'+art.designs.map(d=>
      '<article class="dev-card dev-face-card"><h3><span class="dev-chip">'+d.id+'</span>'+esc(d.name)+'</h3><div class="dev-face-visual"><figure>'+frameCanvas(d,true)+'<figcaption>顔の拡大 6×</figcaption></figure><figure>'+frameCanvas(d)+'<figcaption>全身 1×</figcaption></figure></div><p>'+esc(d.description)+'</p><div class="dev-try"><button data-action="try-look" data-id="'+d.id+'">この顔をゲームで試す</button><span class="dev-applied" data-applied="'+d.id+'"></span></div></article>'
    ).join('')+'</div></section><section class="dev-section"><h2>現在の人物・行動</h2><div data-character-live></div></section>';
  }
  function environmentHTML(){
    return '<section class="dev-section"><h2>夜間照明の比較</h2><p class="dev-muted">同じ木壁・同じ人物を、実ゲームの照明描画器で比較します。光源の強さは比較用の固定値。現在の時刻・天候やゲーム状態を変更しません。</p><div class="dev-light-grid">'+LIGHT_STUDIES.map(([id,n])=>'<article class="dev-card"><h3>'+esc(n)+'</h3><div class="dev-light-pair"><figure><canvas width="120" height="112" data-light-preview="'+id+'" data-light-kind="wall" aria-label="'+esc(n)+'の木壁"></canvas><figcaption>木壁</figcaption></figure><figure><canvas width="120" height="112" data-light-preview="'+id+'" data-light-kind="person" aria-label="'+esc(n)+'の人物"></canvas><figcaption>人物</figcaption></figure></div></article>').join('')+'</div><h3>季節のデザイン試作（ゲーム未連動）</h3><p class="dev-muted">同じ縮尺の4期の色・植生・積雪案です。現時点で暦・気温・作物・健康には接続しません。</p><div class="dev-building-grid">'+SEASON_STUDIES.map(([id,n])=>'<article class="dev-card dev-season-card"><canvas width="220" height="184" data-season-study="'+id+'" aria-label="'+esc(n)+'"></canvas><h3>'+esc(n)+'</h3><p>開発専用・試作</p></article>').join('')+'</div></section>';
  }
  function buildingHTML(){
    return top('建物','現行ゲームの描画関数をそのまま使用したグラフィック一覧。設計図・完成状態と現在の建築状況を確認できます。')+
      '<div class="dev-controls"><button data-action="refresh-buildings">グラフィックを再描画</button><span class="dev-muted">現在の時間帯パレットを使用 / カタログの画像は配置や資材を変更しません</span></div>'+environmentHTML()+'<section class="dev-section"><h2>グラフィック一覧</h2><div class="dev-building-grid">'+BUILDINGS.map(([id,n,k])=>'<article class="dev-card dev-building-card"><canvas width="168" height="156" data-building="'+id+'" aria-label="'+esc(n)+'"></canvas><h3>'+esc(n)+'</h3><p>'+esc(k)+'</p></article>').join('')+'</div></section><section class="dev-section"><h2>建築の尺度・室内視認性</h2><div data-architecture-live></div></section><section class="dev-section"><h2>室内・家具のデザイン試作（ゲーム機能未実装）</h2><p class="dev-muted">比較専用の配置例です。既存設備は現在パレット、試作部品は固定昼色。窓・テーブル・椅子・収納棚は建築指示、室温、屋内判定、保管容量を持ちません。</p><div class="dev-interior-rooms">'+INTERIOR_STUDIES.filter(s=>s[0].startsWith('room-')).map(([id,n,k])=>'<article class="dev-card dev-interior-room"><h3>'+esc(n)+'</h3><canvas width="360" height="264" data-interior-study="'+id+'" aria-label="'+esc(n)+'"></canvas><p>'+esc(k)+'・5×5タイルの配置例</p></article>').join('')+'</div><div class="dev-building-grid">'+INTERIOR_STUDIES.filter(s=>!s[0].startsWith('room-')).map(([id,n,k])=>'<article class="dev-card dev-building-card"><canvas width="168" height="156" data-interior-study="'+id+'" aria-label="'+esc(n)+'"></canvas><h3>'+esc(n)+'</h3><p>'+esc(k)+'・未実装</p></article>').join('')+'</div></section><section class="dev-section"><h2>実際の建築区画・必要資材</h2><div data-building-live></div></section><section class="dev-section"><h2>農地・作物の状態</h2><div data-farm-live></div></section><section class="dev-section"><h2>食品生産・加工指示</h2><div data-production-live></div></section>';
  }
  function infoHTML(){
    return top('各種情報','時間帯と天候を切り替えて表示を確認できます。変更は今のゲームと保存データに反映されます。')+
      '<section class="dev-section"><h2>時間帯・天候のテスト</h2><div class="dev-controls">'+
      '<label>時間帯 <select data-scene="timeMode"><option value="auto">自動</option><option value="morning">朝</option><option value="day">昼</option><option value="dusk">夕</option><option value="night">夜</option></select></label> '+
      '<label>天候 <select data-scene="weather"><option>晴れ</option><option>雨</option><option>霧</option></select></label></div></section>'+
      '<section class="dev-section"><div data-info-metrics></div></section><div class="dev-info-cols"><section class="dev-section"><h2>資源・予約</h2><div data-info-stock></div></section><section class="dev-section"><h2>世界・表示</h2><div data-info-world></div></section></div><section class="dev-section"><h2>光源・人物への照明</h2><div data-info-lighting></div></section><section class="dev-section"><h2>資源採集地点</h2><div data-info-sites></div></section><section class="dev-section"><h2>作業予約</h2><div data-info-reservations></div></section><section class="dev-section"><h2>ランドマーク</h2><div data-info-landmarks></div></section><section class="dev-section"><h2>開発版と公開版</h2><p class="dev-muted">このタブは開発専用です。<a class="dev-release-link" href="?release=1">タブなしの表示を開く</a>（表示確認用。実際の配布では専用ビルドを使用）。</p></section>';
  }
  function drawCharacters(){
    if(active!=='characters')return;
    if(sheet!=='people'){drawGuide();return;}
    const phase=animTick%art.walkFrames;
    const animated=art.actions.some(a=>a.id===previewPose);
    const actionPhase=previewPose==='sleep'||previewPose==='rest'?Math.floor(animTick/3)%8:phase;
    const battle=previewPose==='bow'||previewPose==='club';
    const pose=battle?previewPose+'-'+(animTick%16):previewPose==='walk'?'walk-'+phase:previewPose==='carry-walk'?'carry-'+phase:animated?previewPose+'-'+actionPhase:previewPose;
    const info=game.developerInfo(),people=info.actors;
    const target=people.find(p=>p.id===targetId)||people[0];
    function drawPerson(c,person,direction,p){
      const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.imageSmoothingEnabled=false;
      const profile=person?.profile;if(!profile)return;
      art.draw(g,info.appearance[person.id]||profile.faceId,ANCHOR_X,ANCHOR_Y,direction,p,'#f4efd7',null,profile.bodyId,profile);
    }
    for(const c of panel.querySelectorAll('canvas[data-person]'))drawPerson(c,people.find(p=>p.id===c.dataset.person),face,pose);
    for(const c of panel.querySelectorAll('canvas[data-direction]'))drawPerson(c,target,c.dataset.direction,pose);
    for(const c of panel.querySelectorAll('canvas[data-walk-frame]'))drawPerson(c,target,face,battle?previewPose+'-'+(2*c.dataset.walkFrame):(animated?previewPose:previewPose==='carry-walk'?'carry':'walk')+'-'+c.dataset.walkFrame);
    for(const c of panel.querySelectorAll('canvas[data-life-action]')){const a=c.dataset.lifeAction;drawPerson(c,target,face,a+'-'+(['sleep','rest'].includes(a)?Math.floor(animTick/3)%8:phase));}
    for(const c of panel.querySelectorAll('canvas[data-sprite]')){
      const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.imageSmoothingEnabled=false;
      if(c.hasAttribute('data-head')){
        const img=art.frame(c.dataset.sprite,face,'idle');
        g.drawImage(img,14,23,21,16,0,0,21,16);
      }else art.draw(g,c.dataset.sprite,ANCHOR_X,ANCHOR_Y,face,pose);
    }
  }
  function drawBuildings(){
    if(active!=='buildings')return;
    for(const c of panel.querySelectorAll('canvas[data-building]'))game.renderDeveloperBuilding(c.dataset.building,c);
    for(const c of panel.querySelectorAll('canvas[data-light-preview]'))game.renderDeveloperBuilding(c.dataset.lightKind,c,c.dataset.lightPreview);
    for(const c of panel.querySelectorAll('canvas[data-season-study]'))renderSeasonStudy(c.getContext('2d'),c.dataset.seasonStudy,c.width,c.height);
    const assets=new Map();
    function asset(id){
      if(assets.has(id))return assets.get(id);
      const c=doc.createElement('canvas');c.width=168;c.height=156;
      if(!game.renderDeveloperBuilding(id,c))return null;
      assets.set(id,c);return c;
    }
    for(const c of panel.querySelectorAll('canvas[data-interior-study]')){
      const g=c.getContext('2d');
      renderInteriorStudy(g,c.dataset.interiorStudy,c.width,c.height,(id,x,y)=>{
        if(id==='person'){const p=art.appearanceFor('player');art.draw(g,p.faceId,x,y,'front','idle','#f4efd7',null,p.bodyId,p);return;}
        const a=asset(id);if(a)g.drawImage(a,Math.round(x-84),Math.round(y-132));
      });
    }
  }
  function update(selector,html){const el=panel.querySelector(selector);if(el)el.innerHTML=html;}
  function refresh(){
    if(active==='game'||active==='wiki')return;
    const state=game.getState(),d=game.developerInfo(),c=state.colony;
    const status=panel.querySelector('[data-run-status]');
    if(status)status.textContent=!d.started?'ゲーム開始前':live?(state.simSpeed===0?'ゲーム本体が停止中':'ゲーム進行中'):'確認中は一時停止';
    if(active==='characters'){
      const byId=Object.fromEntries(c.pawns.map(p=>[p.id,p]));
      update('[data-character-live]',table(['人物','デザイン','座標','行動','食事','飲水','休息','担当'],d.actors.map(a=>{
        const p=byId[a.id],look=d.appearance[a.id];
        return tr([a.name,(look||a.profile?.faceId||'—')+' / '+(a.profile?.heightLabel||'—')+' / '+(a.profile?.buildLabel||'—'),pos(a),a.action,p?pct(p.food):'—',p?pct(p.thirst):'—',p?pct(p.rest):'—',p?(labels[p.priority]||p.priority):'探索']);
      })));
      for(const e of panel.querySelectorAll('[data-applied]'))e.textContent=d.appearance[targetId]===e.dataset.applied?'この人物に適用中':'';
    }else if(active==='buildings'){
      if(d.architecture){const a=d.architecture.scale;update('[data-architecture-live]',table(['項目','描画値'],[['タイル','48×24px（2:1）'],['人物','28 / 32 / 36px'],['壁',a.wallHeight+'px'],['扉の上端開口',a.doorClear+'px'],['寝具面',a.mattressTop+'px'],['上部透過中の壁・扉',fmt(d.architecture.cutaways.length)]].map(tr)));}
      const farm=d.farming;
      if(farm){const labels={empty:'未播種・収穫後',growing:'生育中',mature:'成熟',dead:'枯死'},names=Object.fromEntries(d.actors.map(a=>[a.id,a.name]));
        update('[data-farm-live]','<p class="dev-muted">気温 '+esc(farm.temperature)+'℃　農地 '+farm.tiles.length+'　備蓄小麦 '+esc(c.stock.grain||0)+'</p>'+table(['座標','状態','生育','担当'],farm.tiles.map(f=>tr([pos(f),labels[f.stage]||f.stage,pct(f.percent),names[f.reservedBy]||'—']))));}
      if(d.production){
        const v=d.production,byId=Object.fromEntries(v.stations.map(p=>[p.id,p])),names=Object.fromEntries(d.actors.map(a=>[a.id,a.name]));
        const head=new Set();
        update('[data-production-live]','<p class="dev-muted">小麦 '+fmt(c.stock.grain)+' / 小麦粉 '+fmt(c.stock.flour)+' / 食料 '+fmt(c.stock.food)+'　製粉 '+v.completed.mill+'回 / 製パン '+v.completed.bake+'回</p>'+table(['設備','指示','状態','材料','進捗','担当'],v.batches.map(b=>{
          const first=!head.has(b.plotId);head.add(b.plotId);
          const mode=d.productionArt?.[b.plotId]?.mode;
          const status=!first?'順番待ち':({materials:'材料待ち',active:'加工中',paused:'中断・再開待ち',ready:'準備完了'})[mode]||'待機';
          return tr([labels[byId[b.plotId]?.kind]||b.plotId,b.label,status,Object.entries(b.required).map(([k,n])=>(labels[k]||k)+' '+(b.delivered[k]||0)+'/'+n).join(' / '),pct(b.progress/b.seconds*100),names[b.reservedBy]||'—']);
        })));
      }
      update('[data-building-live]',table(['区画ID','種類','座標','状態','資材','施工'],d.plots.map(p=>tr([p.id,p.label||p.kind,pos(p),({empty:'未指定',planned:'設計図・施工中',built:'完成'})[p.status]||p.status,p.materials+'/'+p.cost,pct(p.progress/p.seconds*100)]))));
    }else{
      for(const select of panel.querySelectorAll('[data-scene]')){
        if(select!==doc.activeElement)select.value=state[select.dataset.scene];
      }
      const metrics=[['シミュレーションTick',fmt(state.simTick)],['速度',state.simSpeed===0?'停止':state.simSpeed+'倍'],['住民',fmt(c.pawns.length)],['探索',pct(state.exploration)],['発見',state.discovered.length+'/'+state.reachable.length],['直近ゲーム画面FPS',Number.isFinite(state.fps)?Math.round(state.fps):'—']];
      update('[data-info-metrics]','<div class="dev-metrics">'+metrics.map(([k,v])=>'<div class="dev-metric"><span>'+esc(k)+'</span><strong>'+esc(v)+'</strong></div>').join('')+'</div>');
      update('[data-info-stock]',table(['資源','在庫','予約'],Object.entries(c.stock).map(([k,v])=>tr([labels[k]||k,fmt(v),k==='wood'?fmt(c.woodReserved):k==='food'?fmt(c.mealsReserved):k==='water'?fmt(c.drinksReserved):'—']))));
      const minute=Math.floor(state.dayClock*6)%1440,h=String(Math.floor(minute/60)).padStart(2,'0'),m=String(minute%60).padStart(2,'0');
      update('[data-info-world]',table(['項目','値'],[['場所',state.area],['ゲーム内時刻',h+':'+m],['時間モード',state.timeMode],['天候',state.weather],['マップ',game.map.width+' × '+game.map.height],['探索済みセル',fmt(d.exploredCount)+' / '+fmt(d.worldCells)],['オブジェクト総数',fmt(Object.values(d.objects).reduce((a,b)=>a+b,0))],['視点倍率',pct(state.camera.zoom*100)],['旅人座標',pos(state.player)],['カメラ座標',pos(state.camera)],['移動経路長',fmt(state.player.pathLength)],['選択対象',state.selected.join(', ')||'なし'],['音声',state.muted?'OFF':'ON']].map(tr)));
      if(d.lighting){
        const l=d.lighting,names=Object.fromEntries(d.actors.map(a=>[a.id,a.name])),sources={camp:'焚き火',lantern:'ランタン',crystal:'水晶',oven:'かまど'};
        update('[data-info-lighting]','<p class="dev-muted">描画範囲の光源 '+l.sources.length+' / 遮光タイル '+l.blockers+' / 一時的な足跡 '+l.footprints+'/'+l.trailLimit+' / 季節：未連動</p>'+table(['光源','座標','半径','強さ'],l.sources.map(s=>tr([sources[s.kind]||s.kind,pos(s),s.radius+'タイル',pct(s.strength*100)])))+table(['人物','暖色光','寒色光','描画色'],l.actors.map(a=>tr([names[a.id]||a.id,pct(a.warm*100),pct(a.cool*100),a.tone]))));
      }
      update('[data-info-sites]',table(['地点ID','種類','座標','残量','最大'],d.sites.map(s=>tr([s.id,labels[s.kind]||s.kind,pos(s),fmt(s.amount),fmt(s.max)]))));
      const names=Object.fromEntries(d.actors.map(a=>[a.id,a.name]));
      update('[data-info-reservations]',table(['対象ID','住民'],c.reservations.map(r=>tr([r.siteId,names[r.pawnId]||r.pawnId]))));
      const discovered=new Set(state.discovered);
      update('[data-info-landmarks]',table(['名称','座標','発見','初期到達性'],game.map.landmarks.map(l=>tr([l.name,pos(l),discovered.has(l.id)?'済':'未',state.reachable.find(r=>r.id===l.id)?.reachable?'可':'不可']))));
    }
  }
  function setTab(id){
    if(!TABS.some(t=>t[0]===id))return false;
    if(active==='wiki')wiki?.suspend();
    active=id;syncLayout();
    for(const b of root.querySelectorAll('[data-tab]')){const on=b.dataset.tab===id;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;}
    panel.hidden=id==='game';panel.setAttribute('aria-labelledby','dev-tab-'+id);
    panel.dataset.view=id;
    if(id==='wiki'){
      if(!win.GritWiki||!win.GritWikiArticles||!win.GritDatabase){
        panel.textContent='Wikiを読み込めませんでした。再読み込みする前に、ゲームを保存してください。';
        return true;
      }
      wiki??=win.GritWiki.create(game,doc,win.GritWikiArticles,()=>{setTab('game');root.querySelector('#dev-tab-game')?.blur?.();});
      wiki.open(panel);
      return true;
    }
    panel.innerHTML=id==='game'?'':'<div class="dev-content">'+(id==='characters'?characterHTML():id==='buildings'?buildingHTML():infoHTML())+'</div>';
    panel.scrollTop=0;refresh();drawCharacters();drawBuildings();return true;
  }
  root.addEventListener('click',e=>{
    const category=e.target.closest?.('[data-section]'),entry=e.target.closest?.('[data-entry]');
    if(active==='characters'&&sheet==='enemies'&&category){
      section=+category.dataset.section;attackSlot=0;
      chosen=section===4?34:book.entries.find(e=>e.group===section).index;
      if(section===4&&enemyPose!=='idle')enemyPose='walk';
      const scroll=panel.scrollTop;
      setTab('characters');panel.scrollTop=scroll;
      panel.querySelector('[data-section="'+section+'"]').focus({preventScroll:true});return;
    }
    if(active==='characters'&&sheet==='enemies'&&entry){
      chosen=+entry.dataset.entry;updateEnemy();drawGuide();
      const focus=panel.querySelector('.enemy-focus');
      if(focus.getBoundingClientRect().top<headerHeight)focus.scrollIntoView({block:'nearest'});
      return;
    }
    const study=e.target.closest?.('[data-sheet]');
    if(study){
      sheet=study.dataset.sheet;setTab('characters');
      panel.querySelector('[data-sheet="'+sheet+'"]')?.focus?.({preventScroll:true});
      return;
    }
    const tab=e.target.closest?.('[data-tab]');if(tab){sheet='people';setTab(tab.dataset.tab);if(tab.dataset.tab==='game')tab.blur?.();return;}
    const b=e.target.closest?.('[data-action]');if(!b)return;
    if(b.dataset.action==='next-frame'){
      sequence=false;panel.querySelector('[data-setting="sequence"]').checked=false;
      animTick++;drawGuide();return;
    }
    if(b.dataset.action==='try-look'){if(game.setDeveloperAppearance(targetId,b.dataset.id))setTab('game');return;}
    if(b.dataset.action==='reset-look')game.setDeveloperAppearance(targetId,null);
    if(b.dataset.action==='reset-all')for(const a of game.developerInfo().actors)game.setDeveloperAppearance(a.id,null);
    if(b.dataset.action==='reset-all'||b.dataset.action==='reset-look')drawCharacters();
    if(b.dataset.action==='preview-life'&&art.actions.some(a=>a.id===b.dataset.id)){previewPose=b.dataset.id;const select=panel.querySelector('[data-preview-pose]');if(select)select.value=previewPose;drawCharacters();}
    if(b.dataset.action==='refresh-buildings')drawBuildings();
    refresh();
  });
  root.addEventListener('change',e=>{
    const el=e.target;
    if(active==='info'&&el.dataset.scene){
      if(el.dataset.scene==='timeMode')game.setTime(el.value);
      if(el.dataset.scene==='weather')game.setWeather(el.value);
      refresh();return;
    }
    if(el.dataset.setting){
      const k=el.dataset.setting;
      if(k==='orientation')orientation=+el.value;
      if(k==='span')span=+el.value;
      if(k==='fill')cargoFill=+el.value;
      if(k==='twilight')night=!!+el.value;
      if(k==='sequence')sequence=el.checked;
      if(k==='night')night=el.value==='night';
      if(k==='enemyPose'){enemyPose=el.value;animTick=0;updateMoves();}
      if(k==='attackSlot'){attackSlot=+el.value;animTick=0;}
      if(k==='large'){largeAnimals=el.checked;panel.querySelector('.wildlife-set').classList.toggle('enlarged',largeAnimals);}
      if(k==='pose')animalPose=el.value;
      if(k==='walk')walk=el.value==='yes';
      drawGuide();return;
    }
    if(el.hasAttribute('data-live-run')){live=el.checked;syncLayout();refresh();}
    else if(el.hasAttribute('data-actor')){if(game.developerInfo().actors.some(a=>a.id===el.value))targetId=el.value;refresh();drawCharacters();}
    else if(el.hasAttribute('data-face')){face=el.value;drawCharacters();}
    else if(el.hasAttribute('data-preview-pose')){previewPose=el.value;drawCharacters();}
  });
  root.addEventListener('keydown',e=>{
    const b=e.target.closest?.('[data-tab]');if(!b||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();const i=TABS.findIndex(t=>t[0]===b.dataset.tab),n=e.key==='Home'?0:e.key==='End'?TABS.length-1:(i+(e.key==='ArrowRight'?1:-1)+TABS.length)%TABS.length;
    setTab(TABS[n][0]);root.querySelector('#dev-tab-'+TABS[n][0])?.focus();
  });
  win.addEventListener('resize',syncLayout);
  if(typeof win.ResizeObserver==='function')new win.ResizeObserver(syncLayout).observe(header);
  win.setInterval(()=>{if(active!=='game')refresh();},500);
  let halfBeat=false;
  win.setInterval(()=>{
    halfBeat=!halfBeat;
    if(halfBeat&&!(sheet==='flights'||sheet==='enemies'&&enemyPose==='attack'||sheet==='people'&&['bow','club'].includes(previewPose)))return;
    if(active==='characters'&&(sheet==='people'||sequence&&sheet!=='goods'&&!(sheet==='enemies'&&section===4&&enemyPose==='idle'))){animTick++;drawCharacters();}
  },50);
  setTab(['#wiki','#wiki-db','#wiki-chart'].includes(win.location.hash)?'wiki':'game');
  return {setTab,refresh,drawCharacters,drawBuildings,get active(){return active;}};
}
const exported={createCharacterArt,createWorkspace,TABS,BUILDINGS,INTERIOR_STUDIES,renderInteriorStudy,LIGHT_STUDIES,SEASON_STUDIES,renderSeasonStudy};
if(typeof module==='object'&&module.exports)module.exports=exported;
else if(global?.document&&global.GritCharacterArt&&!new URLSearchParams(global.location.search).has('release')){
  global.__devWorkspace=createWorkspace(global.__game,global.document,global);
}
})(typeof window==='undefined'?null:window);
