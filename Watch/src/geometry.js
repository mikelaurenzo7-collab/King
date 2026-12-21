// Shared metre-scale geometry for the renderer and the optional GLB bake.
// Layout per vertex: position, normal, sRGB tint, material slot and optional UV.
function forgeCourt(){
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
 function vertex(p,n,c,k,u=-100,v=-100){
  if(cursor+12>data.length){const big=new Float32Array(data.length*2);big.set(data);data=big}
  data[cursor++]=p[0];data[cursor++]=p[1];data[cursor++]=p[2];data[cursor++]=n[0];data[cursor++]=n[1];data[cursor++]=n[2];data[cursor++]=c[0];data[cursor++]=c[1];data[cursor++]=c[2];data[cursor++]=k;data[cursor++]=u;data[cursor++]=v;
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
 const dye=['762b28','21483c','243449'];
 const lamps=[[-6.17,1.96,4.36],[5.68,1.96,4.18],[-2.88,2.04,-3.98],[2.88,2.04,-3.98],[-2.93,1.93,21.74],[2.93,1.93,21.74]];
 const {work,standard,portcullis,dress,capstan}=makeRookfall({box,cone,beam,tri,quad,vertex,rand,rgb,mul,sub,unit,cross,dye,lights:lamps});
 const knight=makeHarness({vertex,beam,tri,quad,unit,sub,cross,mul,rgb,dye,standard});
 return {
  lamps,work,portcullis,dress,capstan,standard,rand,tri,vertex,knight,cross,
  block:()=>data.subarray(0,cursor),count:()=>cursor/12,
  reset:()=>{cursor=0}
 };
}
