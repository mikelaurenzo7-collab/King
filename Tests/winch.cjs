'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const k=require('../Watch/rules.cjs');
const scope=vm.createContext({...k});
for(const script of ['winch','armour','rookfall','geometry']){
  vm.runInContext(fs.readFileSync(__dirname+'/../Watch/src/'+script+'.js','utf8'),scope);
}
const s=[];
for(let site=1;site<=3;site++){
  k.Init(s,site);
  s[k.X2]=k.SiteX(site);s[k.Z2]=k.SiteZ(site);
  for(let tick=1;tick<=170;tick++){
    k.Step(s,tick<=24?4:0);
    const p=scope.winchPose(s);
    const v=[p.angle,p.lift,p.grip,p.time,s[k.X2]*.01,s[k.Z2]*.01];
    console.log(...v.map(n=>Math.sign(n)*Math.round(Math.abs(n)*1e6)||0),+p.active);
  }
}
// Sample the same triangle builder as the web renderer and rig exporter.
const geo=scope.forgeCourt(),planted={};
for(let frame=0;frame<=72;frame++){
  geo.reset();
  const t=frame/60,turn=scope.turnPose(t);
  const a=turn.angle,sin=Math.sin(a),cos=Math.cos(a);
  const x=4.05+1.1*sin+.5*cos,z=3.2+1.1*cos-.5*sin;
  const joints=new Map();
  geo.knight(x,z,a-Math.PI/2,2,0,0,false,false,0,t,0,true,turn,(name,p,q)=>{
    const len=Math.hypot(...p.map((v,i)=>v-q[i]));
    const expected={thigh:.442,shin:.443,upper_arm:.307,forearm:.301}[name.split('.')[0]];
    if(expected)assert.ok(Math.abs(len-expected)<1e-6,name);
    joints.set(name,p);
  });
  assert.equal(joints.size,18);
  for(const [side,r] of [['L',1.32],['R',.88]]){
    const [u,y,v]=joints.get('hand.'+side);
    if(t>=.6)assert.ok(Math.hypot(u-4.05-r*sin,y-1.24,v-3.2-r*cos)<1e-6);
    const ankle=joints.get('foot.'+side);
    if(ankle[1]>.09901)delete planted[side];
    else{
      const base=planted[side]??=ankle;
      assert.ok(Math.hypot(...base.map((coord,i)=>coord-ankle[i]))<1e-5);
    }
  }
  geo.capstan(a);
  assert.ok(geo.block().every(Number.isFinite));
}
