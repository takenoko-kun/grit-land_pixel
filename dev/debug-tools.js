/* Developer-only workspace. This script is excluded from release builds.
   It is deliberately separate from the game's Canvas HUD and saved data. */
(function(global){
'use strict';
// Four intentionally different rendering approaches. No external image assets.
// Integer rasterization: pixel coordinates, transparent background, stable foot anchor.
const DESIGNS=Object.freeze([
 {id:'A',name:'クラシックRPG',tone:'オリーブ・革・亜麻',description:'約5頭身の旅人。布の面、革のベルト、細い顔を個別に描く。',silhouette:'面分割・選択的アウトライン / 約49px高',colors:['#334b3e','#66845b','#aab478','#aa764f']},
 {id:'B',name:'ピクセルクラスター',tone:'藍・生成り・煉瓦',description:'大きな色面と短い輪郭で、縮小時の読みやすさを重視。',silhouette:'3〜4頭身 / 大きな色塊・少色数 / 約40px高',colors:['#304653','#587e8a','#d0bd91','#a9654d']},
 {id:'C',name:'立体モデル・ドット化',tone:'炭灰・鋼・えんじ',description:'簡易3D形状を回転・投影し、深度判定と面の陰影で描画。',silhouette:'3Dメッシュの整数ラスタライズ / 約47px高',colors:['#343b3d','#697d80','#a7afab','#a64d48']},
 {id:'D',name:'絵画調ピクセル',tone:'セージ・亜麻・金茶',description:'丸みのある頭髪と布の曲線を描き、細い色調で立体感を出す。',silhouette:'輪郭を抑えた色面・部分ディザ / 約46px高',colors:['#3b5751','#819c79','#d6c8a4','#ae8659']}
]);
const designById=Object.fromEntries(DESIGNS.map(d=>[d.id,d]));
const FW=48,FH=56,ANCHOR_X=24,ANCHOR_Y=54;
const cache=new Map();
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const tint=(c,t)=>'#'+hex(c).map((n,i)=>Math.round(Math.min(255,n*t[i])).toString(16).padStart(2,'0')).join('');
function toneOf(light){
 if(!/^#[0-9a-f]{6}$/i.test(light||''))return [1,1,1];
 return hex(light).map((n,i)=>Math.round(Math.max(.52,Math.min(1.05,n/[244,239,215][i]))*16)/16);
}
function makePixels(face){
 const pixels=new Array(FW*FH).fill(null),mirror=face==='left';
 function dot(x,y,c){x=Math.round(x)+ANCHOR_X;y=Math.round(y)+ANCHOR_Y;if(mirror)x=2*ANCHOR_X-x;if(x>=0&&x<FW&&y>=0&&y<FH)pixels[y*FW+x]=c;}
 function polygon(points,c){
  const l=Math.floor(Math.min(...points.map(p=>p[0]))),r=Math.ceil(Math.max(...points.map(p=>p[0]))),t=Math.floor(Math.min(...points.map(p=>p[1]))),b=Math.ceil(Math.max(...points.map(p=>p[1])));
  for(let y=t;y<b;y++)for(let x=l;x<r;x++){
   let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){
    const a=points[i],z=points[j];if((a[1]>y+.5)!==(z[1]>y+.5)&&x+.5<(z[0]-a[0])*(y+.5-a[1])/(z[1]-a[1])+a[0])inside=!inside;
   }if(inside)dot(x,y,c);
  }
 }
 function rect(x,y,w,h,c){for(let j=0;j<h;j++)for(let i=0;i<w;i++)dot(x+i,y+j,c);}
 function stroke(x0,y0,x1,y1,c,w=1){
  x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);
  let dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,err=dx+dy;
  for(;;){const lo=-Math.floor((w-1)/2),hi=Math.ceil((w-1)/2);for(let y=lo;y<=hi;y++)for(let x=lo;x<=hi;x++)dot(x0+x,y0+y,c);if(x0===x1&&y0===y1)break;const e=2*err;if(e>=dy){err+=dy;x0+=sx;}if(e<=dx){err+=dx;y0+=sy;}}
 }
 function ellipse(cx,cy,rx,ry,ramp){
  for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++){
   const nx=(x+.5-cx)/rx,ny=(y+.5-cy)/ry,q=nx*nx+ny*ny;if(q>1)continue;
   const lum=.28*Math.sqrt(1-q)-.38*nx-.53*ny+.38;
   const k=Math.max(0,Math.min(ramp.length-1,Math.floor(lum*ramp.length)));
   dot(x,y,ramp[k]);
  }
 }
 function outline(mode){
  const old=pixels.slice();
  for(let y=1;y<FH-1;y++)for(let x=1;x<FW-1;x++){
   const i=y*FW+x;if(old[i])continue;const left=old[i-1],right=old[i+1],up=old[i-FW],down=old[i+FW];
   if(!left&&!right&&!up&&!down)continue;
   if(mode==='soft'){if(up||left&&right)pixels[i]='#293932';}
   else if(mode==='cluster')pixels[i]='#222d30';
   else if(mode==='mesh'){if(up||left||right&&down)pixels[i]='#293237';}
   else pixels[i]=(up||left)?'#27332f':'#455044';
  }
 }
 return {pixels,dot,polygon,rect,stroke,ellipse,outline};
}
const P=(pen,points,c)=>pen.polygon(points,c);
function limb(p,a,b,w0,w1,ramp){
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
 const edge=(q,w)=>[q[0]+nx*w,q[1]+ny*w],a1=edge(a,w0),a2=edge(a,-w0),b1=edge(b,w1),b2=edge(b,-w1);
 P(p,[a1,a2,b2,b1],ramp[1]);
 P(p,[a1,edge(a,w0*.16),edge(b,w1*.16),b1],ramp[0]);
 P(p,[a2,edge(a,-w0*.42),edge(b,-w1*.38),b2],ramp[2]);
}
function getPose(pose,cargo){
 return {s:pose.endsWith('-a')?1:pose.endsWith('-b')?-1:0,carry:pose.startsWith('carry'),kind:['wood','stone','food','water'].includes(cargo)?cargo:'wood'};
}
const skin=['#936c56','#c28c69','#e1ae80','#f1cb9d'];
const brown=['#46362f','#76503c','#aa7750'];
const boot=['#302d29','#514139','#80634b'];
function foot(p,x,y,profile,far=false){
 const n=profile?4:1;
 P(p,[[x-3,y-6],[x+2,y-6],[x+3,y-3],[x+3+n,y-2],[x+3+n,y],[x-4,y],[x-4,y-3]],far?boot[0]:boot[1]);
 P(p,[[x-3,y-5],[x,y-5],[x+2,y-3],[x+2+n,y-2],[x-3,y-2]],far?boot[1]:boot[2]);
 p.stroke(x-3,y-1,x+2+n,y-1,'#292d2b');
}
function loadCrate(p,x,y,kind,w=14){
 const h=w/2;
 P(p,[[x-h,y-6],[x+1,y-10],[x+h+2,y-6],[x+h+2,y+4],[x,y+7],[x-h,y+3]],'#513b31');
 P(p,[[x-h,y-6],[x+1,y-10],[x+h+2,y-6],[x,y-2]],'#b08a59');
 P(p,[[x-h,y-6],[x,y-2],[x,y+7],[x-h,y+3]],'#88633e');
 P(p,[[x,y-2],[x+h+2,y-6],[x+h+2,y+4],[x,y+7]],'#624b35');
 for(let i=0;i<3;i++)p.stroke(x-h+1,y-3+i*3,x-1,y+i*3,'#5c4736');
 const col=kind==='stone'?'#9ca8a2':kind==='food'?'#9fba70':kind==='water'?'#6da6b8':'#d4b283';
 for(let i=0;i<3;i++){p.rect(x-4+i*3,y-7-(i%2),3,2,col);}
}
function headFace(p,x,y,face,style='a'){
 const back=face==='back',side=face==='right'||face==='left';
 const hair=style==='d'?['#5d4139','#886249','#b78e62']:['#3c352f','#634a38','#94704b'];
 if(style==='d'){
  p.ellipse(x,y,7,7.5,hair);p.ellipse(x-4,y+4,3,6,hair);
  if(!back)p.ellipse(x+1+(side?1:0),y+1,4.7,5.2,skin);
 }else{
  P(p,[[x-5,y-5],[x-2,y-7],[x+4,y-6],[x+6,y-3],[x+6,y+3],[x+3,y+6],[x-3,y+5],[x-6,y+1]],back?hair[1]:skin[1]);
  if(!back)P(p,[[x-3,y-3],[x+3,y-4],[x+5,y-1],[x+4,y+3],[x+1,y+5],[x-3,y+3]],skin[2]);
  P(p,[[x-7,y-2],[x-6,y-6],[x-4,y-5],[x-3,y-8],[x,y-7],[x+3,y-8],[x+5,y-6],[x+7,y-4],[x+5,y-1],[x+2,y-3],[x-1,y-1],[x-3,y+1],[x-4,y+4]],hair[1]);
 }
 if(back){P(p,[[x-5,y-4],[x+2,y-6],[x+5,y-2],[x+4,y+4],[x-1,y+5],[x-5,y+2]],hair[1]);p.stroke(x-4,y-3,x-1,y-5,hair[2]);}
 else{
  p.rect(x+(side?3:2),y,2,1,'#3c3530');if(!side)p.dot(x-2,y,'#463b34');
  p.dot(x+3,y+2,skin[3]);p.rect(x+1,y+4,3,1,skin[0]);p.dot(x-4,y+1,skin[0]);
 }
 p.stroke(x-4,y-5,x-1,y-6,hair[2]);p.dot(x+1,y-5,hair[2]);
}
function classicRpg(p,face,pose){
 const {s,carry,kind}=pose,side=face==='right'||face==='left',back=face==='back',u=side?2:0,y=s?-1:0;
 const green=['#2f453c','#4f6a49','#7e9561'],cloth=['#686951','#a7a782','#d5cc9d'],trouser=['#3d4139','#55584a','#81816a'];
 // Articulated legs, one planted foot; diagonal gait, not vertical rectangles.
 const ax=side?-4-4*s:-5-2*s,bx=side?3+5*s:5+2*s,ay=s===1?-3:0,by=s===-1?-3:0;
 limb(p,[-4,-19+y],[ax-1,-10+ay],3.6,3,trouser);limb(p,[ax-1,-10+ay],[ax,-3+ay],3,2.4,trouser);foot(p,ax,ay,side,true);
 // Torn cape and rucksack, separate back layer.
 P(p,[[-8,-36+y],[-13,-29+y],[-14-2*s,-17],[-17-2*s,-8],[-10,-10],[-8,-6],[-3,-12],[1,-29+y]],green[0]);
 P(p,[[-9,-33+y],[-10,-25],[-12-2*s,-12],[-8,-13],[-6,-8],[-5,-19],[-2,-31+y]],green[1]);
 P(p,[[-9,-28],[-10,-19],[-14-2*s,-10],[-10,-12],[-7,-20]],green[2]);
 P(p,[[-12,-37+y],[-7,-40+y],[-2,-37+y],[-1,-28],[-11,-27],[-14,-31]],brown[0]);
 P(p,[[-13,-36+y],[-8,-38+y],[-4,-35+y],[-5,-30],[-12,-30]],brown[1]);
 p.stroke(-12,-35+y,-7,-37+y,brown[2]);p.rect(-12,-37+y,5,2,'#b6aa81');
 limb(p,[4,-19+y],[bx+1,-10+by],4,3.2,trouser);limb(p,[bx+1,-10+by],[bx,-3+by],3.2,2.6,trouser);foot(p,bx,by,side);
 // Bent far arm and tailored coat.
 limb(p,[-8+u,-31+y],[-10+u-s*2,-23+y],3,2.4,green);
 limb(p,[-10+u-s*2,-23+y],[-8+u-s*2,-18+y],2.4,2,brown);
 P(p,[[-6+u,-35+y],[4+u,-36+y],[9+u,-31+y],[6+u,-23+y],[9+u,-16+y],[3+u,-14+y],[-2+u,-18+y],[-8+u,-15+y],[-7+u,-26+y]],green[0]);
 P(p,[[-5+u,-33+y],[1+u,-34+y],[6+u,-29+y],[3+u,-24+y],[6+u,-17+y],[1+u,-17+y],[-2+u,-23+y],[-5+u,-17+y],[-7+u,-25+y]],back?green[1]:cloth[1]);
 P(p,[[-4+u,-32+y],[-1+u,-32+y],[1+u,-26+y],[-2+u,-24+y],[-4+u,-25+y]],back?green[2]:cloth[2]);
 P(p,[[4+u,-29+y],[7+u,-31+y],[6+u,-23+y],[8+u,-17+y],[4+u,-19+y],[2+u,-24+y]],green[1]);
 p.stroke(-6+u,-24+y,6+u,-23+y,brown[0],2);p.rect(u,-25+y,3,3,'#c5a363');p.dot(u+1,-24+y,brown[0]);
 if(!back){p.stroke(-4+u,-33+y,6+u,-23+y,brown[1],2);p.stroke(-4+u,-34+y,2+u,-27+y,brown[2]);}
 P(p,[[5+u,-23+y],[10+u,-23+y],[12+u,-19+y],[9+u,-15+y],[4+u,-17+y]],brown[0]);P(p,[[5+u,-22+y],[10+u,-22+y],[10+u,-18+y],[5+u,-19+y]],brown[2]);p.dot(7+u,-20+y,'#d7b980');
 if(!carry){const el=[10+u+s*2,-24+y],hand=[9+u+s*3,-18+y];limb(p,[6+u,-31+y],el,3.8,2.8,green);limb(p,el,hand,2.8,2.2,brown);p.ellipse(hand[0],hand[1],2.1,2.6,skin);}
 P(p,[[u-2,-40+y],[u+3,-40+y],[u+4,-33+y],[u-3,-33+y]],skin[1]);
 headFace(p,u+1,-42+y,face);
 // Raised layered scarf with asymmetric cloth folds.
 P(p,[[u-7,-35+y],[u-4,-37+y],[u+5,-37+y],[u+8,-34+y],[u+5,-30+y],[u-3,-29+y],[u-8,-32+y]],green[0]);
 P(p,[[u-6,-35+y],[u-2,-36+y],[u+5,-35+y],[u+6,-33+y],[u+1,-32+y],[u-5,-32+y]],green[2]);
 p.stroke(u-4,-31+y,u+2,-30+y,green[1]);p.dot(u+3,-33+y,'#cbb679');
 if(carry){loadCrate(p,u+5,-24+y,kind);p.ellipse(u+12,-20+y,2.5,2.3,skin);p.ellipse(u-3,-21+y,2.1,2.4,skin);}
 p.outline('classic');
}
function pixelCluster(p,face,pose){
 const {s,carry,kind}=pose,side=face==='right'||face==='left',back=face==='back',u=side?2:0,y=s?-1:0;
 const ink='#27343a',navy='#304b59',blue='#527b88',hi='#83a5a7',linen='#cbb68c',light='#ead8ac',red='#a8654f',darkRed='#70493f';
 const ax=-5-s*(side?4:2),bx=5+s*(side?4:2),ay=s===1?-2:0,by=s===-1?-2:0;
 // Broad, intentionally compact proportions and simplified cluster shading.
 P(p,[[ax-4,-12+ay],[ax+3,-12+ay],[ax+3,-5+ay],[ax+5,-2+ay],[ax+5,ay],[ax-5,ay]],ink);
 P(p,[[ax-3,-11+ay],[ax+2,-10+ay],[ax+2,-5+ay],[ax-3,-5+ay]],navy);
 P(p,[[bx-3,-12+by],[bx+4,-12+by],[bx+3,-5+by],[bx+6,-2+by],[bx+6,by],[bx-4,by]],ink);
 P(p,[[bx-2,-11+by],[bx+3,-11+by],[bx+2,-5+by],[bx-2,-5+by]],blue);p.stroke(bx-2,-3+by,bx+4,-3+by,'#a48a60',2);
 P(p,[[-8+u,-26+y],[-12+u,-24+y],[-13+u,-16+y],[-9+u,-13+y],[-5+u,-18+y],[-4+u,-26+y]],navy);
 P(p,[[-11+u,-23+y],[-7+u,-24+y],[-7+u,-18+y],[-10+u,-17+y]],hi);
 P(p,[[-9+u,-27+y],[5+u,-27+y],[10+u,-23+y],[8+u,-15+y],[10+u,-9+y],[3+u,-8+y],[-1+u,-10+y],[-10+u,-9+y],[-9+u,-16+y]],blue);
 P(p,[[-8+u,-24+y],[-2+u,-25+y],[4+u,-23+y],[2+u,-18+y],[-8+u,-18+y]],hi);
 P(p,[[-6+u,-22+y],[5+u,-22+y],[7+u,-12+y],[4+u,-9+y],[-7+u,-10+y]],back?navy:darkRed);
 if(!back){P(p,[[-5+u,-21+y],[3+u,-21+y],[5+u,-14+y],[-5+u,-13+y]],red);p.rect(-4+u,-17+y,6,3,linen);p.dot(u,-16+y,darkRed);}
 if(!carry){P(p,[[7+u,-24+y],[11+u,-23+y],[12+u+s*2,-17+y],[9+u+s*2,-15+y],[6+u,-18+y]],blue);p.rect(8+u+s*2,-17+y,4,3,linen);}
 // Rounded hood/head cluster with very few tonal values; no internal outlines.
 P(p,[[u-7,-38+y],[u-4,-41+y],[u+4,-41+y],[u+8,-37+y],[u+9,-30+y],[u+5,-26+y],[u-5,-26+y],[u-9,-31+y]],navy);
 P(p,[[u-6,-37+y],[u-3,-40+y],[u+4,-39+y],[u+7,-36+y],[u+7,-31+y],[u+4,-28+y],[u-6,-29+y]],blue);
 P(p,[[u-5,-38+y],[u+1,-39+y],[u+4,-37+y],[u-3,-36+y]],hi);
 if(!back){P(p,[[u-3,-35+y],[u+4,-35+y],[u+6,-32+y],[u+4,-28+y],[u-2,-29+y],[u-4,-31+y]],linen);P(p,[[u-2,-34+y],[u+4,-34+y],[u+5,-31+y],[u+1,-30+y],[u-2,-31+y]],light);p.dot(u+3,-32+y,ink);if(!side)p.dot(u-2,-32+y,ink);}
 P(p,[[u-8,-29+y],[u+6,-29+y],[u+9,-26+y],[u+5,-23+y],[u-5,-24+y],[u-10,-26+y]],darkRed);
 P(p,[[u-6,-29+y],[u+3,-28+y],[u+6,-26+y],[u-5,-26+y]],red);
 if(carry){loadCrate(p,u+3,-17+y,kind,13);p.rect(u-4,-15+y,3,3,linen);p.rect(u+10,-16+y,3,3,linen);}
 p.outline('cluster');
}
// Real orthographic mesh renderer: bevelled rings, per-triangle surface light and z buffer.
function meshScout(p,face,pose){
 const {s,carry,kind}=pose;
 const yaw=face==='back'?Math.PI:(face==='right'||face==='left'?-Math.PI/2:-Math.PI/8),cs=Math.cos(yaw),sn=Math.sin(yaw);
 const zbuf=new Float64Array(FW*FH),triangles=[];zbuf.fill(-Infinity);
 const metal=['#3a474d','#62777c','#8ea19e','#bec6b5'],cloth=['#303a3a','#495654','#69776d','#93a08c'],leather=['#3c302d','#634b3b','#9a7351','#c5a076'],red=['#603637','#914b44','#bd6d53','#dca17b'],flesh=['#8f6857','#b9896e','#ddb28b','#efcfa1'],hair=['#61564a','#91806a','#c2ae8c','#e5cba2'];
 function project(v){const x=v[0]*cs-v[1]*sn,y=v[0]*sn+v[1]*cs,z=v[2];return [x,y*.48-z,y*.88+z*.48];}
 function triangle(a,b,c,ramp){triangles.push([project(a),project(b),project(c),ramp]);}
 function raster(A,B,C,ramp,baseline){
  A=[A[0],A[1]-baseline,A[2]];B=[B[0],B[1]-baseline,B[2]];C=[C[0],C[1]-baseline,C[2]];
  const ab=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],ac=[C[0]-A[0],C[1]-A[1],C[2]-A[2]];
  const n=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]],len=Math.hypot(...n)||1;
  const det=ab[0]*ac[1]-ab[1]*ac[0];if(Math.abs(det)<.001)return;
  // Orient projected normal toward the camera; depth buffer resolves occlusion.
  const sign=n[2]<0?-1:1,shade=Math.max(0,Math.min(.999,.45+(-.46*n[0]-.63*n[1]+.23*n[2])*sign/len));
  const col=ramp[Math.min(ramp.length-1,Math.floor(shade*ramp.length))];
  for(let y=Math.floor(Math.min(A[1],B[1],C[1]));y<=Math.ceil(Math.max(A[1],B[1],C[1]));y++)for(let x=Math.floor(Math.min(A[0],B[0],C[0]));x<=Math.ceil(Math.max(A[0],B[0],C[0]));x++){
   const dx=x+.5-A[0],dy=y+.5-A[1],u=(dx*ac[1]-dy*ac[0])/det,v=(ab[0]*dy-ab[1]*dx)/det;
   if(u<-.001||v<-.001||u+v>1.001)continue;const ix=x+ANCHOR_X,iy=y+ANCHOR_Y;if(ix<0||ix>=FW||iy<0||iy>=FH)continue;
   const depth=A[2]+u*ab[2]+v*ac[2],i=iy*FW+ix;if(depth>=zbuf[i]){zbuf[i]=depth;p.dot(x,y,col);}
  }
 }
 function quad(a,b,c,d,ramp){triangle(a,b,c,ramp);triangle(a,c,d,ramp);}
 function ring(x,y,z,rx,ry){return Array.from({length:8},(_,i)=>{const a=(i+.5)*Math.PI/4;return [x+Math.cos(a)*rx,y+Math.sin(a)*ry,z];});}
 function solid(a,b,ramp){
  const A=ring(...a),B=ring(...b);for(let i=0;i<8;i++){const j=(i+1)%8;quad(A[i],A[j],B[j],B[i],ramp);triangle([a[0],a[1],a[2]],A[j],A[i],ramp);triangle([b[0],b[1],b[2]],B[i],B[j],ramp);}
 }
 const hip=18,step=s*5;
 for(const [x,dy,lift] of [[-3,-step,s===-1?2:0],[3,step,s===1?2:0]]){
  solid([x,dy+1,2+lift,3,4],[x,dy,6+lift,2.8,3],leather);
  solid([x,dy,6+lift,2.4,2.6],[x,dy*.5,12,3,2.7],cloth);
  solid([x,dy*.5,12,3,2.7],[x,0,hip,3.4,3],cloth);
 }
 solid([0,0,15,6,3.6],[0,0,23,5.3,3.8],cloth);
 solid([0,0,23,5.3,3.8],[0,0,32,8,4.4],cloth);
 solid([0,0,21,5.8,4.2],[0,0,23,5.8,4.2],leather);
 solid([0,0,31,4,3.5],[0,0,35,3.3,3],red);
 // Asymmetric scarf tail, pack, shoulder and arm segments.
 quad([-4,-4,34],[-8,-5,29],[-10,-6-s,17],[-3,-6,20],red);
 solid([-2,-5,17,5,3],[ -2,-5,29,5,3],leather);
 solid([-7,0,29,3,3],[-6,0,33,3.6,3.4],metal);
 for(const [x,sign] of [[-7,-1],[7,1]]){
  const handY=carry?5:sign*s*3;
  solid([x*1.25,handY,19,2,2.2],[x*1.1,handY*.6,25,2.7,2.7],leather);
  solid([x*1.1,handY*.6,25,2.7,2.7],[x,0,31,3,3],cloth);
  solid([x*1.25,handY,17.5,1.8,2],[x*1.25,handY,20,2,2.2],flesh);
 }
 solid([0,0,33,2.6,2.4],[0,0,37,2.7,2.4],flesh);
 solid([0,.6,35,3.4,3.5],[0,.4,39,5.0,4.7],flesh);
 solid([0,.4,39,5.0,4.7],[0,0,44,5.1,4.4],flesh);
 solid([0,-.65,43,5.4,4.7],[0,-.6,47,4.2,4],hair);
 solid([0,-.6,47,4.2,4],[.6,-.7,49,2.8,2.6],hair);
 // Back hair and angular, asymmetrical fringe are separate surfaces.
 solid([0,-2.7,38,4.6,2.3],[0,-2.7,44,4.8,2.4],hair);
 quad([-4.6,3.8,44],[-.8,4.6,44],[-2.6,4.9,41],[-4.7,3.9,42],hair);
 quad([-.8,4.6,44],[4.2,3.7,44],[3.8,4.3,42.3],[1.2,4.7,43],hair);
 solid([.1,4.4,38.8,1.0,1],[.1,4.55,40.5,.7,.65],flesh);
 // Face marks are actual front-plane geometry, hidden on the back by depth.
 quad([-3.3,4.75,41],[-1.0,5.1,41],[-1.0,5.1,39.6],[-3.3,4.75,39.6],['#303438']);
 quad([1,5.1,41],[3.3,4.75,41],[3.3,4.75,39.6],[1,5.1,39.6],['#303438']);
 quad([-.8,4.7,37.6],[1.5,4.7,37.6],[1.5,4.7,36.6],[-.8,4.7,36.6],['#986a57']);
 if(carry){
  solid([0,7,16,7,4],[0,7,26,7,4],leather);
  solid([0,7,25,6,3.5],[0,7,28,6,3.5],kind==='stone'?metal:kind==='food'?cloth:kind==='water'?['#426773','#6598a8','#a5c9ca']:leather);
 }
 const baseline=Math.max(0,Math.ceil(Math.max(...triangles.flatMap(t=>t.slice(0,3).map(v=>v[1])))));
 for(const [a,b,c,ramp] of triangles)raster(a,b,c,ramp,baseline);
 p.outline('mesh');
}
function paintedHerbalist(p,face,pose){
 const {s,carry,kind}=pose,side=face==='right'||face==='left',back=face==='back',u=side?2:0,y=s?-1:0;
 const green=['#344c43','#526f5d','#7d9472','#adb995'],linen=['#8e866e','#b6ab89','#d4c7a2','#efe1bc'],leather=['#553f35','#815c45','#b28458'];
 const ax=-4-s*(side?3:2),bx=4+s*(side?3:2),ay=s===1?-2:0,by=s===-1?-2:0;
 foot(p,ax,ay,side,true);foot(p,bx,by,side);
 // Dress cut with irregular drape and long curved folds; no black seam around each part.
 P(p,[[-5+u,-28+y],[4+u,-28+y],[6+u,-21+y],[10+u+s,-12],[12+u+s,-6],[4+u,-4],[-1+u,-6],[-8+u,-4],[-11+u,-7],[-8+u,-16]],green[0]);
 P(p,[[-4+u,-27+y],[3+u,-26+y],[3+u,-17],[8+u+s,-7],[2+u,-6],[-2+u,-8],[-7+u,-6],[-6+u,-14]],linen[1]);
 P(p,[[-3+u,-26+y],[-1+u,-20],[0+u,-14],[3+u,-7],[-2+u,-7],[-4+u,-14]],linen[2]);
 P(p,[[1+u,-20],[3+u,-15],[5+u,-8],[3+u,-7],[1+u,-13]],linen[0]);
 P(p,[[-7+u,-22],[-7+u,-15],[-10+u,-8],[-7+u,-7],[-4+u,-16]],green[2]);
 P(p,[[5+u,-22],[7+u,-17],[11+u+s,-7],[7+u,-6],[4+u,-15]],green[1]);
 for(let i=0;i<7;i++){p.dot(-6+u+i*2,-7+(i%2),i%3?linen[3]:green[3]);}
 // Rounded sleeves with volumetric color clusters.
 p.ellipse(-8+u,-28+y,4,7,linen);p.ellipse(-9+u-s,-21+y,2.6,4.4,skin);
 P(p,[[-7+u,-35+y],[1+u,-37+y],[8+u,-32+y],[7+u,-26+y],[3+u,-24+y],[-6+u,-25+y]],green[1]);
 P(p,[[-6+u,-34+y],[0+u,-35+y],[4+u,-32+y],[0+u,-27+y],[-5+u,-28+y]],green[2]);
 p.stroke(-6+u,-25+y,6+u,-24+y,leather[0],2);p.dot(u,-25+y,'#d1b477');
 // Crossbody medicinal bag and herb silhouettes.
 P(p,[[-12+u,-22],[-5+u,-23],[-3+u,-17],[-5+u,-12],[-12+u,-14],[-14+u,-19]],leather[0]);
 P(p,[[-12+u,-21],[-6+u,-22],[-5+u,-17],[-12+u,-17]],leather[2]);
 p.stroke(-13+u,-22,-12+u,-28,green[2]);p.stroke(-10+u,-22,-8+u,-27,green[3]);p.stroke(-12+u,-23,-15+u,-26,green[1]);p.dot(-12+u,-29,'#d4c99c');p.dot(-8+u,-28,'#d6b0b2');
 if(!carry){p.ellipse(8+u,-28+y,4.2,6.2,linen);p.ellipse(8+u+s,-20+y,2.5,4.5,skin);}
 // Hood, wavy hair, flower, face: layered organic silhouette.
 p.ellipse(u,-40+y,8.1,7.9,linen);
 p.ellipse(u+2,-39+y,6,6.8,['#4a3d35','#73513f','#9b7152','#bf9268']);
 headFace(p,u+1,-40+y,face,'d');
 P(p,[[u-7,-43+y],[u-7,-39+y],[u-4,-36+y],[u-6,-34+y],[u-9,-39+y]],green[1]);
 P(p,[[u-8,-42+y],[u-5,-46+y],[u+1,-48+y],[u+6,-45+y],[u+7,-42+y],[u+3,-44+y],[u-3,-43+y],[u-6,-39+y]],linen[2]);
 p.stroke(u-5,-45+y,u+1,-47+y,linen[3]);
 for(const [x,z] of [[-8,-44],[-10,-42],[-7,-41],[-9,-40]])p.dot(u+x,z+y,'#f3deb1');p.dot(u-8,-42+y,'#b4935f');
 P(p,[[u-6,-34+y],[u-1,-36+y],[u+5,-34+y],[u+8,-30+y],[u+4,-28+y],[u-4,-30+y],[u-8,-30+y]],linen[1]);
 P(p,[[u-5,-34+y],[u,-35+y],[u+5,-33+y],[u+3,-31+y],[u-4,-31+y]],linen[3]);
 p.dot(u+2,-31+y,'#b39558');
 // Small, intentional dithering only along the shaded fabric folds.
 for(let i=0;i<5;i++){p.dot(u-6+(i%2),-14+i,green[1]);p.dot(u+5+(i%2),-11+i,linen[0]);}
 if(carry){loadCrate(p,u+5,-19+y,kind,12);p.ellipse(u-1,-17+y,2,2,skin);p.ellipse(u+11,-17+y,2,2,skin);}
 p.outline('soft');
}
const painters={A:classicRpg,B:pixelCluster,C:meshScout,D:paintedHerbalist};
function makeFrame(doc,id,face='front',pose='idle',light='#f4efd7',cargo=null){
 if(!designById[id])return null;
 if(!['front','right','left','back'].includes(face))face='front';
 if(!['idle','walk-a','walk-b','carry','carry-a','carry-b'].includes(pose))pose='idle';
 const tones=toneOf(light),params=getPose(pose,cargo),key=[id,face,pose,tones.join(','),params.carry?params.kind:''].join('|');
 if(cache.has(key))return cache.get(key);
 const pen=makePixels(face);painters[id](pen,face,params);
 // Profile compression is applied only to the hand-authored designs; the 3D design rotates its mesh instead.
 if(id!=='C'&&(face==='left'||face==='right')){
  const old=pen.pixels.slice();pen.pixels.fill(null);for(let y=0;y<FH;y++)for(let x=0;x<FW;x++){
   const src=Math.round(ANCHOR_X+(x-ANCHOR_X)/.84);if(src>=0&&src<FW)pen.pixels[y*FW+x]=old[y*FW+src];
  }
 }
 const c=doc.createElement('canvas');c.width=FW;c.height=FH;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
 const colors=new Map();
 for(let y=0;y<FH;y++)for(let x=0;x<FW;){
  const col=pen.pixels[y*FW+x];if(!col){x++;continue;}let end=x+1;while(end<FW&&pen.pixels[y*FW+end]===col)end++;
  if(!colors.has(col))colors.set(col,tint(col,tones));g.fillStyle=colors.get(col);g.fillRect(x,y,end-x,1);x=end;
 }
 if(cache.size>=360)cache.clear();cache.set(key,c);return c;
}
function createCharacterArt(doc){
 return {designs:DESIGNS,width:FW,height:FH,anchor:{x:ANCHOR_X,y:ANCHOR_Y},
  frame:(...args)=>makeFrame(doc,...args),
  draw(ctx,id,x,y,face='front',pose='idle',light='#f4efd7',cargo=null){
   const sprite=makeFrame(doc,id,face,pose,light,cargo);if(!sprite)return false;
   ctx.imageSmoothingEnabled=false;ctx.drawImage(sprite,Math.round(x-ANCHOR_X),Math.round(y-ANCHOR_Y));return true;
  }
 };
}
const TABS=[['game','ゲーム'],['characters','キャラクター'],['buildings','建物'],['info','各種情報']];
const BUILDINGS=[
 ['camp','野営地','集落'],['wall','木壁','建築'],['bed','寝床','家具'],['wall-plan','木壁・設計図','建築'],['bed-plan','寝床・設計図','家具'],['water','飲水地点','資源'],
 ['temple','古代神殿','遺跡'],['ruins','崩壊した回廊','遺跡'],['shrine','森の祠','遺跡'],['plaza','石像の広場','遺跡'],['statue','石像','遺跡'],['stone','石柱','遺跡'],['bridge','木製の橋','地物'],['crystalGarden','水晶の庭園','地物'],['waterfall','白霧の滝','地物']
];
const esc=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number.isFinite(n)?n.toLocaleString('ja-JP'):'—';
const pct=n=>Number.isFinite(n)?Math.round(n)+'%':'—';
const pos=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)?Math.floor(p.x)+', '+Math.floor(p.y):'—';
const labels={wood:'木材',stone:'石材',food:'食料',water:'飲水',off:'休業',build:'建築',camp:'野営地',gather:'採集',deliver:'運搬',eat:'食事',drink:'飲水',rest:'休息',buildDeliver:'資材運搬',buildWork:'施工'};
const tr=values=>'<tr>'+values.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>';
function table(headers,rows){return '<div class="dev-table-wrap"><table><thead><tr>'+headers.map(x=>'<th scope="col">'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+(rows.length?rows.join(''):'<tr><td colspan="'+headers.length+'">該当データなし</td></tr>')+'</tbody></table></div>';}
const css=[
 '#developer-tools{--bg:#152321;--panel:#1e302b;--line:#41564b;--accent:#d5bb80;--text:#e8e9db;--muted:#a8baad;position:fixed;inset:0 0 auto;z-index:20;background:var(--bg);color:var(--text);font-family:"Yu Gothic",Meiryo,"Noto Sans JP",system-ui,sans-serif;font-size:14px;line-height:1.5;box-shadow:0 2px 10px #0006;}',
 '#developer-tools *{box-sizing:border-box} #developer-tools [hidden]{display:none!important}',
 '#dev-header{min-height:52px;display:flex;align-items:end;gap:12px;padding:8px 14px 0;border-bottom:1px solid var(--line);background:var(--bg);flex-wrap:wrap;}',
 '.dev-brand{align-self:center;display:flex;align-items:center;gap:8px;margin-right:3px;font-weight:700;letter-spacing:.04em;white-space:nowrap}.dev-brand small{font-size:10px;color:var(--accent);border:1px solid #766848;padding:1px 5px;border-radius:3px}',
 '#dev-tabs{display:flex;gap:4px;align-items:end;flex:1;min-width:0}.dev-tab{border:1px solid var(--line);border-bottom:0;background:#25362f;color:#c5d0c3;border-radius:5px 5px 0 0;padding:8px 18px;font:inherit;white-space:nowrap;cursor:pointer}.dev-tab[aria-selected="true"]{background:#394b38;color:#f6e3ae;border-color:#8c996d;box-shadow:inset 0 2px var(--accent);font-weight:700}.dev-tab:hover{background:#405148}.dev-head-note{align-self:center;color:var(--muted);font-size:11px;padding-bottom:3px;white-space:nowrap}',
 '#dev-panel{position:fixed;inset:var(--dev-header,52px) 0 0;background:#12201d;overflow:auto;overscroll-behavior:contain;padding:20px 24px 32px;scrollbar-color:#516758 #172522;}',
 '.dev-content{max-width:1500px;margin:auto}.dev-title{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:18px}.dev-title h1{font-size:25px;margin:0 0 5px;color:#f3e5bd}.dev-title p{margin:0;color:var(--muted);font-size:13px}.dev-controls{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.dev-controls label{display:flex;align-items:center;gap:6px;color:#c6d3c7;white-space:nowrap}',
 '#developer-tools button:not(.dev-tab),#developer-tools select{font:inherit;color:var(--text);background:#31463a;border:1px solid #64765f;padding:7px 10px;border-radius:4px;cursor:pointer}#developer-tools button:not(.dev-tab):hover{background:#435740}#developer-tools button:focus-visible,#developer-tools select:focus-visible,#developer-tools input:focus-visible{outline:2px solid #e6cd8d;outline-offset:2px}',
 '.dev-status{color:#cdd8c7;font-size:12px;white-space:nowrap}.dev-section{margin-top:24px}.dev-section h2{font-size:17px;margin:0 0 10px;color:#eadbb1}.dev-muted{font-size:12px;color:var(--muted)}',
 '.dev-card{background:var(--panel);border:1px solid var(--line);border-radius:7px;padding:13px;min-width:0}.dev-card h2,.dev-card h3{margin:0 0 6px;color:#f2e5c2;font-size:16px}.dev-card p{font-size:13px;color:#b8c9ba;margin:6px 0}.dev-chip{display:inline-block;border:1px solid #71815c;color:#e1cd97;padding:2px 6px;border-radius:3px;font-size:12px;margin-right:6px}',
 '.dev-character-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.dev-char-row{display:grid;grid-template-columns:198px minmax(0,1fr);gap:12px}.dev-sprite-field{height:194px;background:repeating-linear-gradient(135deg,#253b2c 0 14px,#293f30 14px 28px);border:1px solid #4c6250;border-radius:4px;display:flex;align-items:center;justify-content:center;gap:12px}.dev-sprite-field figure,.dev-frames figure{margin:0;text-align:center}.dev-sprite-field figcaption,.dev-frames figcaption{font-size:10px;color:#c6d4c3}.dev-sprite-field canvas,.dev-frames canvas{display:block;width:48px;height:56px;image-rendering:pixelated;cursor:default;margin:auto}.dev-sprite-field canvas[data-large]{width:144px;height:168px}.dev-frames{display:flex;gap:12px;align-items:center;justify-content:space-around;padding:7px 4px;margin:9px 0;background:#182a23;border-radius:4px;flex-wrap:wrap}.dev-swatch{display:inline-block;width:16px;height:16px;margin-right:4px;border:1px solid #ffffff28;border-radius:2px;vertical-align:middle}.dev-try{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px}.dev-try button{font-weight:600}.dev-applied{font-size:12px;color:#dfcc96}',
 '.dev-building-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(178px,1fr));gap:10px}.dev-building-card canvas{width:168px;height:156px;max-width:100%;object-fit:contain;background:#273c2e;border:1px solid #455e4b;border-radius:4px;image-rendering:pixelated;cursor:default;margin:0 auto 8px}.dev-building-card h3{font-size:14px}.dev-building-card p{font-size:11px;margin:3px 0}',
 '.dev-table-wrap{overflow:auto;border:1px solid var(--line);border-radius:5px}.dev-table-wrap table{width:100%;border-collapse:collapse;text-align:left;font-size:13px;white-space:nowrap}.dev-table-wrap th{background:#293d32;color:#d6e0cb;font-weight:600}.dev-table-wrap td,.dev-table-wrap th{padding:8px 10px;border-bottom:1px solid #354b40}.dev-table-wrap tr:last-child td{border-bottom:0}.dev-table-wrap tbody tr:nth-child(even){background:#1c2c26}',
 '.dev-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px}.dev-metric{background:var(--panel);border:1px solid var(--line);padding:12px;border-radius:5px}.dev-metric span{font-size:12px;color:var(--muted);display:block}.dev-metric strong{font-size:23px;color:#f1e4b9;font-weight:600;font-variant-numeric:tabular-nums}.dev-info-cols{display:grid;grid-template-columns:1fr 1fr;gap:16px}.dev-release-link{color:#d5bd84;text-decoration:underline}',
 '@media(max-width:900px){.dev-head-note{display:none}.dev-character-grid{grid-template-columns:1fr}#dev-panel{padding:14px}.dev-info-cols{grid-template-columns:1fr}.dev-tab{padding:8px 12px}}',
 '@media(max-width:600px){#dev-header{padding:5px 6px 0;gap:4px}.dev-brand{font-size:11px}#dev-tabs{flex:0 0 100%;gap:3px}.dev-tab{flex:1;padding:7px 4px;font-size:12px;text-align:center}.dev-title h1{font-size:20px}.dev-char-row{grid-template-columns: minmax(0,1fr)}.dev-sprite-field{gap:4px}.dev-building-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.dev-info-cols{display:block}}'
].join('\n');
function createWorkspace(game,doc,win){
  if(!game?.developerInfo?.()||doc.getElementById('developer-tools'))return null;
  const art=createCharacterArt(doc);win.__devCharacterArt=art;
  let active='game',live=false,targetId='player',face='front',previewPose='idle',animTick=0,headerHeight=52;
  const root=doc.createElement('div');root.id='developer-tools';
  const style=doc.createElement('style');style.textContent=css;doc.head.appendChild(style);
  root.innerHTML='<header id="dev-header"><div class="dev-brand">GRIT-LAND <small>DEV</small></div><nav id="dev-tabs" role="tablist" aria-label="開発専用タブ">'+TABS.map(([id,label])=>'<button id="dev-tab-'+id+'" class="dev-tab" type="button" data-tab="'+id+'" role="tab" aria-controls="dev-panel" aria-selected="'+(id==='game')+'" tabindex="'+(id==='game'?'0':'-1')+'">'+label+'</button>').join('')+'</nav><span class="dev-head-note">開発専用 · 製品版では非表示</span></header><section id="dev-panel" role="tabpanel" aria-label="開発情報" hidden></section>';
  doc.body.appendChild(root);
  const header=root.querySelector('#dev-header'),panel=root.querySelector('#dev-panel');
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
  function frameCanvas(d,pose,large=false,anim=false){
    return '<canvas width="'+FW+'" height="'+FH+'" data-sprite="'+d.id+'" data-pose="'+pose+'" '+(large?'data-large ':'')+(anim?'data-anim ':'')+'aria-label="'+esc(d.name)+' '+esc(pose)+'"></canvas>';
  }
  function characterHTML(){
    return top('キャラクター','描画方式から作り直したコード生成の4案。1倍と3倍で比較し、実際のゲームに試着できます。能力・役割・セーブは変更しません。')+
    '<div class="dev-controls"><label>試着する人物 <select data-actor>'+actorOptions()+'</select></label><label>向き <select data-face>'+[['front','正面'],['right','右向き'],['left','左向き'],['back','背面']].map(([id,n])=>'<option value="'+id+'" '+(face===id?'selected':'')+'>'+n+'</option>').join('')+'</select></label><label>拡大プレビュー <select data-preview-pose>'+[['idle','待機'],['walk','歩行アニメーション'],['carry','運搬']].map(([id,n])=>'<option value="'+id+'" '+(previewPose===id?'selected':'')+'>'+n+'</option>').join('')+'</select></label><button data-action="reset-look">元の外見に戻す</button><button data-action="reset-all">全員を元に戻す</button></div>'+
    '<section class="dev-section"><h2>描画方式の比較 A–D（第2版）</h2><p class="dev-muted">描画方式を比較する新規4案。48×56 pxの実ピクセル・共通足元アンカー・4方向・待機/歩行/運搬。役割の違いではなく描き方を評価します。</p><div class="dev-character-grid">'+DESIGNS.map(d=>
      '<article class="dev-card"><div class="dev-char-row"><div class="dev-sprite-field"><figure>'+frameCanvas(d,'idle',true,true)+'<figcaption>3×</figcaption></figure><figure>'+frameCanvas(d,'idle',false,true)+'<figcaption>1×</figcaption></figure></div><div><h3><span class="dev-chip">案 '+d.id+'</span>'+esc(d.name)+'</h3><p>'+esc(d.description)+'</p><p>'+esc(d.silhouette)+'</p><p>'+d.colors.map(c=>'<span class="dev-swatch" style="background:'+c+'"></span>').join('')+esc(d.tone)+'</p></div></div><div class="dev-frames">'+[['idle','待機'],['walk-a','歩行1'],['walk-b','歩行2'],['carry','運搬']].map(([p,n])=>'<figure>'+frameCanvas(d,p)+'<figcaption>'+n+'</figcaption></figure>').join('')+'</div><div class="dev-try"><button data-action="try-look" data-id="'+d.id+'">この案をゲームで試す</button><span class="dev-applied" data-applied="'+d.id+'"></span></div></article>'
    ).join('')+'</div></section><section class="dev-section"><h2>現在の人物・行動</h2><div data-character-live></div></section>';
  }
  function buildingHTML(){
    return top('建物','現行ゲームの描画関数をそのまま使用したグラフィック一覧。設計図・完成状態と現在の建築状況を確認できます。')+
      '<div class="dev-controls"><button data-action="refresh-buildings">グラフィックを再描画</button><span class="dev-muted">現在の時間帯パレットを使用 / カタログの画像は配置や資材を変更しません</span></div><section class="dev-section"><h2>グラフィック一覧</h2><div class="dev-building-grid">'+BUILDINGS.map(([id,n,k])=>'<article class="dev-card dev-building-card"><canvas width="168" height="156" data-building="'+id+'" aria-label="'+esc(n)+'"></canvas><h3>'+esc(n)+'</h3><p>'+esc(k)+'</p></article>').join('')+'</div></section><section class="dev-section"><h2>実際の建築区画・必要資材</h2><div data-building-live></div></section>';
  }
  function infoHTML(){
    return top('各種情報','シミュレーションの現在値を読み取り専用で確認できます。画面を切り替えてもゲームを再起動しません。')+
      '<section class="dev-section"><div data-info-metrics></div></section><div class="dev-info-cols"><section class="dev-section"><h2>資源・予約</h2><div data-info-stock></div></section><section class="dev-section"><h2>世界・表示</h2><div data-info-world></div></section></div><section class="dev-section"><h2>資源採集地点</h2><div data-info-sites></div></section><section class="dev-section"><h2>作業予約</h2><div data-info-reservations></div></section><section class="dev-section"><h2>ランドマーク</h2><div data-info-landmarks></div></section><section class="dev-section"><h2>開発版と公開版</h2><p class="dev-muted">このタブは開発専用です。<a class="dev-release-link" href="?release=1">タブなしの表示を開く</a>（表示確認用。実際の配布では専用ビルドを使用）。</p></section>';
  }
  function drawCharacters(){
    if(active!=='characters')return;
    for(const c of panel.querySelectorAll('canvas[data-sprite]')){
      const g=c.getContext('2d');g.clearRect(0,0,FW,FH);
      const p=c.hasAttribute('data-anim')?(previewPose==='walk'?(animTick%2===0?'walk-a':'walk-b'):previewPose):c.dataset.pose;
      art.draw(g,c.dataset.sprite,ANCHOR_X,ANCHOR_Y,face,p);
    }
  }
  function drawBuildings(){
    if(active!=='buildings')return;
    for(const c of panel.querySelectorAll('canvas[data-building]'))game.renderDeveloperBuilding(c.dataset.building,c);
  }
  function update(selector,html){const el=panel.querySelector(selector);if(el)el.innerHTML=html;}
  function refresh(){
    if(active==='game')return;
    const state=game.getState(),d=game.developerInfo(),c=state.colony;
    const status=panel.querySelector('[data-run-status]');
    if(status)status.textContent=!d.started?'ゲーム開始前':live?(state.simSpeed===0?'ゲーム本体が停止中':'ゲーム進行中'):'確認中は一時停止';
    if(active==='characters'){
      const byId=Object.fromEntries(c.pawns.map(p=>[p.id,p]));
      update('[data-character-live]',table(['人物','デザイン','座標','行動','食事','飲水','休息','担当'],d.actors.map(a=>{
        const p=byId[a.id],look=d.appearance[a.id];
        return tr([a.name,look?look+' '+designById[look].name:'現行',pos(a),a.action,p?pct(p.food):'—',p?pct(p.thirst):'—',p?pct(p.rest):'—',p?(labels[p.priority]||p.priority):'探索']);
      })));
      for(const e of panel.querySelectorAll('[data-applied]'))e.textContent=d.appearance[targetId]===e.dataset.applied?'この人物に適用中':'';
    }else if(active==='buildings'){
      update('[data-building-live]',table(['区画ID','種類','座標','状態','資材','施工'],d.plots.map(p=>tr([p.id,p.label||p.kind,pos(p),({empty:'未指定',planned:'設計図・施工中',built:'完成'})[p.status]||p.status,p.materials+'/'+p.cost,pct(p.progress/p.seconds*100)]))));
    }else{
      const metrics=[['シミュレーションTick',fmt(state.simTick)],['速度',state.simSpeed===0?'停止':state.simSpeed+'倍'],['住民',fmt(c.pawns.length)],['探索',pct(state.exploration)],['発見',state.discovered.length+'/'+state.reachable.length],['直近ゲーム画面FPS',Number.isFinite(state.fps)?Math.round(state.fps):'—']];
      update('[data-info-metrics]','<div class="dev-metrics">'+metrics.map(([k,v])=>'<div class="dev-metric"><span>'+esc(k)+'</span><strong>'+esc(v)+'</strong></div>').join('')+'</div>');
      update('[data-info-stock]',table(['資源','在庫','予約'],Object.entries(c.stock).map(([k,v])=>tr([labels[k]||k,fmt(v),k==='wood'?fmt(c.woodReserved):k==='food'?fmt(c.mealsReserved):k==='water'?fmt(c.drinksReserved):'—']))));
      const minute=Math.floor(state.dayClock*6)%1440,h=String(Math.floor(minute/60)).padStart(2,'0'),m=String(minute%60).padStart(2,'0');
      update('[data-info-world]',table(['項目','値'],[['場所',state.area],['ゲーム内時刻',h+':'+m],['時間モード',state.timeMode],['天候',state.weather],['マップ',game.map.width+' × '+game.map.height],['探索済みセル',fmt(d.exploredCount)+' / '+fmt(d.worldCells)],['オブジェクト総数',fmt(Object.values(d.objects).reduce((a,b)=>a+b,0))],['視点倍率',pct(state.camera.zoom*100)],['旅人座標',pos(state.player)],['カメラ座標',pos(state.camera)],['移動経路長',fmt(state.player.pathLength)],['選択対象',state.selected.join(', ')||'なし'],['音声',state.muted?'OFF':'ON']].map(tr)));
      update('[data-info-sites]',table(['地点ID','種類','座標','残量','最大'],d.sites.map(s=>tr([s.id,labels[s.kind]||s.kind,pos(s),fmt(s.amount),fmt(s.max)]))));
      const names=Object.fromEntries(d.actors.map(a=>[a.id,a.name]));
      update('[data-info-reservations]',table(['対象ID','住民'],c.reservations.map(r=>tr([r.siteId,names[r.pawnId]||r.pawnId]))));
      const discovered=new Set(state.discovered);
      update('[data-info-landmarks]',table(['名称','座標','発見','初期到達性'],game.map.landmarks.map(l=>tr([l.name,pos(l),discovered.has(l.id)?'済':'未',state.reachable.find(r=>r.id===l.id)?.reachable?'可':'不可']))));
    }
  }
  function setTab(id){
    if(!TABS.some(t=>t[0]===id))return false;
    active=id;syncLayout();
    for(const b of root.querySelectorAll('[data-tab]')){const on=b.dataset.tab===id;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;}
    panel.hidden=id==='game';panel.setAttribute('aria-labelledby','dev-tab-'+id);
    panel.innerHTML=id==='game'?'':'<div class="dev-content">'+(id==='characters'?characterHTML():id==='buildings'?buildingHTML():infoHTML())+'</div>';
    panel.scrollTop=0;refresh();drawCharacters();drawBuildings();return true;
  }
  root.addEventListener('click',e=>{
    const tab=e.target.closest?.('[data-tab]');if(tab){setTab(tab.dataset.tab);if(tab.dataset.tab==='game')tab.blur?.();return;}
    const b=e.target.closest?.('[data-action]');if(!b)return;
    if(b.dataset.action==='try-look'){game.setDeveloperAppearance(targetId,b.dataset.id);setTab('game');return;}
    if(b.dataset.action==='reset-look')game.setDeveloperAppearance(targetId,null);
    if(b.dataset.action==='reset-all')for(const a of game.developerInfo().actors)game.setDeveloperAppearance(a.id,null);
    if(b.dataset.action==='refresh-buildings')drawBuildings();
    refresh();
  });
  root.addEventListener('change',e=>{
    const el=e.target;
    if(el.hasAttribute('data-live-run')){live=el.checked;syncLayout();refresh();}
    else if(el.hasAttribute('data-actor')){if(game.developerInfo().actors.some(a=>a.id===el.value))targetId=el.value;refresh();}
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
  win.setInterval(()=>{if(active==='characters'&&previewPose==='walk'){animTick++;drawCharacters();}},180);
  setTab('game');
  return {setTab,refresh,drawCharacters,drawBuildings,get active(){return active;}};
}
const exported={createCharacterArt,createWorkspace,DESIGNS,TABS,BUILDINGS};
if(typeof module==='object'&&module.exports)module.exports=exported;
else if(global?.document&&!new URLSearchParams(global.location.search).has('release')){
  global.__devWorkspace=createWorkspace(global.__game,global.document,global);
}
})(typeof window==='undefined'?null:window);
