#include "../Source/King/WinchMotion.h"
#include <cassert>
#include <cmath>
#include <iostream>

using namespace NightWatch;

static void mark(int* s)
{
    Init(s,2);
    s[X2]=SiteX(2);
    s[Z2]=SiteZ(2);
}

static void reach()
{
    int s[FieldCount];
    int tested=0;
    for(int x=190;x<=620;++x)
    for(int z=250;z<=535;++z)
    {
        mark(s);
        s[X2]=x; s[Z2]=z;
        if(Site(s,2)!=2) continue;
        ++tested;
        for(int i=1;i<=12;++i)
        {
            const int a=s[X2],b=s[Z2];
            Step(s,4);
            assert(Site(s,2)==2 && s[Charge]==i);
            assert(DistSq(a,b,s[X2],s[Z2])<=29*29);
            assert(s[Z2]>=250);
        }
        assert(s[X2]==455 && s[Z2]==430);
    }
    assert(tested==102350);
    std::cerr<<tested<<" winch approaches reached the mark at walking speed.\n";
}

static void release()
{
    int s[FieldCount];
    for(int tick=1;tick<24;++tick)
    {
        mark(s);
        for(int i=0;i<tick;++i) Step(s,4);
        const int x=s[X2],z=s[Z2];
        Walk(s,2,100,100);
        assert(x==s[X2] && z==s[Z2]);
        Step(s,0);
        const auto reset=WinchMotion::Sample(s);
        assert(!reset.active && reset.angle==0. && reset.lift==0.);
        assert(!s[Oath] && !s[Charge] && !s[Duty] && !GateUp(s));
        Walk(s,2,100,0);
        assert(s[X2]==x+29);
    }
    mark(s);
    for(int i=0;i<30;++i) Step(s,3);
    assert(s[X2]==SiteX(2) && s[Z2]==SiteZ(2) && !s[Charge]);
}

int main()
{
    reach();
    release();
    int s[FieldCount];
    for(int site=1;site<4;++site)
    {
        Init(s,site);
        s[X2]=SiteX(site); s[Z2]=SiteZ(site);
        double previous=0.;
        for(int tick=1;tick<=170;++tick)
        {
            Step(s,tick<=24?4:0);
            if(tick==24) assert(s[Oath]==site && s[Clock]==0);
            const auto p=WinchMotion::Sample(s);
            assert(p.active==(tick<24 && site==2));
            if(site!=2) assert(!p.angle && !p.grip);
            if(site==2 && tick>=12 && tick<=24)
            {
                assert(tick==24 || p.grip==1.);
                const double a=p.angle;
                // World-space distance between each wrist and its grip.
                for(int side:{-1,1})
                {
                    const double x=p.x+side*.22*std::sin(a)-.50*std::cos(a);
                    const double z=p.z+side*.22*std::cos(a)+.50*std::sin(a);
                    const double radius=1.1+side*.22;
                    assert(std::hypot(x-4.05-radius*std::sin(a),z-3.2-radius*std::cos(a))<.0071);
                }
            }
            assert(p.lift>=previous && p.lift<=6.23);
            assert((p.lift==6.23)==(GateUp(s)!=0));
            if(tick<=24+(site==2?3:107)) assert(p.lift==0.);
            previous=p.lift;
            for(double v:{p.angle,p.lift,p.grip,p.time,p.x,p.z})
                std::cout<<std::lround(v*1000000)<<' ';
            std::cout<<p.active<<'\n';
        }
        Finish(s,0); assert(Next(s,1));
        const auto p=WinchMotion::Sample(s);
        assert(!p.active && !p.angle && !p.lift && !p.grip);
    }
}
