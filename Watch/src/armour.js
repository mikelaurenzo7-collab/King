// A fitted harness in metres, with a travelling gait and a planted shield arm.
// The limb axes carry the elbow and knee lames through the whole stride.
function makeHarness({vertex,beam,tri,quad,unit,sub,cross,mul,rgb,dye,standard}){
 const tau=2*Math.PI,sin=Math.sin,cos=Math.cos;
 const iron='686b6a',plate='858687',rim='bab3a1',hide='493125',dark='211f21',gold='b89659',mail='696967';
 const offset=(p,d,f)=>[p[0]+d[0]*f,p[1]+d[1]*f,p[2]+d[2]*f];
 const mix=(a,b,f)=>offset(a,sub(b,a),f);
 function strip(a,b,i,j,col,k){
  const c=rgb(col);
  for(const p of [a[i],a[j],b[i],a[j],b[j],b[i]])vertex(p.p,p.n,c,k,p.u,p.v);
 }
 // All radii describe the metal surface, including its rolled edge.
 function rings(o,X,Y,Z,sections,c,k=19,segments=16){
  let row;
  for(let j=0;j<sections.length;j++){
   const [y,rx,rz,slide=0,side=0]=sections[j];
   const prev=sections[Math.max(0,j-1)],next=sections[Math.min(sections.length-1,j+1)];
   const dh=Math.max(.001,next[0]-prev[0]);
   const nextRow=[];
   for(let i=0;i<=segments;i++){
    const a=tau*i/segments,x=sin(a),z=cos(a);
    const center=offset(offset(o,Y,y),Z,slide);
    const p=offset(offset(center,X,x*rx+side),Z,z*rz);
    const rise=(x*x*(prev[1]-next[1])+z*z*(prev[2]-next[2]))/dh;
    const n=unit(offset(offset([Y[0]*rise,Y[1]*rise,Y[2]*rise],X,x),Z,z));
    nextRow.push({p,n,u:i/segments*sections[sections.length>>1][1]*tau,v:-y});
    if(row&&i)strip(row,nextRow,i-1,i,c,k);
   }
   row=nextRow;
  }
 }
 function limb(a,b,r1,r2,t,k=19,N=12){
  const axis=sub(b,a),h=Math.hypot(...axis),Y=unit(axis);
  const X=unit(cross(Y,Math.abs(Y[2])>.91?[1,0,0]:[0,0,1])),Z=cross(X,Y);
  rings(a,X,Y,Z,[[0,r1*.89,r1*.89],[.055*h,r1,r1],[.83*h,r2,r2],[h,r2*.94,r2*.94]],t,k,N);
 }
 function button(p,r,t,k=19){
  const [x,y,z]=p;
  const u=[x,y+r,z],d=[x,y-r,z],a=[x-r,y,z],b=[x+r,y,z],f=[x,y,z+r],v=[x,y,z-r];
  for(const [i,j] of [[a,f],[f,b],[b,v],[v,a]]){tri(u,i,j,t,k);tri(d,j,i,t,k)}
 }
 return function knight(x,z,face,h,stride,pose,stun,carry,hit,t,step,quality=1,turn=null,bone=null){
  const c=cos(face),s=sin(face),moving=Math.min(1,Math.hypot(stride,pose));
  const load=turn?turn.grip:0;
  const drive=turn?turn.effort:0;
  const hop=turn?-.032*load-.034*drive:.032*moving*Math.cos(2*step)-.035*moving-(stun?.235:0)+.003*sin(t*2.4+h);
  const bend=turn?.058+.075*load+.106*drive:(stun?.43:.058)+.108*moving;
  const pelvis=[x,.938+hop,z];
  const yaw=face-.098*stride+hit*.32,X=[cos(yaw),0,-sin(yaw)];
  const Y=[sin(yaw)*sin(bend),cos(bend),cos(yaw)*sin(bend)],Z=cross(X,Y);
  function P(a,y,b=0){return offset(offset(offset(pelvis,X,a),Y,y-.938),Z,b)}
  const shape=(profile,col,k=19,n=18)=>rings(P(0,0,0),X,Y,Z,profile,col,k,n);
  const tube=(a,b,r,col,k=19,N=7)=>beam(P(...a),P(...b),r,col,k,N);
  const stud=(a,y,b,r=.007,tint=gold)=>button(P(a,y,b),r,tint);
  const front=[s,0,c];
  const fabric=dye[h];
  for(const side of [-1,1]){
   const cycle=side*stride,lift=Math.max(0,side*pose);
   const suffix=side>0?'.L':'.R';
   const boot=turn?turnBoot(turn,side):null;
   const stance=boot?boot.side:side*(.105+.038*(1-moving)+.063*(stun?1:0));
   const foot=offset([x+c*stance,.099+(boot?boot.rise:.205*lift),z-s*stance],front,boot?boot.lead:.325*cycle+.08*side*(1-moving));
   const hip=P(.101*side,.94,0);
   const middle=mix(hip,foot,.502);
   const flex=Math.max(0,.431*.431-(Math.hypot(...sub(foot,hip))*.5)**2);
   const knee=turn?hingePoint(hip,foot,front,.442,.443):offset(middle,front,Math.sqrt(flex)*.92+.018);
   knee[1]+=.029*lift;
   if(bone)bone('thigh'+suffix,hip,knee,X);
   limb(hip,knee,.115,.081,dark,11);
   limb(mix(hip,knee,.25),mix(hip,knee,.85),.111,.082,iron);
   if(bone)bone('shin'+suffix,knee,foot,X);
   limb(foot,knee,.06,.085,iron);
   limb(mix(foot,knee,.25),mix(foot,knee,.72),.068,.088,plate);
   limb(mix(foot,knee,.67),mix(foot,knee,.73),.092,.092,hide,11);
   limb(mix(foot,knee,.13),mix(foot,knee,.185),.07,.07,hide,11);
   const poleyn=offset(knee,front,.033);
   limb(offset(poleyn,Y,-.084),offset(poleyn,Y,.075),.091,.099,plate);
   const toe=boot?[sin(face+boot.yaw),0,cos(face+boot.yaw)]:front;
   const sole=offset(foot,toe,.051);
   const pitch=-.41*lift+.11*cycle;
   const V=offset([0,cos(pitch),0],toe,-sin(pitch)),U=[toe[2],0,-toe[0]],W=cross(U,V);
   if(bone)bone('foot'+suffix,foot,offset(foot,W,.19),U);
   rings(sole,U,V,W,[[-.095,.07,.168,.026],[-.069,.074,.175,.026],[-.033,.072,.159,.016],[.052,.057,.076,-.031],[.092,.05,.06,-.046]],hide,11,12);
   for(let i=0;i<4;i++){
    const a=offset(offset(sole,W,.061+i*.03),V,.006-i*.008);
    limb(offset(a,U,-.054),offset(a,U,.054),.021,.021,iron,19,6);
   }
  }
  if(bone)bone('body',pelvis,P(0,1.49),X);
  shape([[.692,.247,.221],[.714,.249,.223],[.921,.218,.162],[1.12,.17,.134]],dark,11);
  shape([[.732,.251,.228],[.776,.251,.224],[.93,.212,.172],[1.152,.192,.148]],mail,10);
  for(let j=0;j<4;j++){
   const y=.85+j*.055,r=.237-j*.014;
   shape([[y,r,r*.82],[y+.013,r+.004,r*.82+.002],[y+.072,r-.018,r*.81-.014]],iron);
   shape([[y,r+.003,r*.83],[y+.008,r+.005,r*.83]],rim,4);
  }
  shape([[1.012,.194,.144],[1.11,.18,.145],[1.24,.205,.155,.006],[1.342,.242,.17,.009],[1.423,.24,.147],[1.506,.19,.103],[1.52,.107,.095]],plate);
  shape([[1.004,.207,.163],[1.025,.207,.168],[1.076,.202,.16],[1.083,.2,.159]],hide,11);
  for(let i=0;i<12;i++)stud(.207*sin(i*.523),1.048,.167*cos(i*.523));
  for(const a of [-1,1]){
   tube([a*.045,1.015,.173],[a*.045,1.083,.17],.006,gold);
   tube([-.045,1.049+a*.031,.175],[.045,1.049+a*.031,.175],.006,gold);
  }
  // Mail hanging beneath the helmet and flaring over the clavicles.
  shape([[1.409,.221,.161],[1.439,.215,.167],[1.512,.152,.144],[1.591,.127,.124],[1.665,.122,.122]],mail,10,22);
  shape([[1.398,.221,.164],[1.41,.224,.167]],hide,11);
  if(bone)bone('head',P(0,1.53),P(0,1.87),X);
  shape([[1.578,.123,.146,.012],[1.623,.128,.152,.009],[1.746,.128,.141],[1.805,.103,.119,-.018],[1.848,.056,.062,-.044],[1.879,.003,.004,-.058]],'87898b',19,26);
  shape([[1.594,.127,.152,.011],[1.621,.132,.157,.01]],hide,11,24);
  shape([[1.614,.132,.157,.011],[1.62,.133,.158,.011]],rim,4,24);
  for(let i=0;i<19;i++)stud(.133*sin(i*tau/19),1.604,.012+.159*cos(i*tau/19),.0065);
  const ridge=[[1.618,-.147],[1.733,-.146],[1.791,-.141],[1.844,-.11],[1.879,-.058]];
  for(let i=1;i<ridge.length;i++)tube([0,...ridge[i-1]],[0,...ridge[i]],.0045,rim);
  // A hinged visor with a narrow ocular slit and punched lower vents.
  for(const side of [-1,1]){
   const hinge=P(side*.129,1.695,.022),peak=P(0,1.655,.209);
   const d=P(side*.083,1.551,.108);
   tri(hinge,P(side*.117,1.728,.055),P(0,1.734,.16),iron,19);
   tri(hinge,P(0,1.734,.16),P(0,1.693,.187),iron,19);
   tri(hinge,P(0,1.694,.19),P(0,1.666,.198),'090a0c',11);
   quad(hinge,P(0,1.668,.202),peak,d,plate,19);
   tri(d,peak,P(0,1.555,.159),iron,19);
   button(hinge,.016,gold);
   for(let j=0;j<4;j++)stud(.026*side,1.582+.015*j,.17+j*.007,.0045,dark);
  }
  // Guard, vambrace and overlapping shoulder plates.
  for(const side of [-1,1]){
   const shield=side===1;
   const shoulder=P(side*.239,1.414,0);
   const swing=-stride*.17*side;
   const block=shield?Math.min(1,hit*2.7):0;
   const suffix=shield?'.L':'.R';
   const restElbow=P(side*.31,1.183+block*.126,-.09+swing*.96+block*.239);
   const restHand=P(side*(.326-.087*block),1.014+(shield?.106:carry?.232:0)+block*.232,
                  (shield?.184:carry?.245:.115)+swing*(carry?.29:.75)+block*.249);
   const bar=offset(offset([x,1.24,z],X,side*.22),front,.50);
   const hand=turn?mix(restHand,bar,load):restHand;
   const pole=offset(offset([0,-1,0],X,.55*side),front,-.36);
   const elbow=turn?hingePoint(shoulder,hand,pole,.307,.301):restElbow;
   if(bone)bone('upper_arm'+suffix,shoulder,elbow,X);
   limb(shoulder,elbow,.097,.068,mail,10);
   limb(mix(shoulder,elbow,.37),elbow,.095,.069,iron);
   if(bone)bone('forearm'+suffix,elbow,hand,X);
   limb(elbow,hand,.08,.055,plate);
   limb(mix(elbow,hand,.57),mix(elbow,hand,.66),.073,.071,hide,11);
   const joint=turn?elbow:P(side*.311,1.18+block*.126,-.11+swing+block*.239);
   limb(offset(joint,Y,-.067),offset(joint,Y,.054),.086,.09,iron);
   limb(mix(elbow,hand,.8),hand,.076,.059,hide,11);
   if(bone)bone('hand'+suffix,hand,offset(hand,front,.09),X);
   if(turn){
    // Glove, plated knuckles and four curled fingers around the oak grip.
    const G=(u,v,w)=>offset(offset([hand[0],hand[1]+v,hand[2]],X,u),front,w);
    beam(G(-.059,.026,-.027),G(.059,.026,-.027),.051,hide,11,10);
    beam(G(-.061,.057,-.019),G(.061,.057,-.019),.029,plate,19,8);
    for(let k=0;k<4;k++){
     const u=(k-1.5)*.028;
     beam(G(u,.064,.002),G(u,.042,.045),.016,iron,19,7);
     beam(G(u,.042,.045),G(u,-.013,.052),.014,plate,19,7);
     beam(G(u,-.013,.052),G(u,-.031,.021),.013,dark,11,6);
     button(G(u,.069,.017),.006,rim);
    }
    beam(G(-side*.055,.002,-.045),G(-side*.065,-.048,.006),.022,hide,11,8);
   }else limb(offset(hand,Y,-.068),offset(hand,Y,.043),.054,.064,dark,11);
   if(bone)bone('pauldron'+suffix,shoulder,offset(shoulder,Y,.14),X);
   for(let j=0;j<4;j++){
    const y=1.298+.046*j,r=.094+.011*j,ox=(.278-.016*j)*side;
    shape([[y,r,r*1.08,.008,ox],[y+.009,r+.003,r*1.09,.008,ox],[y+.045,r-.014,r,.004,ox],
      [y+.069,r*.57,r*.58,0,ox],[y+.077,.001,.001,0,ox]],j===3?plate:iron,19,14);
    shape([[y-.002,r+.002,r*1.089,.008,ox],[y+.005,r+.004,r*1.104,.008,ox]],rim,19,14);
    for(let i=-1;i<=1;i+=2){
     stud(ox+side*.053,y+.022,i*(r-.002)+.008,.007);
     stud(ox+side*.086,y+.021,i*(r-.027)+.008,.006);
    }
   }
   if(turn)continue;
   if(shield){
    const ang=face+.95-.83*block,A=[cos(ang),0,-sin(ang)],B=[sin(ang),0,cos(ang)];
    const F=(u,v,gap=0)=>offset(offset(offset(hand,A,u),Y,v),B,.12-.55*u*u+gap);
    const edge=[[-.235,.239],[0,.231],[.235,.239],[.232,-.032],[.191,-.203],[.105,-.32],[0,-.406],[-.105,-.32],[-.191,-.203],[-.232,-.032]];
    for(let i=0;i<edge.length;i++){
     const a=edge[i],b=edge[(i+1)%edge.length];
     tri(F(...a),F(...b),F(0,0),fabric,12);
     tri(F(...a,-.025),F(...b,-.025),F(0,0,-.025),hide,11);
     beam(F(...a),F(...b),.018,iron,19,6);button(F(...a,.016),.009,gold);
    }
    for(let j=0;j<2;j++)for(const u of [-1,1])
     beam(F(0,-.054-.116*j,.016),F(u*.14,.086-.116*j,.016),.014,gold,11,5);
   }else if(carry){
    standard(hand[0],hand[1]-.98,hand[2],h,.91,t);
   }else{
    const a=offset(hand,front,.121),b=offset(a,front,.769);
    b[1]-=.375;
    beam(offset(hand,front,-.133),a,.018,hide,11);
    beam(offset(a,X,-.119),offset(a,X,.119),.015,rim,19);
    const mid=offset(a,Y,.014);
    for(const f of [-1,1])tri(offset(a,X,.029*f),mid,b,rim,19);
    button(offset(hand,front,-.128),.029,gold);
   }
  }
  if(bone)bone('body',pelvis,P(0,1.49),X);
  // A padded neckline seals the mantle underneath the aventail.
  shape([[1.358,.243,.187],[1.394,.278,.19],[1.426,.258,.193],[1.47,.231,.171],[1.488,.184,.133]],fabric,12,24);
  for(const side of [-1,1]){
   tube([side*.146,1.49,-.107],[side*.237,1.488,-.059],.025,hide,11);
   tube([side*.237,1.488,-.059],[side*.289,1.418,-.106],.021,hide,11);
   stud(side*.255,1.459,-.092,.011);
   for(let i=0;i<8;i++){
    const point=(j,v)=>P(side*(.147+.164*j/8),1.471+.036*sin(j*.302)-.045*j/8+v,-.14-.011*sin(j*.56));
    quad(point(i,0),point(i+1,0),point(i+1,-.036),point(i,-.036),hide,11);
    if(i%3===0)button(point(i,-.014),.007,gold);
   }
  }
  if(bone)bone('cloak',P(0,1.47,-.14),P(0,.37,-.41),X);
  // A wool mantle held between the pauldrons. Folds travel to the loose hem.
  const nx=quality?34:18,ny=quality?23:14;
  const point=(u,v,extra=0)=>{
   const waist=1.-Math.abs(u)*1.5,wind=v*v*(.043*sin(t*2.8+u*6)+.039*sin(t*3.3+v*4+u));
   const folds=sin(u*47+v*1.68)*.026+sin(u*21-v*2.9)*.028+sin(u*93+v*4)*.008;
   const y=1.455-.036*Math.abs(u)+.018*cos(23*u)-v*(1.124-.09*moving)
     +v*v*v*(.037*sin(28*u+t)+.023*sin(71*u)+.024*cos(117*u));
   const back=.226+.123*v+.097*Math.sin(v*2.7)+(.09*moving+Math.max(0,.3*cycleKick(v,stride,u)))*v+folds*(.67+.49*v)+wind;
   if(v<.018)return P(u*.43,1.471-.019*Math.abs(u),-.139-extra+.013*sin(u*28));
   return P(u*(.581+.196*v)+v*v*(.079*stride+wind),y,-back-extra+(1-waist)*.042);
  };
  function cycleKick(v,stride,u){return stride*Math.sin(4*u)*v*.58}
  let previous;
  for(let j=0;j<=ny;j++){
   const v=j/ny,row=[];
   for(let i=0;i<=nx;i++){
    const u=i/nx-.5;
    const a=point(u,v),r=unit(cross(sub(point(u+.003,v),a),sub(point(u,v+.003),a)));
    row.push({p:a,n:r,u,v});
    if(i&&j)strip(previous,row,i-1,i,mul(fabric,(1.-.31*v)*(j===ny?.6:1)),12);
   }
   previous=row;
  }
  // Embroidery is stitched to the cloth surface, following the same folds.
  const stitch=(a,b,c,d,width)=>{
   for(let j=0;j<14;j++){
    const at=(n,e)=>point(a+(c-a)*n/14,b+(d-b)*n/14+e,.007);
    quad(at(j,0),at(j+1,0),at(j+1,width),at(j,width),'b19760',11);
   }
  };
  for(let side of [-1,1]){
   if(h===2){stitch(0,.351,side*.197,.251,.028);stitch(0,.426,side*.197,.326,.028)}
   if(h===0){stitch(0,.461,side*.155,.212,.024);stitch(side*.064,.361,side*.203,.287,.013)}
   if(h===1){stitch(0,.4,side*.167,.31,.025);stitch(side*.025,.31,side*.132,.249,.023)}
  }
  if(bone)bone('body',pelvis,P(0,1.49),X);
  // Scabbard, suspension belt and buckles.
  const strap=(a,y,b)=>P(a,y,b);
  for(let i=0;i<18;i++){
   const q=i*tau/18,r=(i+1)*tau/18;
   const band=(a,j)=>strap(.224*sin(a),1.048+.054*sin(a)+j,.177*cos(a));
   quad(band(q,0),band(r,0),band(r,.039),band(q,.039),hide,11);
  }
  const a=P(.251,1.064,.017),b=P(.347,.478,-.304);
  if(bone)bone('scabbard',a,b,X);
  if(turn){
   const hilt=offset(a,unit(sub(a,b)),.173);
   beam(a,hilt,.022,hide,11,9);
   beam(offset(a,X,-.104),offset(a,X,.104),.013,rim,19);
   button(hilt,.034,gold);
  }
  beam(a,b,.029,hide,11,8);beam(mix(a,b,.92),b,.034,rim,19);
 };
}
