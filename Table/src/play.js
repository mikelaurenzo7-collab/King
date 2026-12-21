const $=id=>document.getElementById(id), root=$('root'), dlg=$('ledger');
const network=document.documentElement.dataset.net==='yes';
const labels=['Ash','Reed','Flint'], hues=['#97441f','#1f5c53','#3f496a'];
const estates=['Westmill','Highford','Iron Crag','Greyfen','River tolls'];
const crests=[
 '<path d="M30 54Q30 38 17 34L9 27M20 35Q11 21 14 13M23 37Q19 26 23 19M30 54Q30 38 43 34L51 27M40 35Q49 21 46 13M37 37Q41 26 37 19" stroke-width="3.8" stroke-linecap="round" stroke="#fff1cc" fill="none"/>',
 '<path d="M10 47Q15 28 34 29Q42 28 34 22Q29 15 36 12L55 17L40 18Q36 19 43 26Q50 36 32 40L30 56H27L26 41L22 54H19L22 41L7 51Z" fill="#fff1cc"/><circle cx="38" cy="15" r="1.4" fill="#1f5c53"/>',
 '<path d="M10 41L24 15L29 23L35 10L52 41H44L35 24L27 41H20L26 30L24 27L16 41ZM26 46H43L34 55Z" fill="#fff1cc"/>',
 '<path d="M29 15L45 33L29 51L15 33Z" fill="none" stroke="#fff1cc" stroke-width="3"/>'
];
function badge(h,royal=false){
 return '<svg class="badge" viewBox="0 0 60 72" aria-hidden="true"><path d="M2 2H58V34Q58 54 30 70Q2 54 2 34Z" fill="'+(hues[h]||'#645944')+'" stroke="#f9db98" stroke-width="2.5"/><path d="M6 6H54V34Q54 52 30 65Q6 52 6 34Z" fill="none" stroke="#fee7b75e"/>'+(royal?'<path d="M13 20L23 29L30 15L37 29L47 20L43 40H17ZM17 44H43V48H17Z" fill="#ffe4a4"/>':crests[h<0?3:h])+'</svg>'
}
const emblem='<svg width="36" viewBox="0 0 48 34" aria-hidden="true"><path d="M3 5L15 17L24 3L33 17L45 5L40 26H8ZM9 31H39" stroke="currentColor" stroke-width="2.6" fill="none"/></svg>';
let s=[],logbook=[],humans=[true,false,false],draft=[true,true,true],inGame=false,viewer=0,roleKnown=-1,mask=false,artView=false;
let token='',busy=false,permanent=true,stored=null,tid,offline=false;
const SAVE='king.rookfall.private.v1';
const house=i=>i<0?'Free land':'House '+labels[i];
const actor=()=>Owner(s);
const nowKing=()=>s[Phase]===5?s[Victor]:s[Crown];
const btn=(cmd,label,cl='plain')=>'<button type="button" class="'+cl+'" data-do="'+cmd+'">'+label+'</button>';
const intro=()=>'<span class="tag">Rookfall &nbsp; / &nbsp; First playable</span>';
function flash(msg){clearTimeout(tid);$('notice').textContent=msg;tid=setTimeout(()=>$('notice').textContent='',4300)}
function openBook(content){dlg.innerHTML=btn('close','<span aria-label="Close">×</span>','close')+content;if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
function persist(){
 if(network)return;
 stored={s:s.slice(),logbook,humans:humans.slice()};
 try{localStorage.setItem(SAVE,JSON.stringify(stored))}catch{permanent=false}
}
function home(){
 inGame=false;roleKnown=-1;mask=false;
 try{const prev=JSON.parse(localStorage.getItem(SAVE));if(!stored && prev?.s?.length===FieldCount && prev?.humans?.some(Boolean))stored=prev}catch{permanent=false}
 root.innerHTML='<main class="splash"><div class="splashInner"><div class="eyebrow">Rookfall</div><h1>KING</h1><p class="lead">Ride out to claim a province.<br>Leave the gate to someone you trust.</p><div class="stack">'+
 (stored?btn('resume','Continue · Day '+stored.s[Day],'cta')+btn('new','New campaign','ghost'):btn('solo','Play as House Ash','cta')+btn('setup','Choose houses · Pass & play','ghost'))+
 btn('rules','How to play &nbsp; →')+'</div></div><footer>'+intro()+'<span class="tag">'+(permanent?'Local play':'Session only')+'</span></footer></main>';
}
function setup(){
 const count=draft.filter(Boolean).length;
 openBook('<div class="eyebrow">Pass & play</div><h2>Choose your houses</h2><p>Tap a house to switch between a person and the computer. Pass one device for private orders.</p>'+
 labels.map((name,i)=>'<button data-do="pick'+i+'" class="choice" aria-pressed="'+draft[i]+'">'+badge(i)+'<span><span class="title">House '+name+'</span><span class="sub">'+estates[i]+(i===0?' · Holds the crown':'')+'</span></span><span class="tag">'+(draft[i]?'Player':'Computer')+'</span></button>').join('')+
 '<p>'+(stored?'Starting over replaces your local campaign.':'Every house starts with five gold and one estate.')+'</p>'+
 '<button class="cta" data-do="begin" '+(!count?'disabled':'')+'>'+(count?'Begin · '+count+(count===1?' player':' players'):'Choose a player')+'</button>')
}
function rules(){
 openBook('<div class="eyebrow">Field guide</div><h2>Keep your house alive.</h2><p>Rookfall changes hands. You stay with your house. Hold the crown for as many days as you can and build up your estates. There is no final round.</p>'+
 '<p><strong>1 &nbsp; Ride out.</strong> The ruler can take free land, spend two gold to seize a rival estate, or collect three in tolls. Choose another house to command the gate.</p>'+
 '<p><strong>2 &nbsp; Make an offer.</strong> The third house can bluff or send troops with a bribe. The captain sees the offer and can hold, let them in, or try a coup. Talk and bargain before sealing each order.</p>'+
 '<p><strong>3 &nbsp; Read the signal.</strong> The ruler hears the bell either way. Press on with one guard, pay two for a patrol with three guard in total, or turn back with five and lose the expedition. You cannot turn back two days in a row. March costs are never refunded.</p>'+
 '<p><strong>4 &nbsp; Settle.</strong> An attack needs more force than guard. A closed gate stops the rival. A coup brings four force. Even if your capital falls, you take the province if you stayed out.</p>'+
 '<p><strong>Income.</strong> Each house gets one gold plus one per estate at dusk, up to twelve. Promised bribes are included in the cost of an attack. The rival pays even if rejected. Only a successful sale pays the captain.</p>'+
 (network?'<p><strong>Private table.</strong> Everyone with your invitation commands the same house. The first legal order stands. The host can fill a turn for anyone who leaves.</p>':'<p><strong>Local play.</strong> Choose your houses for solo or shared play. Sealed orders are concealed on screen. Use the optional private server in the development kit for separate devices.</p>')+btn('close','Back','cta'));
}
function historyBook(){
 openBook('<div class="eyebrow">Last 30 days</div><h2>The chronicle</h2><p>'+labels.map((n,i)=>n+' · '+s[AshDays+i]+' days').join(' &nbsp; / &nbsp; ')+'</p>'+
 (logbook.length?logbook.map(st=>'<section class="entry"><div class="tag">Day '+st[Day]+'</div><h3>'+outcome(st)+'</h3>'+records(st)+'</section>').join(''):'<p>The first bell has yet to sound.</p>')+btn('close','Back','cta'));
}
function describe(st){
 const ruling=house(st[Crown]),captain=house(st[Captain]),rival=house(st[Suitor]),bid=st[Offer],g=st[Gate],choice=st[Response];
 let attack=bid===0?rival+' staged a feint.':rival+' offered '+Gift(bid)+' gold and sent '+Might(bid)+' force.';
 let action=[captain+' barred the gate and earned 1 gold.',captain+' opened the gate. '+(st[Bribe]?'The deal paid '+st[Bribe]+' gold.':'The watch fined the captain 1 gold.'),captain+' spent 5 gold to seize the city.'][g];
 let fight=[ruling+' pressed on.',ruling+' sent a patrol.',ruling+' turned back.'][choice]+' '+(g===0?'No one crossed.':st[Force]+' force against '+st[Guard]+' guard.');
 if(!bid && choice===2)fight+=' The feint earned 2 gold.';
 const exp=choice===2?'The expedition was abandoned.':st[Target]===4?ruling+' collected 3 gold in tolls.':ruling+' took '+estates[st[Target]]+'.';
 return [attack,action,fight,exp];
}
function records(st){return '<div class="record">'+describe(st).map(line=>'<div>'+line+'</div>').join('')+'</div>'}
function outcome(st){return house(st[Victor])+(st[Victor]===st[Crown]?' holds.':' takes the crown.')}
function houses(){
 const ruler=nowKing();
 return '<div class="houses">'+labels.map((n,i)=>'<div class="house">'+badge(i)+'<div><div class="title">'+n+(i===ruler?' <span class="gold" aria-label="Crown">♛</span>':'')+'</div><span class="sub">'+s[AshGold+i]+' gold · +'+YieldFor(s,i)+'</span></div></div>').join('')+'</div>';
}
function map(){
 const lines=['M49 50Q40 40 36 40T22 26','M49 50Q55 44 65 43T78 28','M49 50Q39 50 33 60T22 75','M49 50Q63 60 65 68T78 75'];
 const places=[[22,26],[78,28],[22,75],[78,75],[49,50]];
 return '<div class="map"><svg class="roads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+lines.map((d,i)=>'<path d="'+d+'" stroke="'+(s[Target]===i?'#91341a':'#634322aa')+'" stroke-width="'+(s[Target]===i?'1.2':'.52')+'" stroke-dasharray="1.5 1" fill="none"/>').join('')+'</svg>'+
 places.map(([x,y],i)=>{
  const fort=i===4,h=fort?nowKing():s[Mill+i],name=fort?'Rookfall':estates[i];
  const canFocus=i<4 && s[Phase]===0 && (!network || viewer===actor()) && h!==actor();
  const node=canFocus?'button':'div';
  return '<'+node+(canFocus?' data-do="loc'+i+'"':'')+' class="place '+(fort?'fort':s[Target]===i?'target':'')+'" style="left:'+x+'%;top:'+y+'%" aria-label="'+name+', '+house(h)+'">'+badge(h,fort)+'<span class="label">'+name+'</span></'+node+'>'
 }).join('')+'</div>'
}
function art(){
 const p=s[Phase];
 let face=(p===3?'captain':p===4 || (p===5 && s[Gate]!==0)?'siege':'cap');
 return '<div class="frame">'+(artView?'<div class="art '+face+'"></div>':map())+btn('art',artView?'View map':'View scene','switch')+'</div>'
}
const titles=['Choose your march.','Who gets the keys?','Name your price.','You hold the gate.','The bell is ringing.',''];
function story(){
 const c=house(s[Crown]),a=house(s[Captain]),r=house(s[Suitor]),bid=s[Offer],goal=estates[s[Target]];
 switch(s[Phase]){
 case 0:return 'Each estate pays one gold a day. Ride out to take land, or collect tolls on the river.';
 case 1:return 'You’re leaving Rookfall for '+(s[Target]===4?'the toll road':goal)+'. One house will hold the gate. The other can try to buy it.';
 case 2:return c+' has ridden out. '+a+' holds the gate. '+(s[Tired]?'The ruler cannot ride back today.':'Send a private offer, or make the ruler chase a rumor.');
 case 3:return bid===0?r+' sent riders with empty banners. The throne could still be yours.':r+' offers you '+Gift(bid)+' gold if you let '+Might(bid)+' force through and the city falls. '+(s[Tired]?'The ruler’s horses are spent.':c+' can still turn back.');
 case 4:return a+' has the keys. '+(s[Tired]?'Your horses are still spent from yesterday’s retreat.':'Is the bell a warning, a bluff, or a signal to open the gate?');
 case 5:return s[Victor]===s[Crown]?'The same banner flies over Rookfall at dusk.':'The gate changed hands. Your estates and treasury travel with your house.';
 }
}
function orders(){
 switch(s[Phase]){
 case 0:return estates.map((name,i)=>[i,(i===4?'Collect tolls':'Take '+name),i===4?'Gain 3 gold if you stay out.':s[Mill+i]<0?'Free land · Earn 1 gold a day.':'Seize an estate from '+house(s[Mill+i])+'.',i===4?'+3 gold':s[Mill+i]<0?'Free':'2 gold']).filter(([i])=>i===4 || s[Mill+i]!==s[Crown]);
 case 1:return labels.map((n,i)=>[i,'Trust '+house(i),house(3-i-s[Crown])+' will be your rival.',s[AshGold+i]+' gold']).filter(([i])=>i!==s[Crown]);
 case 2:return [[0,'Light false fires',s[Tired]?'Save your gold. The ruler cannot turn back.':'Gain 2 gold if the ruler turns back.','Free'],[1,'Send a raiding party','3 force · Offer the captain 2 gold.','3 gold'],[2,'Buy the captain','3 force · Offer the captain 4 gold.','5 gold'],[3,'March the army','5 force · Offer the captain 1 gold.','5 gold']];
 case 3:return [[0,'Bar the gate','Stay loyal and earn 1 gold.','+1 gold'],[1,'Open the gate','Gain '+Gift(s[Offer])+' if they win. Lose 1 if they fail.','Sell out'],[2,'Take the crown','Turn your own guard on the keep. 4 force.','5 gold']].filter(([i])=>i!==1 || s[Offer]>0);
 case 4:return [[0,'Press on','Finish the expedition with a thin watch.','1 guard'],[1,'Send a patrol','Spend 2 gold and finish the expedition.','3 guard'],[2,'Ride home','Keep the crown. Lose the prize and rest your horses tomorrow.','5 guard']];
 }
}
function panel(){
 const p=s[Phase],h=actor(),mine=!network||h===viewer,host=network&&viewer===3;
 const tag=p===5?'At dusk · Day '+s[Day]:house(h)+'  /  '+['Ruler','Ruler','Rival','Captain','Ruler'][p];
 const start='<section class="panel" aria-live="polite"><div class="eyebrow">'+tag+'</div>';
 const stand=host?btn('m0','Fill this turn','ghost')+'<p class="helper">Default order · '+['Collect tolls','Choose the next house','Feint','Bar the gate','Press on','Advance'][p]+'</p>':'';
 if(p===5)return start+'<h2>'+outcome(s)+'</h2><p>'+story()+'</p>'+records(s)+(mine?btn('m0','Begin day '+(s[Day]+1)+' &nbsp; →','cta'):host?stand:'<p class="helper">'+house(h)+' calls the next day.</p>')+'</section>';
 if(!mine)return start+'<h2>Awaiting '+house(h)+'.</h2><p>'+['The ruler is choosing an expedition.','The ruler is choosing a captain.','The rival is preparing a private order.','The captain is at the winch.','The bell rings. The ruler must decide.'][p]+'</p><div class="moves">'+stand+'</div><p class="helper">You are '+(viewer<0?'watching the valley':viewer===3?'hosting this table':'with '+house(viewer))+'. This view updates as each order arrives.</p></section>';
 return start+'<h2>'+titles[p]+'</h2><p>'+story()+'</p><div class="moves">'+orders().map(([i,label,desc,cost])=>{
 const can=Legal(s,h,i);
 return '<button class="move" data-do="m'+i+'" data-rev="'+s[Revision]+'" '+(can?'':'disabled')+'><span class="moveLine"><span class="title">'+label+'</span><span class="pay">'+(can?cost:p===4 && i===2?'Horses resting':'Need '+Toll(s,i)+' gold')+'</span></span><span class="sub">'+desc+'</span></button>'
 }).join('')+'</div><div class="helper">'+[
 'March costs are paid now. You can still win land if the city falls.',
 'A captain with 5 gold can mount a coup. A poorer one can still sell you out.',
 'The price includes the bribe. Pay even if refused.',
 'Force must beat guard. The order stays secret until dusk. '+(s[Tired]?'The ruler has only 1 or 3 guard today.':'The ruler can bring 1, 3 or 5 guard.'),
 'Ties favor the defender. A raid brings 3 force, a coup 4, a full army 5.'
 ][p]+'</div></section>'
}
function show(){
 if(!inGame)return;
 const h=actor();
 if(mask){
  root.innerHTML='<section class="handoff"><div>'+badge(h)+'<span class="tag">Private order · Day '+s[Day]+'</span><h2>Pass to '+house(h)+'</h2><p>Only the next player should see the order.</p>'+btn('unmask','I’m '+house(h),'cta')+btn('home','Main menu')+'</div></section>';
  return;
 }
 const who=network?(viewer===3?'Host':viewer<0?'Observer':house(viewer)):humans.filter(Boolean).length===1?house(humans.indexOf(true)):'Pass & play';
 root.innerHTML='<header>'+btn(network?'rules':'home',emblem+'KING','word')+'<span class="tag">Day '+s[Day]+'</span><nav>'+btn('history','Chronicle')+btn('rules','Rules')+(network?'':btn('home','Menu'))+'</nav></header>'+
 '<main class="main"><section class="land">'+houses()+art()+'<div class="legend"><span>'+who+'</span><span>'+(network?offline?'Reconnecting…':'Private table':permanent?'Saved locally':'Session only')+'</span></div></section>'+panel()+'</main>';
}
function autoOrder(){
 const h=actor(),v=[];Project(s,h,v);
 const choose=arr=>{const pool=arr.filter(m=>Legal(v,h,m));return pool[Math.floor(Math.random()*pool.length)]};
 switch(v[Phase]){
 case 0:return choose([0,1,2,3,0,1,2,3,4]);
 case 1:return choose([0,1,2,...humans.map((human,i)=>human?i:h)]);
 case 2:return choose([0,1,1,2,2,3,3]);
 case 3:return v[Offer]===0?choose([0,0,2]):v[Offer]===2?choose([0,1,1,1,1,2]):choose([0,0,1,1,2]);
 case 4:return choose([0,0,0,1,1,2]);
 default:return 0;
 }
}
function changed(){
 artView=s[Phase]>=3;
 window.scrollTo(0,0);show()
}
function advance(){
 while(s[Phase]!==5 && !humans[actor()]){
   const move=autoOrder();if(!Apply(s,actor(),move,s[Revision]))throw Error('Illegal computer order')
 }
 if(s[Phase]===5 && logbook[0]?.[Day]!==s[Day])logbook=[s.slice(),...logbook].slice(0,30);
 persist();
 mask=!!(s[Phase]!==5 && humans.filter(Boolean).length>1 && roleKnown!==actor());
 if(!mask)roleKnown=s[Phase]===5?-1:actor();
 changed()
}
function begin(restore=false){
 if(restore){s=stored.s.slice();logbook=stored.logbook.slice();humans=stored.humans.slice()}
 else {s=[];Init(s);logbook=[];humans=draft.slice()}
 inGame=true;roleKnown=-1;advance();
}
async function sync(move,rev){
 if(busy)return;
 busy=true;
 try{
  const cmd=move!==undefined;
  const res=await fetch(cmd?'/king/play':'/king/state',{method:cmd?'POST':'GET',headers:{authorization:'Bearer '+token},body:cmd?JSON.stringify({rev,move}):undefined,cache:'no-store',signal:AbortSignal.timeout(7500)});
  if(!res.ok && res.status!==409)throw Error('Server unavailable');
  const snap=await res.json();
  if(res.status===409)flash('Another order arrived first. The table has updated.');
  if(snap.s[Revision]!==s[Revision] || viewer!==snap.viewer || offline){
   viewer=snap.viewer;s=snap.s;logbook=snap.history;offline=false;inGame=true;changed()
  }
 }catch{if(!offline){offline=true;show();flash('Connection lost. Reconnecting to the realm…')}}
 finally{busy=false}
}
dlg.addEventListener('close',()=>{if(!dlg.open)dlg.replaceChildren()});
document.addEventListener('click',ev=>{
 const el=ev.target.closest('button[data-do]');if(!el||el.disabled)return;
 const a=el.dataset.do;
 if(a==='close')return dlg.close();
 if(a==='rules')return rules();
 if(a==='history')return historyBook();
 if(a.startsWith('loc')){
  const option=document.querySelector('[data-do="m'+a.slice(-1)+'"]');
  if(option?.disabled)return flash('You need 2 gold to march here.');
  if(option){option.focus();option.classList.add('lit');setTimeout(()=>option.classList.remove('lit'),1400)}
  return
 }
 if(a==='art'){artView=!artView;document.querySelector('.frame').outerHTML=art();document.querySelector('.switch').focus({preventScroll:true});return}
 if(a==='home'&&!network)return home();
 if(a==='resume'&&!network)return begin(true);
 if(a==='solo'&&!network){draft=[true,false,false];return begin()}
 if((a==='new'||a==='setup')&&!network){draft=[true,true,true];return setup()}
 if(a.startsWith('pick')){const i=Number(a.slice(-1));draft[i]=!draft[i];setup();dlg.querySelector('[data-do="'+a+'"]').focus({preventScroll:true});return}
 if(a==='begin'&&!network){dlg.close();return begin()}
 if(a==='unmask'){roleKnown=actor();mask=false;return show()}
 if(/^m[0-4]$/.test(a)&&!mask){
  const m=Number(a[1]),rev=Number(el.dataset.rev??s[Revision]);
  if(network)return sync(m,rev);
  if(Apply(s,actor(),m,rev))advance();
 }
});
if(network){
 const fragment=location.hash.slice(1);
 token=fragment;
 try{
  if(fragment){sessionStorage.setItem('king-invite',fragment);history.replaceState(null,'',location.pathname)}
  else token=sessionStorage.getItem('king-invite')||''
 }catch{}
 root.innerHTML='<section class="handoff"><h2>Joining Rookfall…</h2></section>';sync();setInterval(()=>sync(),1250)
}else home();
