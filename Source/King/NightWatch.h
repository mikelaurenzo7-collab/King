#pragma once

// The authoritative clock advances at 20 Hz. Positions are centimetres.
// X points right from the keep. Z points inward from the portcullis.
// Keep this subset portable. Table/emit_rules.py emits the same functions for JS.
namespace NightWatch
{
enum Field
{
    Night, Stage, Clock, Ruler, Warden, Invader, Oath, Duty, Charge, Carrier, Plant,
    Breach, LastHit, LastTarget, Winner, Reward, Plan, Sequence,
    Gold0, Gold1, Gold2, Reigns0, Reigns1, Reigns2,
    X0, X1, X2, Z0, Z1, Z2, Stun0, Stun1, Stun2, Rest0, Rest1, Rest2,
    Safety0, Safety1, Safety2, Parry, Held,
    Mill, Ford, Crag, Fen, Purchased, Appointed, FieldCount
};
// Stage 0 = free movement before the oath, 1 = live breach, 2 = resolved.
// Oath 1 = sound the bell, 2 = sell the gate, 3 = seize the house standard.
inline int Limit(int n,int lo,int hi) { return n<lo?lo:(n>hi?hi:n); }
inline int AbsValue(int n) { return n<0?-n:n; }
inline int DistSq(int x,int z,int u,int v)
{
    int dx=x-u;
    int dz=z-v;
    return dx*dx+dz*dz;
}
inline int Within(const int* s,int h,int x,int z,int radius)
{
    return DistSq(s[X0+h],s[Z0+h],x,z)<=radius*radius?1:0;
}
inline int SiteX(int site) { return site==1?-470:(site==2?405:0); }
inline int SiteZ(int site) { return site==1?355:(site==2?320:(site==3?790:2180)); }
inline int Site(const int* s,int h)
{
    for(int n=1;n<=4;++n) if(Within(s,h,SiteX(n),SiteZ(n),215)) return n;
    return 0;
}
inline int Team(const int* s,int h)
{
    if(h!=s[Warden]) return h;
    if(s[Oath]==1) return s[Ruler];
    if(s[Oath]==2) return s[Invader];
    return h;
}
inline void Prepare(int* s,int plan)
{
    s[Stage]=0; s[Clock]=0; s[Charge]=0; s[Oath]=0; s[Duty]=0; s[Plant]=0;
    s[Parry]=0; s[Held]=0; s[Purchased]=0; s[Appointed]=-1;
    s[Carrier]=-1; s[LastHit]=-100; s[LastTarget]=-1; s[Breach]=0;
    s[Winner]=-1; s[Reward]=0; s[Plan]=Limit(plan,1,3);
    int k=s[Ruler]; int c=s[Warden]; int r=s[Invader];
    s[X0+k]=-360; s[Z0+k]=1870;
    s[X0+c]=0; s[Z0+c]=1490;
    s[X0+r]=0; s[Z0+r]=-1480;
    for(int h=0;h<3;++h) { s[Stun0+h]=0; s[Rest0+h]=0; s[Safety0+h]=0; }
    ++s[Sequence];
}
inline void Init(int* s,int plan)
{
    for(int i=0;i<FieldCount;++i) s[i]=0;
    for(int j=Mill;j<=Fen;++j) s[j]=-1;
    s[Night]=1; s[Ruler]=0; s[Warden]=2; s[Invader]=1;
    Prepare(s,plan);
}
// Deeds are public. Each house can acquire at most one estate per night.
// The previous owner receives compensation. The stated owner must still match.
inline int Holdings(const int* s,int h)
{
    int count=0;
    for(int i=Mill;i<=Fen;++i) if(s[i]==h) ++count;
    return count;
}
inline int Price(int owner) { return owner<0?2:5; }
inline bool Buy(int* s,int h,int estate,int expected)
{
    if(s[Stage]!=2 || h<0 || h>=3 || estate<0 || estate>3 || (s[Purchased]&(1<<h))) return false;
    int owner=s[Mill+estate];
    if(owner!=expected || owner==h || s[Gold0+h]<Price(owner)) return false;
    s[Gold0+h]-=Price(owner);
    if(owner>=0) s[Gold0+owner]+=2;
    s[Mill+estate]=h;
    s[Purchased]|=1<<h;
    ++s[Sequence];
    return true;
}
inline int CaptainNext(const int* s)
{
    if(s[Appointed]>=0) return s[Appointed];
    return s[Winner]==s[Warden]?s[Ruler]:s[Warden];
}
inline bool Appoint(int* s,int h,int candidate)
{
    if(s[Stage]!=2 || h!=s[Winner] || candidate==h || candidate<0 || candidate>2) return false;
    s[Appointed]=candidate;
    ++s[Sequence];
    return true;
}
inline void BotCouncil(int* s,int h)
{
    if(s[Stage]!=2 || h<0 || h>=3) return;
    if(h==s[Winner] && s[Appointed]<0 && s[Oath]!=1 && h==s[Ruler])
        Appoint(s,h,s[Invader]);
    for(int j=0;j<4;++j)
    {
        int estate=(j+h+s[Night])%4;
        if(Buy(s,h,estate,-1)) return;
    }
    if(s[Gold0+h]<6) return;
    for(int j=0;j<4;++j)
    {
        int estate=(j+h+s[Night])%4;
        if(Buy(s,h,estate,s[Mill+estate])) return;
    }
}
inline bool Next(int* s,int plan)
{
    if(s[Stage]!=2) return false;
    s[Warden]=CaptainNext(s);
    s[Ruler]=s[Winner]; s[Invader]=3-s[Ruler]-s[Warden];
    ++s[Night];
    Prepare(s,plan);
    return true;
}
inline void Finish(int* s,int winner)
{
    if(s[Stage]!=1) return;
    s[Stage]=2; s[Winner]=winner; ++s[Reigns0+winner];
    for(int i=0;i<3;++i) s[Gold0+i]+=Holdings(s,i);
    s[Gold0+winner]+=2;
    if(s[Oath]==1 && winner==s[Ruler]) s[Reward]=1;
    if(s[Oath]==2 && winner==s[Invader]) s[Reward]=4;
    s[Gold0+s[Warden]]+=s[Reward];
}
inline int GateUp(const int* s)
{
    return s[Breach]>0 && s[Clock]>=s[Breach]?1:0;
}
inline void Walk(int* s,int h,int dx,int dz)
{
    // A committed hold owns the next step. Letting go clears it in Step.
    if(h==s[Warden] && s[Stage]==0 && s[Duty]==2 && s[Charge]>0) return;
    // Reject diagonal speed boosts. Commands are signed percentages.
    dx=Limit(dx,-100,100); dz=Limit(dz,-100,100);
    int speed=s[Carrier]==h?22:29;
    if(s[Stun0+h]>0 || s[Stage]==2) return;
    int norm=100;
    while(norm*norm<dx*dx+dz*dz) ++norm;
    int x=Limit(s[X0+h]+dx*speed/norm,-1050,1050);
    int z=Limit(s[Z0+h]+dz*speed/norm,-2840,2430);
    int oldz=s[Z0+h];
    if(z<250 && oldz>=250 && (AbsValue(x)>194 || !GateUp(s))) z=250;
    if(z>-250 && oldz<=-250 && (AbsValue(x)>194 || !GateUp(s))) z=-250;
    if(z<250 && z>-250) x=Limit(x,-194,194);
    if(z<=-250) x=Limit(x,-305,305);
    s[X0+h]=x; s[Z0+h]=z;
}
inline int Foe(const int* s,int h)
{
    if(s[Stage]!=1 || h==s[Carrier] || s[Stun0+h] || s[Rest0+h]) return -1;
    int best=-1; int distance=235*235;
    for(int n=0;n<3;++n)
    {
        if(Team(s,h)==Team(s,n) || s[Stun0+n] || s[Safety0+n]) continue;
        int d=DistSq(s[X0+h],s[Z0+h],s[X0+n],s[Z0+n]);
        if(d<=distance)
        {
            if(n==s[Carrier]) return n;
            best=n; distance=d;
        }
    }
    return best;
}
inline void Bash(int* s,int h)
{
    int enemy=Foe(s,h);
    if(enemy<0) return;
    if(s[Carrier]==enemy && s[Parry]>0)
    {
        // A timed block turns one blow back on the attacker.
        s[Rest0+h]=48; s[Stun0+h]=34; s[Safety0+h]=44;
        s[LastHit]=s[Clock]; s[LastTarget]=h; s[Parry]=0;
        return;
    }
    s[Rest0+h]=66; s[Stun0+enemy]=36; s[Safety0+enemy]=52;
    s[LastHit]=s[Clock]; s[LastTarget]=enemy;
    if(s[Carrier]==enemy)
    {
        s[Carrier]=h; s[Plant]=0; s[Parry]=0; s[Safety0+h]=40;
    }
}
// Keep every client and the host on the same side of the handle. The captain
// takes up the slack at walking speed. One tick is reserved for the input that
// started the hold. Releasing it immediately cancels the sale, just as before.
inline void WorkWinch(int* s,int c,int tick)
{
    if(tick<=1) return;
    if(tick<=12)
    {
        int dx=455-s[X0+c];
        int dz=430-s[Z0+c];
        int speed=29;
        int norm=speed;
        while(norm*norm<dx*dx+dz*dz) ++norm;
        int vx=dx*speed/norm;
        int vz=dz*speed/norm;
        // Reclaim a centimetre lost to integer truncation where it fits.
        int extra=vx+(dx>0?1:-1);
        if(vx!=dx && extra*extra+vz*vz<=speed*speed) vx=extra;
        else
        {
            extra=vz+(dz>0?1:-1);
            if(vz!=dz && vx*vx+extra*extra<=speed*speed) vz=extra;
        }
        s[X0+c]+=vx;
        s[Z0+c]+=vz;
        return;
    }
    // Centimetre samples of the eased arc, 110 cm out and 50 cm behind
    // the bar. Tests compare every point with the unrounded rig transform.
    int x=0;
    int z=0;
    switch(tick)
    {
        case 13: x=454; z=431; break;
        case 14: x=450; z=432; break;
        case 15: x=444; z=435; break;
        case 16: x=436; z=437; break;
        case 17: x=427; z=439; break;
        case 18: x=417; z=440; break;
        case 19: x=408; z=441; break;
        case 20: x=398; z=441; break;
        case 21: x=390; z=440; break;
        case 22: x=384; z=439; break;
        case 23: x=380; z=438; break;
        default: x=378; z=438; break;
    }
    s[X0+c]=x;
    s[Z0+c]=z;
}
inline void Step(int* s,int buttons)
{
    if(s[Stage]==2) return;
    ++s[Clock]; ++s[Sequence];
    int pressed=buttons & ~s[Held];
    s[Held]=buttons;
    int c=s[Warden];
    if(s[Stage]==0)
    {
        int site=Site(s,c);
        if(site>0 && site<4 && (buttons&(1<<c)))
        {
            if(s[Duty]!=site) s[Charge]=0;
            s[Duty]=site;
            if(site==2) WorkWinch(s,c,s[Charge]+1);
            if(++s[Charge]>=24)
            {
                s[Oath]=site; s[Stage]=1; s[Clock]=0; s[Charge]=0;
                s[Breach]=site==2?36:140;
                s[Carrier]=site==3?c:s[Invader];
            }
        }
        else { s[Charge]=0; s[Duty]=0; }
        return;
    }
    for(int i=0;i<3;++i)
    {
        if(s[Stun0+i]>0) --s[Stun0+i];
        if(s[Rest0+i]>0) --s[Rest0+i];
        if(s[Safety0+i]>0) --s[Safety0+i];
    }
    if(s[Parry]>0) --s[Parry];
    int bearer=s[Carrier];
    if((pressed&(1<<bearer)) && Site(s,bearer)!=4 && s[Rest0+bearer]==0)
    {
        s[Parry]=17; s[Rest0+bearer]=80;
    }
    // Rotate simultaneous priority. No house always has the first strike.
    for(int j=0;j<3;++j)
    {
        int h=(j+s[Clock])%3;
        if(buttons&(1<<h)) Bash(s,h);
    }
    int b=s[Carrier];
    if((buttons&(1<<b)) && Site(s,b)==4 && s[Stun0+b]==0)
    {
        if(++s[Plant]>=32) Finish(s,Team(s,b));
    }
    else s[Plant]=0;
    if(s[Clock]>=700) Finish(s,s[Ruler]);
}

// -1 means idle. 0, 1 and 2 are the pawns. 3..6 index physical objectives.
inline int BotGoal(const int* s,int h)
{
    if(s[Stage]==2) return -1;
    if(s[Stage]==0) return h==s[Warden] && s[Clock]>75?2+s[Plan]:-1;
    if(h==s[Carrier]) return 6;
    if(Team(s,h)!=Team(s,s[Carrier])) return s[Carrier];
    return s[Oath]==1?s[Invader]:s[Ruler];
}
inline int GoalX(const int* s,int h,int goal)
{
    if(goal<0) return s[X0+h];
    int z=goal<3?s[Z0+goal]:SiteZ(goal-2);
    if(s[Z0+h]*z<0 || AbsValue(s[Z0+h])<250 || AbsValue(z)<250) return 0;
    return goal<3?s[X0+goal]:SiteX(goal-2);
}
inline int GoalZ(const int* s,int h,int goal)
{
    if(goal<0) return s[Z0+h];
    int z=goal<3?s[Z0+goal]:SiteZ(goal-2);
    if((s[Z0+h]*z<0 || AbsValue(z)<250) && AbsValue(s[X0+h])>185)
        return s[Z0+h]>0?250:-250;
    return z;
}
inline int BotButton(const int* s,int h)
{
    if(s[Stage]==0) return h==s[Warden] && Site(s,h)==s[Plan] && s[Clock]>75?1:0;
    if(s[Stage]!=1) return 0;
    if(h==s[Carrier]) return Site(s,h)==4?1:0;
    if(s[Clock]<12 || s[Clock]%10!=h*2) return 0;
    int enemy=Foe(s,h);
    return enemy>=0 && Within(s,h,s[X0+enemy],s[Z0+enemy],170)?1:0;
}
}
