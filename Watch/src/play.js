const $=k=>document.getElementById(k);
const houses=['Ash','Reed','Flint'],online=document.documentElement.dataset.server==='yes';
const cam={yaw:0,pitch:.158,scale:1},keys=new Set(),joy=[0,0],sfx=score();
const SAVE='king.watch.v2',title=h=>'House '+houses[h],plan=()=>1+Math.floor(Math.random()*3);
let s=[],me=2,playing=false,court,follow=null,action=false,tap=false,drag=null;
let t=0,dt=0,dtLeft=0,stamp=0,previous=null,pinList=[],labelsKey='',gone=0,localSave=true,network=null,live=false,observer=false;
Init(s,plan());
function error(msg){$('error').hidden=!msg;$('error').textContent=msg}
function load(){
 if(online)return;
 try{
  const v=JSON.parse(localStorage.getItem(SAVE));
  if(Array.isArray(v)&&v.length===FieldCount&&v.every(Number.isSafeInteger)&&v[Stage]===0&&
     [v[Ruler],v[Warden],v[Invader]].sort().join()==='0,1,2'&&v[Night]>1&&
     v[Plan]>=1&&v[Plan]<=3&&v.slice(Mill,Fen+1).every(i=>i>=-1&&i<=2)){
   s=v;$('start').textContent='Continue · Night '+s[Night];
   $('premise').textContent=title(s[Ruler])+' rules Rookfall. Your watch continues with House Flint.';
  }
 }catch{localSave=false;$('foot').textContent='Solo · Session only'}
}
function persist(){
 if(online||!localSave||s[Stage]!==2)return;
 const a=s.slice();Next(a,plan());
 try{localStorage.setItem(SAVE,JSON.stringify(a))}catch{localSave=false}
}
function clearControls(){
 cam.reveal=false;keys.clear();joy[0]=joy[1]=0;action=tap=false;drag=null;follow=null;
 $('stick').firstElementChild.style.transform='';
}
function setSound(){
 const on=sfx.on();
 $('soundOption').textContent=on?'Sound on':'Sound off';
 $('audio').setAttribute('aria-label',on?'Mute sound':'Enable sound');
 $('audio').innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.6" stroke-linecap="round"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="'+(on?'M16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14':'M16 9l6 6m0-6l-6 6')+'"/></svg>';
}
function say(v,duration=2.3){$('news').textContent=v;gone=t+duration}
function openGuide(){
 clearControls();$('hud').classList.remove('quiet');$('bookTitle').textContent=playing?(online?'Live · clock running':'Paused'):'Field guide';
 $('back').textContent=playing?'Return to the watch':'Back';
 $('reset').hidden=online||s[Night]===1;
 $('reset').textContent='Start a new realm';$('book').showModal();
}
function toggleSound(){sfx.toggle();setSound()}
$('audio').onclick=$('soundOption').onclick=toggleSound;
$('help').onclick=$('about').onclick=openGuide;
$('back').onclick=()=>$('book').close();
$('book').onclose=()=>{stamp=performance.now();clearControls()};
$('reset').onclick=()=>{
 if($('reset').textContent!=='Erase local history?'){$('reset').textContent='Erase local history?';return}
 try{localStorage.removeItem(SAVE)}catch{}
 location.reload()
};
function enter(){
 if(!court || (online&&!live))return;
 sfx.start();setSound();playing=true;
 if($('council').open)$('council').close();
 if($('book').open)$('book').close();
 $('hud').classList.remove('quiet');$('lobby').hidden=true;$('result').hidden=true;$('hud').hidden=false;
 previous=null;clearControls();cam.yaw=me===s[Invader]?Math.PI:0;cam.pitch=.158;
 labelsKey='';dtLeft=0;$('news').textContent='';
 if(s[Stage]===2)finish();
}
$('start').onclick=enter;
const estates=['Westmill','Highford','Iron Crag','Greyfen'];
let councilId='';
function govern(offer){
 if(online){network.offer(offer);return}
 const ok=offer[0]===0?Buy(s,me,offer[1],offer[2]):Appoint(s,me,offer[1]);
 refreshCouncil(ok);if(ok)persist();
}
function refreshCouncil(accepted){
 if(s[Stage]!==2||!$('treasuries'))return;
 if(accepted!==undefined)put('notice',accepted?'Recorded in the rolls.':'The terms changed. Review the council.');
 const id=[s[Night],s[Sequence],me].join();
 if(id===councilId)return;
 councilId=id;
 put('treasuries',houses.map((n,i)=>n+' · '+s[Gold0+i]+' gold').join('   /   '));
 put('balance',observer?'The estates':houses[me]+' · '+s[Gold0+me]+' gold');
 const captain=CaptainNext(s);
 put('steward',title(captain)+' holds the keys next.'+(me===s[Winner]&&!observer?' Choose your captain.':''));
 $('captains').replaceChildren();$('deeds').replaceChildren();
 if(me===s[Winner]&&!observer){
  for(let i=0;i<3;i++)if(i!==me){
   const btn=document.createElement('button');btn.textContent=houses[i];
   btn.disabled=i===captain;btn.onclick=()=>govern([1,i,0]);$('captains').append(btn)
  }
 }
 const bought=s[Purchased]&(1<<me);
 for(let n=0;n<4;n++){
  const owner=s[Mill+n],price=Price(owner);
  const btn=document.createElement('button');
  const label=owner===me&&!observer?'Held':observer?'':(owner===-1?'Claim ':'Buy ')+price+'g';
  btn.innerHTML='<span>'+estates[n]+'<small>'+(owner===-1?'Unclaimed':title(owner))+'</small></span><span>'+label+'</span>';
  btn.disabled=observer||!!bought||owner===me||s[Gold0+me]<price;
  btn.onclick=()=>govern([0,n,owner]);$('deeds').append(btn)
 }
}
$('leave').onclick=()=>$('council').close();
function finish(){
 if(!playing)return;
 playing=false;clearControls();$('hud').hidden=true;$('result').hidden=false;
 const winning=s[Winner],sell=s[Oath]===2,warden=s[Warden],loyal=s[Oath]===1;
 const reason=s[Plant]>=32?title(s[Carrier])+' planted the banner.':'Dawn broke before the attackers could claim the hall.';
 const tale=loyal?(s[Reward]?'The bell saved the watch.':'The alarm came too late.'):sell?(s[Reward]?'The captain sold the gate.':'The deal fell apart.'):(winning===warden?'The captain became the ruler.':'The captain’s coup failed.');
 if(!online)for(let j=0;j<3;j++)if(j!==me)BotCouncil(s,j);
 $('outcome').innerHTML='<div class="over">Rookfall <i></i> Night '+s[Night]+'</div><h2>'+title(winning)+(winning===s[Ruler]?' holds.':' takes the crown.')+'</h2><p class="line">'+reason+' '+tale+'</p><p><span id="treasuries"></span><br>'+title(winning)+' earns 2 gold.'+(s[Reward]?' '+title(warden)+' earns '+s[Reward]+' for the gate.':'')+'</p>'+
 '<button id="lands" class="secondary">Council &amp; estates</button>'+
 (!observer?'<button id="next" class="gilt">Begin night '+(s[Night]+1)+'</button>':'<p>Waiting for the next watch.</p>');
 councilId='';put('notice','');refreshCouncil();
 $('lands').onclick=()=>$('council').showModal();
 sfx.end();persist();
 if($('next'))$('next').onclick=()=>{if(online)network.next();else{Next(s,plan());enter()}};
}
function pick(id){
 if(observer)return;
 cam.reveal=false;follow=id;
}
function goal(id){
 if(id<0)return [s[X0+(-id-1)],s[Z0+(-id-1)]];
 return [SiteX(id),SiteZ(id)];
}
function goals(){
 const h=me,b=s[Carrier];
 if(observer)return [];
 if(!s[Stage]){
  if(h===s[Warden])return [[1,'Bell','Warn '+houses[s[Ruler]]],[3,'Standard','Seize'],[2,'Winch','Sell gate']];
  return [];
 }
 if(h===b)return [[4,'Keep','To the keep']];
 if(Team(s,h)!==Team(s,b))return [[-b-1,houses[b],'Chase '+houses[b]]];
 const foe=s[Oath]===1?s[Invader]:s[Ruler];
 return [[-foe-1,houses[foe],'Stop '+houses[foe]],[4,'Keep','To the keep']];
}
function aim(){
 if(s[Stage]===0&&me===s[Warden])return;
 const g=goals();if(g.length)follow=g[0][0]
}
function handleChange(){
 if(!playing)return;
 if(s[Stage]===2){finish();return}
 if(previous&&previous[Stage]===0&&previous[Charge]<12&&s[Duty]===2&&s[Charge]>=12)sfx.catchBar();
 if(previous&&previous[Stage]===1&&previous[Clock]<s[Breach]&&GateUp(s))sfx.stopGate();
 if(previous&&previous[Stage]===0&&s[Stage]===1){
  if(s[Oath]===1){sfx.bell();sfx.bell(220,.44)}
  if(s[Oath]===2){sfx.chain();cam.reveal=me===s[Warden]&&!observer}
  if(s[Oath]===3)sfx.bell(110);
  say(['','Alarm raised · Ram at the gate','The gate is rising','The captain has taken the standard'][s[Oath]]);
  action=tap=false;keys.delete('KeyE');keys.delete('Space');aim();
 }else if(previous&&previous[Carrier]!==s[Carrier]){
  aim();say(title(s[Carrier])+' has the banner',1.5);
 }
 if(previous&&s[LastHit]>previous[LastHit]){
  sfx.hit();
  if(previous[Parry]>0&&s[Carrier]===me&&s[Parry]===0)say('Parried · Run for the keep',1.2);
 }
 if(previous&&s[Stage]===1&&s[Oath]!==2&&previous[Clock]<107&&s[Clock]>=107)sfx.chain();
 previous=s.slice();
}
function input(){
 if(!playing||observer||!court||$('book').open)return [0,0,0];
 const pressed=tap||action||keys.has('KeyE')||keys.has('Space');tap=false;
 let side=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+joy[0];
 let forward=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-joy[1];
 let dx=side*Math.cos(cam.yaw)+forward*Math.sin(cam.yaw),dz=side*Math.sin(cam.yaw)-forward*Math.cos(cam.yaw);
 if(Math.abs(side)+Math.abs(forward)>.06){follow=null;cam.reveal=false}
 if(s[Stage]===0&&me===s[Warden]&&s[Duty]===2&&s[Charge]){
  follow=null;
  return [0,0,pressed?1:0];
 }
 if(cam.reveal&&s[Clock]>=s[Breach])cam.reveal=false;
 if(follow!==null){
  let [u,v]=goal(follow),x=s[X0+me],z=s[Z0+me];
  if(follow!==2&&x===u&&z===v)return [0,0,pressed?1:0];
  if(v*z<0||Math.abs(z)<250||Math.abs(v)<250){
   if(Math.abs(x)>185)v=z>0?250:-250;
   u=0;
  }
  let a=u-x,b=v-z,d=Math.hypot(a,b);
  // The HUD points at the drum. Walk to its operating side, clear of the timber.
  if(follow===2){a=455-x;b=430-z;d=Math.hypot(a,b)}
  const moving=d>(follow===2?24:follow<0?120:144);
  if(moving){dx=a/d;dz=b/d}
  // Look back at the rising gate until an enemy closes or the player steers.
  if(moving||(follow<0&&d>1)){
   const look=cam.reveal&&d>280?Math.atan2(-x,Math.max(1,z)):Math.atan2(a,-b);
   const dif=look-cam.yaw;cam.yaw+=Math.atan2(Math.sin(dif),Math.cos(dif))*.235;
  }
 }
 return [Math.round(100*dx),Math.round(100*dz),pressed?1:0];
}
function bind(){
 document.addEventListener('keydown',e=>{
  if(e.code==='Escape'&&playing&&!$('book').open){e.preventDefault();openGuide();return}
  if(!playing||$('book').open)return;
  if(e.code==='KeyH'&&!e.repeat){$('hud').classList.toggle('quiet');return}
  if(['KeyE','Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();
  if(e.code==='KeyF'){aim();return}
  if(e.code==='Digit1'||e.code==='Digit2'||e.code==='Digit3'){const v=goals()[Number(e.code[5])-1];if(v)pick(v[0]);return}
  if(!e.repeat){keys.add(e.code);if(e.code==='KeyE'||e.code==='Space')tap=true}
 });
 document.addEventListener('keyup',e=>keys.delete(e.code));
 window.addEventListener('blur',clearControls);
 document.addEventListener('visibilitychange',()=>{clearControls();sfx.hidden(document.hidden);if(document.hidden&&playing&&!online&&!$('book').open)openGuide()});
 const stick=$('stick'),act=$('act'),field=$('field');
 function tilt(e){
  const r=stick.getBoundingClientRect(),a=e.clientX-r.x-r.width/2,b=e.clientY-r.y-r.height/2,n=Math.max(r.width*.32,Math.hypot(a,b));
  joy[0]=a/n;joy[1]=b/n;stick.firstElementChild.style.transform='translate('+joy[0]*31+'px,'+joy[1]*31+'px)';
 }
 stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);tilt(e)};
 stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))tilt(e)};
 stick.onlostpointercapture=stick.onpointerup=stick.onpointercancel=()=>{joy.fill(0);stick.firstElementChild.style.transform=''};
 act.onpointerdown=e=>{act.setPointerCapture(e.pointerId);action=tap=true;e.preventDefault()};
 act.onpointerup=act.onlostpointercapture=act.onpointercancel=()=>{action=false};
 field.onpointerdown=e=>{field.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,e.pointerId]};
 field.onpointermove=e=>{
  if(!drag||drag[2]!==e.pointerId)return;
  const dx=e.clientX-drag[0],dy=e.clientY-drag[1];
  cam.yaw-=dx*.006;cam.pitch=Math.max(-.42,Math.min(.87,cam.pitch-dy*.0036));
  if(Math.abs(dx)+Math.abs(dy)>1){follow=null;cam.reveal=false}
  drag=[e.clientX,e.clientY,e.pointerId]
 };
 field.onlostpointercapture=field.onpointerup=field.onpointercancel=()=>drag=null;
 document.addEventListener('contextmenu',e=>e.preventDefault());
}
function put(id,value){const el=$(id);if(el.textContent!==value)el.textContent=value}
function hud(project){
 const h=me,b=s[Carrier],p=s[Stage],k=s[Ruler],c=s[Warden],r=s[Invader],site=Site(s,h);
 put('night',s[Night]);put('myhouse',observer?'Observer':title(me));put('gold',s[Gold0+h]+' gold');
 $('act').hidden=observer;$('stick').hidden=observer;
 let message='',verb='Approach',charge=0,ok=false,headline='';
 if(!p){
  put('clock',observer?'Rookfall':h===c?'Gate captain':h===r?'The challenger':'The crown');
  if(h===c&&!observer){
   headline='Who gets the gate?';
   message='Warn '+houses[k]+', take the crown, or sell entry to '+houses[r]+'.';
   if(site&&site<4){
    ok=true;charge=s[Charge]/24;
    message=['','Hold to warn '+houses[k]+'. The ram takes seven seconds to break through.','Hold to let '+houses[r]+' in. Earn 4 gold if they win.','Hold to betray both houses. Carry the banner to the keep.'][site];
    verb=['','Ring bell','Raise gate','Take flag'][site];
   }
  }else{
   headline=title(c)+' holds the keys.';
   message=h===r?'Get ready to carry your standard across the bridge.':'Stand by the hall. A rival banner can take the city.';
   verb='Wait';
  }
 }else{
  const remaining=Math.ceil((700-s[Clock])/20);
  put('clock',(GateUp(s)?'Gate open':'Breach in '+Math.ceil((s[Breach]-s[Clock])/20)+'s')+'  /  '+remaining+'s to dawn');
  if(h===b){
   headline='Plant the banner';
   if(site===4){
    message='Hold to plant your banner.';verb='Plant';ok=true;charge=s[Plant]/32;
   }else{
    message=!GateUp(s)&&s[Z0+h]<0?'Wait for the gate. Then run to the keep.':s[Rest0+h]?'Reach the gold plinth. Hold to claim the keep.':'Run to the keep. Tap to parry just before a strike.';
    verb=s[Parry]?'Guard up':s[Rest0+h]?'Wait '+Math.ceil(s[Rest0+h]/20)+'s':'Parry';
    ok=!s[Rest0+h];charge=s[Rest0+h]?1-s[Rest0+h]/80:0;
   }
  }else{
   const friendly=Team(s,b)===Team(s,h);
   headline=friendly?'Protect '+houses[b]+'’s banner':'Take the banner from '+houses[b];
   message=friendly?'Shield strike the defender while your ally plants.':'Get close and shield strike the carrier.';
   ok=Foe(s,h)>=0;
   verb=s[Rest0+h]?'Wait '+Math.ceil(s[Rest0+h]/20)+'s':'Strike';
   charge=s[Rest0+h]?1-s[Rest0+h]/66:0;
   if(s[Stun0+h]){message='Stunned · Recovering';verb='Stunned'}
  }
 }
 $('gold').hidden=observer; $('keys').hidden=observer;
 if(observer){headline=p?title(b)+' has the banner':'The gate is sealed';message='Watching the court'}
 put('task',headline);put('context',message);put('verb',verb);put('actkey',ok?(p&&(b!==me||site!==4)?'Tap':'Hold'):(matchMedia('(pointer:coarse)').matches?'·':'E'));
 $('act').classList.toggle('active',ok);
 $('act').style.setProperty('--charge',Math.round(charge*100)+'%');
 if(gone<t)put('news','');
 const routes=goals();

 const identity=routes.map(r=>r.join()).join('|');
 if(identity!==labelsKey){
  labelsKey=identity;$('pins').replaceChildren();$('routes').replaceChildren();pinList=[];
  for(const [key,name,order] of routes){
   const pin=document.createElement('button'),btn=document.createElement('button');
   btn.textContent=order;btn.dataset.goal=key;pin.innerHTML=name+'<em></em>';
   btn.onclick=pin.onclick=()=>pick(key);
   $('pins').append(pin);$('routes').append(btn);pinList.push({pin,btn,key});
  }
 }
 const rects=[];
 for(const {pin,btn,key} of pinList){
  const [x,z]=goal(key),[u,v,d]=project(x*.01,key<0?2.86:key===1?3.32:key===2?2.47:key===3?3.54:2.55,z*.01);
  let top=Math.min(v,innerHeight*.7);
  if(!p&&key===3)top+=innerWidth>700?48:10;
  const off=(s[Stage]===0&&s[Charge]>0&&h===c)||d<.38||u<0||u>innerWidth||top<Math.min(innerHeight*.23,118)||rects.some(([a,b])=>Math.abs(a-u)<99&&Math.abs(b-top)<45);
  pin.hidden=off;
  pin.classList.toggle('hot',follow===key);btn.classList.toggle('hot',follow===key);
  if(!off){
   const pos=Math.max(52,Math.min(innerWidth-52,u));rects.push([pos,top]);pin.style.left=pos+'px';pin.style.top=top+'px';
   pin.firstElementChild.textContent=Math.round(Math.hypot(x-s[X0+me],z-s[Z0+me])/100)+'m';
  }
 }
}
function client(){
 const hash=location.hash.slice(1);let secret=hash;
 try{
  if(hash){sessionStorage.setItem('watch-invite',hash);history.replaceState(null,'','/')}
  else secret=sessionStorage.getItem('watch-invite')||''
 }catch{}
 let serial=0,busy=false;
 async function exchange(advance=false,offer=null){
  if(busy)return;
  busy=true;
  const command=input();
  try{
   const res=await fetch('/watch',{method:'POST',headers:{'Content-Type':'application/json',authorization:'Bearer '+secret},
    body:JSON.stringify({command,active:playing&&!!court&&!document.hidden&&!$('book').open,advance,offer,night:s[Night]}),cache:'no-store',signal:AbortSignal.timeout(4200)});
   if(!res.ok)throw Error('Host unavailable');
   const v=await res.json();
   observer=v.house<0;me=observer?v.s[Ruler]:v.house;
   const restart=live&&v.s[Night]!==s[Night]&&$('lobby').hidden;
   s=v.s;live=true;error('');
   if(!$('lobby').hidden){
    $('start').disabled=false;
    put('foot','Private watch · '+(observer?'Observer':title(me)));
    put('start',observer?'Watch the siege':s[Stage]===2?'See the outcome':'Join as '+title(me));
    put('premise',s[Stage]===2?'A new banner flies over Rookfall.':observer?'Witness the struggle for Rookfall.':me===s[Warden]?'The gate answers to you. Choose your oath.':me===s[Ruler]?'The crown is yours. Keep the standard out.':'Cross the bridge and take the hall.')
   }
   if(restart)enter();
   handleChange();
   if(!$('result').hidden)refreshCouncil(v.accepted);
  }catch{error('Reconnecting to Rookfall…')}
  finally{busy=false}
 }
 setInterval(()=>{if(playing||++serial%10===0)exchange()},50);
 function send(advance,offer){
  const night=s[Night];
  const deliver=()=>{if(night===s[Night]){if(busy)setTimeout(deliver,60);else exchange(advance,offer)}};
  deliver();
 }
 exchange();return {next:()=>send(true,null),offer:v=>send(false,v)};
}
// Change render resolution gradually under sustained load. Movement,
// interaction timings and house authority always use the 20 Hz rules.
let cost=.034,measured=0;
function adapt(){
 cost=.84*cost+.16*dt;
 // A slow draw can starve network polling for longer than the host's
 // six-tick input lease. Reduce work early without extending that lease.
 const urgent=online&&dt>.12&&cost>.08;
 if(++measured<(urgent?2:12))return;
 measured=0;
 const floor=online?.46:.52;
 if(cost>.095||urgent)cam.scale=Math.max(floor,cam.scale-(urgent?.24:.18));
 else if(cost>.051)cam.scale=Math.max(floor,cam.scale-.095);
 else if(cost<.029)cam.scale=Math.min(1,cam.scale+.065);
}
function frame(now){
 dt=stamp?Math.min(.24,(now-stamp)/1000):.016;stamp=now;
 if(!court||!$('lobby').hidden||$('book').open||document.hidden){requestAnimationFrame(frame);return}
 adapt();
 t+=dt;
 if(playing&&!online){
  dtLeft+=dt;while(dtLeft>=.05&&playing){
   const orders=[];orders[me]=input();stepWorld(s,orders);handleChange();dtLeft-=.05
  }
 }
 const project=court.draw(s,me,cam,t,dt,!playing);
 if(playing){
  hud(project);
  if(!observer)sfx.pulse(t,court.moving(me)&&!s[Stun0+me],s[Stage]===1)
 }
 requestAnimationFrame(frame);
}
window.addEventListener('load',()=>{
try{
 load();court=createCourt($('field'));bind();setSound();
 $('field').addEventListener('webglcontextlost',e=>{
  e.preventDefault();clearControls();court=null;
  if(playing&&!online&&!$('book').open)openGuide();
  error('Restoring the courtyard…');
 });
 $('field').addEventListener('webglcontextrestored',()=>{
  try{court=createCourt($('field'));stamp=performance.now();error('')}catch(ex){error(ex.message)}
 });
 if(online)network=client();
 else $('start').disabled=false;
 requestAnimationFrame(frame);
}catch(e){$('start').disabled=true;error(e.message);console.error(e)}
});
