#include "WatchCourt.h"
#include "NightWatch.h"
#include "Animation/AnimSequence.h"
#include "Camera/CameraComponent.h"
#include "Components/PointLightComponent.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/ExponentialHeightFogComponent.h"
#include "Components/SkyAtmosphereComponent.h"
#include "Components/SkyLightComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "Engine/SkeletalMesh.h"
#include "Misc/ConfigCacheIni.h"
#include "Misc/PackageName.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "GameFramework/SpringArmComponent.h"
#include "Net/UnrealNetwork.h"
#include "UObject/ConstructorHelpers.h"

// Optional art is resolved locally. Clients with different art still have the
// same authoritative bounds, collision and state. No generated assets required.
namespace WatchArt
{
    template<class T = UStaticMesh>
    T* Find(const TCHAR* Id)
    {
        const FString Package=FString::Printf(TEXT("/Game/Nightwatch/%s"),Id);
        if(!FPackageName::DoesPackageExist(Package)) return nullptr;
        return LoadObject<T>(nullptr,*(Package+TEXT(".")+Id));
    }
    double CapstanYaw(const WinchMotion::Pose& Pose)
    {
        return -FMath::RadiansToDegrees(Pose.angle);
    }
    double Yaw()
    {
        float Degrees=0.f;
        GConfig->GetFloat(TEXT("King.Art"),TEXT("Yaw"),Degrees,GGameIni);
        return Degrees;
    }
    UStaticMeshComponent* Mount(AActor* Parent,USceneComponent* Anchor,UStaticMesh* Mesh,double Centimetres,FVector Local)
    {
        auto* Part=NewObject<UStaticMeshComponent>(Parent);
        Part->SetupAttachment(Anchor);
        Part->SetMobility(EComponentMobility::Movable);
        Part->SetStaticMesh(Mesh);
        Part->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        Part->SetCanEverAffectNavigation(false);
        Part->SetAbsolute(false,false,true);
        Part->SetRelativeLocation(Local);
        Part->SetRelativeRotation(FRotator(0.,Yaw(),0.));
        const double Height=Mesh->GetBoundingBox().GetSize().Z;
        Part->SetRelativeScale3D(FVector(Centimetres/FMath::Max(Height,.001)));
        Part->RegisterComponent();
        return Part;
    }
}

WinchMotion::Pose AKingWatchState::ReadWinch()
{
    using namespace NightWatch;
    if(View.Num()!=FieldCount) return {};
    const double Now=GetWorld()->GetTimeSeconds();
    if(LastSequence!=View[Sequence])
    {
        Previous=Latest;
        Latest=WinchMotion::Sample(View.GetData());
        // Never replay a stale turn on a late join, new night, or cancelled hold.
        if(PoseNight!=View[Night] || Latest.active!=Previous.active ||
           GateUp(View.GetData()) || Now-ReceivedAt>.2)
            Previous=Latest;
        LastSequence=View[Sequence];
        PoseNight=View[Night];
        ReceivedAt=Now;
    }
    const double Alpha=FMath::Clamp((Now-ReceivedAt)*20.,0.,1.);
    auto Result=Latest;
    Result.angle=FMath::Lerp(Previous.angle,Latest.angle,Alpha);
    Result.lift=FMath::Lerp(Previous.lift,Latest.lift,Alpha);
    Result.grip=FMath::Lerp(Previous.grip,Latest.grip,Alpha);
    Result.time=FMath::Lerp(Previous.time,Latest.time,Alpha);
    Result.x=FMath::Lerp(Previous.x,Latest.x,Alpha);
    Result.z=FMath::Lerp(Previous.z,Latest.z,Alpha);
    return Result;
}

AKingWatchYard::AKingWatchYard()
{
    PrimaryActorTick.bStartWithTickEnabled=true;
    PrimaryActorTick.TickInterval=0.f;
    PrimaryActorTick.bAllowTickOnDedicatedServer=false;
    // The base gate is the binary collision proxy. A separate lattice can
    // rise before clearance without letting a pawn slip under it early.
    GateAnchor()->SetVisibility(false);
    Grille=CreateDefaultSubobject<USceneComponent>(TEXT("LiftingGrille"));
    Grille->SetupAttachment(GetRootComponent());
    Crank->SetRelativeLocation(FVector(-320,405,73));
    Crank->SetRelativeScale3D(FVector(.85,.85,1.46));
    Handle->SetMobility(EComponentMobility::Movable);
    Handle->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Handle->SetRelativeLocation(FVector(-320,405,124));
    Handle->SetRelativeScale3D(FVector(2.9,.08,.08));
    Brazier=CreateDefaultSubobject<UPointLightComponent>(TEXT("WinchBrazier"));
    Brazier->SetupAttachment(GetRootComponent());
    Brazier->SetMobility(EComponentMobility::Movable);
    Brazier->SetRelativeLocation(FVector(-418,568,196));
    Brazier->SetLightColor(FLinearColor(1.f,.37f,.092f));
    Brazier->SetAttenuationRadius(425.f);
    Brazier->SetIntensity(5800.f);
    auto* Sky=CreateDefaultSubobject<USkyAtmosphereComponent>(TEXT("RainSky"));
    Sky->SetupAttachment(GetRootComponent());
    auto* Fill=CreateDefaultSubobject<USkyLightComponent>(TEXT("Overcast"));
    Fill->SetupAttachment(GetRootComponent());
    Fill->SetMobility(EComponentMobility::Movable);
    Fill->SetLightColor(FLinearColor(.62f,.78f,1.f));
    Fill->SetIntensity(.67f);
    auto* Mist=CreateDefaultSubobject<UExponentialHeightFogComponent>(TEXT("RiverMist"));
    Mist->SetupAttachment(GetRootComponent());
    Mist->SetFogDensity(.039f);
    Mist->SetStartDistance(600.f);
    static ConstructorHelpers::FObjectFinder<UStaticMesh> Cube(TEXT("/Engine/BasicShapes/Cube.Cube"));
    static ConstructorHelpers::FObjectFinder<UStaticMesh> BellShape(TEXT("/Engine/BasicShapes/Cone.Cone"));
    auto Piece=[this](FName Id,FVector At,FVector Size,UStaticMesh* Mesh)
    {
        auto* Part=CreateDefaultSubobject<UStaticMeshComponent>(Id);
        Part->SetupAttachment(GetRootComponent());
        Part->SetStaticMesh(Mesh);
        Part->SetRelativeScale3D(Size/100.);
        Part->SetRelativeLocation(At);
        Part->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        return Part;
    };
    for(int32 Sign:{-1,1})
    {
        Piece(Sign>0?TEXT("PostA"):TEXT("PostB"),FVector(-355,-470+Sign*78,124),FVector(16,16,248),Cube.Object);
        Piece(Sign>0?TEXT("ColumnA"):TEXT("ColumnB"),FVector(-2320,Sign*335,285),FVector(120,120,570),Cube.Object);
        auto* Flame=CreateDefaultSubobject<UPointLightComponent>(Sign>0?TEXT("EmberA"):TEXT("EmberB"));
        Flame->SetupAttachment(GetRootComponent());
        Flame->SetRelativeLocation(FVector(-2140,Sign*270,230));
        Flame->SetIntensity(9250.f);
        Flame->SetLightColor(FLinearColor(1.f,.52f,.11f));
        Flame->SetAttenuationRadius(680.f);
    }
    Piece(TEXT("BellBeam"),FVector(-355,-470,246),FVector(24,196,18),Cube.Object);
    Piece(TEXT("Bell"),FVector(-355,-470,187),FVector(102,102,118),BellShape.Object);
    Piece(TEXT("BellRope"),FVector(-355,-470,84),FVector(5,5,105),Cube.Object);
    Standard=Piece(TEXT("Mast"),FVector(-790,0,142),FVector(6,6,284),Cube.Object);
    Cloth=Piece(TEXT("Standard"),FVector(-790,70,237),FVector(6,140,88),Cube.Object);
    Piece(TEXT("CrownStone"),FVector(-2180,0,5),FVector(305,305,10),Cube.Object);
    Piece(TEXT("Belfry"),FVector(-2320,0,594),FVector(154,816,56),Cube.Object);
}
void AKingWatchYard::BeginPlay()
{
    Super::BeginPlay();
    if(GetNetMode()==NM_DedicatedServer) return;
    if(auto* Sun=FindComponentByClass<UDirectionalLightComponent>())
    {
        Sun->SetLightColor(FLinearColor(.75f,.846f,1.f));
        Sun->SetRelativeRotation(FRotator(-24.f,154.f,0.f));
        Sun->SetIntensity(3.1f);
    }
    UStaticMesh* City=WatchArt::Find(TEXT("Rookfall"));
    UStaticMesh* Grill=WatchArt::Find(TEXT("Portcullis"));
    UStaticMesh* Drum=WatchArt::Find(TEXT("Capstan"));
    // The previous courtyard baked its crank in place. Only use a full set.
    if(City && Grill && Drum)
    {
        TInlineComponentArray<UStaticMeshComponent*> Proxy;
        GetComponents(Proxy);
        for(auto* Part:Proxy)
            if(Part!=Standard.Get() && Part!=Cloth.Get()) Part->SetVisibility(false);
        WatchArt::Mount(this,GetRootComponent(),City,4491.,FVector::ZeroVector);
        WatchArt::Mount(this,Grille,Grill,735.4,FVector::ZeroVector);
        Capstan=WatchArt::Mount(this,GetRootComponent(),Drum,115.,FVector(-320,405,0));
    }
    else
    {
        auto Bar=[this](FVector At,FVector Size)
        {
            auto* Part=WatchArt::Mount(this,Grille,GateAnchor()->GetStaticMesh(),100.,At);
            Part->SetRelativeRotation(FRotator::ZeroRotator);
            Part->SetRelativeScale3D(Size/100.);
        };
        for(int I=-7;I<=7;++I) Bar(FVector(0,I*33,275),FVector(14,12,550));
        for(int I=0;I<8;++I) Bar(FVector(0,0,45+I*68),FVector(22,500,13));
    }
    if(UStaticMesh* Flag=WatchArt::Find(TEXT("Standard")))
    {
        ImportedStandard=WatchArt::Mount(this,GetRootComponent(),Flag,341.7,FVector(-790,0,0));
        OnRep_Standard();
    }
}
void AKingWatchYard::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);
    auto* GS=GetWorld()->GetGameState<AKingWatchState>();
    if(!GS || GS->View.Num()!=NightWatch::FieldCount) return;
    const auto Motion=GS->ReadWinch();
    Grille->SetRelativeLocation(FVector(0.,0.,100.*Motion.lift));
    const double Yaw=WatchArt::CapstanYaw(Motion);
    if(Capstan) Capstan->SetRelativeRotation(FRotator(0.,WatchArt::Yaw()+Yaw,0.));
    else Handle->SetRelativeRotation(FRotator(0.,Yaw,0.));
    const double T=GetWorld()->GetTimeSeconds();
    Brazier->SetIntensity(5800.f+static_cast<float>(280.*FMath::Sin(8.1*T)+180.*FMath::Sin(17.7*T)));
}
void AKingWatchYard::GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const
{
    Super::GetLifetimeReplicatedProps(OutLifetimeProps);
    DOREPLIFETIME(AKingWatchYard,bAtStand);
}
void AKingWatchYard::ShowStandard(bool bVisible)
{
    if(!HasAuthority() || bVisible==bAtStand) return;
    bAtStand=bVisible;
    OnRep_Standard();
    ForceNetUpdate();
}
void AKingWatchYard::OnRep_Standard()
{
    Standard->SetVisibility(bAtStand && !ImportedStandard);
    Cloth->SetVisibility(bAtStand && !ImportedStandard);
    if(ImportedStandard) ImportedStandard->SetVisibility(bAtStand);
}

AKingWatchKnight::AKingWatchKnight()
{
    bReplicates=true;
    bAlwaysRelevant=true;
    bUseControllerRotationYaw=false;
    SetReplicateMovement(false);
    PrimaryActorTick.bCanEverTick=true;
    SetRootComponent(CreateDefaultSubobject<USceneComponent>(TEXT("Feet")));
    Mannequin=CreateDefaultSubobject<USceneComponent>(TEXT("FallbackBody"));
    Mannequin->SetupAttachment(GetRootComponent());
    static ConstructorHelpers::FObjectFinder<UStaticMesh> Cube(TEXT("/Engine/BasicShapes/Cube.Cube"));
    static ConstructorHelpers::FObjectFinder<UStaticMesh> Cylinder(TEXT("/Engine/BasicShapes/Cylinder.Cylinder"));
    static ConstructorHelpers::FObjectFinder<UStaticMesh> Sphere(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
    auto Piece=[this](FName Id,FVector At,FVector Size,UStaticMesh* Mesh,bool bBanner=false)
    {
        auto* Part=CreateDefaultSubobject<UStaticMeshComponent>(Id);
        Part->SetupAttachment(bBanner?GetRootComponent():Mannequin.Get());
        Part->SetStaticMesh(Mesh);
        Part->SetRelativeLocation(At);
        Part->SetRelativeScale3D(Size/100.);
        Part->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        return Part;
    };
    for(int32 Sign:{-1,1})
    {
        Piece(Sign>0?TEXT("LegR"):TEXT("LegL"),FVector(0,Sign*14,39),FVector(21,21,78),Cylinder.Object);
        UpperArms.Add(Piece(Sign>0?TEXT("ArmR"):TEXT("ArmL"),FVector(6,Sign*36,127),FVector(18,18,31),Cylinder.Object));
        Forearms.Add(Piece(Sign>0?TEXT("ForearmR"):TEXT("ForearmL"),FVector(15,Sign*36,105),FVector(15,15,30),Cylinder.Object));
        Hands.Add(Piece(Sign>0?TEXT("GloveR"):TEXT("GloveL"),FVector(19,Sign*36,95),FVector(15,14,15),Sphere.Object));
        Piece(Sign>0?TEXT("PauldronR"):TEXT("PauldronL"),FVector(1,Sign*33,142),FVector(37,36,27),Sphere.Object);
    }
    Piece(TEXT("Cuirass"),FVector(0,0,108),FVector(48,60,83),Cylinder.Object);
    Piece(TEXT("Helm"),FVector(0,0,169),FVector(41,41,46),Sphere.Object);
    Piece(TEXT("Visor"),FVector(17,0,170),FVector(12,33,7),Cube.Object);
    Cape=Piece(TEXT("Cape"),FVector(-30,0,101),FVector(5,68,106),Cube.Object);
    Cape->SetRelativeRotation(FRotator(9,0,0));
    Shield=Piece(TEXT("Shield"),FVector(30,-38,102),FVector(11,49,67),Cube.Object);
    Staff=Piece(TEXT("Staff"),FVector(22,43,163),FVector(5,5,298),Cylinder.Object,true);
    Pennant=Piece(TEXT("Pennant"),FVector(22,101,265),FVector(5,116,77),Cube.Object,true);
    Pennant->SetVisibility(false);
    Staff->SetVisibility(false,true);
    Boom=CreateDefaultSubobject<USpringArmComponent>(TEXT("Boom"));
    Boom->SetupAttachment(GetRootComponent());
    Boom->SetRelativeLocation(FVector(0,0,158));
    Boom->TargetArmLength=245.f;
    Boom->SocketOffset=FVector(0.,54.,24.);
    Boom->bUsePawnControlRotation=true;
    auto* Follow=CreateDefaultSubobject<UCameraComponent>(TEXT("View"));
    Follow->SetupAttachment(Boom,USpringArmComponent::SocketName);
}
void AKingWatchKnight::GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const
{
    Super::GetLifetimeReplicatedProps(OutLifetimeProps);
    DOREPLIFETIME(AKingWatchKnight,HouseIndex);
}
void AKingWatchKnight::LoadArmour(int32 House)
{
    const TCHAR* Names[]={TEXT("Ash"),TEXT("Reed"),TEXT("Flint")};
    const FString Prefix(Names[House]);
    if(auto* Suit=WatchArt::Find(*(Prefix+TEXT("Knight"))))
        Harness=WatchArt::Mount(this,GetRootComponent(),Suit,188.2,FVector::ZeroVector);
    auto* Mesh=WatchArt::Find<USkeletalMesh>(*(Prefix+TEXT("Captain")));
    auto* Clip=WatchArt::Find<UAnimSequence>(*(Prefix+TEXT("Turn")));
    if(!Mesh || !Clip || !Mesh->GetSkeleton() || Mesh->GetSkeleton()!=Clip->GetSkeleton() ||
       !FMath::IsNearlyEqual(Clip->GetPlayLength(),1.2f,.04f)) return;

    float Yaw=static_cast<float>(WatchArt::Yaw());
    GConfig->GetFloat(TEXT("King.Art"),TEXT("CaptainYaw"),Yaw,GGameIni);
    TurnRig=NewObject<USkeletalMeshComponent>(this);
    TurnRig->SetupAttachment(GetRootComponent());
    TurnRig->SetSkeletalMeshAsset(Mesh);
    TurnRig->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    TurnRig->SetCanEverAffectNavigation(false);
    TurnRig->SetRelativeRotation(FRotator(0.,Yaw,0.));
    TurnRig->SetVisibility(false);
    TurnRig->RegisterComponent();
    TurnRig->AddTickPrerequisiteActor(this);
    // The replicated charge controls playback, including interrupted holds.
    TurnRig->PlayAnimation(Clip,false);
    TurnRig->SetPlayRate(0.f);
}
void AKingWatchKnight::Reach(double Grip)
{
    auto Link=[](UStaticMeshComponent* Part,FVector A,FVector B,double Diameter)
    {
        Part->SetRelativeLocation((A+B)*.5);
        Part->SetRelativeRotation(FRotationMatrix::MakeFromZ(B-A).Rotator());
        Part->SetRelativeScale3D(FVector(Diameter,Diameter,(B-A).Size()+4.)/100.);
    };
    for(int I=0;I<2;++I)
    {
        const double Side=I?1.:-1.;
        const FVector Shoulder(1,Side*30,141);
        // The handle crosses the operator at 50 cm forward. Reaching to
        // +/-22 cm places the palms on the outer and inner leather wraps.
        const FVector Palm=FMath::Lerp(FVector(18,Side*34,93),FVector(50,Side*22,124),Grip);
        const FVector Axis=(Palm-Shoulder).GetSafeNormal();
        const FVector Pole(-.55,Side*.7,-1.);
        const FVector Bend=(Pole-Axis*FVector::DotProduct(Pole,Axis)).GetSafeNormal();
        const double Height=FMath::Sqrt(FMath::Max(0.,31.*31.-(Palm-Shoulder).SizeSquared()*.25));
        const FVector Elbow=(Shoulder+Palm)*.5+Bend*Height;
        Link(UpperArms[I].Get(),Shoulder,Elbow,17.);
        Link(Forearms[I].Get(),Elbow,Palm,14.);
        Hands[I]->SetRelativeLocation(Palm);
    }
}
void AKingWatchKnight::FrameWinch(double Time, float DeltaSeconds)
{
    // Only move the camera. A temporary close view must never change the
    // controller yaw used by movement or steal the view of another house.
    const double Wanted=IsLocallyControlled()?WinchMotion::Ease((Time-.10)/.40):0.;
    if(Wanted==0. && WinchView==0.) return;
    WinchView=FMath::Max(Wanted,WinchView-DeltaSeconds*2.25);
    const double Weight=WinchMotion::Ease(WinchView);
    Boom->TargetArmLength=static_cast<float>(245.-46.*Weight);
    Boom->SocketOffset=FVector(0.,54.,24.)*(1.-Weight);
    Boom->bUsePawnControlRotation=Weight==0.;
    if(Weight==0.)
    {
        Boom->SetRelativeLocationAndRotation(FVector(0.,0.,158.),FRotator::ZeroRotator);
        return;
    }
    const FRotator Look=GetControlRotation();
    const FRotator Arc=(FRotator(-10.6,31.,0.)-Look).GetNormalized();
    const FVector Target=FMath::Lerp(GetActorLocation()+FVector(0.,0.,158.),FVector(-402.,400.,124.),Weight);
    Boom->SetWorldLocationAndRotation(Target,Look+Arc*Weight);
}

void AKingWatchKnight::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);
    using namespace NightWatch;
    auto* GS=GetWorld()->GetGameState<AKingWatchState>();
    if(!GS || GS->View.Num()!=FieldCount || HouseIndex<0 || HouseIndex>=3) return;
    const int* S=GS->View.GetData();
    const int H=HouseIndex;
    const FVector Target(-S[Z0+H],S[X0+H],0.);
    const FVector Delta=Target-GetActorLocation();
    const bool bNew=LastNight!=S[Night];
    FRotator Facing=GetActorRotation();
    if(LastNight==0 && GetNetMode()!=NM_DedicatedServer) LoadArmour(H);
    if(bNew)
    {
        LastNight=S[Night];
        Facing=FRotator(0.,H==S[Invader]?180.:0.,0.);
        const FLinearColor Colors[]={FLinearColor(.65f,.04f,.01f),FLinearColor(.03f,.5f,.24f),FLinearColor(.15f,.08f,.72f)};
        Cape->SetVectorParameterValueOnMaterials(TEXT("Color"),FVector(Colors[H].R,Colors[H].G,Colors[H].B));
        Shield->SetVectorParameterValueOnMaterials(TEXT("Color"),FVector(Colors[H].R,Colors[H].G,Colors[H].B));
    }
    else if(Delta.SizeSquared2D()>4.) Facing.Yaw=Delta.Rotation().Yaw;
    Facing.Roll=S[Stun0+H]>0?34.:0.;
    const auto Motion=GS->ReadWinch();
    const bool bRelease=S[Oath]==2 && S[Clock]==0;
    const bool bOperating=H==S[Warden] && (Motion.active || bRelease);
    const double ClipTime=bRelease?1.2:Motion.time;
    FVector Position=bNew?Target:FMath::VInterpTo(GetActorLocation(),Target,DeltaSeconds,22.f);
    if(bOperating)
    {
        const double Align=WinchMotion::Ease((ClipTime-.3)/.25);
        const double TurnYaw=WatchArt::CapstanYaw(Motion)-90.;
        Facing.Yaw+=FRotator::NormalizeAxis(TurnYaw-Facing.Yaw)*Align;
        Position=FMath::Lerp(Position,FVector(-Motion.z*100.,Motion.x*100.,0.),Align);
        // Remove centimetre rounding and keep contact during packet gaps.
        if(ClipTime>=.6)
        {
            const double A=Motion.angle;
            Position=FVector(-320.-110.*FMath::Cos(A)+50.*FMath::Sin(A),
                             405.+110.*FMath::Sin(A)+50.*FMath::Cos(A),0.);
        }
    }
    SetActorLocationAndRotation(Position,Facing);
    if(GetNetMode()==NM_DedicatedServer) return;
    FrameWinch(bOperating?ClipTime:0.,DeltaSeconds);
    const bool bProxy=bOperating ? !TurnRig : !Harness;
    if(Mannequin->IsVisible()!=bProxy) Mannequin->SetVisibility(bProxy,true);
    if(bProxy) Reach(bOperating?(bRelease?1.:Motion.grip):0.);
    if(TurnRig)
    {
        TurnRig->SetVisibility(bOperating);
        if(bOperating) TurnRig->SetPosition(static_cast<float>(ClipTime),false);
    }
    const bool bBearing=S[Carrier]==H;
    Staff->SetVisibility(bBearing);
    Pennant->SetVisibility(bBearing);
    const bool bGuard=bBearing?S[Parry]>0:S[Rest0+H]>58;
    Shield->SetVisibility(bProxy && !bOperating);
    Shield->SetRelativeLocation(FVector(bGuard?63:30,-38,102));
    if(Harness)
    {
        Harness->SetVisibility(!bOperating);
        const float Moving=FMath::Clamp(static_cast<float>(Delta.Size2D())/16.f,0.f,1.f);
        Gait+=Moving*DeltaSeconds*13.f;
        Harness->SetRelativeLocation(FVector(0.,0.,Moving*2.4f*FMath::Abs(FMath::Sin(Gait))));
        Harness->SetRelativeRotation(FRotator(bGuard?-9.:-3.*Moving,WatchArt::Yaw(),Moving*2.*FMath::Cos(Gait)));
    }
}
