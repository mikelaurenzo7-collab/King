// Modal bells, bowed fifths, wind, chain and footsteps generated at play time.
function score(){
 let ac,gain,air,enabled=true,st=0,note=0,last=0;
 function tone(hz,vel,decay,delay=0,type='sine',rise=.012){
  if(!ac||!enabled)return;
  const a=ac.currentTime+delay,osc=ac.createOscillator(),g=ac.createGain();
  osc.type=type;osc.frequency.value=hz;g.gain.setValueAtTime(.0001,a);
  g.gain.exponentialRampToValueAtTime(vel,a+rise);g.gain.exponentialRampToValueAtTime(.0001,a+rise+decay);
  osc.connect(g);g.connect(gain);osc.start(a);osc.stop(a+rise+decay+.08);
 }
 function bell(freq=220,delay=0){
  [1,1.49,2.03,2.57,3.87,5.13].forEach((x,i)=>tone(freq*x,.21/(1+i*.85),4.7/(1+i*.24),delay));
 }
 function start(){
  if(!enabled)return;
  try{
   if(ac){ac.resume().catch(()=>{});return}
   ac=new(window.AudioContext||window.webkitAudioContext)();gain=ac.createGain();gain.gain.value=.43;gain.connect(ac.destination);
   const buf=ac.createBuffer(1,ac.sampleRate*5,ac.sampleRate),ar=buf.getChannelData(0);
   for(let i=0;i<ar.length;i++)ar[i]=(Math.random()-.5)*.34;
   const breeze=ac.createBufferSource();breeze.buffer=buf;breeze.loop=true;air=ac.createBiquadFilter();air.type='lowpass';air.frequency.value=590;
   breeze.connect(air);air.connect(gain);breeze.start();ac.resume().catch(()=>{});bell(146.83);
  }catch{enabled=false}
 }
 function toggle(){enabled=!enabled;if(enabled)start();if(gain)gain.gain.setTargetAtTime(enabled?.43:0,ac.currentTime,.03)}
 function pulse(t,moving,stress){
  if(!enabled||!ac)return;
  if(moving&&t>st){
   st=t+.32;tone(94,.088,.11);tone(133,.036,.09,.02,'triangle');
  }
  if(t>last){
   last=t+(stress?1.42:3.74);
   const root=[146.83,110,130.81,98,146.83,164.81,110,98][note++%8];
   tone(root/2,.092,4,0,'triangle',.55);tone(root*.75,.073,4,.12,'sine',.62);
   tone(root*2,.049,2.9,.65);tone(root*3,.017,2.5,1.08);
   if(stress)for(let j=0;j<3;j++)tone(65,.102,.32,j*.47,'triangle');
  }
 }
 function hidden(value){
  if(ac&&enabled)(value?ac.suspend():ac.resume()).catch(()=>{});
 }
 return {start,toggle,hidden,on:()=>enabled,pulse,bell,
  chain:()=>{for(let i=0;i<12;++i){tone(150+i%3*32,.069,.14,i*.106,'triangle');tone(1100+i%4*38,.015,.19,i*.106)}},
  hit:()=>{tone(81,.32,.24,0,'triangle');tone(542,.082,.54);tone(903,.056,.32,.04)},
  end:()=>{bell(146.83);bell(220,.26);bell(293.66,.6)}};
}
