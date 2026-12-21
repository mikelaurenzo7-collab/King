'use strict';
const assert = require('node:assert/strict');
const k = require('../Watch/rules.cjs');
let seed=123;
const draw=()=>seed=(Math.imul(seed,1664525)+1013904223)>>>0;
const s=[];
k.Init(s,1);
for (let n=0;n<90;n++){
  const c=s[k.Warden];
  s[k.X0+c]=k.SiteX(1+n%3);s[k.Z0+c]=k.SiteZ(1+n%3);
  let rows='';
  for (let frame=0;frame<724;frame++){
    const mask=frame<24?1<<c:draw()%8;
    for(let h=0;h<3;h++){
      if(frame>=24)k.Walk(s,h,draw()%251-125,draw()%251-125);
      const goal=k.BotGoal(s,h);
      rows+=[goal,k.GoalX(s,h,goal),k.GoalZ(s,h,goal),k.BotButton(s,h)].join(' ')+' ';
    }
    k.Step(s,mask);
    rows+=s.join(' ')+' \n';
  }
  for(let h=0;h<3;h++)k.BotCouncil(s,h);
  assert.ok(k.Next(s,1+(n+1)%3));
  process.stdout.write(rows);
}
// Automated houses must be able to approach every site and leave the bridge.
for(let oath=1;oath<=3;oath++){
  k.Init(s,oath);
  for(let j=0;j<900&&s[k.Stage]!==2;j++)k.stepWorld(s,[]);
  assert.equal(s[k.Stage],2);
  assert.equal(s[k.Oath],oath);
  assert.equal(s[k.Plant],32);
}
k.Init(s,3);
s[k.Z2]=900;
for(let i=0;i<24;i++)k.Step(s,4);
for(let j=0;j<110&&s[k.Stage]===1;j++){
  k.stepWorld(s,[null,null,[0,s[k.Z2]<2090?100:0,+(j===23||s[k.Z2]>1970)]]);
}
assert.equal(s[k.Winner],2);
