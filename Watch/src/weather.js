// Build the same four texture layers in the game and the asset exporter.
function materialMaps(image,upload){
  const side=512,work=document.createElement('canvas');work.width=work.height=side;
  const g=work.getContext('2d',{willReadFrequently:true});
  for(let layer=0;layer<4;layer++){
   const w=image.naturalWidth/2,h=image.naturalHeight/2;
   g.drawImage(image,(layer%2)*w+3,(layer>>1)*h+3,w-6,h-6,0,0,side,side);
   const rgba=g.getImageData(0,0,side,side).data;
   const normal=new Uint8Array(rgba.length),height=new Float32Array(side*side);
   for(let i=0;i<height.length;i++){
    height[i]=Math.min(1,Math.max(0,(rgba[i*4+1]*.7+rgba[i*4]*.3-23)/115));
   }
   const at=(x,y)=>height[((y&511)<<9)+(x&511)];
   const slope=[.79,.72,.49,.32][layer];
   for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const i=4*(x+y*side);
    const ax=at(x-1,y)-at(x+1,y),ay=at(x,y-1)-at(x,y+1);
    const dx=(ax+.36*(at(x-3,y)-at(x+3,y)))*slope;
    const dy=(ay+.36*(at(x,y-3)-at(x,y+3)))*slope;
    const n=127/Math.sqrt(dx*dx+dy*dy+1);
    normal[i]=128+dx*n;normal[i+1]=128+dy*n;
    normal[i+2]=128+Math.min(n,127);
    normal[i+3]=255*(at(x,y)*.5+.125*(at(x-2,y)+at(x+2,y)+at(x,y-2)+at(x,y+2)));
   }
   upload(layer,new Uint8Array(rgba.buffer),normal,side);
  }
}
// WebGL 2 material and lighting pass. Albedo is stored in sRGB. Normal maps
// come from two neighbourhoods of a height estimate built once on load.
function wetCourt(gl,image){
 function shader(type,source){
  const sh=gl.createShader(type);
  gl.shaderSource(sh,'#version 300 es\nprecision highp float;\nprecision highp sampler2DArray;\n'+source);
  gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
  return sh;
 }
 function program(vertex,fragment){
  const p=gl.createProgram();
  for(const sh of [shader(gl.VERTEX_SHADER,vertex),shader(gl.FRAGMENT_SHADER,fragment)]){
   gl.attachShader(p,sh);gl.deleteShader(sh);
  }
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  return p;
 }
 function materialLayers(){
  const side=512;
  const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
  const tag=gl.TEXTURE_2D_ARRAY;
  const make=unit=>{
   gl.activeTexture(gl.TEXTURE0+unit);
   gl.bindTexture(tag,gl.createTexture());
   gl.texStorage3D(tag,10,gl.RGBA8,side,side,4);
   gl.texParameteri(tag,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   if(aniso)gl.texParameterf(tag,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  };
  make(0);make(1);
  materialMaps(image,(layer,albedo,normals,side)=>{
   for(const unit of [0,1]){
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.texSubImage3D(tag,0,0,0,layer,side,side,1,gl.RGBA,gl.UNSIGNED_BYTE,unit?normals:albedo);
   }
  });
  for(const unit of [0,1]){gl.activeTexture(gl.TEXTURE0+unit);gl.generateMipmap(tag)}
  gl.activeTexture(gl.TEXTURE3);
  const grain=new Uint8Array(256*256);
  let r=461;for(let i=0;i<grain.length;i++){r=(Math.imul(1664525,r)+1013904223)>>>0;grain[i]=r>>>24}
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,grain);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 }
 materialLayers();
 const common=`
 uniform vec3 eye,forward,right,up;
 uniform float tick,focal,aspect;
 uniform vec2 resolution;
 uniform bool mirror;
 uniform sampler2D grain;
 const vec3 sun=vec3(-.446,.512,-.734);
 float hash(vec2 p){
   vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);
   return fract((p3.x+p3.y)*p3.z);
 }
 float noise(vec2 p){return textureLod(grain,(p+.5)/256.,0.).r;}
 float fbm(vec2 p){
  float r=noise(p)*.49+noise(p*2.13+11.)*.26+noise(p*4.56)*.145+noise(p*9.4)*.075;
  return r+noise(p*17.6)*.03;
 }
 vec3 skyLight(vec3 w){
  return mix(vec3(.38,.456,.53),vec3(1.3,1.48,1.68),smoothstep(-.02,.65,w.y))
       +vec3(2.9,2.89,2.84)*pow(max(0.,dot(w,sun)),14.);
 }
 vec3 film(vec3 v){
  v=max(vec3(0.),v);
  vec3 y=v*(2.51*v+.03)/(v*(2.43*v+.59)+.14);
  return pow(clamp(y,0.,1.),vec3(.462));
 }
 vec3 haze(vec3 col,vec3 v,float d,vec3 w){
   float fog=(.006+.014*smoothstep(14.,44.,d))*max(0.,d-4.)*(.91+.21*noise(w.xz*.27+tick*.07));
   float smoke=.0069*d*exp(-abs(w.y)*.47)*smoothstep(.34,.94,noise(w.xz*.21+tick*.09));
   return mix(col,vec3(.147,.204,.249)+.16*pow(max(dot(v,sun),0.),7.),min(.96,1.-exp(-fog-smoke)));
 }
 vec3 finish(vec3 c){
   vec2 p=gl_FragCoord.xy/resolution*2.-1.;
   float a=1.-.34*smoothstep(.18,1.89,dot(p,p));
   vec3 y=film(c*a);
   y=mix(vec3(dot(y,vec3(.21,.68,.11))),y,.93);
   return max(vec3(0.),(y-.054)*1.074)+.014*(hash(gl_FragCoord.xy)-.5);
 }`;
 const sky=program(`out vec2 uv;
 void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(uv,0.,1.);}`,common+`
 in vec2 uv;out vec4 out0;
 void main(){
  vec3 d=normalize(forward+(uv.x*aspect*right+uv.y*up)/focal);
  vec2 p=d.xz/max(.06,d.y+.07)*1.65+vec2(.009*tick,0.);
  float cloud=fbm(p+fbm(p*1.7)*.74);
  float shafts=smoothstep(.4,.93,dot(d,sun));
  float diffuse=.49+.29*(1.-smoothstep(.0,.33,d.y));
  vec3 c=skyLight(d)*diffuse*(.2+.49*smoothstep(.22,.76,cloud)+.16*fbm(p*5.));
  c=mix(vec3(.24,.32,.41),c,smoothstep(-.04,.17,d.y));
  c+=vec3(.32,.31,.26)*shafts*shafts;
  out0=vec4(finish(c),1.);
 }`);
 const worldVertex=common.slice(0,common.indexOf(' float hash'))+`
 invariant gl_Position;
 layout(location=0) in vec3 pos;
 layout(location=1) in vec3 norm;
 layout(location=2) in vec3 tint;
 layout(location=3) in float material;
 layout(location=4) in vec2 tex;
 out vec3 wp,normal,color;
 out vec2 tc;
 flat out int kind;
 void main(){
  wp=pos;normal=norm;color=tint;kind=int(material+.5);tc=tex;
  vec3 q=wp-eye;
  float z=dot(q,forward);
  gl_Position=vec4(dot(q,right)*focal/aspect,dot(q,up)*focal,1.00075*z-.125,z);
 }`;
 const depthOnly=program(worldVertex,`out vec4 sink; void main(){sink=vec4(0.);}`);
 const solid=program(worldVertex,common+`
 in vec3 wp,normal,color;
 in vec2 tc;
 flat in int kind;
 uniform sampler2DArray albedo,relief;
 uniform sampler2D water;
 uniform vec3 light[6],shadow[3];
 out vec4 out0;
 float shadowFoot(vec2 p,vec2 a,float s){
  vec2 q=(p-a)/s;return 1.-.87*exp(-dot(q,q));
 }
 void main(){
  if(mirror && (wp.y<.012 || kind==2 || kind==3))discard;
  vec3 delta=wp-eye;
  float dist=max(length(delta),.001);
  vec3 v=delta/dist;
  vec3 n=normalize(normal);
  if(dot(n,v)>0.)n=-n;
  if(kind==16){out0=vec4(.74,.81,.87,color.r);return;}
  if(kind==17){
   vec2 q=tc*2.-1.;
   float a=(1.-smoothstep(.02,1.,length(q)))*smoothstep(.34,.81,fbm(tc*4.+vec2(tick*.16,-tick*.36)));
   out0=vec4(mix(vec3(.25,.28,.31),vec3(.78,.53,.34),1.-tc.y),a*color.r);return;
  }
  if(kind==15){
   float phase=tick*2.4+color.r;
   float a=tc.x*2.-1.,b=tc.y;
   float r=fbm(vec2(a*1.9,b*2.6-phase));
   a+=(r-.49)*(.56+b)+.18*b*sin(phase*3.);
   float m=1.-abs(a)*1.52-b*.966+(r-.49)*1.64;
   if(m<.08)discard;
   out0=vec4(film(vec3(2.5,.214,.005)*m+vec3(3.7,2.7,.75)*smoothstep(.38,.92,m)),smoothstep(.08,.45,m));return;
  }
  if(kind==7){
   vec2 panes=vec2(wp.x+wp.z,wp.y);
   float shade=.205+.57*noise(panes*1.6)+.21*noise(panes*11.);
   float lead=1.-.37*step(.88,fract((panes.x+panes.y)*6.))-.37*step(.91,fract((panes.x-panes.y)*6.));
   out0=vec4(finish(haze(color*vec3(1.9,.99,.49)*shade*lead,v,dist,wp)),1.);return;
  }
  bool ground=kind==2;
  bool rock=kind==1 || kind==14;
  bool steel=kind==4 || kind==19;
  bool fabric=kind==6 || kind==12;
  bool wood=kind==0;
  vec3 base=color*color;
  float metal=0.,rough=.83,pool=0.,ao=1.;
  vec3 q=abs(n);
  vec3 tangent=q.y>.71?vec3(1,0,0):normalize(cross(vec3(0.,1.,0.),n));
  vec3 vert=q.y>.71?vec3(0.,0.,-1.):vec3(0.,1.,0.);
  vec2 uv=tc;
  float layer=3.;
  if(ground){layer=1.;uv=wp.xz/4.95;}
  if(rock){layer=0.;uv=(q.y>.71?wp.xz:vec2(q.x>.72?wp.z:wp.x,-wp.y))/(kind==14?2.91:5.24);}
  if(wood){layer=2.;uv=vec2(q.x>.72?wp.z:wp.x,q.y>.71?wp.z:-wp.y)*.77;}
  if(kind==5){layer=1.;uv=vec2(wp.x+.45*wp.z,-wp.y)/3.3;}
  if(steel||fabric||kind==10||kind==11){
   if(tc.x < -80.)uv=(q.y>.71?wp.xz:vec2(q.x>.72?wp.z:wp.x,-wp.y))*1.4;
  }
  if(kind==13||kind==8||kind==9){layer=3.;uv=vec2(wp.x+wp.z,wp.y)*.58;}
  vec3 sampleAt=vec3(uv,layer);
  vec3 paint=texture(albedo,sampleAt).rgb;
  vec4 detail=texture(relief,sampleAt);
  vec2 slope=detail.xy*2.-1.;
  float bump=1.;
  if(rock){
   float wet=fbm(wp.xz*.57+vec2(wp.y*.157,wp.y*.11));
   base=pow(paint,vec3(2.15))*mix(vec3(.7,.80,.83),vec3(1.23,1.18,1.09),wet)*color*1.83;
   if(kind==14)base=mix(base,vec3(.263,.261,.257)*color,.51);
   ao=(.41+.59*smoothstep(-.08,1.8,wp.y))*(.55+.55*detail.a);
   rough=.54+.28*detail.a;
   bump=1.04;
  }else if(ground){
   float h=fbm(wp.xz*.74);
   vec2 storm=wp.xz*5.2;
   float ripple=noise(storm+vec2(.2,-.56)*tick);
   float wet=h-.37*(detail.a-.4)+.05*ripple;
   pool=smoothstep(.462,.665,wet);
   base=pow(paint,vec3(2.14))*vec3(.81,.78,.73)*(.87-.55*pool);
   bump=mix(1.34,.055,pool);
   slope+=vec2(ripple-.45,noise(storm*2.32+tick*.71)-.5)*.15*pool;
   rough=.39-.32*pool;
   float wall=abs(wp.z)-2.24;
   if(abs(wp.x)>2.43)ao*=.26+.74*smoothstep(-.06,1.52,wall);
   ao*=1.-.68*exp(-wp.z*wp.z*.093);
   ao*=.33+.67*smoothstep(-.1,2.1,wp.z<0.?3.8-abs(wp.x):min(11.3-abs(wp.x),24.95-wp.z));
   ao*=shadowFoot(wp.xz,vec2(-4.7,3.55),1.18)*shadowFoot(wp.xz,vec2(4.05,3.2),1.12);
   for(int i=0;i<3;i++){
    vec2 off=wp.xz-shadow[i].xz;
    ao*=shadowFoot(off,vec2(0.),.48)*shadowFoot(off,vec2(.21,.34),1.04)*.975;
   }
   ao*=.54+.61*detail.a;
  }else if(wood){
   base=paint*paint*color*1.49;
   rough=.53+.23*detail.a;
  }else if(steel){
   float m=paint.g;
   float chips=smoothstep(.48,.76,m);
   base*=.88+chips*.4;
   base=base*(.48+1.57*m);metal=kind==19?.97:.77;
   rough=clamp(.47-m*.56,.13,.53);
   bump=kind==19?.62:.83;
  }else if(kind==5){
   base*=.31+paint.g*1.73;rough=.43;
  }else if(kind==10){
   vec2 ring=uv*vec2(76.,116.);
   ring.x+=.5*mod(floor(ring.y),2.);
   vec2 f=fract(ring)-.5;f.x+=f.y*.28;
   float r=length(f*vec2(1.23,1.));
   float chain=(1.-smoothstep(.038,.146,abs(r-.382)))*(1.-smoothstep(.39,1.23,fwidth(uv.x)*76.));
   base*=.16+chain*1.67+paint.g*.21;
   slope+=f*chain*(r-.38)*23.;
   metal=.6;rough=.57;
  }else if(fabric){
   float weft=sin(uv.x*1017.)*sin(uv.y*1333.);
   float warp=noise(uv*vec2(11.,4.))*.22;
   base*=.21+.89*paint.r+.057*weft+warp;
   if(kind==12&&tc.x>-.65){
    base+=vec3(.004,.005,.006)*(.23+paint.g);
    float dust=smoothstep(.56,.84,paint.r+.11*noise(uv*32.));
    base+=vec3(.12,.114,.094)*dust;
    float stain=smoothstep(.59,1.04,uv.y)*(.75+.35*paint.g);
    base=mix(base,vec3(.092,.071,.052)*paint.g,stain);
   }
   bump=.54;rough=.91;
  }else if(kind==11){
   bump=.57;base*=.37+paint.g*1.24;rough=.46;
  }else if(kind==3){
   vec2 a=wp.xz*vec2(.45,3.)+vec2(.41,.2)*tick;
   slope=vec2(noise(a)-.5,noise(a*1.3)-.52)*.59;
   rough=.2;
  }else{bump=.45;base*=.47+paint.g*1.29;}
  n=normalize(n+bump*(slope.x*tangent-slope.y*vert));
  float ndv=clamp(dot(-v,n),0.,1.);
  vec3 refl=reflect(v,n);
  float fres=pow(1.-ndv,4.);
  float overhead=smoothstep(.22,.96,n.y);
  float underGate=1.-.76*(1.-smoothstep(.2,3.,abs(wp.z)))*(1.-smoothstep(4.3,7.7,wp.y));
  float bounce=.088+.32*(n.y*.5+.5)+.128*overhead+.24*max(dot(n,sun),0.);
  if(rock){
   bounce*=.69+.31*smoothstep(0.,1.6,wp.y);
   bounce*=.83+.17*noise(vec2(wp.x+wp.z,wp.y)*.41);
  }
  vec3 ambient=vec3(.716,.85,1.046)*bounce*underGate;
  vec3 env=skyLight(refl)*smoothstep(.06,.34+rough*.33,refl.y)*(.47+.37*overhead);
  if(steel){
   float mask=smoothstep(.46,.53,refl.y+.052*noise(refl.xz*13.));
   float point=smoothstep(.73,.97,noise(uv*vec2(51.,83.)));
   env*=.22+.66*mask+.18*paint.g;
   env+=vec3(.66,.76,.86)*smoothstep(.51,.66,refl.y)*(point+smoothstep(.64,.9,paint.g)*.82);
  }
  env+=vec3(.024,.032,.043)+.18*pow(max(dot(refl,vec3(.57,.06,.82)),0.),18.);
  if(ground&&!mirror){
   vec2 coord=gl_FragCoord.xy/resolution;
   vec2 scatter=vec2(n.x,n.z)*(.18+.2*pool);
   vec3 reflected=texture(water,clamp(coord+scatter,.002,.998)).rgb;
   env=mix(env,reflected*reflected*1.24,.95);
  }
  vec3 f0=mix(vec3(.032),base,metal);
  vec3 spec=mix(f0,vec3(1.),fres);
  if(ground)spec=(.095+.82*fres+.26*pool)*(.24+.8*pool)*vec3(.87,.936,1.);
  if(fabric)spec*=.16;
  vec3 col=base*ambient*(1.-metal*.82)+env*spec*(1.-rough*.88);
  if(fabric)col+=vec3(.074,.089,.11)*fres*(.46+paint.r);
  col*=ao;
  for(int i=0;i<6;i++){
   vec3 diff=light[i]-wp;
   float d2=dot(diff,diff);
   float power=1.+.071*sin(tick*8.37+float(i)*3.)+.047*sin(tick*17.45+float(i));
   vec3 fire=vec3(1.,.322,.071)*power;
   if(d2<89.){
    vec3 l=normalize(diff);
    float nl=max(0.,dot(n,l));
    float rd=max(dot(l,refl),0.);
    float hot=pow(rd,mix(135.,7.,rough))*(1.-rough*.74);
    float falloff=max(0.,1.-d2/89.)/(.64+d2);
    float shine=ground?pow(rd,29.)*(.7+pool):hot;
    col+=fire*falloff*ao*(base*(.071+.96*nl)*6.88+shine*(2.+metal*4.9)+.028);
    if(ground){
     vec2 a=normalize(light[i].xz-eye.xz),b=normalize(wp.xz-eye.xz);
     float streak=pow(max(0.,dot(a,b)),190.)*smoothstep(.08,.6,pool)*smoothstep(-1.,1.8,dot(diff.xz,a));
     col+=fire*streak*(.2+2.3*clamp(abs(n.x+n.z)*15.,0.,1.))/(1.+.17*d2);
    }
   }
   vec3 shaft=light[i]-eye;
   float lengthwise=dot(shaft,v);
   if(lengthwise>0. && lengthwise<dist+.6){
    vec3 off=shaft-lengthwise*v;
    float radial=dot(off,off);
    col+=fire*(.14/(.21+radial)+.009*exp(-radial*.18))*smoothstep(-.65,.22,dist-lengthwise);
   }
  }
  if(kind==3)col+=.17*skyLight(refl)*(.24+fres);
  if(kind==18)col+=color*vec3(1.7,.64,.32);
  col=haze(col,v,dist,wp);
  out0=vec4(finish(col),1.);
 }`);
 const target=gl.createFramebuffer(),depth=gl.createRenderbuffer(),surface=gl.createTexture();
 let oldW=0,oldH=0;
 function reflection(w,h){
  gl.activeTexture(gl.TEXTURE2);
  gl.bindFramebuffer(gl.FRAMEBUFFER,target);
  if(oldW!==w||oldH!==h){
   oldW=w;oldH=h;
   gl.bindTexture(gl.TEXTURE_2D,surface);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,surface,0);
   gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
   gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Cannot draw wet surfaces');
  }
  gl.bindTexture(gl.TEXTURE_2D,null);
  gl.viewport(0,0,w,h);
 }
 function main(w,h){
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,surface);gl.viewport(0,0,w,h);
 }
 const unis=new Map();
 for(const p of [sky,solid,depthOnly]){
  const u={};gl.useProgram(p);
  for(const key of ['eye','forward','right','up','tick','focal','aspect','light','shadow','resolution','mirror'])u[key]=gl.getUniformLocation(p,key);
  for(const [unit,key] of ['albedo','relief','water','grain'].entries())gl.uniform1i(gl.getUniformLocation(p,key),unit);
  unis.set(p,u);
 }
 return {sky,solid,depthOnly,unis,reflection,main};
}
