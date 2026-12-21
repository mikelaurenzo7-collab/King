// Nightwatch. A self-contained low-poly renderer. +Y is up, +Z leads to the hall.
function createCourt(canvas){
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
 if(!gl)throw Error('This courtyard needs WebGL 2. Try opening the file in a browser with hardware acceleration.');
 function shader(type,src){
  const sh=gl.createShader(type);gl.shaderSource(sh,'#version 300 es\nprecision highp float;\n'+src);gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;
 }
 function program(v,f){
  const p=gl.createProgram(); gl.attachShader(p,shader(gl.VERTEX_SHADER,v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p;
 }
 const common=`
 uniform vec3 eye,forward,right,up;
 uniform float tick,focal,aspect;
 const vec3 sun=vec3(-.529,.18,-.83);
 float hash(vec2 p){
   vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);
   return fract((p3.x+p3.y)*p3.z);
 }
 float noise(vec2 p){
   vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 vec3 air(vec3 v){
   float d=clamp(dot(v,sun),0.,1.);
   return mix(vec3(.57,.58,.64),vec3(1.,.64,.36),d*d*d*.86)+.045*pow(d,12.);
 }`;
 const sky=program(`out vec2 uv;
 void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(uv,1.,1.);}`,common+`
 in vec2 uv; out vec4 out0;
 void main(){
  vec3 d=normalize(forward+(uv.x*aspect*right+uv.y*up)/focal);
  float h=max(.0,d.y),l=max(0.,dot(d,sun));
  vec3 col=mix(air(d)+vec3(.13,.12,.13),vec3(.085,.16,.27),smoothstep(.015,.73,h));
  vec2 p=d.xz/max(.09,h+.02)*.8+vec2(.005*tick,0.);
  float mist=noise(p)*.48+noise(2.8*p)*.31+noise(6.*p)*.16+noise(19.*p)*.05;
  col=mix(col, mix(vec3(.34,.33,.42),vec3(.91,.66,.54),pow(l,4.)),smoothstep(.4,.72,mist)*.54);
  col+=vec3(1.,.56,.2)*(.29*pow(l,20.)+.55*pow(l,300.)+1.4*smoothstep(.99928,.99948,l));
  vec2 star=vec2(atan(d.z,d.x),d.y)*405.;
  col+=.52*step(.997,hash(floor(star)))*(1.-smoothstep(0.,.47,length(fract(star)-.5)))*smoothstep(.33,.8,h);
  out0=vec4(col,1.);
 }`);
 const solid=program(common+`
 layout(location=0) in vec3 pos;layout(location=1) in vec3 norm;layout(location=2) in vec3 tint;layout(location=3) in float material;
 out vec3 wp,normal,color; flat out int kind;
 void main(){
  vec3 p=pos;kind=int(material+.5);
  if(kind==6) p.z+=.085*sin(tick*2.4+p.x*2.1+p.y*1.4)+.039*sin(tick*3.2+p.y*2.);
  if(kind==8) p.x+=.09*sin(tick*2.+p.z*2.);
  wp=p;normal=norm;color=tint;
  vec3 q=p-eye;
  float z=dot(q,forward);gl_Position=vec4(dot(q,right)*focal/aspect,dot(q,up)*focal,1.0008*z-.18,z);
 }`,common+`
 in vec3 wp,normal,color;
 flat in int kind;
 uniform vec3 light[6],shadow[3];
 out vec4 out0;
 float stone(vec2 p){
  p.x+=.5*mod(floor(p.y),2.)+.03*noise(p);
  vec2 f=fract(p);
  vec2 edge=min(f,1.-f);
  float width=max(.022,fwidth(p.y)*.43);
  float seam=smoothstep(.012,.012+width,min(edge.x*1.6,edge.y));
  return (.79+.28*hash(floor(p)))*(.64+.36*seam)+.08*smoothstep(.89,1.,f.y);
 }
 void main(){
  vec3 delta=wp-eye; float dist=length(delta); vec3 v=normalize(delta);
  vec3 n=normal;vec3 base=color;
  if(kind==9){out0=vec4(color,1.);return;}
  float spec=0.;
  if(kind==1||kind==2||kind==5){
   vec2 uv=abs(n.y)>.7?wp.xz:vec2(abs(n.x)>.55?wp.z:wp.x,wp.y);
   float k=stone(uv*(kind==2?vec2(1.69,2.83):kind==5?vec2(2.,5.):vec2(.95,2.1)));
   base*=mix(k,1.,smoothstep(22.,75.,dist));
   base*=.89+.19*noise(uv*8.)+.045*hash(floor(uv*70.));
   if(kind==2){
    float pool=smoothstep(.49,.73,noise(uv*.57+noise(uv*1.6)*.16));
    base*=1.-.24*pool;spec=pool*.55+.1;
    for(int i=0;i<3;i++){vec2 off=wp.xz-shadow[i].xz; base*=1.-.59*exp(-2.8*dot(off,off));}
   }
  }
  if(kind==3){
   vec2 q=wp.xz*vec2(.5,3.)+vec2(tick*.25,tick*.5);
   float ripple=noise(q)+.4*noise(q*4.);
   n=normalize(vec3((ripple-.63)*.18,1.,(ripple-.64)*.33));spec=.89;
   base+=vec3(.64,.43,.27)*smoothstep(.83,1.2,ripple)*pow(max(0.,dot(reflect(v,n),sun)),12.);
  }
  if(kind==4)spec=.9;
  float sunlight=max(0.,dot(n,sun));
  float ao=kind==1?.73+.27*smoothstep(-.1,3.,wp.y):1.;
  vec3 col=base*ao*(vec3(.56,.64,.79)*(.60+.38*max(n.y,0.))+vec3(1.,.62,.36)*sunlight*.94);
  col+=vec3(.95,.69,.36)*pow(max(dot(sun,reflect(v,n)),0.),26.)*spec;
  if(kind==4)col+=vec3(.44,.55,.6)*pow(1.-clamp(abs(dot(n,v)),0.,1.),3.);
  if(kind==6||kind==8)col+=base*.22;
  for(int i=0;i<6;i++){
   vec3 diff=light[i]-wp;
   float d2=dot(diff,diff);
   if(d2<84.){
    vec3 l=normalize(diff);
    float power=(1.+.048*sin(tick*9.+float(i))+.03*sin(tick*14.+float(i*3)))*max(0.,1.-d2/84.);
    float lit=.32+.68*max(0.,dot(n,l));
    col+=vec3(1.,.44,.13)*power*(base*lit*7./(1.+d2*.55)+.05/(1.+d2*.2)+spec*pow(max(dot(l,reflect(v,n)),0.),18.)*max(0.,1.-d2/55.));
   }
  }
  if(kind==7)col=base*vec3(1.46,1.18,.92);
  float fog=1.-exp(-max(0.,dist-6.)*.0125*clamp(1.-wp.y*.009,.67,1.35));
  col=mix(col,air(v),fog);
  out0=vec4(col,1.);
 }`);
 const veil=program(`out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(uv,0.,1.);}`,common+`
 in vec2 uv;out vec4 out0;
 void main(){
  float t=smoothstep(.42,1.53,length(uv*vec2(.92,.86)));
  out0=vec4(.008,.021,.043,.37*t+hash(gl_FragCoord.xy)*.027);
 }`);
 const tau=Math.PI*2, sin=Math.sin,cos=Math.cos;
 let seed=274719;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const colors=new Map();
 function rgb(c){
  if(typeof c!=='string')return c;
  if(colors.has(c))return colors.get(c);
  const n=parseInt(c,16),v=[(n>>16)/255,(n>>8&255)/255,(n&255)/255];colors.set(c,v);return v;
 }
 const mul=(c,k)=>rgb(c).map(v=>v*k);
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const unit=a=>{const n=Math.hypot(...a)||1;return a.map(k=>k/n)};
 let data=new Float32Array(1000000),cursor=0;
 function vertex(p,n,c,k){
  if(cursor+10>data.length){const big=new Float32Array(data.length*2);big.set(data);data=big}
  data[cursor++]=p[0];data[cursor++]=p[1];data[cursor++]=p[2];data[cursor++]=n[0];data[cursor++]=n[1];data[cursor++]=n[2];data[cursor++]=c[0];data[cursor++]=c[1];data[cursor++]=c[2];data[cursor++]=k;
 }
 function tri(a,b,c,t,k=0,n=null){
  n=n||unit(cross(sub(b,a),sub(c,a)));t=rgb(t);
  vertex(a,n,t,k);vertex(b,n,t,k);vertex(c,n,t,k);
 }
 function quad(a,b,c,d,t,k=0,n=null){tri(a,b,c,t,k,n);tri(a,c,d,t,k,n)}
 function box(x,y,z,w,h,d,t,k=0,r=0){
  const c=cos(r),s=sin(r),v=(a,b,f)=>[x+(c*a*w+s*f*d)*.5,y+b*h*.5,z+(-s*a*w+c*f*d)*.5];
  const a=v(-1,-1,1),b=v(1,-1,1),e=v(1,1,1),f=v(-1,1,1),m=v(-1,-1,-1),q=v(1,-1,-1),j=v(1,1,-1),l=v(-1,1,-1);
  quad(a,b,e,f,t,k);quad(q,m,l,j,t,k);quad(b,q,j,e,t,k);quad(m,a,f,l,t,k);quad(f,e,j,l,t,k);quad(m,q,b,a,t,k);
 }
 function cone(x,y,z,r,b,h,t,k=0,N=10,turn=0){
  const at=(p,j)=>[x+sin(p)*(j?b:r),y+(j?h:0),z+cos(p)*(j?b:r)];
  for(let i=0;i<N;i++){
   const a=i*tau/N+turn,q=(i+1)*tau/N+turn,v=at(a,0),w=at(q,0),u=at(q,1),f=at(a,1);
   tri(v,w,f,t,k);if(b>.001){tri(f,w,u,t,k);tri([x,y+h,z],f,u,t,k)}
  }
 }
 function beam(a,b,r,t,k=0,N=6){
  const n=unit(sub(b,a)),f=unit(cross(n,Math.abs(n[1])>.93?[1,0,0]:[0,1,0])),s=cross(n,f);
  const at=(p,i)=>{const c=cos(i*tau/N)*r,q=sin(i*tau/N)*r;return [p[0]+c*f[0]+q*s[0],p[1]+c*f[1]+q*s[1],p[2]+c*f[2]+q*s[2]]};
  for(let i=0;i<N;i++)quad(at(a,i),at(a,i+1),at(b,i+1),at(b,i),t,k);
 }
 const stone='887b71',slate='39485b',trim='bc9d76',black='292735',wood='593528',brass='d49c51',hot='ffd37c',iron='464458',moss='314b48';
 const dye=['aa3925','147761','434cb4'],pale='ffe2ac';
 const lamps=[[-4.7,2.5,3.55],[4.05,2.55,3.2],[-2.8,2.32,-3.5],[2.8,2.32,-3.5],[-2.9,2.2,21.6],[2.9,2.2,21.6]];
 function crenels(x,y,z,n){
  box(x,y-.31,z,n*1.3,.39,1.05,trim,1);
  for(let i=0;i<n;i++)box(x+(i-(n-1)/2)*1.3,y+.27,z,.74,.98,.94,stone,1);
 }
 function tower(x,y,z,r,h,top=true){
  cone(x,y,z,r*1.15,r,h,stone,1,12);
  for(const v of [.17,.63,.91,.97])cone(x,y+v*h,z,r*(1.21-.11*v),r*(1.18-.11*v),.24,trim,1,12);
  cone(x,y+h-.5,z,r*1.04,r*1.2,.52,stone,1,12);
  for(let n=0;n<12;n++){
   const a=n*tau/12;
   box(x+r*1.11*sin(a),y+h+.32,z+r*1.11*cos(a),r*.31,.81,r*.26,stone,1,a);
   if(n%2)box(x+r*1.045*sin(a),y+h*.78,z+r*1.045*cos(a),.14,.96,.17,n%3?hot:black,n%3?7:0,a);
  }
  if(top){
   cone(x,y+h+.34,z,r*.99,.14,r*1.95,slate,5,12);
   cone(x,y+h+.34+r*1.93,z,.18,0,1.15,brass,4,8);
  }
 }
 function arch(y,z,w,d){
  box(0,y+w+1.0,z,w*2+1.6,2.09,d,stone,1);
  for(let i=0;i<20;i++){
   const p=i*Math.PI/20,q=(i+1)*Math.PI/20,rad=(a,m,front)=>[cos(a)*(w+m),y+sin(a)*(w+m),z+front*d*.5];
   const a=rad(p,0,1),b=rad(q,0,1),c=rad(q,0,-1),f=rad(p,0,-1);
   quad(a,b,c,f,mul(stone,.57),1);
   for(const side of [-1,1]){
    const v=rad(p,0,side),u=rad(q,0,side),t=rad(q,.48,side),r=rad(p,.48,side);
    quad(v,r,t,u,i%2?trim:'a58a6b',1,[0,0,side]);
    quad(r,[r[0],y+w+.54,r[2]],[t[0],y+w+.54,t[2]],t,stone,1,[0,0,side]);
   }
  }
 }
 function pine(x,y,z,s){
  cone(x,y,z,s*.07,s*.04,s*.5,wood,0,4);
  for(let i=0;i<3;i++) cone(x,y+s*(.14+i*.18),z,s*(.25-i*.044),0,s*.52,mul(moss,.64+.27*rand()),0,6);
 }
 function house(x,y,z,w,h,d,angle=0){
  const at=(u,v,q)=>[x+cos(angle)*u+sin(angle)*q,y+v,z-sin(angle)*u+cos(angle)*q];
  const piece=(u,v,q,a,b,c,t,k)=>box(...at(u,v,q),a,b,c,t,k,angle);
  piece(0,h/2,0,w,h,d,mul('b3997c',.72+rand()*.3),1);
  const roof=rand()<.47?'673a35':slate,l=h+.43*w;
  for(let side of [-1,1]){
   const p=at(side*(w*.5+.26),h,-d*.5-.35),m=at(side*(w*.5+.26),h,d*.5+.35);
   quad(p,m,at(0,l,d*.5+.35),at(0,l,-d*.5-.35),roof,5,[side*.6,.8,0]);
   tri(at(-w*.5,h,d*.5*side),at(w*.5,h,d*.5*side),at(0,l,d*.5*side),wood);
   piece(side*w*.5,h*.48,d*.5,.14,h,.21,wood,0);
   piece(0,h-.07,d*.5*side,w+.2,.21,.22,wood,0);
  }
  piece(w*.24,l-.4,0,.54,2,.58,stone,1);
  for(let a=-1;a<=1;a++)for(let b=0;b<Math.floor(h/2.6);b++){
   const v=h-1.32-2.7*b,u=w*.31*a;
   piece(u,v,d*.5+.05,.69,1.25,.14,wood,0);
   if(rand()<.68){piece(u,v,d*.5+.14,.46,.88,.05,hot,7);piece(u,v,d*.5+.2,.064,.94,.08,wood,0)}
  }
 }
 function cloth(x,y,z,w,h,faction){
  // Segmented cloth and trim deform together in the vertex shader.
  const pt=(u,v,off=0)=>[x+w*u,y-h*v,z+off+.10*cos(u*8)];
  for(let i=-4;i<4;i++){
   const a=i/8,b=(i+1)/8,lo=1-.34*Math.abs(a),hi=1-.34*Math.abs(b);
   quad(pt(a,0),pt(a,lo),pt(b,hi),pt(b,0),dye[faction],6);
   quad(pt(a,lo-.03,.009),pt(a,lo,.009),pt(b,hi,.009),pt(b,hi-.03,.009),brass,6);
  }
  for(let a of [-1,1]){
   const line=(u,v,q,p)=>beam(pt(u*a,v,.035),pt(q*a,p,.035),w*.021,pale,6,4);
   if(faction===0){line(0,.66,.09,.48);line(.09,.48,.28,.37);line(.19,.425,.225,.245);line(.09,.48,.08,.3)}
   else if(faction===1){line(0,.59,.2,.34);line(.2,.34,.31,.29);line(.04,.55,0,.27)}
   else{line(.29,.62,0,.29);line(.13,.61,0,.46)}
  }
 }
 function lamp(x,y,z){
  cone(x,0,z,.31,.23,.35,stone,1);cone(x,.25,z,.13,.105,y-.5,wood,0,8);
  cone(x,y-.6,z,.13,.31,.42,iron,4,8);cone(x,y-.21,z,.35,.35,.085,brass,4,8);
 }
 // Horizon, river, mountain ramparts and pine slopes.
 box(0,-5.25,-9,390,.2,310,'366177',3);
 for(let i=0;i<80;i++){
  const a=tau*i/80,r=76+rand()*68,h=16+rand()*39,R=12+rand()*30;
  const x=sin(a)*r,z=cos(a)*r;
  cone(x,-11,z,R,0,h,'526070',0,7);
  cone(x,h*.73-11,z,R*.271,0,h*.27,'b7bec2',0,7);
 }
 for(let i=0;i<65;i++){
  const a=tau*i/65,r=51+rand()*18;
  cone(sin(a)*r,-11,cos(a)*r,13+rand()*14,0,13+rand()*14,'354c50',0,8);
 }
 for(let i=0;i<155;i++){
  let a=tau*rand(),r=45+rand()*16;pine(r*sin(a),rand()*4-1,r*cos(a),4+rand()*6);
 }
 for(let i=0;i<19;i++){
  const x=(i-9)*5.4,z=-39-rand()*5;house(x,-4,z,5+rand(),9+rand()*6,6);
 }
 tower(-11,-4,-47,4,23);tower(5,-4,-49,4,26);tower(12,-4,-47,3,19);
 box(0,-2,-46,97,5,28,stone,1);
 // Stonework, court and bridge.
 box(0,-.6,13.4,32,1.18,27,'796e63',2);
 box(0,-.72,-15,8.6,1.42,32,'776e66',2);
 for(let k=0;k<32;k++)box(0,-.012,k-4,4.8,.026,.986,k%4?'897d72':'9b8976',2);
 for(let side of [-1,1]){
  const sx=side;
  box(sx*2.51,.004,13,.12,.035,26,trim,2);
  box(sx*9.1,4.28,0,13.2,8.58,3.25,stone,1);
  crenels(sx*9,8.74,0,10);
  tower(sx*6.5,-1,0,2.63,13.9);
  box(sx*3.35,3.1,0,1.68,6.2,4.44,stone,1);
  for(let i=0;i<9;i++)box(sx*2.8,i*.578+.27,0,.58,.541,4.52,trim,1);
  box(sx*4.02,-.03,-16,.54,1.86,30,stone,1);
  box(sx*4.02,.93,-16,.60,.15,30,trim,1);
  for(let i=0;i<8;i++){
   const z=-3.0-i*4;
   box(sx*4.02,.61,z,.67,1.56,.71,stone,1);
   box(sx*4.02,1.38,z,.8,.2,.81,trim,1);
   if(i%2===0){cone(sx*4.02,1.48,z,.16,.16,.57,hot,7,6);cone(sx*4.02,2.03,z,.3,0,.46,iron,4,6)}
  }
  for(let i=0;i<4;i++)house(sx*(15+rand()*.75),-.33,5.3+i*6,5.86,6.5+rand()*5,7,-sx*Math.PI/2);
  for(let i=0;i<12;i++){
   const z=3+rand()*20;
   box(sx*(11.3+rand()*.45),.44,z,.78,.87,.82,wood,0,rand());
   cone(sx*10.94,0,z,.38,.36,1.12,'674431',0,8);
   cone(sx*10.94,.82,z,.401,.401,.07,iron,4,8);
  }
  tower(side*11.6,0,24,2.7,12);
  house(side*7,0,27.8,7.8,9,5,Math.PI);
  for(let i=0;i<8;i++)pine(side*(12+rand()*1.9),0,rand()*23+1,3+rand()*6);
 }
 arch(4.3,0,2.5,4.48);
 crenels(0,8.94,0,6);
 for(let i=-2;i<3;i++)box(i*1.18,7.95,2.26,.24,.74,.08,hot,7);
 for(let side of [-1,1]){
  box(side*6.5,10.31,3.38,3.5,.14,.12,brass,4);
  box(side*6,7.8,-3.1,2.8,.12,.12,brass,4);
 }
 // A vaulted hall frames the standard socket.
 house(0,0,30,10.6,12.1,9.6,Math.PI);
 box(0,3.7,25,5,7.4,.4,wood);
 for(let side of [-1,1]){
  cone(side*2.79,0,24.63,.54,.48,8,stone,1,8);
  for(let i=0;i<4;i++)box(side*1.12,.84+1.52*i,24.74,2.1,.16,.12,brass,4);
 }
 for(let i=0;i<3;i++)cone(0,.084*i,21.8,2.25-i*.3,2.25-i*.3,.085,i===1?brass:stone,1,12);
 cone(0,.26,21.8,.34,.23,.58,brass,4,8);cone(0,.8,21.8,.16,.16,.14,black);
 // Brass alarm and moving capstan.
 for(let x of [-5.51,-3.89])box(x,1.37,3.55,.165,2.76,.18,wood);
 box(-4.7,2.78,3.55,2.14,.24,.27,wood);
 cone(-4.7,1.62,3.55,.58,.42,.22,brass,4,14);cone(-4.7,1.84,3.55,.42,.25,.69,brass,4,14);
 cone(-4.7,1.36,3.55,.093,.089,1.38,black);beam([-4.7,1.46,3.55],[-4.76,.43,3.88],.025,'bea06c');
 cone(4.05,0,3.2,.64,.61,.24,iron,4,10);cone(4.05,.24,3.2,.40,.4,1.05,wood,0,10);
 for(let i=0;i<7;i++)cone(4.05,.36+i*.11,3.2,.43,.435,.066,'c69d65',0,10);
 cone(4.05,1.24,3.2,.6,.6,.16,brass,4,12);
 for(const l of lamps.slice(2))lamp(...l);
 for(let i=0;i<2;i++)lamp(lamps[i][0]+(i?1.35:-1.33),2.5,3.03);
 const staticCount=cursor/10;
 function createVAO(){
  const vao=gl.createVertexArray(),vbo=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
  for(let a=0;a<4;a++){gl.vertexAttribPointer(a,a===3?1:3,gl.FLOAT,false,40,a*12);gl.enableVertexAttribArray(a)}
  return {vao,vbo};
 }
 const fixed=createVAO();gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,cursor),gl.STATIC_DRAW);
 const active=createVAO();data=new Float32Array(340000);cursor=0;
 function knight(x,z,face,h,stride,pose,stun,carry,hit,t){
  const s=sin(face),c=cos(face),hop=stun?-.38:Math.abs(stride)*.068;
  const P=(a,y,b=0)=>[x+c*a+s*b,y+hop,z-s*a+c*b];
  const steel='72788b',golden='c9944f',hide='38252a',color=dye[h];
  const plate=(a,y,b,w,v,d,tint,m=4)=>box(...P(a,y,b),w,v,d,tint,m,face);
  for(let side of [-1,1]){
   const f=side*stride;
   const ankle=P(side*.148,.135+.16*Math.max(0,side*pose)-hop,.33*f),knee=P(side*.134,.515,.1+.18*f);
   beam(P(side*.133,.88,0),knee,.118,black);beam(knee,ankle,.093,steel,4);
   box(ankle[0]+s*.044,ankle[1]-.027,ankle[2]+c*.044,.19,.196,.32,hide,0,face);
  }
  cone(x,.7+hop,z,.36,.244,.41,color,0,9,face);
  cone(x,1.02+hop,z,.232,.314,.44,steel,4,10,face);
  cone(x,.99+hop,z,.279,.29,.097,hide,0,10,face);
  plate(0,1.04,.271,.138,.095,.04,golden);
  cone(x,1.44+hop,z,.29,.19,.107,'49434a',4,10,face);
  // Fluted helmet, visor and short crest.
  cone(x,1.56+hop,z,.194,.21,.27,steel,4,12,face);
  cone(x,1.83+hop,z,.21,.113,.112,'9591a0',4,12,face);
  cone(x,1.94+hop,z,.113,.064,.044,brass,4,10,face);
  plate(0,1.763,.19,.306,.063,.062,'171625',0);
  plate(0,1.69,.226,.04,.19,.032,golden);
  cone(x,1.797+hop,z,.22,.223,.035,golden,4,12,face);
  beam(P(0,1.945,0),P(0,2.114,-.083),.054,color);
  beam(P(0,2.114,-.083),P(0,1.993,-.323),.041,color);
  for(let side of [-1,1]){
   const shoulder=P(side*.31,1.403,0),elbow=P(side*.413,1.108,-.09-side*stride*.155);
   const hand=P(side*.396,side>0&&carry?1.29:1.02+.07*side*stride,.25+(side<0?hit:-stride*.13));
   beam(shoulder,elbow,.105,hide);beam(elbow,hand,.089,steel,4);
   cone(shoulder[0],shoulder[1]-.09,shoulder[2],.205,.13,.192,steel,4,8,face);
   cone(shoulder[0],shoulder[1]-.106,shoulder[2],.204,.21,.05,golden,4,8,face);
   if(side<0){
    const F=(a,y)=>P(-.41+a,1.119+y,.35+hit);
    for(let u of [1,.84]){
     const A=(a,y)=>P(-.41+a*u,1.11+y*u,.36+hit-.014*u);
     const col=u===1?golden:color;
     quad(A(-.256,.26),A(.256,.26),A(.25,-.13),A(-.25,-.13),col);
     tri(A(-.25,-.13),A(.25,-.13),A(0,-.414),col);
    }
    beam(F(0,.18),F(0,-.205),.038,pale);
   }else if(!carry){
    beam(hand,P(.41,1.44,.78),.04,'bdc4c5',4,4);
    beam(P(.28,1.09,.32),P(.53,1.09,.32),.03,golden,4);
   }
  }
  // A segmented travelling cloak with a wind-driven hem and brass edging.
  const cape=(u,v,d=0)=>P(u*(.61+.27*v),1.487-v*1.066+v*v*.08*cos(18*u),
    -.244-.12*v-.134*Math.abs(stride)*v+.05*v*sin(t*4.6+u*4)-.04*cos(u*19)-d);
  for(let j=0;j<8;j++){
   let a=j/8-.5,b=a+.125;
   const shade=mul(color,.74+.26*(j%2));
   quad(cape(a,0),cape(b,0),cape(b,.97),cape(a,.97),shade,0,[-s,.33,-c]);
   quad(cape(a,.97),cape(b,.97),cape(b,1),cape(a,1),golden,4);
  }
  for(let side of [-1,1]) {
   const A=(u,v)=>cape(side*u,v,.082);
   beam(A(0,.623),A(.228,.294),.018,pale);
   if(h===0)beam(A(.137,.432),A(.145,.237),.018,pale);
   if(h===2)beam(A(0,.442),A(.135,.275),.019,pale);
  }
  if(carry)standard(...P(.413,.15,.19),h,1.02,t);
 }
 function standard(x,y,z,f,w,t){
  cone(x,y,z,.036,.035,3.12*w,'b4874e',4,6);
  cone(x,y+3.06*w,z,.092,0,.29,brass,4,6);
  for(let i=0;i<8;i++){
   const Q=(u,v)=>[x+u*1.26*w,y+(2.946-v*.82)*w+.042*sin(u*5-t*4),z+u*.17*sin(t*4-u*4.1)];
   quad(Q(i/8,0),Q((i+1)/8,0),Q((i+1)/8,1),Q(i/8,1),dye[f],6);
   quad(Q(i/8,.405),Q((i+1)/8,.405),Q((i+1)/8,.488),Q(i/8,.488),pale,7);
  }
 }
 const unis=new Map();
 for(let prog of [solid,sky,veil]){
  const u={};for(let key of ['eye','forward','right','up','tick','focal','aspect','light','shadow'])u[key]=gl.getUniformLocation(prog,key);
  unis.set(prog,u);
 }
 const display=[null,null,null];
 const fire=lamps.map(a=>a.slice());fire[0]=[-6.03,2.5,3.03];fire[1]=[5.4,2.5,3.03];
 const glow=new Float32Array(fire.flat()),dark=new Float32Array(9);
 function draw(s,h,cam,t,dt,idle=false){
  const W=canvas.clientWidth,H=canvas.clientHeight,aspect=W/H;
  const resolution=Math.min(devicePixelRatio||1,1.9,Math.sqrt(1740000/(W*H)));
  if(canvas.width!==Math.floor(W*resolution)||canvas.height!==Math.floor(H*resolution)){
   canvas.width=Math.floor(W*resolution);canvas.height=Math.floor(H*resolution);
  }
  gl.viewport(0,0,canvas.width,canvas.height);
  const step=1-Math.exp(-dt*22);
  for(let i=0;i<3;i++){
   const x=s[X0+i]*.01,z=s[Z0+i]*.01;
   if(!display[i]||Math.hypot(display[i].x-x,display[i].z-z)>7)display[i]={x,z,f:i===s[Invader]?0:Math.PI,a:0,p:0};
   const d=display[i],dx=x-d.x,dz=z-d.z;
   d.x+=dx*step;d.z+=dz*step;
   if(Math.abs(dx)+Math.abs(dz)>.016){
    const delta=Math.atan2(dx,dz)-d.f;d.f+=Math.atan2(sin(delta),cos(delta))*Math.min(1,dt*18);
    d.a+=Math.hypot(dx,dz)*step*3.29;d.p=Math.min(1,d.p+dt*12);
   }else d.p=Math.max(0,d.p-dt*9);
   dark.set([d.x,0,d.z],i*3);
  }
  const me=display[h],yaw=idle?-.13+.068*sin(t*.15):cam.yaw;
  const pitch=idle?.045:cam.pitch,dir=[sin(yaw),0,-cos(yaw)],focal=aspect<.83?1.12:1.54;
  const forward=[dir[0]*cos(pitch),-sin(pitch),dir[2]*cos(pitch)],right=[cos(yaw),0,sin(yaw)],up=cross(right,forward);
  const arm=aspect<.83?4.6:4.18;
  let cx=me.x-dir[0]*arm,cz=me.z-dir[2]*arm;
  if(me.z>2.22 && cz<2.3)cz=2.3;
  if(me.z< -2.22 && cz> -2.3)cz=-2.3;
  cx=Math.max(-11,Math.min(11,cx));cz=Math.min(24.38,cz);
  if(Math.abs(cz)<2.3)cx=Math.max(-2.1,Math.min(2.1,cx));
  const inside=Math.hypot(me.x-cx,me.z-cz)<1.45;
  const eye=idle?[1.8+sin(t*.15)*1.1,3.0,17.3+cos(t*.15)]:inside?[me.x,1.78,me.z]:[cx,2.59+Math.max(0,pitch-.18)*3.7,cz];
  function use(p){
   gl.useProgram(p);const u=unis.get(p);
   gl.uniform3fv(u.eye,eye);gl.uniform3fv(u.forward,forward);gl.uniform3fv(u.right,right);gl.uniform3fv(u.up,up);
   gl.uniform1f(u.focal,focal);gl.uniform1f(u.aspect,aspect);gl.uniform1f(u.tick,t);
  }
  gl.disable(gl.BLEND);gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);use(sky);
  gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.DEPTH_TEST);use(solid);
  const us=unis.get(solid);
  gl.uniform3fv(us.light,glow);gl.uniform3fv(us.shadow,dark);
  gl.bindVertexArray(fixed.vao);gl.drawArrays(gl.TRIANGLES,0,staticCount);
  cursor=0;
  const ruler=s[Stage]===2?s[Winner]:s[Ruler];
  for(const side of [-1,1]){
   cloth(side*6.5,10.26,3.42,2.63,5.26,ruler);
   cloth(side*6,7.72,-3.16,2.15,4.37,ruler);
  }
  const open=s[Oath]?Math.max(0,Math.min(1,(s[Clock]-s[Breach]+33)/33)):0;
  const lift=open*open*(3-2*open)*4.9;
  for(let i=-6;i<=6;i++){
   box(i*.378,2.72+lift,0,.108,5.14,.14,iron,4);
   cone(i*.378,.02+lift,0,0,.122,.35,brass,4,4);
  }
  for(let j=0;j<6;j++)box(0,.47+.88*j+lift,.05,5.02,.113,.17,iron,4);
  for(let j=0;j<2;j++)box(4.05,1.365,3.2,2.21,.091,.095,wood,0,lift+j*1.571+s[Charge]*.056);
  for(let i=0;i<3;i++){
   if(i===h&&inside&&!idle)continue;
   const d=display[i];
   knight(d.x,d.z,d.f,i,sin(d.a)*d.p,cos(d.a)*d.p,s[Stun0+i]>0,s[Carrier]===i,s[Carrier]===i?(s[Parry]?.42:0):s[Rest0+i]>58?.34:0,t);
  }
  if(s[Stage]===0)standard(0,0,7.9,s[Warden],1,t);
  if(s[Stage]===2)standard(0,.79,21.8,s[Winner],1.35,t);
  for(let i=0;i<fire.length;i++){
   const [x,y,z]=fire[i];
   cone(x,y-.16,z,.19,.038,.45+.17*sin(12*t+i),hot,7,6);
   for(let j=0;j<12;j++){
    const a=(t*.39+j*.618+i*.56)%1,p=x+sin(j*80+a*4)*a*.47,q=y+a*2.38,r=z+cos(j*46+a*3)*a*.32;
    tri([p-.017,q,r],[p+.017,q+.01,r],[p+.019,q+.064,r+.02],'ffad50',7);
   }
  }
  // A flock circling over the upper ward.
  for(let i=0;i<13;i++){
   const a=t*.15+i*2.54,x=22*cos(a)+3,y=16+sin(a*2)*4+i*.31,z=-26+15*sin(a);
   for(let u of [-1,1])tri([x,y,z],[x-.25,y,z+.15],[x+.61*u,y+.21*sin(t*6+i),z+.3*u],black,0);
  }
  gl.bindVertexArray(active.vao);gl.bindBuffer(gl.ARRAY_BUFFER,active.vbo);
  gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,cursor),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,cursor/10);
  gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.bindVertexArray(null);use(veil);gl.drawArrays(gl.TRIANGLES,0,3);
  return function project(x,y,z){
   const v=[x-eye[0],y-eye[1],z-eye[2]],dot=a=>a[0]*v[0]+a[1]*v[1]+a[2]*v[2];
   const d=dot(forward);
   return [W*.5+dot(right)*focal*H*.5/d,H*.5-dot(up)*focal*H*.5/d,d];
  };
 }
 return {draw,moving:h=>display[h]?.p>.4};
}
