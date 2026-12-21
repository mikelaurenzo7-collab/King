'use strict';
const {once}=require('node:events');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const assert=require('node:assert/strict');
const {start}=require('../Watch/host.cjs');
const k=require('../Watch/rules.cjs');

async function run(){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'king-watch-'));
  let host,url;
  async function launch(){
    host=start(dir,0,'127.0.0.1',false);
    await once(host.server,'listening');
    url='http://127.0.0.1:'+host.server.address().port;
  }
  const close=async()=>{host.server.close();await once(host.server,'close')};
  const tick=n=>{for(let j=0;j<n;j++)host.tick()};
  async function send(h=-1,command=[0,0,0],active=false,advance=false,night=1,status=200){
    const res=await fetch(url+'/watch',{method:'POST',headers:{
      authorization:'Bearer '+(host.keys[h]||'invalid'),'content-type':'application/json'
    },body:JSON.stringify({house:2,command,active,advance,night})});
    assert.equal(res.status,status);
    const v=await res.json();
    if(status===200){
      assert.deepEqual(Object.keys(v).sort(),['house','s']);
      assert.equal(v.house,h);
      assert.equal(v.s[k.Plan],0);
      assert.equal(v.s.length,k.FieldCount);
    }
    return v.s;
  }
  try{
    await launch();
    const keys=host.keys.slice(), home=await (await fetch(url)).text();
    assert.ok(home.includes('data-server="yes"'));
    assert(!keys.some(key=>home.includes(key)));
    assert.equal(new Set(keys).size,3);
    const original=await send();
    await send(-1,[50,0,1],true,true);
    await send(2,[101,0,1],true,false,1,400);
    await send(0,[0,0,2],true,false,1,400);
    await send(1,[0,0],true,false,1,400);
    await send(2,[4.5,0,1],true,false,1,400);
    await send(2,[100,0,1],true,false,0);
    tick(120);
    assert.deepEqual(await send(),original);
    // Keep a human at each house. Walk the captain up to the banner.
    const order=async cmd=>Promise.all([send(0,[0,0,0],true),send(1,[0,0,0],true),send(2,cmd,true)]);
    for(let i=0;i<4;i++){await order([0,-100,0]);tick(5)}
    assert.equal(k.Site(await send(),2),3);
    for(let i=0;i<4;i++){await order([0,0,1]);tick(6)}
    const breach=await send();
    assert.equal(breach[k.Oath],3);assert.equal(breach[k.Carrier],2);
    await close();await launch();
    assert.deepEqual(host.keys,keys);assert.deepEqual(await send(),breach);
    tick(100);assert.deepEqual(await send(),breach);
    for(let i=0;i<12;i++){await order([0,100,0]);tick(5)}
    for(let i=0;i<8;i++){await order([0,0,1]);tick(5)}
    const end=await send(-1,[0,0,0],true,true);
    assert.equal(end[k.Stage],2);assert.equal(end[k.Winner],2);assert.equal(end[k.Gold2],2);
    for(let i=0;i<3;i++)assert.deepEqual(await send(i),end);
    async function council(h,offer,night=1){
      const res=await fetch(url+'/watch',{method:'POST',headers:{authorization:'Bearer '+(host.keys[h]||'invalid')},
        body:JSON.stringify({night,active:false,advance:false,command:[0,0,0],offer})});
      return res.json();
    }
    assert.equal((await council(-1,[1,1,0])).accepted,false);
    assert.equal((await council(0,[1,1,0])).accepted,false);
    assert.equal((await council(2,[1,2,0])).accepted,false);
    assert.equal((await council(2,[0,0,-1],0)).accepted,false);
    const attempts=await Promise.all(Array.from({length:8},()=>council(2,[0,0,-1])));
    assert.equal(attempts.filter(x=>x.accepted).length,1);
    await close();await launch();
    assert.equal((await send())[k.Mill],2);
    assert.equal((await send())[k.Gold2],0);
    await Promise.all([0,1,2].map(i=>send(i,[0,0,0],false,true)));
    const next=await send();assert.equal(next[k.Night],2);assert.equal(next[k.Ruler],2);
    await send(0,[100,0,1],true,true,1);tick(140);assert.deepEqual(await send(),next);
    // A disconnected input expires. Empty court pauses. Another house resumes
    // and then the missing captain is replaced by a bot.
    await send(0,[100,0,1],true,false,2);tick(60);
    const paused=await send();assert.equal(paused[k.X0],6*29);tick(200);
    assert.deepEqual(await send(),paused);
    for(let i=0;i<27;i++){await send(2,[0,0,0],true,false,2);tick(5)}
    assert.equal((await send())[k.Stage],1);
    await close();
    const file=path.join(dir,'watch.private.json');
    fs.writeFileSync(file,'{"version":0}');
    assert.throws(()=>start(dir,0,'127.0.0.1',false),/Incompatible/);
    assert.equal(fs.readFileSync(file,'utf8'),'{"version":0}');
    console.log('Nightwatch host passed three houses, observer, stale requests, bot relief, restart and handoff.');
  } finally {
    if(host?.server.listening)await close();
    fs.rmSync(dir,{force:true,recursive:true});
  }
}
run().catch(e=>{console.error(e);process.exitCode=1});
