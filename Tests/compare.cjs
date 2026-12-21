const k=require('../Table/rules.cjs'), assert=require('node:assert/strict');
const s=[];k.Init(s);let seed=7139;
for(let t=0;t<6000;t++) {
    let m=0;do {seed=(Math.imul(seed,1664525)+1013904223)>>>0;m=seed%5} while(!k.Legal(s,k.Owner(s),m));
    assert.equal(k.Apply(s,k.Owner(s),m,s[k.Revision]),true);
    console.log(s.join(' ')+' ');
}
