#pragma once
// The same integer state machine is compiled by Unreal and emitted for the table
// by Table/build.py. Keep actions sequential. All gold quantities are whole.
namespace KingRules
{
enum Field
{
    Day, Phase, Crown, Captain, Suitor, Target, Offer, Gate, Response,
    AshGold, ReedGold, FlintGold,
    Mill, Ford, Crag, Fen,
    AshDays, ReedDays, FlintDays,
    Victor, Attacker, Force, Guard, Bribe, Revision, Tired, FieldCount
};
// Actions are local to a phase. -1 is the free city, or an unset field.
// Phase 0 expedition / 1 keys / 2 offer / 3 gate / 4 response / 5 reckoning.
inline void Init(int* s)
{
    for (int n=0; n<FieldCount; ++n) s[n]=0;
    s[Day]=1;
    s[Captain]=-1; s[Suitor]=-1; s[Target]=-1;
    s[Offer]=-1; s[Gate]=-1; s[Response]=-1; s[Attacker]=-1;
    for (int n=0; n<3; ++n) { s[AshGold+n]=5; s[Mill+n]=n; }
    s[Fen]=-1;
}

inline int Owner(const int* s)
{
    if (s[Phase]==2) return s[Suitor];
    if (s[Phase]==3) return s[Captain];
    if (s[Phase]==5) return s[Victor];
    return s[Crown];
}

inline int YieldFor(const int* s, int house)
{
    int income=1;
    for (int n=0; n<4; ++n) if (s[Mill+n]==house) ++income;
    return income;
}

inline int Toll(const int* s, int m)
{
    if (s[Phase]==0 && m>=0 && m<4 && s[Mill+m]!=-1) return 2;
    if (s[Phase]==2 && m==1) return 3;
    if (s[Phase]==2 && (m==2 || m==3)) return 5;
    if (s[Phase]==3 && m==2) return 5;
    if (s[Phase]==4 && m==1) return 2;
    return 0;
}

inline int Gift(int bid)
{
    if (bid==1) return 2;
    if (bid==2) return 4;
    if (bid==3) return 1;
    return 0;
}

inline int Might(int bid)
{
    if (bid==3) return 5;
    if (bid==1 || bid==2) return 3;
    return 0;
}

inline bool Legal(const int* s, int h, int m)
{
    if (h<0 || h>2 || h!=Owner(s) || m<0 || m>4) return false;
    if (s[AshGold+h]<Toll(s,m)) return false;
    if (s[Phase]==0) return m==4 || s[Mill+m]!=h;
    if (s[Phase]==1) return m<3 && m!=h;
    if (s[Phase]==2) return m<=3;
    if (s[Phase]==3) return m==0 || (m==1 && s[Offer]>0) || m==2;
    if (s[Phase]==4) return m<=2 && (m!=2 || !s[Tired]);
    return s[Phase]==5 && m==0;
}

inline void Credit(int* s, int h, int amount)
{
    int total=s[AshGold+h]+amount;
    if (total<0) total=0;
    if (total>12) total=12;
    s[AshGold+h]=total;
}

inline void Resolve(int* s)
{
    int ruler=s[Crown];
    int captain=s[Captain];
    int rival=s[Suitor];
    int gate=s[Gate];
    int bid=s[Offer];
    int stand=s[Response];
    s[Victor]=ruler;
    s[Guard]=1+2*stand;
    s[Tired]=(stand==2) ? 1 : 0;
    if (gate==0) Credit(s,captain,1);
    if (gate==1) { s[Attacker]=rival; s[Force]=Might(bid); }
    if (gate==2) { s[Attacker]=captain; s[Force]=4; }
    // Pay in full for the attempt, including any promised purse. No refund.
    if (s[Force]>s[Guard])
    {
        s[Victor]=s[Attacker];
        if (gate==1) { s[Bribe]=Gift(bid); Credit(s,captain,s[Bribe]); }
    }
    else if (gate==1) Credit(s,captain,-1);
    if (stand==2 && bid==0) Credit(s,rival,2);
    // A campaign can succeed abroad even as the home banner falls.
    if (stand!=2)
    {
        if (s[Target]==4) Credit(s,ruler,3);
        else s[Mill+s[Target]]=ruler;
    }
    ++s[AshDays+s[Victor]];
    for (int n=0; n<3; ++n) Credit(s,n,YieldFor(s,n));
}

inline bool Apply(int* s, int h, int m, int expected)
{
    if (expected!=s[Revision] || !Legal(s,h,m)) return false;
    int phase=s[Phase];
    // Do not debit sealed commands until the public reveal.
    if (phase==0) { s[Target]=m; Credit(s,h,-Toll(s,m)); }
    if (phase==1) { s[Captain]=m; s[Suitor]=3-h-m; }
    if (phase==2) s[Offer]=m;
    if (phase==3) s[Gate]=m;
    if (phase==4)
    {
        s[Response]=m;
        Credit(s,h,-Toll(s,m));
        if (s[Offer]==1) Credit(s,s[Suitor],-3);
        if (s[Offer]>=2) Credit(s,s[Suitor],-5);
        if (s[Gate]==2) Credit(s,s[Captain],-5);
        Resolve(s);
    }
    if (phase==5)
    {
        s[Crown]=s[Victor]; ++s[Day];
        s[Captain]=-1; s[Suitor]=-1; s[Target]=-1;
        s[Offer]=-1; s[Gate]=-1; s[Response]=-1;
        s[Attacker]=-1; s[Force]=0; s[Guard]=0; s[Bribe]=0;
    }
    s[Phase]=(phase+1)%6;
    ++s[Revision];
    return true;
}

// A spectator has viewer = -1. Send this projection, never the authority array.
inline void Project(const int* s, int viewer, int* visible)
{
    for (int n=0; n<FieldCount; ++n) visible[n]=s[n];
    if (s[Phase]<5)
    {
        if (viewer!=s[Suitor] && viewer!=s[Captain]) visible[Offer]=-1;
        if (viewer!=s[Captain]) visible[Gate]=-1;
    }
}
}
