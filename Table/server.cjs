// Optional private playtest host. Node 20+ / no package installation.
'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const { randomBytes }=require('node:crypto');
const k=require('./rules.cjs');
const key=()=>randomBytes(24).toString('hex');
const names=['Ash','Reed','Flint','Observer / host'];
function start(dir=__dirname,port=8123,bind='127.0.0.1'){
  const save=path.join(dir,'rookfall.private.json');
  const page=fs.readFileSync(path.join(__dirname,'KING-Rookfall.html'),'utf8').replace('data-net="no"','data-net="yes"');
  const commit=w=>{fs.writeFileSync(save+'.new',JSON.stringify(w),{mode:0o600});fs.renameSync(save+'.new',save)};
  let world;
  if(fs.existsSync(save)){
    world=JSON.parse(fs.readFileSync(save,'utf8'));
    if(world.version!==1 || world.s.length!==k.FieldCount || !world.s.every(Number.isInteger) || world.keys.length!==4) throw new Error('Incompatible save. Preserve it and check the version.');
  } else {
    world={version:1,keys:[key(),key(),key(),key()],s:[],history:[]};k.Init(world.s);commit(world);
  }
  const server=http.createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; font-src data:; img-src data:; script-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'");
    const json=(obj,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(obj))};
    if(req.url==='/' && req.method==='GET'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(page);return}
    const viewer=world.keys.indexOf(String(req.headers.authorization||'').replace(/^Bearer /,''));
    const view=()=>{const s=[];k.Project(world.s,viewer,s);return {s,viewer,history:world.history}};
    if(req.url==='/king/state' && req.method==='GET') return json(view());
    if(req.url!=='/king/play' || req.method!=='POST') return json({},404);
    if(viewer<0) return json({},403);
    try{
      let data='';for await (const chunk of req){data+=chunk;if(data.length>1024) return json({},413)}
      const cmd=JSON.parse(data);
      if(!cmd || !Number.isInteger(cmd.rev) || !Number.isInteger(cmd.move)) return json({},400);
      const s=world.s.slice();
      let actor=viewer,move=cmd.move;
      if(viewer===3){
        // The host has no access to sealed choices. It may fill an absent turn
        // using a pre-defined public default. Human orders always race by revision.
        actor=k.Owner(s);
        move=[4,(s[k.Crown]+1)%3,0,0,0,0][s[k.Phase]];
      }
      if(!k.Apply(s,actor,move,cmd.rev)) return json(view(),409);
      const updated={...world,s};
      if(s[k.Phase]===5) updated.history=[s,...world.history].slice(0,30);
      commit(updated);world=updated;return json(view());
    }catch(err){if(err instanceof SyntaxError)return json({},400);console.error('Order could not be saved');return json({},500)}
  });
  server.listen(port,bind,()=>{
    if(require.main===module){
      const url='http://'+bind+':'+server.address().port+'/';
      console.log('KING • Private test only. The bare address is a public view. Share each secret link only with its house.');
      world.keys.forEach((v,i)=>console.log(names[i]+'  '+url+'#'+v));
      console.log('Ctrl-C stops the host. The realm persists in rookfall.private.json.');
    }
  });
  return {server,keys:[...world.keys]};
}
if(require.main===module) start(__dirname, Number(process.env.PORT||8123),process.env.BIND||'127.0.0.1');
module.exports={start};
