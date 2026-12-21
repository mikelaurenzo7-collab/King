#include "../Source/King/NightWatch.h"
#include <cassert>
#include <cstdint>
#include <iostream>
using namespace NightWatch;

namespace
{
    void place(int* s,int h,int obj)
    {
        s[X0+h]=SiteX(obj);
        s[Z0+h]=SiteZ(obj);
    }
    void open(int* s,int oath)
    {
        Init(s,oath);
        place(s,2,oath);
        for(int i=0;i<30;++i) Step(s,3);
        assert(s[Charge]==0 && s[Stage]==0);
        for(int i=0;i<23;++i) Step(s,4);
        assert(s[Stage]==0 && s[Charge]==23);
        Step(s,0);
        assert(s[Charge]==0);
        for(int i=0;i<24;++i) Step(s,4);
        assert(s[Stage]==1 && s[Oath]==oath && s[Clock]==0 && !GateUp(s));
    }
    void mechanics()
    {
        int s[FieldCount]{};
        Init(s,2);
        assert(!Next(s,1) && s[Night]==1);
        Walk(s,2,100000,100000);
        assert(DistSq(s[X2],s[Z2],0,1490)<=29*29);
        for(int i=0;i<200;++i) Walk(s,1,0,100);
        assert(s[Z1]==-250);
        open(s,2);
        assert(Team(s,2)==1 && s[Carrier]==1);
        for(int i=0;i<35;++i) Step(s,0);
        assert(!GateUp(s)); Step(s,0); assert(GateUp(s));
        s[Z1]=-250; s[X1]=300; Walk(s,1,0,100); assert(s[Z1]==-250);
        s[X1]=0; Walk(s,1,0,100); assert(s[Z1]==-228);
        place(s,1,4); place(s,2,4);
        // The ally cannot steal from Reed even while standing on the banner.
        s[X0]=-870;
        for(int i=0;i<31;++i) Step(s,6);
        assert(s[Stage]==1 && s[Plant]==31 && s[Carrier]==1);
        Step(s,0);assert(s[Plant]==0);
        for(int i=0;i<32;++i) Step(s,2);
        assert(s[Winner]==1 && s[Reward]==4 && s[Gold1]==2 && s[Gold2]==4);
        for(int i=0;i<20;++i) Step(s,7);
        assert(s[Gold1]==2 && s[Reigns1]==1);
        assert(Next(s,3) && s[Night]==2 && s[Ruler]==1 && s[Invader]==0 && s[Warden]==2);
        assert(s[Gold2]==4 && s[Plan]==3 && !GateUp(s) && s[Carrier]==-1);
        open(s,1);
        for(int i=0;i<699;++i) Step(s,0);
        assert(s[Stage]==1); Step(s,0);
        assert(s[Winner]==0 && s[Reward]==1 && s[Gold2]==1);
        open(s,2);
        for(int i=0;i<700;++i) Step(s,0);
        assert(s[Winner]==0 && s[Gold2]==0);
        open(s,3);
        Step(s,0);
        place(s,0,3);
        Step(s,5);
        assert(s[Carrier]==2 && s[Stun0]>0 && s[LastTarget]==0);
        const int z=s[Z0]; Walk(s,0,0,100);assert(s[Z0]==z);
        place(s,2,4);
        for(int i=0;i<32;++i) Step(s,4);
        assert(s[Winner]==2 && s[Reward]==0 && s[Gold2]==2);
        assert(Next(s,1) && s[Ruler]==2 && s[Warden]==0);
        open(s,3); place(s,2,4); place(s,0,4);
        for(int i=0;i<31;++i) Step(s,4);
        Step(s,5);
        assert(s[Carrier]==0 && s[Plant]==1 && s[Stun2]>0 && s[Stage]==1);
        open(s,1); s[Clock]=699; s[Plant]=31;place(s,1,4);
        Step(s,2);
        assert(s[Winner]==1 && s[Reward]==0 && s[Reigns0]==0);
        assert(!Buy(s,-1,0,-1) && !Buy(s,1,4,-1) && !Buy(s,2,0,-1));
        assert(Buy(s,1,1,-1) && s[Ford]==1 && s[Gold1]==0);
        assert(!Appoint(s,0,2) && !Appoint(s,1,1) && Appoint(s,1,0));
        assert(Next(s,2) && s[Warden]==0 && s[Invader]==2 && s[Ruler]==1);
        assert(!Buy(s,1,0,-1) && !Appoint(s,1,2));
        place(s,0,2);
        for(int i=0;i<24;i++) Step(s,1);
        Finish(s,2);
        assert(s[Gold1]==1 && s[Gold0]==4 && s[Gold2]==2);
        assert(!Buy(s,0,1,1));
        s[Gold0]=5;
        assert(!Buy(s,0,1,-1) && Buy(s,0,1,1));
        assert(s[Ford]==0 && s[Gold0]==0 && s[Gold1]==3);
        s[Gold0]=12;
        assert(!Buy(s,0,2,-1));
        assert(Holdings(s,0)==1 && Holdings(s,1)==0);
    }
    uint32_t seed=123;
    uint32_t draw() { seed=seed*1664525u+1013904223u;return seed; }
}
int main()
{
    mechanics();
    int s[FieldCount]{};
    Init(s,1);
    int count=0;
    for(int n=0;n<90;++n)
    {
        const int c=s[Warden];
        place(s,c,1+n%3);
        for(int frame=0;frame<724;++frame)
        {
            const int mask=frame<24?1<<c:int(draw()%8);
            for(int h=0;h<3;++h)
            {
                if(frame>=24)
                {
                    const int x=int(draw()%251)-125;
                    const int z=int(draw()%251)-125;
                    Walk(s,h,x,z);
                }
                const int goal=BotGoal(s,h);
                std::cout<<goal<<' '<<GoalX(s,h,goal)<<' '<<GoalZ(s,h,goal)<<' '<<BotButton(s,h)<<' ';
            }
            Step(s,mask);
            for(int value:s) std::cout<<value<<' ';
            std::cout<<'\n';
            ++count;
        }
        for(int h=0;h<3;++h) BotCouncil(s,h);
        assert(Next(s,1+(n+1)%3));
    }
    std::cerr<<"Nightwatch mechanics passed. Comparing "<<count<<" frames.\n";
}
