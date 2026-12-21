const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),events=require('node:events');
const assert=require('node:assert/strict'),{start}=require('../Table/server.cjs'),k=require('../Table/rules.cjs');
(async()=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'king-'));
 let host,url;
 async function boot(){host=start(folder,0);await events.once(host.server,'listening');url='http://127.0.0.1:'+host.server.address().port}
 const req=(i,move,rev)=>fetch(url+(move===undefined?'/king/state':'/king/play'),{
    headers:{authorization:'Bearer '+host.keys[i]},method:move===undefined?'GET':'POST',
    body:move===undefined?undefined:JSON.stringify({move,rev})});
 const read=async i=>(await req(i)).json();
 const order=async (i,m,r)=>assert.equal((await req(i,m,r)).status,200);
 const end=()=>new Promise(ok=>{host.server.close(ok);host.server.closeAllConnections()});
 try{
    await boot();
    assert((await (await fetch(url)).text()).includes('data-net="yes"'));
    assert.equal((await req(-1,2,0)).status,403);
    assert.equal((await req(1,2,0)).status,409);
    const pile=await Promise.all(Array.from({length:16},()=>req(0,3,0)));
    assert.equal(pile.filter(r=>r.status===200).length,1);
    assert.equal(pile.filter(r=>r.status===409).length,15);
    await order(0,2,1);await order(1,2,2);
    assert.equal((await read(2)).s[k.Offer],2);
    await order(2,1,3);
    for(const i of [-1,0,3]) {
      const v=await read(i);
      assert.equal(v.s[k.Offer],-1);assert.equal(v.s[k.Gate],-1);assert.equal(v.s[k.ReedGold],5);
      assert.equal(v.history.length,0);
    }
    assert.equal((await read(1)).s[k.Gate],-1);
    const before=await read(2),keys=host.keys;
    await end();await boot();assert.deepEqual(host.keys,keys);assert.deepEqual(await read(2),before);
    await order(0,0,4);
    const result=await read(-1);assert.equal(result.s[k.Victor],1);assert.equal(result.history.length,1);
    await order(1,0,5);assert.equal((await read(0)).s[k.Crown],1);
    await order(3,0,6);assert.equal((await read(2)).s[k.Target],4);
    console.log('Private orders, competing writes, invitations, observer, restart and succession passed.');
 }finally{if(host?.server.listening)await end();fs.rmSync(folder,{recursive:true,force:true})}
})().catch(err=>{console.error(err);process.exitCode=1});
