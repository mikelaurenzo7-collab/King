#include "../Source/King/RealmRules.h"
#include <cassert>
#include <iostream>
#include <algorithm>
#include <cstdint>
#include <array>
namespace k=KingRules;
using State=std::array<int,k::FieldCount>;
int outcomes=0;
void next(State &s,int action) {
    State before=s;
    const int owner=k::Owner(s.data());
    assert(!k::Apply(s.data(),(owner+1)%3,action,s[k::Revision]));
    assert(!k::Apply(s.data(),owner,action,s[k::Revision]-1));
    assert(!k::Apply(s.data(),owner,5,s[k::Revision]));
    assert(!k::Apply(s.data(),owner,-1,s[k::Revision]));
    assert(!k::Apply(s.data(),owner,100000,s[k::Revision]));
    assert(s==before);
    assert(k::Apply(s.data(),owner,action,s[k::Revision]));
}
void walk(const State &s) {
    for(int h=-1;h<3;h++) {
        State view; k::Project(s.data(),h,view.data());
        if (s[k::Phase]<5) {
            if (h!=s[k::Captain]) assert(view[k::Gate]==-1);
            if (h!=s[k::Suitor] && h!=s[k::Captain]) assert(view[k::Offer]==-1);
        }
        if (s[k::Phase]==4) {
            // Even a spectator cannot infer sealed orders from the treasury.
            assert(view[k::AshGold+s[k::Suitor]]==5);
            assert(view[k::AshGold+s[k::Captain]]==5);
        }
    }
    if(s[k::Phase]==5) {
        ++outcomes;
        assert(s[k::AshDays]+s[k::ReedDays]+s[k::FlintDays]==1);
        if (s[k::Response]==2 || s[k::Gate]==0) assert(s[k::Victor]==0);
        if (s[k::Response]==0 && s[k::Gate]==1) assert(s[k::Victor]==s[k::Suitor]);
        if (s[k::Response]==1 && s[k::Gate]==2) assert(s[k::Victor]==s[k::Captain]);
        if (s[k::Response]!=2 && s[k::Target]<4) assert(s[k::Mill+s[k::Target]]==0);
        State after=s; next(after,0);
        assert(after[k::Crown]==s[k::Victor] && after[k::Day]==2 && after[k::Gate]==-1);
        return;
    }
    for(int m=0;m<5;m++) if(k::Legal(s.data(),k::Owner(s.data()),m)) {
        State clone=s; next(clone,m); walk(clone);
    }
}
int main(){
    State s;k::Init(s.data());walk(s);
    assert(outcomes==264);
    State riders=s;
    for(int m:{3,2,2,1,2,0,4,2,0,0}) next(riders,m);
    assert(!k::Legal(riders.data(),0,2) && k::Legal(riders.data(),0,0));
    for(int m:{0,0,4,2,0,0}) next(riders,m);
    assert(k::Legal(riders.data(),0,2));
    State broke=s; broke[k::AshGold]=0;
    assert(!k::Legal(broke.data(),0,1) && k::Legal(broke.data(),0,3));
    for(int m:{3,2,2,1,0}) next(s,m);
    assert(s[k::Victor]==1 && s[k::Fen]==0 && s[k::Bribe]==4);
    assert(s[k::ReedGold]==2 && s[k::FlintGold]==11 && s[k::AshGold]==8);
    // Reproducible cross-runtime test stream
    uint32_t seed=7139;
    k::Init(s.data());
    for(int t=0;t<6000;t++){
        int a=0;
        do { seed=(seed*1664525u+1013904223u); a=int(seed%5); } while(!k::Legal(s.data(),k::Owner(s.data()),a));
        next(s,a);
        for(int h=0;h<3;h++) assert(s[k::AshGold+h]>=0 && s[k::AshGold+h]<=12);
        for(int v:s) std::cout<<v<<' ';
        std::cout<<'\n';
    }
    std::cerr<<outcomes<<" distinct first campaigns and 1,000 continuous days passed.\n";
}
