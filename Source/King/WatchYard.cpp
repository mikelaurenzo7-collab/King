#include "WatchCourt.h"
#include "NightWatch.h"
#include "Camera/CameraComponent.h"
#include "Components/PointLightComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "GameFramework/SpringArmComponent.h"
#include "Net/UnrealNetwork.h"
#include "UObject/ConstructorHelpers.h"

AKingWatchYard::AKingWatchYard()
{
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
    Standard->SetVisibility(bAtStand);
    Cloth->SetVisibility(bAtStand);
}

AKingWatchKnight::AKingWatchKnight()
{
    bReplicates=true;
    bAlwaysRelevant=true;
    bUseControllerRotationYaw=false;
    SetReplicateMovement(false);
    PrimaryActorTick.bCanEverTick=true;
    SetRootComponent(CreateDefaultSubobject<USceneComponent>(TEXT("Feet")));
    static ConstructorHelpers::FObjectFinder<UStaticMesh> Cube(TEXT("/Engine/BasicShapes/Cube.Cube"));
    static ConstructorHelpers::FObjectFinder<UStaticMesh> Cylinder(TEXT("/Engine/BasicShapes/Cylinder.Cylinder"));
    static ConstructorHelpers::FObjectFinder<UStaticMesh> Sphere(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
    auto Piece=[this](FName Id,FVector At,FVector Size,UStaticMesh* Mesh)
    {
        auto* Part=CreateDefaultSubobject<UStaticMeshComponent>(Id);
        Part->SetupAttachment(GetRootComponent());
        Part->SetStaticMesh(Mesh);
        Part->SetRelativeLocation(At);
        Part->SetRelativeScale3D(Size/100.);
        Part->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        return Part;
    };
    for(int32 Sign:{-1,1})
    {
        Piece(Sign>0?TEXT("LegR"):TEXT("LegL"),FVector(0,Sign*14,39),FVector(21,21,78),Cylinder.Object);
        Piece(Sign>0?TEXT("ArmR"):TEXT("ArmL"),FVector(6,Sign*36,119),FVector(21,21,54),Cylinder.Object);
        Piece(Sign>0?TEXT("PauldronR"):TEXT("PauldronL"),FVector(1,Sign*33,142),FVector(37,36,27),Sphere.Object);
    }
    Piece(TEXT("Cuirass"),FVector(0,0,108),FVector(48,60,83),Cylinder.Object);
    Piece(TEXT("Helm"),FVector(0,0,169),FVector(41,41,46),Sphere.Object);
    Piece(TEXT("Visor"),FVector(17,0,170),FVector(12,33,7),Cube.Object);
    Cape=Piece(TEXT("Cape"),FVector(-30,0,101),FVector(5,68,106),Cube.Object);
    Cape->SetRelativeRotation(FRotator(9,0,0));
    Shield=Piece(TEXT("Shield"),FVector(30,-38,102),FVector(11,49,67),Cube.Object);
    Staff=Piece(TEXT("Staff"),FVector(22,43,163),FVector(5,5,298),Cylinder.Object);
    Pennant=Piece(TEXT("Pennant"),FVector(22,101,265),FVector(5,116,77),Cube.Object);
    Pennant->SetVisibility(false);
    Staff->SetVisibility(false,true);
    auto* Arm=CreateDefaultSubobject<USpringArmComponent>(TEXT("Boom"));
    Arm->SetupAttachment(GetRootComponent());
    Arm->SetRelativeLocation(FVector(0,0,158));
    Arm->TargetArmLength=385.f;
    Arm->bUsePawnControlRotation=true;
    auto* Follow=CreateDefaultSubobject<UCameraComponent>(TEXT("View"));
    Follow->SetupAttachment(Arm,USpringArmComponent::SocketName);
}
void AKingWatchKnight::GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const
{
    Super::GetLifetimeReplicatedProps(OutLifetimeProps);
    DOREPLIFETIME(AKingWatchKnight,HouseIndex);
}
void AKingWatchKnight::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);
    using namespace NightWatch;
    const auto* GS=GetWorld()->GetGameState<AKingWatchState>();
    if(!GS || GS->View.Num()!=FieldCount || HouseIndex<0 || HouseIndex>=3) return;
    const int* S=GS->View.GetData();
    const int H=HouseIndex;
    const FVector Target(-S[Z0+H],S[X0+H],0.);
    const FVector Delta=Target-GetActorLocation();
    const bool bNew=LastNight!=S[Night];
    FRotator Facing=GetActorRotation();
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
    SetActorLocationAndRotation(bNew?Target:FMath::VInterpTo(GetActorLocation(),Target,DeltaSeconds,22.f),Facing);
    const bool bBearing=S[Carrier]==H;
    Staff->SetVisibility(bBearing);
    Pennant->SetVisibility(bBearing);
    Shield->SetRelativeLocation(FVector((bBearing?S[Parry]>0:S[Rest0+H]>58)?63:30,-38,102));
}
