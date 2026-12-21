// The capstan releases a counterweight. Its wooden bar never freewheels through
// the operator. The gate and the operator can both be sampled after a late join.
function winchEase(value){
 const x=Math.min(1,Math.max(0,value));
 return x*x*(3-2*x);
}
function turnPose(time){
 const grip=winchEase((time-.25)/.35),push=winchEase((time-.6)/.6);
 const angle=-.65*push,effort=Math.sin(Math.PI*push);
 return {time,grip,push,angle,effort};
}
function winchPose(s){
 const active=s[Stage]===0&&s[Duty]===2&&s[Charge]>0;
 const turn=turnPose(active?s[Charge]/20:0);
 const lift=s[Breach]>0?6.23*winchEase((s[Clock]-s[Breach]+33)/33):0;
 if(s[Oath]===2)turn.angle=-.65-.03*winchEase(s[Clock]/4);
 return {...turn,active,lift};
}

// A planted boot stays at one point in the yard while the pelvis travels the
// arc. Express both footfalls in the rotating character frame for the rig bake.
function turnBoot(turn,side){
 const outer=side===1;
 const u=winchEase((turn.time-(outer?.59:.885))/(outer?.32:.315));
 const radius=1.1+side*.145;
 const anchor=(angle,lead)=>{
  const a=turn.angle-angle,b=.50-lead;
  return [radius*Math.cos(a)+b*Math.sin(a)-1.1,
          .50+radius*Math.sin(a)-b*Math.cos(a)];
 };
 const start=anchor(0,outer?-.12:.18),end=anchor(outer?-.52:-.65,outer?.075:-.11);
 return {side:start[0]*(1-u)+end[0]*u,lead:start[1]*(1-u)+end[1]*u,
         rise:.105*Math.sin(u*Math.PI),yaw:(outer?-.52:-.65)*u-turn.angle};
}

// Solve a two-link chain in a plane chosen by the pole vector. Use fixed link
// lengths so the exported metal does not stretch as the captain leans forward.
function hingePoint(a,b,pole,upper,lower){
 const d=b.map((v,i)=>v-a[i]),len=Math.max(.0001,Math.hypot(...d));
 const dir=d.map(v=>v/len),dot=dir.reduce((v,x,i)=>v+x*pole[i],0);
 const perp=pole.map((v,i)=>v-dir[i]*dot);
 const along=(upper*upper-lower*lower+len*len)/(2*len);
 const scale=Math.sqrt(Math.max(0,upper*upper-along*along))/Math.max(.0001,Math.hypot(...perp));
 return a.map((v,i)=>v+along*dir[i]+scale*perp[i]);
}
