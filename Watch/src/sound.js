// Rain, wind, footfalls, ironwork, and restrained score synthesized at play time.
function score(){
 let ac,gain,air,noiseBuffer,enabled=true,st=0,note=0,last=0,step=0,gust=0,storm=0;
 function tone(hz,vel,decay,delay=0,type='sine',rise=.012){
  if(!ac||!enabled)return;
  const a=ac.currentTime+delay,osc=ac.createOscillator(),g=ac.createGain();
  osc.type=type;osc.frequency.value=hz;g.gain.setValueAtTime(.0001,a);
  g.gain.exponentialRampToValueAtTime(Math.max(.00011,vel),a+rise);
  g.gain.exponentialRampToValueAtTime(.0001,a+rise+decay);
  osc.connect(g);g.connect(gain);osc.start(a);osc.stop(a+rise+decay+.08);
 }
 function bell(freq=220,delay=0){
  [1,1.49,2.03,2.57,3.87,5.13].forEach((x,i)=>tone(freq*x,.21/(1+i*.85),4.7/(1+i*.24),delay));
 }
 function noiseBurst(low,high,volume,duration,delay=0,attack=.009){
  if(!ac||!enabled||!noiseBuffer)return;
  const src=ac.createBufferSource(),hp=ac.createBiquadFilter(),lp=ac.createBiquadFilter(),g=ac.createGain();
  src.buffer=noiseBuffer;src.loop=true;hp.type='highpass';hp.frequency.value=low;lp.type='lowpass';lp.frequency.value=high;
  const a=ac.currentTime+delay;
  g.gain.setValueAtTime(.00001,a);
  g.gain.exponentialRampToValueAtTime(Math.max(.00011,volume),a+attack);
  g.gain.exponentialRampToValueAtTime(.00001,a+attack+duration);
  src.connect(hp);hp.connect(lp);lp.connect(g);g.connect(gain);src.start(a,Math.random()*3);src.stop(a+attack+duration+.018);
 }
 function start(){
  if(!enabled)return;
  try{
   if(ac){ac.resume().catch(()=>{});return}
   ac=new(window.AudioContext||window.webkitAudioContext)();gain=ac.createGain();gain.gain.value=.39;gain.connect(ac.destination);
   const buf=ac.createBuffer(1,ac.sampleRate*5,ac.sampleRate),ar=buf.getChannelData(0);
   for(let i=0;i<ar.length;i++)ar[i]=(Math.random()-.5)*.34;
   const breeze=ac.createBufferSource();breeze.buffer=buf;breeze.loop=true;air=ac.createBiquadFilter();air.type='lowpass';air.frequency.value=470;
   breeze.connect(air);air.connect(gain);breeze.start();
   noiseBuffer=buf;
   const rain=ac.createBiquadFilter(),rainLevel=ac.createGain();
   rain.type='bandpass';rain.frequency.value=2500;rain.Q.value=.51;rainLevel.gain.value=.27;
   breeze.connect(rain);rain.connect(rainLevel);rainLevel.connect(gain);
   noiseBurst(32,102,.60,3.2,.85,.4);
   ac.resume().catch(()=>{});bell(146.83);
  }catch{enabled=false}
 }
 function toggle(){enabled=!enabled;if(enabled)start();if(gain)gain.gain.setTargetAtTime(enabled?.39:0,ac.currentTime,.03)}
 function footfall(){
  // Alternating, slightly irregular contact avoids an identical repeated sample.
  step++;
  const strength=(step%2?.88:1.02)*(.88+Math.random()*.18);
  noiseBurst(45,490,1.13*strength,.17,0,.006);
  noiseBurst(820,3400,.28*strength,.105,.027,.006);
  tone(77+Math.random()*19,.057*strength,.12,0,'triangle');
  tone(470+Math.random()*135,.014*strength,.065,.029,'triangle');
 }
 function pulse(t,moving,stress){
  if(!enabled||!ac)return;
  if(moving&&t>st){st=t+.27+Math.random()*.025;footfall()}
  // Wind changes in slow gusts instead of cycling a noticeable sample.
  if(t>gust){
   gust=t+4+Math.random()*6;
   if(air)air.frequency.setTargetAtTime(260+Math.random()*420,ac.currentTime,.7);
  }
  // Rare, distant storm energy: do not interrupt dialogue or drown out actions.
  if(t>storm){
   storm=t+21+Math.random()*43;
   noiseBurst(24,128,.43,3.7,.3,1.2);
   tone(42+Math.random()*11,.042,3.2,.35,'sine',.65);
  }
  if(t>last){
   last=t+(stress?1.42:3.74);
   const root=[146.83,110,130.81,98,146.83,164.81,110,98][note++%8];
   tone(root/2,.068,4,0,'triangle',.55);tone(root*.75,.048,4,.12,'sine',.62);
   tone(root*2,.031,2.9,.65);tone(root*3,.011,2.5,1.08);
   if(stress)for(let j=0;j<3;j++)tone(65,.08,.32,j*.47,'triangle');
  }
 }
 function hidden(value){if(ac&&enabled)(value?ac.suspend():ac.resume()).catch(()=>{})}
 return {start,toggle,hidden,on:()=>enabled,pulse,bell,
  catchBar:()=>{
   noiseBurst(240,3800,.84,.14);
   tone(129,.095,.26,0,'triangle');tone(83,.046,.48,.08,'triangle',.19);
   for(let j=0;j<5;j++)tone(185+j*19,.021,.12,.13+j*.086,'triangle',.038);
  },
  chain:()=>{
   noiseBurst(39,164,.72,1.58,.11,.38);
   for(let i=0;i<15;++i){
    const delay=.14+1.55*Math.acos(1-2*i/14)/Math.PI;
    tone(150+i%3*32,.062,.14,delay,'triangle');
    tone(1100+i%4*38,.014,.19,delay);
    noiseBurst(730,4600,.47,.141,delay);
   }
  },
  stopGate:()=>{
   noiseBurst(40,370,1.54,1.04);tone(62,.22,.81,0,'triangle');
   tone(161,.092,.47,.03);tone(512,.032,.52,.068);
  },
  hit:()=>{noiseBurst(360,5800,1.78,.39);tone(81,.32,.24,0,'triangle');tone(542,.082,.54);tone(903,.056,.32,.04)},
  end:()=>{bell(146.83);bell(220,.26);bell(293.66,.6)}};
}
