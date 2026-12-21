// Nightwatch. A self-contained real-time courtyard. +Y is up, +Z leads to the hall.
function createCourt(canvas){
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
 if(!gl)throw Error('This courtyard needs WebGL 2. Try opening the file in a browser with hardware acceleration.');
 const {sky,solid,depthOnly,unis,reflection,main}=wetCourt(gl,document.getElementById('materials'));
 const tau=Math.PI*2,sin=Math.sin,cos=Math.cos;
 const geo=forgeCourt();
 const {lamps,work,standard,rand,tri,vertex,knight,cross}=geo;
 const staticCount=geo.count();
 function createVAO(){
  const vao=gl.createVertexArray(),vbo=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
  for(let a=0;a<5;a++){gl.vertexAttribPointer(a,a===4?2:a===3?1:3,gl.FLOAT,false,48,a===4?40:a*12);gl.enableVertexAttribArray(a)}
  return {vao,vbo};
 }
 const fixed=createVAO();gl.bufferData(gl.ARRAY_BUFFER,geo.block(),gl.STATIC_DRAW);
 const active=createVAO();geo.reset();
 const display=[null,null,null];
 const drops=Array.from({length:1190},()=>[rand(),rand(),rand(),rand()]);
 function weatherFX(eye,right,forward,t){
  const norm=[0,1,0];
  function sheet(x,y,z,w,h,k,intensity){
   const pt=(a,b)=>[x+(a-.5)*w*right[0],y+h*b,z+(a-.5)*w*right[2]];
   const col=[intensity,0,0];
   const A=(a,b)=>vertex(pt(a,b),norm,col,k,a,b);
   A(0,0);A(1,0);A(1,1);A(1,1);A(0,1);A(0,0);
  }
  for(let i=0;i<fire.length;i++){
   const [x,y,z]=fire[i];
   sheet(x,y+.08,z,1.48,2.54,17,.67);
   sheet(x,y-.29,z,1.103,1.17+.16*sin(t*11+i),15,i*2.18);
   sheet(x-.114,y-.23,z,.63,.66+.12*sin(t*19),15,1.8+i);
   for(let j=0;j<11;j++){
    const a=(t*.46+j*.618+i*.56)%1,p=x+sin(j*80+a*4)*a*.43,q=y+a*2.12,r=z+cos(j*46+a*3)*a*.33;
    tri([p-.008,q,r],[p+.008,q,r],[p+.018,q+.032,r+.01],'ff9c29',7);
   }
  }
  for(const [a,b,c,d] of drops){
   const x=eye[0]+((a+.039*t)%1-.5)*24,y=(1-(b+t*(.89+d*.29))%1)*11-.5;
   const z=eye[2]+(c-.5)*24;
   if((x-eye[0])*forward[0]+(z-eye[2])*forward[2]<.75||Math.abs(z)<2.35)continue;
   const q=.089+d*.102;
   tri([x,y,z],[x+right[0]*.009,y,z+right[2]*.009],[x-q*.093,y+q,z],[.092+.155*d,0,0],16,norm);
  }
 }

 const fire=lamps;
 const glow=new Float32Array(fire.flat()),dark=new Float32Array(9);
 function draw(s,h,cam,t,dt,idle=false){
  const W=canvas.clientWidth,H=canvas.clientHeight,aspect=W/H;
  const resolution=Math.min(devicePixelRatio||1,1.65,Math.sqrt(1520000/(W*H)))*(cam.scale||1);
  if(canvas.width!==Math.floor(W*resolution)||canvas.height!==Math.floor(H*resolution)){
   canvas.width=Math.floor(W*resolution);canvas.height=Math.floor(H*resolution);
  }
  gl.viewport(0,0,canvas.width,canvas.height);
  const step=1-Math.exp(-dt*22);
  const lever=winchPose(s);
  const operator=s[Warden];
  const focus=lever.active&&h===operator&&!idle?winchEase((lever.time-.10)/.40):0;
  const sweep=(a,b,w)=>a+Math.atan2(sin(b-a),cos(b-a))*w;
  for(let i=0;i<3;i++){
   const x=s[X0+i]*.01,z=s[Z0+i]*.01;
   if(!display[i]||Math.hypot(display[i].x-x,display[i].z-z)>7)display[i]={x,z,f:i===s[Invader]?0:Math.PI,a:0,p:0,guard:0};
   const d=display[i],dx=x-d.x,dz=z-d.z;
   d.x+=dx*step;d.z+=dz*step;
   if(Math.abs(dx)+Math.abs(dz)>.016){
    const delta=Math.atan2(dx,dz)-d.f;d.f+=Math.atan2(sin(delta),cos(delta))*Math.min(1,dt*18);
    d.a+=Math.hypot(dx,dz)*step*2.46;d.p=Math.min(1,d.p+dt*12);
   }else d.p=Math.max(0,d.p-dt*9);
   const guard=s[Carrier]===i?(s[Parry]?.42:0):s[Rest0+i]>58?.34:0;
   d.turn=null;
   if(i===operator&&lever.active){
    const align=winchEase((lever.time-.15)/.4);
    d.f=sweep(d.f,lever.angle-Math.PI/2,align);
    d.x+=(x-d.x)*align;d.z+=(z-d.z)*align;
    if(lever.time>=.25){
     d.turn=lever;d.p=0;
     // Keep web palms on the exact bar centre between centimetre samples.
     if(lever.grip===1){
      d.x=4.05+1.10*sin(lever.angle)+.50*cos(lever.angle);
      d.z=3.20+1.10*cos(lever.angle)-.50*sin(lever.angle);
     }
    }
   }else if(i===operator&&s[Oath]===2&&s[Clock]===0){
    d.turn=turnPose(1.2);d.p=0;d.f=-.65-Math.PI/2;
    d.x=x;d.z=z;
   }
   d.guard+=(guard-d.guard)*(1-Math.exp(-dt*(guard?30:13)));
   dark.set([d.x,0,d.z],i*3);
  }
  // Bring the handle into the frame without changing input direction. Ease
  // back to free look on release, including when the captain cancels the sale.
  const me=display[h];
  if(me.shot===undefined||idle)me.shot=0;
  me.shot=focus>me.shot?focus:Math.max(focus,me.shot-dt*2.25);
  const framing=winchEase(me.shot),closeYaw=aspect<.83?.37:.54;
  const yaw=idle?-.13+.068*sin(t*.15):sweep(cam.yaw,closeYaw,framing);
  const pitch=idle?.066:(cam.pitch-.153)*(1-framing)+.185*framing,dir=[sin(yaw),0,-cos(yaw)],focal=aspect<.83?1.13:1.64;
  const forward=[dir[0]*cos(pitch),-sin(pitch),dir[2]*cos(pitch)],right=[cos(yaw),0,sin(yaw)],up=cross(right,forward);
  const arm=(aspect<.83?2.70:2.064)+me.p*.29,shoulder=aspect<.83?.258:.742;
  let cx=me.x-dir[0]*arm+right[0]*shoulder,cz=me.z-dir[2]*arm+right[2]*shoulder;
  if(me.z>2.22 && cz<2.3 && (Math.abs(cx)>1.93||!GateUp(s)))cz=2.3;
  if(me.z< -2.22 && cz> -2.3 && (Math.abs(cx)>1.93||!GateUp(s)))cz=-2.3;
  cx=Math.max(-11,Math.min(11,cx));cz=Math.min(24.38,cz);
  if(Math.abs(cz)<2.3)cx=Math.max(-2.1,Math.min(2.1,cx));
  // Keep a shoulder camera out of the stone drums and the winch.
  for(const side of [-1,1]){
   const dx=cx-side*6.41;
   if(Math.abs(dx)<3.5&&Math.abs(cz)<3.6){
    const border=Math.sqrt(12.25-dx*dx)+.08;
    cz=me.z>0?Math.max(cz,border):Math.min(cz,-border);
   }
  }
  const inside=Math.hypot(me.x-cx,me.z-cz)<1.29;
  const normalEye=idle?[1.8+sin(t*.15)*1.1,3.0,17.3+cos(t*.15)]:inside?[me.x,1.78,me.z]:[cx,1.79+Math.max(0,pitch-.12)*2.1+.021*me.p*sin(me.a*2.),cz];
  const reach=aspect<.83?2.57:1.94;
  const closeEye=[4.0-reach*sin(closeYaw),1.61,4.02+reach*cos(closeYaw)];
  const eye=normalEye.map((q,j)=>q+(closeEye[j]-q)*framing);
  geo.reset();
  const ruler=s[Stage]===2?s[Winner]:s[Ruler];
  work(lever.lift,lever.angle,ruler,t);
  for(let i=0;i<3;i++){
   if(i===h&&inside&&!idle&&framing<.65)continue;
   const d=display[i];
   knight(d.x,d.z,d.f,i,sin(d.a)*d.p,cos(d.a)*d.p,s[Stun0+i]>0,s[Carrier]===i,d.guard,t,d.a,i===h||Math.hypot(d.x-me.x,d.z-me.z)<7,d.turn);
  }
  if(s[Stage]===0)standard(0,0,7.9,s[Warden],1,t);
  if(s[Stage]===2)standard(0,.79,21.8,s[Winner],1.35,t);
  const opaque=geo.count();
  weatherFX(eye,right,forward,t);
  const total=geo.count();
  gl.bindVertexArray(active.vao);gl.bindBuffer(gl.ARRAY_BUFFER,active.vbo);
  gl.bufferData(gl.ARRAY_BUFFER,geo.block(),gl.DYNAMIC_DRAW);
  function pass(reversed,w,h){
   const reflect=a=>reversed?[a[0],-a[1],a[2]]:a;
   function use(p){
    gl.useProgram(p);const u=unis.get(p);
    gl.uniform3fv(u.eye,reflect(eye));gl.uniform3fv(u.forward,reflect(forward));
    gl.uniform3fv(u.right,right);gl.uniform3fv(u.up,reflect(up));
    gl.uniform1f(u.focal,focal);gl.uniform1f(u.aspect,aspect);gl.uniform1f(u.tick,t);
    gl.uniform1i(u.mirror,reversed?1:0);gl.uniform2f(u.resolution,w,h);
   }
   if(reversed)reflection(w,h);else main(w,h);
   gl.depthMask(true);gl.disable(gl.BLEND);gl.clear(gl.DEPTH_BUFFER_BIT);
   gl.disable(gl.DEPTH_TEST);use(sky);gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);
   gl.enable(gl.DEPTH_TEST);
   if(!reversed){
    // Shade the nearest visible surface only, including the actor in front.
    use(depthOnly);gl.colorMask(false,false,false,false);gl.depthFunc(gl.LESS);
    gl.bindVertexArray(active.vao);gl.drawArrays(gl.TRIANGLES,0,opaque);
    gl.bindVertexArray(fixed.vao);gl.drawArrays(gl.TRIANGLES,0,staticCount);
    gl.colorMask(true,true,true,true);
   }
   gl.depthFunc(gl.LEQUAL);use(solid);
   const us=unis.get(solid);
   gl.uniform3fv(us.light,glow);gl.uniform3fv(us.shadow,dark);
   gl.bindVertexArray(fixed.vao);gl.drawArrays(gl.TRIANGLES,0,staticCount);
   gl.bindVertexArray(active.vao);gl.drawArrays(gl.TRIANGLES,0,opaque);
   gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
   gl.drawArrays(gl.TRIANGLES,opaque,total-opaque);gl.disable(gl.BLEND);gl.depthMask(true);
  }
  pass(true,Math.max(1,canvas.width>>2),Math.max(1,canvas.height>>2));
  pass(false,canvas.width,canvas.height);
  return function project(x,y,z){
   const v=[x-eye[0],y-eye[1],z-eye[2]],dot=a=>a[0]*v[0]+a[1]*v[1]+a[2]*v[2];
   const d=dot(forward);
   return [W*.5+dot(right)*focal*H*.5/d,H*.5-dot(up)*focal*H*.5/d,d];
  };
 }
 return {draw,moving:h=>display[h]?.p>.4};
}
