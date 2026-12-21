// Nightwatch playtest host. Run only on a trusted network. No external packages.
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {randomBytes, randomInt} = require('node:crypto');
const k = require('./rules.cjs');

function valid(w) {
  const s = w?.s;
  return w?.version === 1 && Array.isArray(w.keys) && w.keys.length === 3 &&
    new Set(w.keys).size === 3 && w.keys.every(x => /^[a-f0-9]{48}$/.test(x)) &&
    Array.isArray(s) && s.length === k.FieldCount && s.every(Number.isSafeInteger) &&
    [s[k.Ruler],s[k.Warden],s[k.Invader]].sort().join() === '0,1,2' &&
    s.slice(k.Mill,k.Fen+1).every(v=>v>=-1 && v<3) &&
    s[k.Appointed]>=-1 && s[k.Appointed]<3 && (s[k.Appointed]<0 || s[k.Appointed]!==s[k.Winner]) &&
    [1,2,3].includes(s[k.Plan]) && s[k.Night] > 0 && s[k.Clock] >= 0 &&
    [0,1,2].includes(s[k.Stage]) && (s[k.Stage] === 0 || [0,1,2].includes(s[k.Carrier])) &&
    (s[k.Stage] !== 2 || [0,1,2].includes(s[k.Winner]));
}

function start(dir=__dirname, port=8124, bind='127.0.0.1', automatic=true) {
  const page = fs.readFileSync(path.join(__dirname,'KING-Nightwatch.html'),'utf8')
    .replace('data-server="no"','data-server="yes"');
  const file = path.join(dir, 'watch.private.json');
  const fresh = !fs.existsSync(file);
  const world = fresh ? {
    version:1, keys:Array.from({length:3},()=>randomBytes(24).toString('hex')), s:[]
  } : JSON.parse(fs.readFileSync(file,'utf8'));
  const s = world.s;
  if (fresh) k.Init(s, randomInt(1,4));
  if (!valid(world)) throw new Error('Incompatible watch.private.json. Preserve the original before restoring a backup.');
  let dirty = fresh;
  let blocked = false;
  function save() {
    if (!dirty) return;
    fs.writeFileSync(file+'.new',JSON.stringify(world),{mode:0o600});
    fs.renameSync(file+'.new',file);
    dirty = false;
  }
  save();
  const seats = [null,null,null];
  let ticks = 0;
  function checkpoint() {
    try { save(); blocked = false; }
    catch { if (!blocked) console.error('Unable to save Nightwatch. Play paused until storage recovers.'); blocked = true; }
  }
  // Lost input stops first. A bot takes over only if another human is still playing.
  function tick() {
    ticks++;
    if (blocked) { if (ticks % 20 === 0) checkpoint(); return; }
    const orders = seats.map(player => {
      if (!player || ticks - player.tick > 50) return null;
      return ticks - player.tick > 6 ? [0,0,0] : player.command;
    });
    if (s[k.Stage] === 2 || !orders.some(Boolean)) { checkpoint(); return; }
    k.stepWorld(s,orders);
    dirty = true;
    if (ticks % 20 === 0 || s[k.Stage] === 2) checkpoint();
  }
  const server = http.createServer(async (req,res) => {
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; font-src data:; img-src data:; script-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'");
    const json = (obj,status=200) => {
      res.writeHead(status,{'Content-Type':'application/json'});
      res.end(JSON.stringify(obj));
    };
    if (req.url === '/' && req.method === 'GET') {
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(page);return;
    }
    if (req.url !== '/watch' || req.method !== 'POST') return json({},404);
    if (blocked) return json({},503);
    const house = world.keys.findIndex(v=>req.headers.authorization === 'Bearer '+v);
    let data;
    try {
      let raw = '';
      for await (const part of req) { raw+=part; if (raw.length > 512) return json({},413); }
      data = JSON.parse(raw);
    } catch { return json({},400); }
    const cmd = data?.command;
    const offer = data?.offer;
    if (offer!=null && (!Array.isArray(offer) || offer.length!==3 ||
        !offer.every(Number.isSafeInteger) || ![0,1].includes(offer[0]))) return json({},400);
    if (!Array.isArray(cmd) || cmd.length !== 3 ||
        !cmd.every(n=>Number.isInteger(n) && Math.abs(n)<=100) || ![0,1].includes(cmd[2]) ||
        typeof data.active !== 'boolean' || typeof data.advance !== 'boolean' ||
        !Number.isSafeInteger(data.night)) return json({},400);
    let accepted = false;
    if (house >= 0 && data.night === s[k.Night]) {
      if (offer) {
        accepted = offer[0]===0 ? k.Buy(s,house,offer[1],offer[2]) : k.Appoint(s,house,offer[1]);
        if (accepted) { dirty = true; checkpoint(); }
        if (blocked) return json({},503);
      } else if (data.advance && k.Next(s,randomInt(1,4))) {
        seats.fill(null); dirty = true; checkpoint();
        if (blocked) return json({},503);
      } else if (data.active && s[k.Stage] !== 2) {
        seats[house] = {tick:ticks,command:cmd};
      }
    }
    const state = s.slice();
    state[k.Plan] = 0;
    state[k.Held] = 0;
    json(offer ? {s:state,house,accepted} : {s:state,house});
  });
  const timer = automatic && setInterval(tick,50);
  server.on('close',()=>{ clearInterval(timer); checkpoint(); });
  server.listen(port,bind,()=>{
    if (require.main !== module) return;
    const url = 'http://'+bind+':'+server.address().port+'/';
    console.log('KING • Nightwatch • Private playtest. Give one link to each house.');
    world.keys.forEach((key,i)=>console.log(['Ash','Reed','Flint'][i]+'  '+url+'#'+key));
    console.log('Observer  '+url+'\nKeep watch.private.json private. Ctrl-C saves and stops.');
  });
  return {server,keys:world.keys.slice(),tick};
}
if (require.main === module) {
  const {server} = start(__dirname,Number(process.env.PORT||8124),process.env.BIND||'127.0.0.1');
  for (const signal of ['SIGINT','SIGTERM']) process.once(signal,()=>server.close());
}
module.exports = {start};
