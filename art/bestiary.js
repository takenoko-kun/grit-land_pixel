/* Grit-Land v0.34 — Village style A. Integer pixel art, independent of simulation RNG.
   All feet are registered 12 pixels above the bottom edge. North faces away. */
(function(root){
'use strict';
const groups=['人間','魔物・亜人','野生動物・魔獣','大型ボス'];
const poses={idle:'待機',walk:'歩行',attack:'攻撃',hit:'被弾',death:'死亡'};
const entries=[];
function add(group,rows){
  for(const [id,name,coat,trim,scale=1] of rows)
    entries.push({id,name,group,coat,trim,scale,index:entries.length});
}
add(0,[
 ['thief','盗賊','teal','red'],['raider','山賊','oak','gold'],['archer','弓兵','green','gold'],
 ['scout','斥候','teal','snow'],['guard','重装歩兵','blue','gold'],['knight','黒騎士','iron','red'],
 ['merc','傭兵','oak','blue'],['savage','蛮族','gold','teal'],['mage','魔術師','plum','blue'],['chief','山賊の頭領','red','gold']
]);
add(1,[
 ['goblin','ゴブリン','gold','teal'],['orc','オーク','oak','red'],['kobold','コボルト','teal','gold'],
 ['troll','トロール','blue','snow'],['lizard','リザードマン','green','gold'],['skeleton','スケルトン','blue','gold'],
 ['zombie','ゾンビ','plum','snow'],['ghost','ゴースト','ice','blue'],['elf','ダークエルフ','plum','teal'],['bull','ミノタウロス','red','gold']
]);
add(2,[
 ['wolf','狼','blue','snow'],['dire','黒狼','iron','blue'],['bear','熊','oak','skin'],['boar','巨大イノシシ','oak','gold'],
 ['spider','巨大蜘蛛','plum','gold'],['scorpion','巨大サソリ','blue','gold'],['wyvern','ワイバーン','teal','gold'],['drake','地竜','green','oak']
]);
add(3,[
 ['king','ゴブリンキング','red','gold',1.5],['warlord','オークロード','teal','gold',1.8],
 ['guardian','古代の石像兵','stone','teal',2.5],['giant','森の巨人','oak','green',3],
 ['lich','不死の王','plum','gold',2],['dragon','古代竜','leaf','gold',4]
]);
const O='#493933',E='#3f3432',W='#fff2c6',rose='#ed9580';
const col={
 ice:['#648e9b','#97c7cd','#c9e6e1','#fffce2'],stone:['#6f6c59','#989478','#bfb996','#f6e5ba'],lilac:['#805e79','#bd8fac','#e1b8c9','#fce2be'],
 red:['#913e36','#c85542','#ef7951','#ffb679'],pink:['#b65059','#e37773','#ffa299','#ffdac2'],
 green:['#44654a','#679351','#9bc55e','#d3e983'],leaf:['#245951','#3f9170','#74c489','#c9ea89'],
 blue:['#485474','#6b77a1','#97afd1','#e4edee'],iron:['#303344','#48516a','#64758c','#adbfcc'],
 gold:['#a35b2f','#de8c38','#ffc356','#fff0a0'],oak:['#6a4131','#a26239','#d09552','#f2c079'],
 skin:['#b2694c','#df9469','#ffc794','#ffe3ad'],snow:['#ad8964','#e0bf89','#fff0c6','#fffcea'],
 plum:['#654568','#916289','#c892af','#ffccd4'],teal:['#315d59','#43847d','#6ebab1','#b2e6c6']
};

const {sin,cos,round,min,max,abs}=Math;
const sides=[-1,1],colors=new Map();
// Each row pairs a silhouette/prop with a timed gesture and a localized accent.
const repertoire={
 thief:'短剣 小走り:dash 切り返し:rise くるり斬り:spin',
 raider:'棍棒 振り下ろし:slam 横払い:sweep 飛び込み:jump',
 archer:'弓 早射ち:quick 引き絞り:draw 跳ね射ち:volley',
 scout:'短剣 踏み込み:thrust 跳び越し:jump 返し刃:sweep',
 guard:'盾 押し出し:block 盾下ろし:slam 盾払い:sweep',
 knight:'長剣 袈裟斬り:cut 切り上げ:rise 大回転:spin',
 merc:'長剣 突き:thrust 横薙ぎ:sweep 打ち込み:slam',
 savage:'斧 かち上げ:rise 跳び割り:jump 大振り:cut',
 mage:'杖 星灯り:star 氷の花:frost 光の輪:ring',
 chief:'斧 一文字:sweep 大上段:slam 旋風:spin',
 goblin:'棍棒 ぽこん:cut ころりん:spin ぴょん:jump',
 orc:'斧 体当たり:block 振り割り:slam なぎ払い:sweep',
 kobold:'槍 駆け込み:dash つんつん:thrust すくい上げ:rise',
 troll:'拳 げんこつ:slam 両手打ち:clap どすん:quake',
 lizard:'槍 突進:dash 上段突き:thrust 尻尾回し:tail',
 skeleton:'長剣 空振り斬り:cut 骨返し:rise 一回転:spin',
 zombie:'拳 腕伸ばし:thrust よろめき:dash 両手つかみ:clap',
 ghost:'霊気 ふわり:float 灯火:star 波紋:ring',
 elf:'弓 木の葉射ち:draw 風切り:quick 舞い射ち:volley',
 bull:'角 角突き:dash かち上げ:rise 地ならし:quake',
 wolf:'牙 飛びつき:jump かぷり:bite 爪払い:claw',
 dire:'牙 駆け抜け:dash 深噛み:bite 遠吠え:howl',
 bear:'前脚 熊手払い:claw のしかかり:slam 咆哮:howl',
 boar:'牙 突進:dash すくい上げ:rise 足踏み:quake',
 spider:'糸 糸かけ:web 飛びつき:jump 挟み込み:clap',
 scorpion:'鋏 鋏打ち:clap 尾の一撃:sting 横薙ぎ:claw',
 wyvern:'翼 急降下:dive 羽ばたき:gust 吐息:breath',
 drake:'尻尾 尻尾払い:tail 噛みつき:bite 地響き:quake',
 king:'王笏 王様ぽこん:slam 王冠跳び:jump 一回転:spin 星降り:star 号令:howl',
 warlord:'大盾 盾突進:block 盾落とし:slam 大薙ぎ:sweep 雄叫び:howl 地響き:quake',
 guardian:'石腕 石拳:thrust 両腕打ち:clap 地割れ:quake 石の輪:ring 鉄槌:slam',
 giant:'大樹 枝払い:sweep 根踏み:quake 葉吹雪:gust 森の光:star 大跳躍:jump',
 lich:'王杖 鬼火:star 氷晶:frost 魔法陣:ring 浮遊:float 星の嵐:gust',
 dragon:'竜 炎の息:breath 尻尾薙ぎ:tail 翼風:gust 飛び込み:dive 竜の咆哮:howl'
};
for(const e of entries){
 const [tool,...moves]=repertoire[e.id].split(' ');
 e.tool=tool;e.attacks=moves.map(m=>{const [name,kind]=m.split(':');return {name,kind};});
}
function gesture(kind,f){
 const is=(...keys)=>keys.includes(kind);
 const peak=is('dash','quick','bite','claw')?6:is('slam','quake','draw','dive','breath','frost')?10:8;
 const q=f/peak,after=max(0,(f-peak)/(15-peak));
 const wind=q<.68?sin(q*2.31):max(0,(1-q)/.32);
 const push=q<1?max(0,(q-.68)/.32):1-after*after*(3-2*after);
 const lift=is('jump','dive','volley','float')?sin(Math.PI*min(1,f/(peak+2)))*(kind==='dive'?7:5):0;
 const twist=is('spin','tail')?sin(f*Math.PI*2/15):0;
 const high=is('rise','howl','star','gust','sting'),low=is('slam','jump','dive','quake','cut');
 const casting=is('draw','quick','volley','star','frost','ring','web','breath');
 return {kind,is,wind,push,peak,after,lift,twist,casting,
   step:push*(casting?1:is('dash','bite','dive')?7:4)-wind*2,
   bob:lift+push*(high?3:low?-2:0)+wind*(low?1:-2),
   hand:round((high?4:low?-9:-3)*wind+(high?-10:low?3:-4)*push),
   angle:-1.1+wind*(high?1.9:-1.1)+push*(high?-.5:low?1.8:1.1)+twist*2.5};
}
function pigment(c){
  let value=colors.get(c);
  if(value===undefined){value=parseInt(c.slice(1),16);colors.set(c,value);}
  return value;
}
function create(doc,limit=320){
  // The gallery and the simulation own separate bounded caches.
  const cache=new Map();
  function frame(i,d,pose,phase,night=false,variant=0){
    const spec=entries[i],k=((((i*8+d)*5+poseKeys.indexOf(pose))*16+phase)*5+variant)*2+Number(night);
    if(cache.has(k))return cache.get(k);
    const c=render(doc,spec,d,pose,phase,night,variant);
    if(cache.size>=limit)cache.delete(cache.keys().next().value);
    cache.set(k,c);return c;
  }
  return {frame,limit,count:()=>cache.size};
}
const poseKeys=Object.keys(poses);
function render(doc,s,d,pose,f,night,variant){
 const {id,group,coat,trim}=s,boss=group===3,beast=group===2;
 const width=boss?154:beast?94:64,height=boss?122:beast?78:68;
 const c=doc.createElement('canvas');c.width=width;c.height=height;
 const g=c.getContext('2d'),im=g.createImageData(width,height),data=im.data;
 const pixels=new Uint32Array(width*height);
 const axis=[1,.7,0,.7,1,.7,0,.7][d],back=d>4,profile=axis===1,mirror=d>=3&&d<=5;
 const depth=[0,1,1,1,0,-1,-1,-1][d];
 const t=f*Math.PI/4,walk=pose==='walk',stride=walk?sin(t):0,flap=round(cos(t)*2);
 const move=pose==='attack'?gesture(s.attacks[variant].kind,f):null;
 const swing=move?move.push-.5*move.wind:0;
 const ouch=pose==='hit'?[.4,1,.83,.62,.33,.2,.1,0][f]:0;
 const sit=pose==='death'?[0,.08,.29,.48,.73,.84,.95,1][f]:0;
 const hop=move?round(move.bob-swing*depth):round((walk?abs(stride):.55*sin(t))-swing*depth*2-ouch*2);
 const unit=boss?({king:1.5,warlord:1.8,lich:1.75,dragon:2.25}[id]||2):1;
 const drift=move?round(move.step*axis+move.twist*3):round((swing*5-ouch*4)*axis);
 let ox=0,oy=0;
 // Round shared edges, rather than individual widths, for fractional boss scales.
 function r(x,y,w,h,color){
   x=round(x)+ox;y=round(y)+oy;
   const left=width/2+round(x*unit),right=width/2+round((x+round(w))*unit);
   const top=height-12+round(y*unit),end=height-12+round((y+round(h))*unit);
   if(left>=width||right<=0)return;
   const paint=pigment(color);
   for(let v=max(0,top);v<min(height,end);v++)
     pixels.fill(paint,v*width+max(0,left),v*width+min(width,right));
 }
 function dot(x,y,c){r(x,y,1,1,c)}
 function line(x,y,u,v,c,w=1){const n=Math.max(Math.abs(x-u),Math.abs(y-v),1);for(let i=0;i<=n;i++)r(x+(u-x)*i/n,y+(v-y)*i/n,w,w,c)}
 function oval(x,y,a,b,c){for(let i=-b;i<=b;i++){let h=Math.round(a*Math.sqrt(1-(i/(b+.3))**2));r(x-h,y+i,h*2+1,1,c)}}
 function puff(x,y,a,b,c){
  const q=col[c];oval(x,y,a,b,O);oval(x,y,a-1,b-1,q[0]);oval(x,y-1,a-1,b-2,q[1]);oval(x-1,y-1,a-2,b-2,q[2]);
  if(a>=4)r(x-Math.round(a*.58),y-b+2,Math.max(2,a>>2),1,q[3]);
 }
 function leaf(x,y,s,c='green'){line(x,y,x+s*4,y-4,O,2);oval(x+s*3,y-3,3,2,O);oval(x+s*3,y-3,2,1,col[c][2]);dot(x+s*4,y-4,col[c][3]);dot(x+s*2,y-2,col[c][1])}

 function eyes(v,w,light=false,smile=true){
   const blink=(pose==='idle'&&f===6)||ouch>.6||sit>.4;
   for(const z of profile?[1]:sides){
     const x=profile?1:z*w,color=light?'#fff0af':E;
     if(!light)r(x+(z<0?-3:1),v+2,3,1,id==='goblin'?'#edac75':rose);
     if(blink)r(x-1,v+1,3,1,color);else r(x-1,v,2,3,color);
     if(!light&&id!=='dragon')r(x-1,v-2,2,1,'#845840');
   }
   if(!light&&smile)r(profile?2:-1,v+4,3,1,'#89503f');
 }
 function scarf(j,color){
   const q=col[color];line(-3,j,-11,j+3+flap,O,3);line(-4,j+1,-10,j+4+flap,q[2]);
   r(-6,j,13,4,O);r(-5,j+1,11,2,q[1]);r(-4,j+1,8,1,q[3]);r(-4,j+3,9,1,q[0]);
   if(!back)r(3,j+2,2,2,'#f9c465');
 }
 function ear(x,v,z,color){
   const q=col[color];
   for(let j=0;j<7;j++){const n=7-j;r(x+z*j,v-j,n*.45+1,n+1,O);if(j<6)r(x+z*j,v-j+1,2,n-1,q[2]);}
   line(x,v+4,x+z*4,v-1,'#c78c55');line(x,v+3,x+z*4,v-2,'#ffcf86');
 }
 function crown(y){
   for(const z of [-1,0,1]){line(z*5,y,z*6,y-(z?3:5),O,3);line(z*5+1,y,z*6+1,y-(z?3:5),W);}
   r(-6,y,14,4,O);r(-5,y,12,3,col.gold[2]);r(-4,y+1,10,1,W);r(0,y,2,2,col.red[2]);
 }
 function horns(y,color='snow'){
   for(const z of sides){line(z*6,y,z*10,y-1,O,3);puff(z*10,y-2,2,3,color);dot(z*10,y-4,W);}
 }
 function star(x,y){r(x-2,y,5,1,'#ffcf61');r(x,y-2,1,5,W);dot(x,y,'#ffffff');}
 function person(){
   const is=(...names)=>names.includes(id);
   const beard=is('raider','chief'),helm=is('knight','guard','warlord'),bones=is('skeleton','lich');
   const tiny=is('goblin','kobold','king'),big=beard||is('orc','bull','troll','warlord','guard');
   const magic=is('mage','lich','ghost'),cape=helm||bones||magic||is('scout','archer','king','elf');
   const skin=bones?'snow':is('goblin','king','orc','warlord')?'green':is('bull','kobold')?'oak':
      is('zombie','lizard')?'leaf':id==='troll'?'blue':id==='elf'?'lilac':id==='ghost'?'ice':'skin';
   const a=8+Number(big||helm)-Number(profile),h=7,body=big?7:5;
   const y=22+(tiny?-2:big?1:0),j=-y+h-2;
   const hover=is('ghost','lich')?round(sin(t)*2)+3:0;
   const faceX=round(axis*(profile?4:3));
   if(!hover)for(const z of sides){
     const x=z*(profile?1:3)+round(stride*z*(profile?5:2)),v=-2-round(max(0,z*stride)*3);
     line(z*3,-14-hop,x,v,O,2);
     if(bones)line(z*3,-13-hop,x,v,col.snow[2]);
     r(x-1,v,4,3,O);r(x,v,3,1,bones?W:'#aa7348');
   }
   ox=drift;oy=-4-hop-hover;
   if(is('lizard','kobold','bull')){
     line(-2,-8,-11,-4+flap,O,4);line(-2,-7,-10,-3+flap,col[skin][2],2);
     puff(-11,-3+flap,2,2,id==='bull'?'oak':skin);
   }
   if(id==='thief'){puff(-body-1,j+4,4,5,'oak');r(-body-4,j,6,1,'#ffcc66');}
   function mantle(){
     const q=col[bones?'teal':helm?'red':coat];
     for(let k=0;k<10;k++){
       const offset=round((flap-2)*axis*k*.1);
       r(offset-6-Math.floor(k/2),j+k,13+k,2,O);r(offset-5-Math.floor(k/2),j+k,11+k,1,q[k%4?1:2]);
     }
   }
   if(cape&&!back)mantle();
   function arm(z){
     const active=move&&(is('guard','warlord')?z===-1:z===1||move.is('clap','quake','draw','volley','quick'));
     let ex=z*(body+2)+round(z*stride*2),ey=-6+round(z*stride*3)+(id==='troll'?4:0);
     if(active){
       ex+=round(move.push*(axis*4-z*(move.is('clap')?6:1))-move.wind*2+move.twist*4);
       ey+=move.hand+round(depth*move.push*2);
       if(z<0&&move.is('draw','quick','volley'))ex+=round(9-3*move.wind);
     }
     line(z*4,j+2,ex,ey,O,2);line(z*4,j+2,ex,ey,col[bones?'snow':coat][2]);
     puff(ex,ey,id==='troll'?3:2,id==='troll'?3:2,helm?'blue':skin);
     if(active&&z===1&&['短剣','長剣','槍','斧','棍棒','王笏'].includes(s.tool)){
       const blade=s.tool.endsWith('剣'),length=s.tool==='短剣'?6:10;
       const ux=cos(move.angle),uy=sin(move.angle),tx=ex+round(ux*length),ty=ey+round(uy*length);
       line(ex,ey,tx,ty,O,3);line(ex+1,ey,tx+1,ty,blade?col.ice[2]:col.oak[2]);
       if(blade)line(ex+2*ux-2*uy,ey+2*uy+2*ux,ex+2*ux+2*uy,ey+2*uy-2*ux,col.gold[2]);
       else if(s.tool==='斧')line(tx-uy*3,ty+ux*3,tx+uy*3,ty-ux*3,col.ice[2],3);
       else if(s.tool==='王笏')star(tx,ty);
       else puff(tx,ty,2,2,s.tool==='槍'?'ice':'oak');
     }
     if((id==='archer'||move&&id==='elf')&&z===1){
       for(const k of sides){line(ex+3,ey,ex,ey+k*7,O,2);line(ex+3,ey,ex,ey+k*7,col.gold[2]);}
       if(move)for(const k of sides)line(ex,ey+k*6,ex-round(move.wind*6),ey,W);
       else line(ex,ey-6,ex,ey+6,W);
     }
     if(is('guard','warlord')&&z===-1){
       puff(ex,ey-2,5,6,'blue');r(ex-3,ey-2,7,1,W);r(ex,ey-5,1,7,W);puff(ex,ey-2,2,2,'gold');
     }
     if(is('mage','lich')&&z===1){
       line(ex+3,ey+4,ex+4,ey-12,O,2);line(ex+3,ey+4,ex+4,ey-12,col.oak[2]);
       puff(ex+4,ey-13,3,3,'gold');star(ex+4,ey-13);star(ex+8,ey-16+flap);
     }
   }
   if(!move||back){arm(-1);if(!profile)arm(1);}
   if(bones&&!hover){
     r(-1,j,3,-j-6,O);r(0,j,1,-j-6,W);
     for(let k=0;k<3;k++){r(-4,j+3+k*3,9,3,O);r(-3,j+4+k*3,7,1,W);}
     puff(0,-6,4,2,'snow');
   }else if(magic){
     for(let k=0;k<15;k++){
       const w=5+Math.floor(k/4),off=round(flap*k/15);
       r(off-w,j+k,w*2+1,2,O);r(off-w+1,j+k,w*2-1,1,col[coat][k===13?3:2]);
       r(off-w+1,j+k,2,1,col[coat][1]);
     }
     for(const z of sides)star(z*8+flap,j+13);
   }else{
     puff(0,round((j-5)/2),body,Math.ceil((-j-4)/2)+1,coat);
     r(-body+1,-8,body*2-1,3,'#714933');r(-body+1,-8,body*2-1,1,'#bb8151');r(-1,-8,3,3,'#fcce6d');dot(0,-7,O);
     if(beard||is('thief','merc','scout')){line(-4,j+3,4,-7,O,2);line(-4,j+3,4,-7,'#dd9e55');}
     if(helm){r(-3,j+4,7,1,'#a1b9bf');r(-1,j+3,3,3,'#ffdc80');}
   }
   if(cape&&back)mantle();
   if(profile&&(!move||back))arm(1);
   if(id==='archer')for(let k=0;k<3;k++)line(-4,j+3,-10-k*2,j-6+k*2,col.oak[0],2);
   if(is('goblin','king','orc','warlord','elf','troll'))for(const z of sides)ear(z*(a-1),-y,z,skin);
   oy-=y;
   // Individual face masks and distinct rear views keep all eight directions readable.
   if(helm){
     if(id==='warlord')horns(-5,'gold');
     else{
       line(0,-h,-2,-h-4,O,2);puff(-4,-h-4,4,3,id==='guard'?'blue':'red');
       r(-8,-h-4+flap,3,2,col[trim][2]);
     }
     puff(0,0,a,h+1,coat);r(-a+1,-2,2*a-1,3,'#a9bace');r(-a+1,-1,2*a-1,2,'#65748a');
     r(faceX-1,-h,3,h-2,'#8fa2b4');r(faceX,-h,1,h-2,'#c6d5da');
     if(!back){
       r(-a+2+faceX,1,2*a-3-faceX,5,'#353443');ox+=faceX;eyes(1,3,true);ox-=faceX;
       for(const z of sides){r(z*(a-2),0,1,2,'#ffda81');r(z*(a-3)-1,5,2,1,'#db8974');}
       r(faceX-1,-3,3,3,'#ffcf62');dot(faceX,-2,'#fff1c1');
     }
   }else if(bones){
     puff(0,0,a,h,'snow');
     if(!back){
       ox+=faceX;r(-4,h-2,9,4,O);r(-3,h-2,7,3,'#fff2d0');
       for(let x=-2;x<=2;x+=2)dot(x,h,'#b69c76');
       for(const z of profile?[1]:sides){oval(z*3,1,1,2,'#62504a');dot(z*3,0,'#ffedcc');r(z*5-1,4,3,1,rose);}
       dot(0,4,'#ac8159');ox-=faceX;
     }
   }else{
     if(beard)puff(0,2,a+1,h+1,'oak');
     const hair=group===0||id==='elf',hairTone=id==='elf'?'snow':id==='scout'?'gold':'oak';
     puff(0,0,a,h,hair&&back?hairTone:skin);
     if(hair&&!back&&!beard){
       puff(0,-3,a,h-2,hairTone);oval(round(faceX/2),1,a-2,h-2,col[skin][2]);
       for(const z of sides)r(z*(a-2),-2,2,5,id==='thief'?'#9f5c3f':col[hairTone][1]);
     }
     if(!back){
       ox+=faceX;eyes(0,3,false,!beard);
       if(beard){
         for(let x=-a+2;x<=a-2;x+=3)puff(x,h-Math.floor(abs(x)*.35),3,3,'oak');
         for(const z of sides){oval(z*2,4,3,2,'#78432f');r(z*2-1,3,2,1,'#be8051');}
         oval(0,3,2,1,'#f5986e');
       }
       if(is('goblin','orc','king','lizard'))for(const z of sides){
         r(z*3,-2,2,1,'#587041');r(z*2,4,1,2,'#fff6d8');
       }
       if(is('bull','kobold')){
         puff(0,5,5,3,id==='bull'?'skin':'snow');
         if(id==='bull'){dot(-2,5,O);dot(2,5,O);}else r(-1,3,3,2,O);
       }
       if(id==='troll')puff(0,3,3,2,'pink');
       ox-=faceX;
     }
     if(beard){r(-a,-h+2,2*a+1,3,'#754630');r(-a+1,-h+2,a*2-1,2,'#e59b44');dot(1,-h+2,W);}
     if(id==='thief'){
       const q=col.red;
       puff(-a-2,-3,3,2,'red');line(-a,-3,-a-5,flap+1,O,2);line(-a,-3,-a-5,flap+1,q[2]);
       for(let k=0;k<=5;k++){let w=a-max(0,abs(k-5)-2);r(-w,k-h-1,2*w+1,2,O);r(-w+1,k-h-1,2*w-1,1,q[k<2?3:2]);}
       r(-a,-2,a*2+1,1,q[0]);for(let u=-a+2;u<a;u+=4)dot(u,-4,W);
     }
     if(id==='goblin'){leaf(0,-h+1,1);r(-3,-h+1,2,2,'#527648');}
     if(id==='scout'||id==='archer'){
       puff(-2,-6,8,4,coat);r(-7,-4,18,2,col[coat][0]);r(-6,-4,16,1,col[coat][2]);
       if(id==='archer'){line(-5,-6,-10,-12,O,2);line(-5,-6,-10,-12,W);}
       else puff(-6,-9,2,2,'snow');
     }
     if(id==='mage'){
       for(let k=0;k<10;k++){const x=-round((10-k)*.42);r(x-k,-14+k,2*k+2,2,O);r(x-k+1,-14+k,2*k,1,col.plum[k%4?2:1]);}
       r(-11,-5,23,3,O);r(-10,-5,21,2,col.plum[1]);star(4,-5);
     }
     if(id==='merc'){r(-8,-6,17,3,col.blue[0]);r(-7,-5,15,1,col.blue[2]);puff(-7,-1,3,3,'blue');}
     if(id==='savage'||id==='bull'){
       puff(0,-6,8,4,id==='bull'?'oak':'gold');horns(-6);
       if(id==='bull')for(const z of sides){puff(z*9,-2,3,2,'oak');dot(z*6,2,W);}
     }
     if(id==='kobold')for(const z of sides)puff(z*7,-4+flap,3,6,'oak');
     if(id==='troll'||id==='orc'||id==='lizard'){
       for(let j=0;j<3;j++)puff(j*4-5,-7+abs(j-1),2,j===1?4:3,id==='lizard'?'gold':id==='orc'?'red':'snow');
     }
     if(id==='zombie'){
       puff(0,-6,7,3,'teal');line(-6,-3,4,-7,W,2);r(-4,-5,3,3,'#dda16d');
     }
     if(id==='elf'){for(const z of sides)line(z*7,-5,z*8+flap,8,col.snow[2],2);puff(-5,-6,3,3,'snow');}
     if(id==='ghost'){puff(0,-7,4,2,'snow');star(-10+flap,-5);star(11,flap+1);}
   }
   if(!beard)scarf(h+1,trim);
   if(move&&!back){oy=-4-hop-hover;ox=drift;arm(-1);arm(1);}
   if(is('king','chief','lich','warlord'))crown(-8);
 }
 function dragon(){
   const q=col[coat],lift=id==='wyvern'?6+flap:0,dx=round(6*axis);
   ox=drift;oy=1-hop-lift;
   function tail(){
     for(const layer of [0,1])for(let j=0;j<13;j++){
       const x=-6-j+round(move?.is('tail')?j*move.push*2:0),v=-7+round(2*sin(j*.35)-j*.33+j*flap*.12);
       if(!layer)oval(x,v,max(2,6-(j>>1)),max(2,5-(j>>2)),O);
       else{oval(x,v,2,max(1,4-(j>>2)),q[1]);if(j%4===0)r(x,v-4,2,2,col.gold[2]);}
     }
   }
   if(!back)tail();
   if(id!=='drake')for(const z of sides){
     const v=-16+flap+(move?.is('gust','dive')?round(swing*7):0),x=z*11;
     for(let j=0;j<10;j++){const k=8-round(j*.62);r(x+z*j,v-j+Math.floor(j*.5),2,k+2,O);r(x+z*j,v-j+Math.floor(j*.5)+1,1,k,col.gold[2]);}
     line(x,v+5,x+z*9,v-5,O);line(x,v+4,x+z*8,v-5,q[2]);line(x,v+5,x+z*8,v-1,q[0]);
   }
   puff(0,-10,12,10,coat);
   if(!back){puff(1+dx,-8,8,7,'snow');for(let j=0;j<3;j++)r(-4+dx,-10+j*3,10,1,'#e7c68c');}
   else tail();
   for(const z of sides){
     const step=round(max(0,z*stride)*3);
     puff(z*8,-2-step,4,3,coat);r(z*8-2,-1-step,4,1,W);
     puff(z*9,-11+round(stride*z*2-swing*3),3,4,coat);
     ear(z*10,-28,z,coat);
     puff(z*7,-33+flap*.45,3,5,'gold');
   }
   if(id==='drake')for(let j=0;j<3;j++)puff(-11,j*5-18,4,4,'oak');
   ox+=round(dx*.55);puff(0,-24,12,10,coat);
   if(!back){
     ox+=dx;oval(0,-20,8,5,col.snow[2]);
     eyes(-26,5,false,false);dot(-1,-23,q[0]);dot(1,-23,q[0]);r(-1,-20,3,1,E);dot(-2,-21,E);dot(2,-21,E);
     for(const z of sides)r(z*3,-20,1,2,'#fffeec');
     ox-=dx;
   }else for(let j=0;j<4;j++)puff(-dx,-28+j*5,2,2,'gold');
   puff(0,-33,2,3,'gold');r(-3,-30,2,1,q[3]);r(2,-29,2,1,q[3]);
 }
 function animal(){
   const roundEar=id==='bear',pig=id==='boar',dark=id==='dire',big=roundEar||pig;
   const w=big?12:9,reach=round(axis*(w+4)),x=reach,y=-19-hop+depth*3-round(swing*2);
   ox=drift;
   function tail(){
     const u=-reach-4;
     if(pig){puff(u-3,-15+flap,3,3,'oak');dot(u-3,-15+flap,W);return;}
     if(roundEar){puff(u,-13+flap,4,4,'oak');return;}
     line(-reach*.6,-12-hop,u-5,-19-hop+flap,O,5);
     line(1-reach*.6,-11-hop,u-4,-18-hop+flap,col[coat][2],3);
     puff(u-4,-18-hop+flap,3,3,trim);
   }
   if(!back)tail();
   for(const z of sides)for(const k of sides){
     const base=z*round(5-axis*2)+k*round(axis*7),step=z*k*stride;
     const u=base+round(step*3),v=-2-round(max(0,step)*4)+depth*k-(move&&k>0?round(move.lift+(move.is('claw','rise')?move.push*7:0)):0);
     line(base,-12-hop,u,v,O,2);puff(u,v,3,2,big?coat:trim);
   }
   function head(){
     for(const z of sides){
       if(roundEar){puff(x+z*8,y-6,4,4,'oak');oval(x+z*8,y-6,2,2,'#d88967');}
       else ear(x+z*6,y-3,z,coat);
     }
     puff(x,y,w,9,coat);
     if(pig)for(let j=-1;j<=1;j++)puff(x+j*4,y-9+abs(j),2,3,'oak');
     if(back)return;
     ox+=x+round(axis*4);
     oval(0,y+4,7,4,pig?col.skin[2]:col[trim][2]);
     for(const z of profile?[1]:sides){
       const eye=z*(profile?1:4);
       if(ouch>.6||sit>.4||(pose==='idle'&&f===6))r(eye-1,y,3,1,O);
       else r(eye-1,y-2,2,3,dark?W:E);
       r(eye-1,y-4,2,1,dark?'#dae0da':'#886347');
       r(eye-1,y+1,3,1,rose);
     }
     if(pig){
       puff(0,y+4,5,3,'pink');dot(-2,y+4,O);dot(2,y+4,O);
       for(const z of sides)line(z*6,y+5,z*7,y+3,W,2);
     }else{
       r(-2,y+2,5,2,O);r(-1,y+4,3,1,O);dot(0,y+5,O);dot(-1,y+6,O);dot(1,y+6,O);
     }
     ox=drift;
   }
   if(back)head();
   puff(0,-12-hop,w+round(axis*6),big?10:7,coat);
   for(let j=0;j<3;j++)r(-4+j*3,-15-hop,2,2,col[coat][1]);
   if(!back){
     if(!pig){ox+=round(x*.6);scarf(-9-hop,dark?'gold':roundEar?'teal':'red');ox=drift;}
     head();
   }else tail();
 }
 function crawler(){
   const sc=id==='scorpion',v=-12-hop;
   ox=drift;
   if(sc){
     for(let j=0;j<=9;j++){
       const u=j*(move?.is('sting')?.36+swing*.19:.36);
       puff(-6-9*sin(u)+flap*j*.22,v-11+11*cos(u),3,3,j===9?'gold':coat);
     }
   }
   for(const z of sides)for(let j=0;j<4;j++){
     const beat=walk?sin(t+j*3+z):move?swing*(j%2?1:-1):0,foot=z*(13+j*3)+round(beat*2);
     const knee=v+7-j*4+round(beat*2);
     line(z*4,v+2,foot-z*3,knee,O,2);
     line(foot-z*3,knee,foot,-3-j-round(max(0,beat)*4),O,2);
     puff(foot-z*3,knee,2,2,coat);
   }
   function thorax(){
     puff(-6*axis,v-depth*4,11,9,coat);
     for(let j=-1;j<=1;j++)oval(-6*axis+j*5,v-depth*4-3+abs(j)*2,1,1,W);
   }
   if(!back)thorax();
   ox+=round(axis*7);oy=v+4*depth;
   puff(0,0,8,7,sc?'blue':'lilac');
   if(!back){ox+=round(axis*3);eyes(-1,3);ox-=round(axis*3);}
   if(sc)for(const z of sides){
     const px=z*12,py=3*depth-round(4*swing);
     puff(px,py,5,4,'gold');r(px-1,py-3,2,3,O);
   }
   ox=drift;oy=0;if(back)thorax();
 }
 function keeper(){
   const rock=id==='guardian',tone=rock?'stone':'oak';
   ox=drift;oy=-hop;
   for(const z of sides){
     const x=z*6+round(stride*z*2),v=-3-round(max(0,stride*z)*4);
     line(z*6,-16,x,v,O,3);puff(x,v,4,3,tone);
     line(z*9,-24,z*(14-(move?.is('clap')?round(swing*10):0)),-12+(move?move.hand:round(z*stride*3-swing*5)),O,3);
     puff(z*(14-(move?.is('clap')?round(swing*10):0)),-12+(move?move.hand:round(z*stride*3-swing*5)),4,5,tone);
     puff(z*11,-22,5,5,rock?'stone':'green');
   }
   puff(0,-18,11,10,tone);
   if(rock){
     for(const v of [-22,-16])r(-9,v,19,1,col.stone[0]);
     if(!back){puff(0,-18,5,5,'teal');star(0,-18);}
   }else for(let j=0;j<4;j++)line(-6+j*4,-22,-7+j*4,-12,col.oak[1]);
   scarf(-25,rock?'teal':'gold');
   puff(0,-32,12,9,tone);
   if(!back){
     ox+=round(axis*4);oval(0,-30,8,6,rock?'#efe3b9':col.skin[2]);eyes(-32,4);
     if(!rock)for(let j=-2;j<=2;j++)puff(j*3,-24-abs(j),3,4,'green');
     ox=drift;
   }
   if(rock){
     r(-13,-41,27,5,O);r(-12,-40,25,3,col.stone[2]);r(-11,-40,23,1,W);
     puff(-6,-41,5,2,'green');leaf(-6,-42,1);
   }else{
     for(const z of sides){
       line(z*8,-34,z*15,-44,O,3);line(z*11,-40,z*10,-44,O,2);
       puff(z*14,-43,5,4,'green');
     }
     for(let j=-2;j<=2;j++)puff(j*5,-42+abs(j)*2,5,5,j%2?'green':'leaf');
   }
 }
 if(id==='dragon'||id==='wyvern'||id==='drake')dragon();
 else if(id==='spider'||id==='scorpion')crawler();
 else if(beast)animal();
 else if(id==='guardian'||id==='giant')keeper();
 else person();

 function accent(){
   const {is,wind,push,peak,after,kind}=move;
   const hue=col[is('frost','web')?'ice':is('breath')?'red':trim];
   const a=axis||.28,b=depth*.6;
   const x=round(drift+a*(beast||id==='dragon'?20:15)),y=round(-15+b*10-hop);
   if(wind>.3&&is('star','frost','ring','float','breath','web'))star(x,y-round(wind*7));
   if(f<peak-2||f>=15)return;
   const u=(f-peak+2)/(17-peak),shade=after>.55?hue[2]:W;
   if(is('cut','sweep','spin','rise')&&f>=peak&&f<peak+4){
     const lift=is('rise')?-1:1;
     for(let j=0;j<8;j++){
       const arc=(j-4)*.34+u*1.6;
       dot(x+cos(arc)*10,y+lift*sin(arc)*9,j<4?hue[2]:W);
     }
   }
   if(is('quake','slam','jump','dive','block')){
     if(f<peak)return;
     if(kind==='quake')for(let j=0;j<24;j++)r(cos(j*.262)*(9+after*14),-3+sin(j*.262)*4,2,1,hue[2]);
     for(const z of sides)for(let j=0;j<5;j++){
       const h=round((1-after)*(j%3+1)*3);
       r(drift+z*(5+j*2+after*8),-h+(j%2),3,1,j%2?hue[2]:shade);
     }
   }else if(is('star','ring','frost','float','howl','gust','web','breath')){
     for(let j=0;j<8;j++){
       const t=j*Math.PI/4+u*(kind==='gust'?3:1),rad=3+u*7;
       const dx=round(x+cos(t)*rad),dy=round(y+sin(t)*rad*(kind==='ring'?.5:1));
       if(kind==='web'){line(x,y,dx,dy,hue[2]);line(dx,dy,x+cos(t+.785)*rad,y+sin(t+.785)*rad,W);}
       else if(kind==='breath')puff(x+round(a*j),y+round(b*j+sin(j+u*5)*j*.6),2,2,j%2?'gold':'red');
       else if(kind==='frost')line(x,y,dx,dy,j%2?W:hue[2]);
       else if(is('howl','gust','ring'))line(dx,dy,dx-sin(t)*3,dy+cos(t)*2,j%2?hue[2]:shade,1);
       else if(j%2)star(dx,dy);else dot(dx,dy,hue[2]);
     }
   }else if(is('draw','quick','volley','thrust','dash','sting')){
     for(let j=-1;j<=1;j++){
       const l=round(7*u),k=j*(kind==='volley'?5:3);
       line(x+a*(l-6)-k*b,y+b*(l-6)+k*a,x+a*l-k*b,y+b*l+k*a,j?hue[2]:W);
     }
   }else{
     const bands=is('claw')?3:is('bite','clap')?2:1;
     for(let k=0;k<bands;k++)for(let j=0;j<12;j++){
       const t=(j/11-.5)*1.8+(u-.5)*(is('rise')?-2:2);
       const wide=is('sweep','spin','tail'),rad=wide?19:8;
       const dx=wide?drift+rad*sin(t):x+cos(t)*7-k*2;
       const dy=wide?-12+cos(t)*6:y+sin(t)*rad+(k-.5)*(is('bite','clap')?7*(1-push):3);
       r(dx,dy,j<6?1:2,1,j<4?hue[2]:shade);
     }
   }
 }
 if(move){ox=oy=0;accent();}
 // A soft landing with a little puff of dust. Keep the feet planted while settling.
 const squash=1-.48*sit;
 const alpha=sit>.8?round(255-(sit-.8)*830):255;
 const flash=ouch>.8;
 for(let y=0;y<height;y++){
   const v=round((y-height+12)/squash)+height-12;
   if(v<0||v>=height)continue;
   for(let x=0;x<width;x++){
     const color=pixels[v*width+(mirror?width-1-x:x)];
     if(!color)continue;
     const k=(y*width+x)*4;
     data[k]=(color>>16)*(night?.67:1)+(flash?65:0);
     data[k+1]=(color>>8&255)*(night?.79:1)+(flash?42:0);
     data[k+2]=(color&255)*(night?1.03:1)+(night?15:0)+(flash?24:0);
     data[k+3]=alpha;
   }
 }
 if(sit>.4)for(const z of sides)for(let j=0;j<4;j++){
   const x=width/2+z*round((6+j*2+sit*5)*unit),y=height-14-round((j%2+sit*4)*unit);
   const k=(y*width+x)*4;
   data.set([255,233,175,alpha],k);
 }
 g.putImageData(im,0,0);return c;
}
root.GritBestiary={create,entries,groups,poses};
})(typeof window==='undefined'?module.exports:window);
