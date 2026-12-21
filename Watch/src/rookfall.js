// The two sides of Rookfall share a single working portcullis. The masonry
// stays on the GPU, only wind, winch and gate move after construction.
function makeRookfall({box,cone,beam,tri,quad,vertex,rand,rgb,mul,sub,unit,cross,dye,lights}){
 const PI=Math.PI,tau=2*PI,sin=Math.sin,cos=Math.cos;
 const stone='7b776f',damp='555755',cut='948975',iron='41403a',oak='6a4d35',tar='332b25',black='191816',steel='796b53',rope='bd975b',lead='47474a';
 const sides=[-1,1];
 function capping(x,y,z,w,d,axis=0){
  box(x,y,z,w,.22,d,cut,14,axis);
  box(x,y-.22,z,w-.09,.22,d-.12,damp,1,axis);
 }
 function slits(x,y,z,a,lit){
  const at=(u,v,w)=>[x+cos(a)*u+sin(a)*w,y+v,z-sin(a)*u+cos(a)*w];
  const piece=(u,v,q,w,h,d,c,k=0)=>box(...at(u,v,q),w,h,d,c,k,a);
  piece(0,0,0,.33,1.12,.103,black);
  for(let sign of sides)piece(sign*.173,0,.064,.089,1.16,.12,cut,14);
  piece(0,.605,.04,.51,.126,.18,stone,14);
  piece(0,-.61,.05,.51,.14,.22,cut,14);
  if(lit){
   piece(0,.09,.058,.104,.83,.031,'853207',7);
   for(let j=0;j<3;j++)piece(0,.32-.222*j,.084,.26,.025,.04,iron,4);
  }
 }
 function tower(x,y,z,r,h,roof=false,close=true){
  const n=close?32:14;
  cone(x,y,z,r*1.063,r,h,damp,1,n);
  cone(x,y+h*.09,z,r*1.14,r*1.07,.46,cut,14,n);
  for(const j of [.35,.68,.89]){
   cone(x,y+h*j,z,r*(1.11-.067*j),r*(1.09-.067*j),.17,stone,14,n);
   cone(x,y+h*j-.09,z,r*(1.055-.056*j),r*(1.11-.067*j),.1,cut,14,n);
  }
  cone(x,y+h-.88,z,r,r*1.125,.52,cut,14,n);
  cone(x,y+h-.36,z,r*1.1,r*1.11,.48,stone,1,n);
  for(let i=0;i<14;i++){
   const a=i*tau/14,at=(radius,v)=>[x+sin(a)*radius,y+v,z+cos(a)*radius];
   const F=(radius,v,w,u,d,c)=>box(...at(radius,v),w,u,d,c,1,a);
   F(r*1.027,h+.56,r*.234,1.1,r*.182,stone);
   F(r*1.026,h+1.11,r*.26,.072,r*.21,cut);
   if(close){
    F(r*1.05,h-.98,.29,1,.35,stone);
    F(r*1.073,h-.79,.46,.43,.42,cut);
    if(i%2===0)slits(...at(r*1.02,h*.772),a,i%6===0);
    if(i%2)slits(...at(r*1.035,h*.502),a,false);
   }
  }
  if(roof){
   cone(x,y+h+.38,z,r,.06,r*2.6,'3a414a',5,n);
   cone(x,y+h+.28+r*2.6,z,.091,.014,1.23,iron,4,8);
  }
 }
 function house(x,z,w,h,d,a,fine){
  const at=(u,v,q)=>[x+cos(a)*u+sin(a)*q,v,z-sin(a)*u+cos(a)*q];
  const P=(u,v,q,b,l,m,t=oak,k=0)=>box(...at(u,v,q),b,l,m,t,k,a);
  const beam2=(u,v,U,V,depth,r=.083)=>beam(at(u,v,depth),at(U,V,depth),r,tar,0,4);
  const front=d*.5;
  const roof=rand()<.6?'373d42':'473c37',ridge=h+.61*w;
  P(0,h/2-.09,0,w,h+.14,d,mul('938674',.69+rand()*.39),13);
  P(0,1.32,.065,w,2.71,d+.19,damp,1);
  for(const sign of sides){
   const E=sign*(w*.5+.36);
   quad(at(E,h,-front-.31),at(E,h,front+.55),at(0,ridge,front+.55),at(0,ridge,-front-.31),roof,5);
   tri(at(-w*.5,h,front*sign),at(w*.5,h,front*sign),at(0,ridge,front*sign),tar);
   P(sign*(w*.5-.116),h*.51,front,.195,h,.29,tar);
   P(E,h,0,.19,.22,d+.96,tar);
   beam2(0,ridge,E,h,front+.545,.131);
   if(fine){
    beam2(0,h+1.46,E*.65,h,front+.08);
    for(let j=1;j<13;j++){
     const f=j/13;
     P(E*f,ridge+(h-ridge)*f,0,.095,.093,d+.91,roof,5);
    }
   }
  }
  P(0,h+.26*w,front,.124,.54*w,.16);
  P(w*.28,ridge-.38,-.8,.64,2.59,.6,stone,1);
  P(w*.28,ridge+.911,-.8,.76,.17,.73,damp,1);
  const levels=Math.floor((h-.26)/2.51);
  for(let b=0;b<levels;b++){
   const v=h-1.23-2.54*b;
   P(0,v+1.185,front+.06,w+.26,.18,.263,tar);
   for(let i=-1;i<=1;i++){
    const u=w*.315*i;
    if(fine){
     const edge=u+w*.153;
     P(edge,v,front,.12,2.55,.18,tar);
     beam2(edge-.056,v+.65,edge-.53,v+1.14,front+.09);
     beam2(edge+.056,v+.65,edge+.53,v+1.14,front+.09);
    }
    P(u,v,front+.083,.787,1.16,.136,black);
    const light=rand()>.59;
    P(u,v,front+.173,.617,.946,.08,light?'873714':'202022',light?7:0);
    P(u,v,front+.222,.071,1.01,.079,tar);
    if(fine){
     P(u,v+.087,front+.223,.69,.064,.07,tar);
     P(u,v-.62,front+.19,1.01,.123,.393);
     for(const sign of sides)P(u+sign*.528,v,front+.112,.247,1.18,.086,mul(oak,.77));
    }
   }
  }
  P(-w*.18,1.114,front+.22,1.4,2.227,.23,tar);
  if(fine)for(let j=0;j<3;j++)P(-w*.18,j*.746+.33,front+.35,1.42,.092,.039,iron,4);
 }
 function flagpole(x,y,z){
  cone(x,y,z,.057,.026,3.85,oak,0,7);
  for(let i=0;i<13;i++){
   const f=i/13,j=f+1/13;
   const Q=(u,v)=>[x+u*2.1,y+3.72-.76*v+u*.19*sin(6*u),z+.35*sin(u*6)];
   quad(Q(f,0),Q(j,0),Q(j,1),Q(f,1),'582420',6);
  }
 }
 // Distant banks, roofs and forest. The silhouette is broken by individual boughs.
 box(0,-5.25,-9,390,.2,310,'243441',3);
 for(let j=0;j<3;j++){
  const h=Array.from({length:161},(_,i)=>11+j*5+3*sin(.22*i+j)+2*sin(.43*i-j)+rand()*2.1);
  const p=(i,top)=>{const a=i*tau/160,r=43+j*23+(top?10:0);return [sin(a)*r,top?h[i]:-11,cos(a)*r]};
  for(let i=0;i<160;i++)quad(p(i,0),p(i,1),p(i+1,1),p(i+1,0),'29353a',8);
 }
 for(let i=0;i<230;i++){
  const a=tau*rand(),r=47+rand()*5,x=r*sin(a),z=r*cos(a),height=14+rand()*9;
  const tip=[x,height,z];
  for(let j=0;j<9;j++){
   const q=3+j*.8,w=(.44+j*.13)*(.61+rand()*.44),f=rand()*tau;
   tri(tip,[x+w*cos(f),height-q,z+w*sin(f)],[x-w*cos(f),height-q,z-w*sin(f)],'1b2a2e',8);
  }
 }
 box(0,-2,-46,97,5,28,stone,1);
 for(let j=0;j<14;j++)house((j-7)*5.58,-41-rand()*5,5+rand(),5+rand()*5,6,0,false);
 tower(-11,-4,-47,4,23,true,false);tower(6,-4,-49,4,26,true,false);
 // The same cobbles extend under the threshold. No painted road markings.
 box(0,-.611,13.4,32,1.22,26.81,'77726a',2);
 box(0,-.72,-15.1,8.55,1.438,30.22,'776e66',2);
 function lantern(x,y,z){
  cone(x,y,z,.198,.163,.12,iron,4,8);
  cone(x,y+.12,z,.125,.12,.29,'ba5319',7,7);
  for(let k=0;k<4;k++)cone(x+sin(k*1.571)*.134,y+.118,z+cos(k*1.571)*.134,.018,.018,.35,iron,4,4);
  cone(x,y+.422,z,.211,.041,.245,iron,4,7);
 }
 function barrel(x,z,r,h){
  const n=13;
  cone(x,0,z,.818*r,r,h*.49,oak,0,n);
  cone(x,h*.49,z,r,.818*r,h*.51,oak,0,n);
  for(const v of [.09,.32,.7,.93]){
   const a=r*(1.04-.33*Math.abs(.5-v));
   cone(x,h*v,z,a,a,.056,iron,4,n);
  }
 }
 function gallery(s){
  const z=4.08,w=3.34;
  const x=s*9.47;
  box(x,5.49,z,w,.27,3.22,tar);
  box(x,6.07,z+.98,w,1.067,.17,oak);
  box(x,6.999,z-1.185,w,3.57,.52,damp,1);
  box(x,6.65,z+1.02,w+.25,.19,.21,tar);
  for(let k=-2;k<=2;k++){
   const u=x+k*w/4;
   box(u,5.38,z+.33,.235,.238,3.02,oak);
   beam([u,3.77,z-1.3],[u,5.41,z+1.41],.139,tar,0,4);
   box(u,6.84,z+1.11,.156,2.93,.16,tar);
   beam([u,7.94,z+1.47],[u,9.39,z-1.29],.104,oak,0,4);
  }
  quad([x-2.03,7.93,z+1.67],[x+2.03,7.93,z+1.67],[x+2.03,9.61,z-1.49],[x-2.03,9.61,z-1.49],lead,5);
 }
 for(const s of sides){
  box(s*9.4,4.28,0,13.27,8.58,3.25,stone,1);
  tower(s*6.41,-1.6,-.15,3.20,s<0?14.19:15.24);
  gallery(s);
  // The bridge parapets cast their own broad contact shadow on the road.
  box(s*4.02,-.03,-16,.54,1.86,30,stone,1);
  capping(s*4.02,.955,-16,.66,30);
  for(let i=0;i<8;i++){
   const z=-3.0-i*4;
   box(s*4.02,.61,z,.67,1.56,.71,stone,1);
   capping(s*4.02,1.38,z,.815,.83);
   if(i%2===0)lantern(s*4.02,1.48,z);
  }
  for(let i=0;i<4;i++)house(s*(15.35+rand()*.25),5.1+i*6.1,5.9,6+rand()*3.6,7,-s*PI/2,true);
  for(let j=0;j<13;j++){
   const x=s*(10.43+rand()*.68),z=3.78+rand()*19;
   if(j%3)barrel(x,z,.32+rand()*.19,.86+rand()*.51);
   else{
    box(x,.425,z,.89,.85,.99,oak);
    for(let k of sides)box(x-s*.46,.42,z+k*.39,.071,.85,.067,tar);
    beam([x-s*.477,.782,z-.44],[x-s*.477,.074,z+.44],.064,tar,0,4);
   }
  }
  // Piles of staves, shattered stones and grass growing along the foundations.
  for(let i=0;i<320;i++){
   const edge=rand()>.42;
   let x=s*(edge?8.48+rand()*3.07:3.53+rand()*6.58);
   let z=edge?4+rand()*18:2.82+rand()*1.17;
   const r=.021+.153*rand()**3;
   if(i%3===0){
    for(let k=0;k<4;k++)tri([x-.013,0,z],[x+.023,.003,z+.015],[x+.32*rand()-.16,.13+rand()*.28,z+.24*rand()],'4d5030',8);
   }else tri([x-r,.003,z],[x+r,.009,z+r*.37],[x,.51*r,z-r*.61],damp,1);
  }
  tower(s*11.86,0,25.34,2.71,13,true);
  house(s*6.76,28.62,7.92,9.7,5,PI,true);
  flagpole(s*5.47,12.8,0);
 }
 // Pointed two-centred arch. Each voussoir has a front and a recessed soffit.
 function arch(s,z,y,r,depth,face){
  const angle=Math.acos(.414/1.414);
  const F=(i,b,d)=>{
   const a=angle*i;
   return [s*((r*1.414+b)*cos(a)-r*.414),y+(r*1.414+b)*sin(a),z+face*d];
  };
  for(let j=0;j<13;j++){
   const a=j/13,b=(j+1)/13;
   const A=F(a,0,0),B=F(b,0,0);
   quad(A,B,[B[0],y+r*1.63,z],[A[0],y+r*1.63,z],stone,1);
   quad(A,B,F(b,0,-depth),F(a,0,-depth),damp,1);
   const relief=.154+rand()*.044;
   for(const [inner,outer,push,t] of [[-.03,.114,.283,cut],[.114,.194,.112,damp],[.194,.697,relief,mul(cut,.72+rand()*.32)],[.697,.8,.302,cut],[.8,.939,.187,stone]]){
    const l=a+.0012,u=b-.0012;
    quad(F(l,inner,push),F(u,inner,push),F(u,outer,push),F(l,outer,push),t,14);
    quad(F(l,inner,0),F(u,inner,0),F(u,inner,push),F(l,inner,push),damp,14);
    quad(F(l,outer,0),F(u,outer,0),F(u,outer,push),F(l,outer,push),stone,14);
   }
  }
 }
 for(const s of sides){
  box(s*3.439,4.5,0,1.89,9,4.43,damp,1);
  for(const f of sides){
   arch(s,2.22*f,3.96,2.5,2.22,f);
   for(let i=0;i<8;i++){
    const y=i*.49+.24;
    box(s*2.863,y,f*2.247,.729,.476,.382,mul(cut,.68+rand()*.41),14);
    for(const v of [2.52,3.25])box(s*v,y,f*2.393,.129,.485,.226,cut,14);
   }
   capping(s*2.91,3.83,f*2.267,1.054,.693);
   capping(s*2.91,.387,f*2.267,1.17,.755);
  }
 }
 box(0,8.72,0,7,1.39,4.43,stone,1);
 box(0,9.45,0,7.4,.31,4.78,damp,1);
 for(const f of sides){
  capping(0,8.546,f*2.27,7.21,.58);
  for(let i=-5;i<=5;i++){
   box(i*.623,8.21,f*2.326,.193,.516,.33,damp,14);
   box(i*.623,8.39,f*2.457,.28,.19,.347,stone,14);
   if(i%2===0)box(i*.623,9.93,f*2.14,.76,.984,.63,stone,1);
  }
  for(const x of [-2.42,-1.44,1.44,2.42])box(x,9.03,f*2.231,.145,.559,.032,black);
  box(0,7.78,f*2.32,.56,.61,.32,cut,14);
 }
 for(const s of sides)for(const f of sides){
  box(s*5.83,10.72,f*3.48,2.87,.105,.119,tar);
  for(const d of sides)beam([s*5.83+d*1.27,10.74,f*3.48],[s*5.83+d*1.27,11.23,f*2.59],.041,iron,4);
 }
 // The keep, oak door leaves and the raised socket.
 house(0,30,10.6,13,9.6,PI,true);
 box(0,4.06,25,6.1,8.13,.74,stone,1);
 for(const s of sides){
  arch(s,24.59,3.69,1.96,.27,-1);
  box(s*1.003,2.96,24.599,1.986,5.98,.18,oak);
  for(let i=0;i<3;i++){
   const y=.71+1.56*i;
   box(s*1.258,y,24.481,1.55,.132,.104,iron,4);
   for(const j of sides)beam([1.26*s,y,24.417],[s*.66,y+.28*j,24.39],.046,iron,4);
   for(let j=0;j<4;j++)box(s*(.621+.39*j),y,24.405,.042,.044,.055,steel,4);
  }
  for(let i=0;i<7;i++)box(s*2.39,.28+i*.528,24.499,.78,.512,.52,cut,14);
  box(s*2.01,2.01,24.306,.188,4.15,.2,damp,14);
  for(let i=0;i<12;i++){
   const f=j=>[s*.524+.14*cos(tau*j/12),1.62+.14*sin(tau*j/12),24.334];
   beam(f(i),f(i+1),.021,steel,4,6);
  }
  box(s*3.15,4.6,24.8,.49,9.2,.96,damp,1);
  lantern(s*2.47,3.94,24.14);
 }
 for(let i=0;i<3;i++)cone(0,.082*i,21.8,2.27-i*.31,2.21-i*.31,.089,i===1?steel:stone,14,16);
 cone(0,.26,21.8,.34,.228,.58,steel,4,12);
 for(let j=0;j<3;j++)cone(0,.31+.21*j,21.8,.362-j*.04,.362-j*.04,.034,'c5a261',4,14);
 cone(0,.845,21.8,.167,.168,.017,black);
 // A timber yoke supports the bell. Rings and a flared lip catch grazing light.
 for(const s of sides){
  const x=-4.7+s*.872;
  box(x,1.645,3.57,.228,3.29,.253,oak);
  box(x,.075,3.57,.328,.15,1.45,tar);
  for(const f of sides)beam([x,.93,3.57],[x,.143,3.57+f*.677],.093,oak,0,4);
  beam([x,2.392,3.57],[x-.61*s,3.01,3.57],.108,oak,0,4);
  for(const j of [.188,2.546,3.021])box(x,j,3.57,.261,.134,.297,iron,4);
 }
 box(-4.7,3.061,3.57,2.338,.22,.31,oak);
 box(-4.7,2.871,3.57,.54,.189,.212,tar);
 const bell=[[1.55,.565],[1.598,.586],[1.656,.526],[1.77,.461],[2.06,.354],[2.42,.31],[2.536,.268],[2.598,.094],[2.723,.054]];
 for(let j=1;j<bell.length;j++){
  const [y,r]=bell[j-1],[v,s]=bell[j];
  cone(-4.7,y,3.57,r,s,v-y,'92744c',19,26);
 }
 for(const [y,r] of [[1.55,.571],[1.692,.526],[1.73,.502],[2.27,.358],[2.322,.349],[2.46,.321],[2.57,.234]])
  cone(-4.7,y,3.57,r,r,.023,'d6b57b',19,28);
 for(const f of sides)beam([-4.7+f*.16,2.6,3.57],[-4.7+f*.16,2.811,3.57],.039,iron,4);
 cone(-4.7,1.29,3.57,.082,.093,.41,iron,4);cone(-4.7,1.29,3.57,.146,.14,.169,steel,4);
 beam([-4.7,1.38,3.57],[-4.829,.329,3.9],.023,rope,0);
 // The capstan works a release cord. Leave the swept arc of the push bar
 // clear of the pier, and keep the captain's footpath outside the oak crib.
 const bronze='a57948',edge='d5b377',patina='62746b';
 for(const s of sides){
  const x=4.05+s*.409;
  box(x,.079,3.2,.224,.163,1.186,tar);
  box(4.05,.176,3.2+s*.381,1.101,.177,.207,oak);
  for(const f of sides){
   const z=3.2+f*.381;
   box(x,.18,z,.091,.19,.216,iron,4);
   cone(x,.275,z,.036,.031,.026,steel,4,6);
  }
 }
 cone(4.05,.007,3.2,.466,.473,.212,black,4,12);
 cone(4.05,.208,3.2,.554,.469,.121,iron,4,16);
 cone(4.05,.329,3.2,.469,.438,.026,bronze,4,16);

 // A pair of cheek plates holds each grooved sheave on its axle. Route
 // the release cord from the drum tangent up to the gatehouse headworks.
 function sheave(center,U,V,axis,start,end){
  const along=(v,d)=>center.map((p,i)=>p+d*v[i]);
  const rim=a=>center.map((p,i)=>p+.14*(cos(a)*U[i]+sin(a)*V[i]));
  const disk=(d,w,r,c)=>{
   beam(along(axis,d-w),along(axis,d+w),r,c,4,16);
   // Close the outer cheek. A tube alone would leave daylight behind the hub.
   if(!d)return;
   const cap=along(axis,d+Math.sign(d)*w);
   const point=j=>cap.map((p,i)=>p+r*(cos(tau*j/16)*U[i]+sin(tau*j/16)*V[i]));
   for(let j=0;j<16;j++)tri(cap,point(j),point(j+1),c,4);
  };
  disk(0,.041,.116,iron);
  for(const sign of sides){
   disk(sign*.054,.017,.151,bronze);
   const hub=along(axis,sign*.086);
   if(axis[2]===0||sign<0)beam(hub,[hub[0],hub[1],2.197],.063,iron,4,4);
   disk(sign*.121,.022,.044,edge);
  }
  beam(along(axis,-.15),along(axis,.15),.029,iron,4,8);
  for(let j=0;j<6;j++)beam(rim(start+(end-start)*j/6),rim(start+(end-start)*(j+1)/6),.024,rope,0,8);
 }
 const right=[1,0,0],up=[0,1,0],out=[0,0,1];
 box(3.66,1.015,2.255,.319,.271,.129,oak);
 beam([3.66,.875,3.2],[3.66,.875,2.79],.024,rope,0,8);
 sheave([3.66,1.015,2.79],out,up,right,-PI/2,-PI);
 beam([3.66,1.015,2.65],[3.66,5.22,2.65],.024,rope,0,8);
 box(3.52,5.22,2.242,.399,.492,.19,oak);
 sheave([3.52,5.22,2.65],right,up,out,0,PI/2);
 beam([3.52,5.36,2.65],[2.423,5.36,2.65],.024,rope,0,8);
 box(2.423,5.36,2.408,.421,.343,.253,tar);
 sheave([2.423,5.36,2.51],out,right,up,0,-PI/2);
 beam([2.283,5.36,2.51],[2.283,5.36,.223],.024,rope,0,8);

 // Separate pivot at ground level for the identical animated mesh in Unreal.
 function capstan(spin,x=4.05,z=3.2){
  const at=(r,y,u=0)=>[x+sin(spin)*r+cos(spin)*u,y,z+cos(spin)*r-sin(spin)*u];
  const band=(y,r,h,color,k=4,top=r)=>cone(x,y,z,r,top,h,color,k,20,spin);
  band(.35,.395,1.017,oak,0,.374);
  band(.354,.465,.079,iron,4,.448);
  band(.433,.45,.022,edge,4,.416);
  // The cord is wound below the flange, leaving room for the removable lever.
  for(let j=0;j<9;j++){
   band(.458+j*.049,.389,.019,rope,11,.409);
   band(.477+j*.049,.409,.026,'9b794f',11,.389);
  }
  band(.901,.429,.091,iron);
  band(.988,.433,.019,bronze);
  band(1.297,.431,.073,patina,4,.42);
  band(1.37,.421,.024,edge,4,.388);
  band(1.394,.39,.032,iron,4,.289);
  band(1.426,.268,.018,bronze,4,.238);
  band(1.444,.224,.013,iron);
  band(1.457,.081,.043,edge,4,.052);
  for(let j=0;j<10;j++){
   const a=spin+tau*j/10;
   const radial=(r,y,u=0)=>[x+sin(a)*r+cos(a)*u,y,z+cos(a)*r-sin(a)*u];
   box(...radial(.383,1.15),.057,.298,.047,iron,4,a);
   for(const y of [.946,1.335])box(...radial(.429,y),.038,.036,.021,edge,4,a);
   // Inlaid brass sun on the sloped crown.
   tri(radial(.211,1.459),radial(.062,1.459,-.019),radial(.062,1.459,.019),bronze,4);
  }
  // The hands close on the two leather wraps at 88 cm and 132 cm.
  const bar=(a,b,r,col,k)=>beam(at(a,1.24),at(b,1.24),r,col,k,10);
  box(...at(.468,1.24),.148,.15,.272,iron,4,spin);
  box(...at(.61,1.24),.14,.141,.048,bronze,4,spin);
  bar(.622,1.449,.032,oak,0);
  for(const grip of [.88,1.32]){
   bar(grip-.109,grip+.109,.035,'553022',11);
   for(let j=-4;j<=4;j++)bar(grip+j*.024-.003,grip+j*.024+.003,.036,'865c39',11);
   for(const sign of sides)bar(grip+sign*.112-.01,grip+sign*.112+.01,.042,edge,4);
  }
  bar(1.438,1.474,.045,bronze,4);
  cone(...at(1.47,1.199),.033,.033,.082,iron,4,8,spin);
 }
 // Open iron baskets over split logs.
 for(const [x,y,z] of lights){
  for(let j=0;j<3;j++){
   const a=tau*j/3;
   beam([x+.36*cos(a),.025,z+.36*sin(a)],[x+.112*cos(a),y-.684,z+.112*sin(a)],.054,iron,4);
  }
  for(const [base,r] of [[.57,.29],[y-.862,.196],[y-.683,.221],[y-.392,.341],[y-.16,.414]]){
   for(let i=0;i<12;i++){
    const q=v=>[x+cos(v*PI/6)*r,base,z+sin(v*PI/6)*r];
    beam(q(i),q(i+1),.026,iron,4,4);
   }
  }
  for(let i=0;i<10;i++){
   const q=(v,r)=>[x+cos(i*.628)*r,y-v,z+sin(i*.628)*r];
   beam(q(.798,.151),q(.117,.432),.026,iron,4,5);
   if(i%2===0)beam(q(.535,-.12),q(.176+rand()*.122,.254),.082,tar,0,6);
  }
  cone(x,y-.62,z,.16,.301,.345,'ac3006',18,9);
 }
 // Fixed bars run in stone slots. Lift the entire lattice, including its spikes.
 function portcullis(lift){
  for(let i=-7;i<=7;i++){
   const x=i*.337;
   box(x,3.855+lift,0,.134,7.05,.144,tar);
   for(const f of sides)box(x,3.855+lift,f*.079,.086,7.05,.028,iron,4);
   cone(x,.026+lift,0,.007,.127,.388,iron,4,4,.782);
   box(x,.469+lift,0,.164,.133,.184,steel,4);
  }
  for(let j=0;j<10;j++){
   const y=.76+.667*j+lift;
   box(0,y,0,5.15,.124,.23,iron,4);
   for(let i=-6;i<=6;i++)box(i*.337,y,.136,.058,.058,.05,steel,4,.37);
  }
  for(const side of sides){
   for(let j=0;j<33;j++){
    const y=.56+j*.195+lift;
    box(side*2.283,y,.223,j%2?.119:.043,.206,j%2?.057:.125,steel,4);
   }
  }
 }
 // Ripped pennons. Keep the cord fixed, flex the free edges.
 function textile(x,y,z,w,h,f,t,dir=1,mast=false){
  const n=mast?17:27,m=mast?6:11;
  const point=(u,v,lift=0)=>{
   const wave=u*24+v*1.28+t*1.34;
   const edge=Math.max(0,(v-.74)/.26);
   const ragged=edge*(.068+.059*sin(42*u)+.034*cos(81*u)+.07*Math.max(0,cos(117*u)));
   if(mast)return [x+u*w,y-h*v+.051*u*sin(wave*.35)+ragged*.39-.084*u,z+u*.17*sin(t*3.1-u*5)+lift];
   return [x+w*(u-.5)+.052*v*v*sin(t+u*3.),y-h*v+ragged*h*.52,
    z+dir*(.073*cos(19*u)+.05*sin(31*u)+.061*sin(wave)*v+.14*v+lift)];
  };
  function ribbon(a,b,c,d,tint,k=6,offset=0){
   const A=point(a,b,offset),B=point(a,d,offset),C=point(c,d,offset),D=point(c,b,offset);
   const normal=unit(cross(sub(B,A),sub(D,A)));
   const col=rgb(tint);
   const V=(p,u,v)=>vertex(p,normal,col,k,u,v);
   V(A,a,b);V(B,a,d);V(C,c,d);V(C,c,d);V(D,c,b);V(A,a,b);
  }
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
   if(j===m-1&&!mast&&(i===1||i===11||i===17||i===23))continue;
   ribbon(i/n,j/m,(i+1)/n,(j+1)/m,mul(dye[f],.89+.16*cos(i*1.091)),6);
  }
  for(const i of [.022,.965])for(let j=0;j<9;j++)ribbon(i,j/10,i+.008,(j+1)/10,'a48351',11,.011);
  for(let j=0;j<2;j++)for(const d of sides)for(let i=0;i<8;i++){
   const a=i/8,b=(i+1)/8;
   const u=g=>.5+d*(f===2?g*.279:f===0?(j?.132+g*.13:g*.232):(j?.073*g:g*.251));
   const v=g=>f===2?.407+j*.129-.153*g:f===0?(j?.413-.108*g:.603-.339*g):(j?.572-.366*g:.577-.237*g);
   const fill=mast?'e0bb74':'c4a26b';
   for(const depth of (mast?[-.016,.016]:[.017])){
    const Q=(g,k)=>point(u(g),v(g)+k,depth);
    quad(Q(a,0),Q(b,0),Q(b,.043),Q(a,.043),fill,11);
   }
  }
 }
 function standard(x,y,z,h,w,t){
  cone(x,y,z,.026,.025,3.18*w,oak,0,9);
  cone(x,y+3.18*w,z,.071,.002,.237,steel,19,6);
  cone(x,y+3.11*w,z,.043,.042,.109,steel,19,9);
  textile(x,y+3.078*w,z,1.21*w,.825*w,h,t,1,true);
 }
 function dress(spin,ruler,t){
  for(const s of sides){
   for(const f of sides)textile(s*5.83,10.66,f*3.45,2.47,5.85,ruler,t+s,f);
  }
 }
 function work(lift,spin,ruler,t){portcullis(lift);capstan(spin);dress(spin,ruler,t)}
 return {work,standard,dress,portcullis,capstan};
}
