#pragma once
#include "NightWatch.h"

// Presentation is reconstructed from the replicated view. Nothing here decides
// when passage is legal. The bar trips a catch and the counterweight takes over.
namespace WinchMotion
{
struct Pose
{
    double angle, lift, grip, time, x, z;
    bool active;
};

inline double Ease(double Value)
{
    const double T=Value<0.?0.:(Value>1.?1.:Value);
    return T*T*(3.-2.*T);
}
inline Pose Sample(const int* S)
{
    using namespace NightWatch;
    const bool Active=S[Stage]==0 && S[Duty]==2 && S[Charge]>0;
    const double Time=Active?S[Charge]/20.:0.;
    const double Grip=Ease((Time-.25)/.35);
    const double Angle=S[Oath]==2?-.65-.03*Ease(S[Clock]/4.):-.65*Ease((Time-.6)/.6);
    const double Lift=S[Breach]>0?6.23*Ease((S[Clock]-S[Breach]+33)/33.):0.;
    const int C=S[Warden];
    return {Angle,Lift,Grip,Time,S[X0+C]*.01,S[Z0+C]*.01,Active};
}
}
