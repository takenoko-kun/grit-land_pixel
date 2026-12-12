/* Grit-Land • Enemy sprites. Integer scan lines, no fonts, image files or game RNG.
   Local coordinates are relative to the sole. Each connected part owns its ramp. */
(function(root){
'use strict';
const groups=['人間','魔物・亜人','野生動物・魔獣','大型ボス'];
const poses={idle:'待機',walk:'歩行',attack:'攻撃',hit:'被弾',death:'死亡'};
const entries=[];
function add(group,rows){
  for(const [id,name,coat,trim,scale=1] of rows)
    entries.push({id,name,group,coat,trim,scale,index:entries.length});
}
const colors={
 red:'421c32 802043 b3343c e65542 ffaa57', wine:'2f1d32 532039 872744 bd4053 f18b63',
 rust:'351f2a 743622 aa5128 d4853e f5c876', tan:'482532 904333 cc7042 f2a561 ffe5a5',
 oak:'241b2c 482834 794234 ab6540 e5a562', fur:'241e30 55323b 815444 c48954 ffda8c',
 gold:'532a29 9e522c d59136 ffd261 fff4b0', bone:'46303b 846354 b49677 e2ce9e fff5d4',
 iron:'1b1b30 34344a 5c6072 9298a0 ebe4ce', ice:'182544 32456a 4c7695 8ac6ce e0fcff',
 black:'131325 232036 36334b 50546b 888b9b', teal:'102534 1c4552 277276 4eb299 b3f5bb',
 green:'1e2230 314535 507044 8caa47 eddc74', moss:'182735 2e4b48 507056 91ac6a ddea9a',
 blue:'151b39 283564 345998 548cc1 b2e6ee', violet:'271836 4b285c 774893 b76eb5 ffcdd1',
 dusk:'1c1932 3c2c53 66517e 9985b5 dbc3df', ghost:'17224a 204579 258baa 66e8da e2ffdc',
 lava:'38192f 822337 d83c24 ff8c21 fff389', stone:'222433 424553 696a68 9e9d83 e0d49e'
};
const rgb=h=>parseInt(h,16);
const ramps=Object.fromEntries(Object.entries(colors).map(([k,v])=>[k,v.split(' ').map(rgb)]));
const ink=0x141422, tau=Math.PI*2, {round,sin,cos,abs,max,min}=Math;
function create(doc){
  // Gallery browsing cannot evict live frames. Only requested poses are rasterized.
  const cache=new Map(),limit=320;
  function frame(i,d,pose,phase,night=false){
    const spec=entries[i],k=((((i*8+d)*5+poseKeys.indexOf(pose))*8+phase)*2)+Number(night);
    if(cache.has(k))return cache.get(k);
    const c=render(doc,spec,d,pose,phase,night);
    if(cache.size>=limit)cache.delete(cache.keys().next().value);
    cache.set(k,c);return c;
  }
  return {frame,limit,count:()=>cache.size};
}
const poseKeys=Object.keys(poses);
function render(doc,s,d,pose,f,night){
  const {id,coat,trim,group}=s, boss=group===3,beast=group===2;
  const W=boss?160:beast?136:76,H=boss?126:beast?90:68,X=W>>1,Y=H-12;
  const canvas=doc.createElement('canvas');canvas.width=W;canvas.height=H;
  const g=canvas.getContext('2d'),im=g.createImageData(W,H),data=im.data;
  const pixels=new Uint32Array(W*H);
  const time=f*tau/8,dx=cos(d*tau/8),dy=sin(d*tau/8),side=abs(dx),sign=dx<-.01?-1:1;
  const back=dy<-.1,profile=side>.95,walk=pose==='walk',dead=pose==='death';
  const stride=walk?sin(time):0,swish=sin(time+.7),lift=walk?abs(stride)*2:sin(time)*.95;
  const thrust=pose==='attack'?[0,-.25,-.48,.48,1,.8,.36,.12][f]:0;
  const recoil=pose==='hit'?[.4,1,.87,.6,.38,.22,.12,0][f]:0;
  const fall=dead?[0,.06,.18,.43,.72,.9,.98,1][f]:0;
  const lean=thrust*5-recoil*4,shift=round(lean*side),up=round(-lift+lean*dy*.46+recoil*2);
  const size=boss?1.5:1;
  // Draw primitives in a local pixel grid. Upper-left bevel and stepped core shadow.
  function row(a,b,y,c){
    const v=Y+round(y*size);if(v<0||v>=H)return;
    const l=max(0,X+round(a*size)),r=min(W,X+round((b+1)*size));
    if(l>=r)return;
    pixels.fill(c,v*W+l,v*W+r);
    if(size>1&&v+1<H&&round((y+1)*size)-round(y*size)>1)pixels.fill(c,(v+1)*W+l,(v+1)*W+r);
  }
  function box(x,y,w,h,c){
    x=round(x);y=round(y);for(let j=0;j<round(h);j++)row(x,x+round(w)-1,y+j,c);
  }
  function oval(x,y,w,h,m,edge=true){
    const t=ramps[m];x=round(x);y=round(y);w=max(1,round(w));h=max(1,round(h));
    for(let j=-h;j<=h;j++){
      const a=round(w*Math.sqrt(1-(j/(h+.35))**2)),l=x-a,r=x+a;
      if(!t){row(l,r,y+j,m);continue;}
      row(l,r,y+j,edge?ink:t[0]);
      if(abs(j)===h&&edge)continue;
      const b=j/h;
      row(l+1,r-1,y+j,t[b>.65?0:1]);
      if(b<.7)row(l+1,r-1-(a*.28|0),y+j,t[b>.32?1:2]);
      if(b<.19)row(l+1,x+round(a*(b<-.27?.54:-.15)),y+j,t[3]);
      if(b<-.4&&b>-.9)row(l+1,l+max(1,a>>1),y+j,t[4]);
    }
  }
  function line(x,y,u,v,r,m,end=r){
    const n=max(1,Math.ceil(max(abs(u-x),abs(v-y)))),t=ramps[m];
    for(let j=t?0:1;j<2;j++)for(let a=0;a<=n;a++){
      const b=a/n,w=round(r+(end-r)*b),cx=round(x+(u-x)*b),cy=round(y+(v-y)*b);
      if(!t)box(cx-w,cy-w,w*2+1,w*2+1,m);
      else if(!j)box(cx-w,cy-w,w*2+1,w*2+1,ink);
      else if(w){box(cx-w+1,cy-w+1,w*2-1,w*2-1,t[1]);box(cx-w+1,cy-w+1,max(1,w),max(1,w),t[3]);}
    }
  }
  function poly(points,m){
    const t=ramps[m],ys=points.map(p=>p[1]);
    for(let y=Math.ceil(min(...ys));y<=max(...ys);y++){
      const cuts=[];
      for(let i=0;i<points.length;i++){
        const [x0,y0]=points[i],[x1,y1]=points[(i+1)%points.length];
        if((y0>y)!==(y1>y))cuts.push(round(x0+(x1-x0)*(y-y0)/(y1-y0)));
      }
      cuts.sort((a,b)=>a-b);
      for(let i=0;i<cuts.length;i+=2){
        const l=cuts[i],r=cuts[i+1];row(l,r,y,t?t[1]:m);
        if(t)row(l,l+round((r-l)*.61),y,t[2]);
      }
    }
    if(t)points.forEach(([x,y],i)=>{const [u,v]=points[(i+1)%points.length];line(x,y,u,v,0,ink);});
  }
  function gem(x,y,m,r=2){
    const p=ramps[m];for(let j=-r;j<=r;j++)box(x-r+abs(j),y+j,(r-abs(j))*2+1,1,p[j>0?1:3]);
    box(x,y-1,1,2,p[4]);
  }
  function horn(x,y,z,h,m='bone'){
    line(x,y,x+z*.8,y-h*.32,3,m,2);line(x+z*.8,y-h*.32,x+z,y-h,2,m,0);
    line(x+z*.8,y-h*.32,x+z,y-h,0,ramps[m][3]);
  }
  function crown(x,y,w,m='gold'){
    for(let j=-2;j<=2;j++){const a=x+round(j*w/2);line(a,y,a+j,y-4-(j===0?3:0),2,m,0);}
    box(x-w,y-1,w*2+1,3,ink);box(x-w,y,w*2+1,1,ramps[m][3]);gem(x,y,'lava');
  }
  function person(){
    const is=(...names)=>names.includes(id);
    const heavy=is('raider','guard','knight','chief','orc','troll','bull','king','warlord','guardian','giant');
    const robe=is('mage','ghost','lich'),hood=is('archer','mage','ghost','lich');
    const bones=is('skeleton','lich'),armored=is('guard','knight','merc','warlord'),wild=is('raider','savage','chief');
    const small=is('goblin','kobold'),huge=is('giant','guardian','warlord'),hunch=is('troll','zombie','kobold');
    const tall=huge?11:small?-8:hunch?-3:heavy?2:0;
    const skin=group===0?'tan':bones?'bone':is('elf')?'dusk':is('bull','kobold')?'fur':is('guardian')?'stone':is('giant')?'oak':coat;
    const w=(huge?14:heavy?9:is('scout','skeleton','elf')?5:7)-(profile?2:0);
    const drift=is('ghost','lich')?round(3+sin(time)*2):0;
    const x=shift,y=-22-tall+up-drift,hx=x+round(side*(hunch?6:2)),hy=y-(hunch?5:9),hips=-11-round(tall*.4)-drift;
    const hat=armored||is('savage'),magic=is('mage','lich','ghost','elf');
    const eyes=magic?'ghost':group===0?'bone':'lava';
    const edges=profile?[1]:[-1,1];
    const flutter=round(swish*2+stride*2);
    if(is('lizard','kobold','bull')){
      line(0,hips,-11,hips+4,4,skin,2);line(-11,hips+4,-22,hips+flutter,2,skin,0);
    }
    function cape(){
      const far=-w-3-round(7*side)-flutter,m=is('knight','guard','warlord','chief')?'red':coat;
      poly([[x-w,y-2],[x+w,y],[w+1,hips+6],[1,hips+4],[far+6,hips+7],[far,hips+4]],m);
      for(let i=0;i<3;i++)line(x-w+3*i,y+2,far+i*5+2,hips+3,0,ramps[m][3]);
      line(far,hips+3,far+6,hips+6,0,ramps[trim][3]);
    }
    const cloaked=is('knight','guard','chief','scout','archer','warlord','elf','lich','king');
    if(cloaked&&!back)cape();
    for(const z of [-1,1]){
      const ax=round(z*(w*.5+stride*side*4)),ay=round(-2-max(0,stride*z)*4+z*dy*stride*1.5);
      if(!robe){
        const leg=bones?'bone':group&& !armored?skin:'black';
        line(z*3,hips,ax,ay,huge?5:bones?1:3,leg);
        oval(ax+round(side),ay,huge?5:3,2,bones?'bone':armored?coat:group?skin:'oak');
        box(ax-2,ay-4,5,1,ramps[trim][2]);
      }
    }
    if(is('archer','elf'))for(let i=0;i<3;i++){
      line(x-5,y+5,x-12-i*2,y-10+i*2,1,'oak');box(x-13-i*2,y-12+i*2,2,4,ramps[trim][4]);
    }
    if(robe){
      poly([[x-w,y],[x+w,y],[w+4,-2-drift],[2,-4-drift],[-2,-1-drift],[-w-5+flutter,-3-drift]],coat);
      for(const z of [-1,1]){
        line(x,y+4,z*5,-4-drift,1,trim);
        for(let j=0;j<3;j++)gem(z*(4+j*3),-5-drift+(j%2),trim,1);
      }
      if(drift)for(let j=0;j<5;j++)gem(12*sin(j*3+time),-1-j*2,trim,1);
    }else if(!bones){
      poly([[x-w,y],[x+w,y],[w-1,hips-1],[w+2,hips+4],[0,hips+2],[-w-1,hips+4]],coat);
      oval(x,y+4,w,heavy?9:7,wild||is('orc','troll','bull')?skin:coat);
      for(let j=0;j<3;j++)line(x-w+2+j*4,y+5,-w+2+j*4,hips,0,ramps[coat][1]);
      box(-w,hips-2,w*2+1,4,ink);box(-w,hips-1,w*2,2,ramps.oak[2]);
      box(round(side*3)-2,hips-2,5,4,ramps[trim][3]);box(round(side*3)-1,hips-1,3,2,ink);
      if(!back)line(x-w+2,y-1,w-3,hips-3,1,is('scout')?'bone':'oak');
    }else{
      line(x,y,0,hips,2,'bone');
      for(let i=0;i<4;i++)for(const z of [-1,1])line(x,y+2+i*3,x+z*(6-i),y+3+i*3,0,ramps.bone[4]);
      oval(0,hips,4,2,'bone');
    }
    if(cloaked&&back)cape();
    function arm(z){
      const ax=x+z*(w+1),reach=z===1?thrust:0;
      const tx=ax+round(side*reach*10+z*(2+stride*2)),ty=y+round((hunch&&!small?17:11)+stride*z*3+reach*(dy*6-7));
      const r=huge?5:heavy?4:bones?1:3;
      line(ax,y+2,tx,ty,r,armored?coat:robe?coat:skin);
      oval(tx,ty,r,r,bones?'bone':armored?'iron':skin);
      if(armored||heavy||is('savage')){
        oval(ax,y+1,r+2,r+1,wild?'fur':id==='giant'?'moss':coat);
        box(ax-r,y+2,2*r+1,1,ramps[trim][3]);
        for(let k=-1;k<=1;k++)box(ax+3*k,y+1,1,1,ramps[trim][4]);
      }
      if(is('guard','merc','king')&&z===-1){
        const sw=id==='guard'?7:5;
        poly([[tx-sw,ty-8],[tx,ty-10],[tx+sw,ty-8],[tx+sw-1,ty+3],[tx,ty+7],[tx-sw,ty+3]],trim);
        oval(tx,ty-2,sw-1,6,coat);gem(tx,ty-2,'gold',3);
      }
      if(z===1&&is('mage','lich','elf')){
        line(tx+3,ty+6,tx+4,y-9,1,'gold');oval(tx+4,y-12,4,4,trim);
        gem(tx+4,y-13,eyes,2);gem(tx+6+swish*3,y-18+lift,trim,1);
      }
      if(z===1&&id==='archer'){
        for(const k of [-1,1])line(tx+3,ty,tx-1,ty+k*10,1,'gold');
        line(tx-1,ty-10,tx-1,ty+10,0,ramps.bone[3]);
      }
    }
    arm(-1);arm(1);
    if(wild||is('chief','king','bull','warlord')){
      for(let j=-4;j<=4;j++)oval(x+j*w/4,y+2-abs(j),2,3+abs(j)%2,is('chief','king')?'bone':'fur');
    }
    if(is('thief','scout','merc')){
      line(hx-5,hy,-15-flutter,hy+5,2,trim,1);
      line(hx-5,hy,-12,hy+8+flutter,1,trim);
    }
    const hatColor=hood||hat?coat:is('elf','chief')?'bone':group?skin:'oak';
    oval(hx,hy,hood?10:8,hood?10:8,hatColor);
    const fx=hx+round(side*3);
    if(!back){
      oval(fx,hy+2,profile?5:7,6,hood||armored&&id!=='merc'||is('ghost')?'black':skin);
      if(!hat&&!hood&&!bones){
        for(let j=-2;j<3;j++)box(fx+j*2-1,hy-5,2,2+abs(j)%2,ramps[hatColor][1]);
      }
      if(is('raider','chief','savage','bull')){
        for(let i=-2;i<=2;i++)line(fx+i*2,hy+4,fx+i*2-1,hy+9-abs(i),1,is('chief')?'bone':'oak');
      }
      if(is('thief','scout','elf')){box(fx-5,hy+3,11,4,ramps[coat][1]);box(fx-4,hy+3,9,1,ramps[trim][2]);}
      if(armored&&id!=='merc'){box(fx-5,hy+3,11,4,ramps[coat][2]);for(let j=-2;j<=2;j++)box(fx+j*2,hy+4,1,3,ink);}
      for(const z of edges){
        const ex=fx+z*(profile?1:3);
        box(ex-2,hy,4,bones?4:3,ink);box(ex-1,hy+1,2,magic?2:1,ramps[eyes][4]);
        if(id==='merc'&&z===-1)line(ex+1,hy-1,ex-1,hy+3,0,ramps.red[3]);
      }
    }
    if(id==='thief'||hat){
      box(hx-8,hy-4,17,3,ramps[trim][2]);box(hx-7,hy-4,14,1,ramps[trim][4]);
      if(hat)gem(hx+side*4,hy-3,trim);
    }
    if(is('knight','savage','bull','warlord'))for(const z of [-1,1])horn(hx+z*6,hy-3,z*(id==='bull'?10:6),id==='knight'?10:7,id==='knight'?'red':'bone');
    if(id==='guard')line(hx,hy-8,hx-6,hy-11,2,'red',1);
    if(id==='mage'){
      poly([[hx-8,hy-6],[hx-3,hy-17],[hx-9,hy-18],[hx+3,hy-16],[hx+8,hy-6]],coat);
      box(hx-12,hy-6,25,3,ramps[coat][1]);gem(hx+2,hy-5,trim);
    }
    if(is('chief','king','lich','warlord'))crown(hx,hy-6,7);
    if(is('goblin','elf','orc','king','warlord','troll')){
      for(const z of [-1,1]){
        const height=is('elf','goblin','king')?8:3;
        poly([[hx+z*6,hy],[hx+z*16,hy-height],[hx+z*10,hy+3],[hx+z*7,hy+4]],skin);
        line(hx+z*8,hy+1,hx+z*13,hy-height+3,0,ramps.rust[3]);
        if(z===-1)gem(hx-10,hy+3,'gold',1);
      }
    }
    if(is('kobold','bull'))for(const z of [-1,1]){
      poly([[hx+z*2,hy-6],[hx+z*9,hy-13],[hx+z*8,hy]],skin);
      line(hx+4*z,hy-5,hx+7*z,hy-9,0,ramps.rust[3]);
    }
    if(is('goblin','orc','troll','king','warlord')&&!back){
      oval(fx,hy+5,6,id==='troll'?5:4,skin);
      oval(fx+side*2,hy+2,id==='troll'?4:2,2,skin);
      box(fx-4,hy+5,9,1,ink);
      for(const z of [-1,1]){
        line(fx+4*z,hy+6,fx+5*z,hy+2,1,'bone',0);
        box(fx+4*z,hy+3,1,3,ramps.bone[4]);
        line(fx+z,hy-1,fx+5*z,hy-3,0,ink);
      }
    }
    if(is('kobold','bull','lizard')&&!back){
      const mx=fx+round(side*3);
      oval(mx,hy+5,5,4,id==='lizard'?skin:'fur');
      box(mx-3,hy+5,7,1,ink);box(mx-1,hy+2,3,2,ink);
      for(const z of [-1,1])box(mx+z*2,hy+5,1,2,ramps.bone[4]);
      if(id==='bull')gem(mx,hy+6,'gold');
    }
    if(is('lizard','orc','warlord')){
      for(let j=0;j<5;j++){
        const xx=hx-8+2*j,yy=hy-abs(4-j)*-2-9;
        poly([[xx-2,yy+3],[xx-4,yy-5],[xx+3,yy+2]],trim);
      }
    }
    if(id==='troll'){
      for(const z of [-1,1])oval(x+z*11,y+17,5,5,coat);
      for(let j=0;j<5;j++)oval(hx-7+j*3,hy-6+abs(2-j),3,3,'stone');
    }
    if(bones&&!back){
      for(const z of edges)oval(fx+z*3,hy+1,2,2,ink);
      for(const z of edges)gem(fx+z*3,hy+1,eyes,1);
      box(fx-1,hy+3,2,2,ink);
      for(let j=-2;j<=2;j++)box(fx+2*j,hy+5,1,3,ramps.bone[4]);
    }
    if(id==='zombie'){
      box(hx-6,hy-6,9,2,ramps.moss[0]);box(hx-5,hy-8,5,3,ramps.moss[0]);
      if(!back){box(fx-5,hy,4,2,ramps.bone[4]);line(fx-3,hy+5,fx+3,hy+4,1,ink);}
      for(const z of [-1,1]){
        line(x+z*w,y+4,x+z*w+round(9*side),y+4+round(dy*6+swish*z),2,'moss');
        for(let j=0;j<3;j++)box(x+z*w+round(9*side)+j-1,y+4+round(dy*6+swish*z),1,2+j%2,ramps.moss[4]);
      }
    }
    if(id==='elf'){
      for(const z of [-1,1])line(hx+6*z,hy-3,hx+9*z+flutter,y+7,2,'ice',1);
      line(hx-5,hy-6,hx+4,hy-4,1,'ice');gem(hx+1,hy-4,'violet');
    }
    if(id==='ghost'){
      for(let j=0;j<6;j++){
        const t=time+j*1.05;
        line(12*cos(t),y+8+sin(t)*13,16*cos(t-.5),y+6+sin(t-.5)*13,1,'ghost',0);
        gem(16*cos(t),y+8+sin(t)*14,'ghost',1);
      }
    }
    if(is('goblin','kobold','troll'))line(x-6,y+1,x+5,y+2,1,trim);
    if(id==='king'||id==='warlord'){
      for(const z of [-1,1]){
        const ax=x+z*w;
        for(let j=0;j<3;j++)horn(ax+z*j*2,y+1+j,z*(4+j),6-j,'gold');
        oval(ax,y+1,5,5,id==='king'?'wine':'iron');gem(ax,y+1,'gold',3);
        box(ax-4,y+6,9,1,ramps.gold[3]);
      }
      crown(hx,hy-6,8);
      if(!back){
        for(let j=-3;j<=3;j++)gem(x+j*2,y+9-abs(j),j===0?'lava':'gold',j===0?3:1);
        if(id==='warlord')for(const z of [-1,1])horn(fx+z*4,hy+7,z*4,7);
      }
    }
    if(id==='guardian'){
      const slab=(x,y,w,h)=>{
        box(x-w,y-h,w*2+1,h*2+1,ink);box(x-w+1,y-h+1,w*2-1,h*2-1,ramps.stone[1]);
        box(x-w+1,y-h+1,w*2-3,h*2-3,ramps.stone[2]);box(x-w+1,y-h+1,w*2-3,2,ramps.stone[4]);
        line(x-w+2,y-h+2,x-w+2,y+h-3,0,ramps.stone[3]);
        for(let j=0;j<3;j++)box(x+2*j-3,y+j-2,2,1,ramps.stone[1]);
      };
      for(const z of [-1,1]){
        const ax=x+z*(w+2),ay=y+round(12+z*stride*4-thrust*7);
        slab(ax,ay,6,8);slab(ax,y,8,5);
        for(let j=0;j<3;j++)box(ax-4+j*3,ay+4,1,4,ink);
        gem(ax,ay-2,'ghost',3);box(ax-5,y-1,11,1,ramps.gold[3]);
      }
      slab(x,y+7,10,7);gem(x,y+7,'teal',6);gem(x,y+7,'ghost',3);
      slab(hx,hy,8,8);slab(hx,hy-8,10,2);
      if(!back){box(fx-6,hy-1,12,3,ink);box(fx-4,hy,8,1,ramps.ghost[3]);}
      for(const z of [-1,1])line(hx+z*5,hy+2,hx+z*3,hy+6,0,ink);
    }
    if(id==='giant'){
      for(const z of [-1,1]){
        line(hx+z*4,hy-4,hx+z*13,hy-12,3,'oak',1);
        line(hx+z*13,hy-12,hx+z*12,hy-17,1,'oak');
        line(hx+z*10,hy-9,hx+z*19,hy-12,1,'oak');
        for(let i=0;i<4;i++){
          oval(hx+z*(10+i*3),hy-12+(i%2)*2,4,4,i%2?'green':'moss');
          oval(x+z*(9+i*3),y+2-i,5,5,i%2?'moss':'green');
          line(x+z*(6+3*i),y+6,x+z*(7+3*i)+flutter,y+15+i*2,1,'oak',0);
        }
      }
      if(!back)for(let j=-3;j<=3;j++)line(fx+j*2,hy+4,fx+j*2+flutter,hy+21-abs(j)*3,2,'moss',0);
      for(let j=0;j<5;j++)oval(hx+4*j-8,hy-6-j%2,4,4,'green');
    }
    if(id==='lich'){
      for(const z of [-1,1]){
        for(let j=0;j<3;j++)line(x+z*(5+j*3),y+2,x+z*(9+j*3),y-7-j*2,2,'gold',0);
        oval(x+z*9,y+2,5,4,'violet');gem(x+z*9,y+2,'ghost',3);
        for(let j=0;j<6;j++)gem(z*(16+3*sin(time+j)),y+16-j*6,trim,j%2+1);
      }
      for(let j=-2;j<=2;j++)gem(x+j*3,y+7-abs(j),j?'gold':'ghost',2);
    }

  }
  function crawler(){
    const sc=id==='scorpion',y=-14+up,x=shift;
    if(sc){
      for(let i=0;i<=10;i++){
        const a=i*.32;
        oval(x-8*side-12*sin(a)+swish*i*.3,y-13+13*cos(a),4,4,i%3===0?trim:coat);
      }
      line(x-8*side+swish*3,y-26,x+3+swish*3,y-20,3,trim,0);
    }
    function legs(z){
      for(let j=0;j<4;j++){
        const t=(j-1.5)*7,b=walk?sin(time+Math.PI*j+z*1.4):0;
        const ax=x+z*(18-7*side)+t*side,ay=y+dy*t*.5-4+abs(t)*.65-abs(b)*3;
        const fx=ax+z*6+4*b,fy=-3+dy*t*.38-max(0,b)*5;
        line(x,y+4,ax,ay,2,coat);oval(ax,ay,3,3,trim);
        line(ax,ay,fx,fy,2,coat,1);line(fx,fy,fx-z,fy+2,0,ink);
      }
    }
    legs(-1);legs(1);
    const abdomen=()=>{oval(x-7*side,y-3*dy,11,10,coat);
      for(let j=-1;j<2;j++)gem(x-7*side+j*4,y-3*dy-2+abs(j)*2,trim,2);};
    if(!back)abdomen();
    const hx=x+7*side,hy=y+4*dy+1;
    oval(hx,hy,8,7,coat);
    if(!back)for(const z of [-1,1]){
      gem(hx+z*3,hy,'lava',2);gem(hx+z*6,hy-2,'lava',1);
      line(hx+z*4,hy+3,hx+z*2,hy+8,2,'bone',0);
    }
    if(sc)for(const z of [-1,1]){
      const px=hx+z*13+side*8,py=hy+6*dy-4*thrust;
      line(hx,hy+2,px,py,3,coat);oval(px,py,6,5,trim);
      for(const k of [-1,1])line(px+k*3,py,px+k*(3-2*thrust),py+7*(back?-1:1),2,trim,0);
    }
    if(back)abdomen();
  }
  function animal(){
    const bear=id==='bear',pig=id==='boar',wolf=id==='wolf'||id==='dire',dragon=id==='dragon';
    const flying=id==='wyvern'||dragon,reptile=flying||id==='drake';
    const thick=bear||pig||reptile,body=bear?14:thick?11:8,span=thick?14:11;
    const y=-(thick?18:14)+up-(flying?round(8+swish*3):0),x=shift;
    const hx=x+round((span+4+thrust*3)*side),hy=y+round(dy*6-(pig?0:reptile?9:4)+thrust*2);
    function wing(z){
      const tip=x+z*(dragon?43:38),peak=y-17-round(11*swish),end=y+5;
      poly([[x,y],[x+z*12,peak+2],[tip,peak-4],[tip-z*6,end-4],[tip-z*15,end-7],[x+z*15,end],[x+z*8,end-2]],trim);
      for(let j=0;j<3;j++){
        const endX=tip-z*(6+j*10),endY=end-(j===1?7:j===0?4:0);
        line(x+z*12,peak+2,endX,endY,1,coat,0);
        line(x+z*12,peak+3,endX-z*4,endY-6,0,ramps[trim][3]);
      }
      line(x,y,x+z*12,peak+2,3,coat,2);line(x+z*12,peak+2,tip,peak-4,2,coat,0);
      horn(x+z*12,peak+2,z*3,5);
    }
    if(flying){wing(-1);wing(1);}
    function tail(){
      if(bear)return;
      const n=reptile?17:9;
      for(let j=0;j<n;j++){
        const t=j/n,tx=x-side*(span+1+j*1.33)+t*swish*5,ty=y-dy*(4+j*.6)+sin(t*4+time)*t*3-t*(pig?5:6);
        oval(tx,ty,max(1,round((pig?2:5)*(1-t))),max(1,round((pig?2:5)*(1-t))),j>n*.69?trim:coat);
        if(reptile&&j%4===0)gem(tx,ty-3,trim,1);
      }
    }
    if(!back)tail();
    for(const z of [-1,1])for(const a of [-1,1]){
      if(id==='wyvern'&&a===1)continue;
      const step=stride*z*a,ax=x+round(a*(span-4)*side+z*(body-3)*(1-side*.45));
      const ay=y+3+round(dy*a*4+side*z*2);
      const foot=ax+round(step*5+side*(a===1?1:-1)),floor=round((flying?y+18:-3)+dy*a*2+side*z-max(0,step)*4);
      const knee=ax+round((a>0?-2:3)*side+step*2),ky=round((ay+floor)*.5);
      line(ax,ay,knee,ky,thick?5:3,coat,thick?3:2);
      line(knee,ky,foot,floor,thick?3:2,coat,2);
      oval(foot+side,floor,thick?4:3,2,wolf?trim:coat);
      if(!wolf)for(let j=0;j<3;j++)box(foot-1+2*j,floor+1,1,1,ramps.bone[3]);
    }
    function head(){
      if(reptile)line(x+side*6,y,hx,hy,7,coat,5);
      if(bear)for(const z of [-1,1])oval(hx+z*7,hy-7,3,3,coat);
      else for(const z of [-1,1]){
        poly([[hx+z*3,hy-4],[hx+z*9-4*side,hy-(pig?9:13)],[hx+z*8,hy+1]],coat);
        if(reptile)horn(hx+z*5,hy-5,z*6-6*side,dragon?11:6,trim);
        else line(hx+z*5,hy-5,hx+z*8-3*side,hy-9,0,ramps.rust[3]);
      }
      oval(hx,hy,thick?10:8,thick?9:8,coat);
      if(back&&!profile)return;
      const mx=hx+round(6*side),my=hy+4;
      if(wolf||bear)for(const z of [-1,1])for(let j=0;j<3;j++)
        line(hx+z*(7-j),hy+1+j*2,hx+z*(10-j*2),hy+5+j*2,2,j===2?trim:coat,0);
      oval(mx,my,pig?6:5,4,pig?'rust':reptile?coat:trim);
      box(mx-2,my-2,5,2,ink);
      box(mx-4,my+1,9,1+round(max(0,thrust)*3),ink);
      for(const z of profile?[1]:[-1,1]){
        const ex=hx+z*(profile?1:4)+side*3;
        line(ex-z,hy,ex+z*3,hy-2,1,ink);box(ex,hy,2,1,id==='dire'?0xff5021:0xffe69c);
        if(pig)horn(mx+z*4,my+2,z*5,7);
        else box(mx+z*3,my+1,1,2,ramps.bone[4]);
      }
    }
    if(back)head();
    oval(x,y,body+round(side*7),body,coat);
    oval(x+side*5,y+3,body-2,body-2,trim);
    for(let j=-3;j<=3;j++){
      const xx=x+j*4*side,yy=y-body+abs(j)+j*dy*1.5;
      if(!bear)poly([[xx-4,yy+3],[xx-5,yy-(dragon?7:3)],[xx+3,yy+2]],reptile?trim:coat);
      if(thick)line(xx-1,yy+5,xx+2,yy+3,0,ramps[coat][3]);
    }
    if(back)tail();else head();
    if(dragon){
      for(const z of [-1,1]){
        for(let i=0;i<4;i++){
          const tx=x+z*(13+i*6),ty=y-17-round(11*swish)-i;
          line(tx,ty,tx+z*3,ty-4,2,'gold',0);gem(tx,ty+1,'gold',1);
        }
        line(hx+z*5,hy-2,hx+z*11,hy+7+swish*2,1,'gold',0);
      }
      if(!back){
        for(let j=-2;j<=2;j++)gem(hx+j*3,hy-6+abs(j),j===0?'lava':'gold',j?1:2);
        if(thrust>0)for(let i=0;i<10;i++)gem(hx+6*side+i*side*1.6,hy+6+i*dy+sin(i+time)*2,'lava',max(1,round(4*thrust-i*.3)));
      }
    }

  }


  if(group<=1)person();

  if(group===2)id==='spider'||id==='scorpion'?crawler():animal();
  if(boss)id==='dragon'?animal():person();
  // Rotate the entire pose onto its side around the hips, then settle at the baseline.
  const a=fall*1.49,co=cos(a),si=sin(a),hip=round((boss?25:beast?12:16)*size);
  const squash=1-.39*fall;
  let pivot=hip;
  if(fall){
    // Fit the lowest transformed pixel to the ground even for a sideways wing.
    let low=-Infinity;
    for(let j=0;j<pixels.length;j++)if(pixels[j])
      low=max(low,-(j%W-X)*si+(Math.floor(j/W)-Y+hip)*co);
    pivot=round(low)-2;
  }
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const u=(x-X)*sign,v=(y-Y)/squash;
    const sx=fall?round(u*co-(v+pivot)*si):u,sy=fall?round(u*si+(v+pivot)*co-hip):v;
    if(sx+X<0||sx+X>=W)continue;
    const c=pixels[(sy+Y)*W+sx+X];if(!c)continue;
    const off=(y*W+x)*4,flash=pose==='hit'&&f<2&&c!==ink;
    data[off]=(c>>16)*(night?.64:1)+(flash?105:0);
    data[off+1]=(c>>8&255)*(night?.79:1)+(flash?48:0);
    data[off+2]=(c&255)*(night?1.06:1)+(night?12:0)+(flash?42:0);
    data[off+3]=dead&&f>5?f===6?180:96:id==='ghost'?196:255;
  }
  g.putImageData(im,0,0);return canvas;
}

add(0,[
 ['thief','盗賊','rust','red'],['raider','山賊','oak','bone'],['archer','弓兵','green','gold'],
 ['scout','斥候','teal','bone'],['guard','重装歩兵','iron','blue'],['knight','黒騎士','black','gold'],
 ['merc','傭兵','iron','rust'],['savage','蛮族','fur','red'],['mage','魔術師','violet','ghost'],['chief','山賊の頭領','wine','gold']
]);
add(1,[
 ['goblin','ゴブリン','green','rust'],['orc','オーク','moss','red'],['kobold','コボルト','fur','blue'],
 ['troll','トロール','moss','bone'],['lizard','リザードマン','teal','gold'],['skeleton','スケルトン','bone','iron'],
 ['zombie','ゾンビ','moss','wine'],['ghost','ゴースト','ghost','ice'],['elf','ダークエルフ','violet','dusk'],['bull','ミノタウロス','oak','gold']
]);

add(2,[
 ['wolf','狼','iron','bone'],['dire','黒狼','black','iron'],['bear','熊','oak','fur'],['boar','巨大イノシシ','fur','oak'],
 ['spider','巨大蜘蛛','black','lava'],['scorpion','巨大サソリ','violet','rust'],['wyvern','ワイバーン','teal','green'],['drake','地竜','moss','gold']
]);
add(3,[
 ['king','ゴブリンキング','green','gold',1.5],['warlord','オークロード','moss','wine',1.8],
 ['guardian','古代の石像兵','stone','ghost',2.5],['giant','森の巨人','oak','green',3],
 ['lich','不死の王','violet','ghost',2],['dragon','古代竜','wine','lava',4]
]);
root.GritBestiary={create,entries,groups,poses};
})(typeof window==='undefined'?module.exports:window);
