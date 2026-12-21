#include "KingCourt.h"
#include "Camera/CameraComponent.h"
#include "Components/CapsuleComponent.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/InputComponent.h"
#include "Components/PointLightComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "EngineUtils.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/SpringArmComponent.h"
#include "Net/UnrealNetwork.h"
#include "UObject/ConstructorHelpers.h"

AKingRider::AKingRider()
{
    bUseControllerRotationYaw=false;
    GetCharacterMovement()->bOrientRotationToMovement=true;
    GetCharacterMovement()->MaxWalkSpeed=470.f;
    GetCapsuleComponent()->InitCapsuleSize(38.f,88.f);
    auto* Arm=CreateDefaultSubobject<USpringArmComponent>(TEXT("Arm"));
    Arm->SetupAttachment(GetRootComponent());
    Arm->SetRelativeLocation(FVector(0,0,80));
    Arm->TargetArmLength=350.f;
    Arm->bUsePawnControlRotation=true;
    auto* Camera=CreateDefaultSubobject<UCameraComponent>(TEXT("Follow"));
    Camera->SetupAttachment(Arm,USpringArmComponent::SocketName);
    static ConstructorHelpers::FObjectFinder<UStaticMesh> BodyMesh(TEXT("/Engine/BasicShapes/Cylinder.Cylinder"));
    static ConstructorHelpers::FObjectFinder<UStaticMesh> HelmMesh(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
    auto* Coat=CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Coat"));
    Coat->SetupAttachment(GetRootComponent());
    Coat->SetStaticMesh(BodyMesh.Object);
    Coat->SetRelativeScale3D(FVector(.58,.58,1.3));
    Coat->SetRelativeLocation(FVector(0,0,-19));
    Coat->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    auto* Helm=CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Helm"));
    Helm->SetupAttachment(GetRootComponent());
    Helm->SetStaticMesh(HelmMesh.Object);
    Helm->SetRelativeScale3D(FVector(.4,.4,.42));
    Helm->SetRelativeLocation(FVector(0,0,63));
    Helm->SetCollisionEnabled(ECollisionEnabled::NoCollision);
}

void AKingRider::SetupPlayerInputComponent(UInputComponent* Input)
{
    Super::SetupPlayerInputComponent(Input);
    Input->BindAxis(TEXT("March"),this,&AKingRider::March);
    Input->BindAxis(TEXT("Strafe"),this,&AKingRider::Strafe);
    Input->BindAxis(TEXT("Yaw"),this,&AKingRider::Turn);
    Input->BindAxis(TEXT("Pitch"),this,&AKingRider::Look);
}
void AKingRider::March(float Value){ AddMovementInput(FRotator(0,GetControlRotation().Yaw,0).Vector(),Value); }
void AKingRider::Strafe(float Value){ AddMovementInput(FRotator(0,GetControlRotation().Yaw+90,0).Vector(),Value); }
void AKingRider::Look(float Value){ AddControllerPitchInput(Value); }
void AKingRider::Turn(float Value){ AddControllerYawInput(Value); }

FVector AKingYard::Winch(){ return FVector(-320,405,90); }
AKingYard::AKingYard()
{
    PrimaryActorTick.bCanEverTick=true;
    PrimaryActorTick.bStartWithTickEnabled=false;
    PrimaryActorTick.TickInterval=.15f;
    bReplicates=true;
    bAlwaysRelevant=true;
    SetRootComponent(CreateDefaultSubobject<USceneComponent>(TEXT("Origin")));
    static ConstructorHelpers::FObjectFinder<UStaticMesh> Block(TEXT("/Engine/BasicShapes/Cube.Cube"));
    auto AddBlock=[this](FName Name,FVector At,FVector Size)
    {
        auto* Box=CreateDefaultSubobject<UStaticMeshComponent>(Name);
        Box->SetupAttachment(GetRootComponent());
        Box->SetStaticMesh(Block.Object);
        Box->SetRelativeScale3D(Size/100.);
        Box->SetRelativeLocation(At);
        Box->SetCollisionProfileName(TEXT("BlockAll"));
        return Box;
    };
    AddBlock(TEXT("Court"),FVector(-1340,0,-55),FVector(2680,2960,110));
    AddBlock(TEXT("Bridge"),FVector(1600,0,-55),FVector(3200,800,110));
    AddBlock(TEXT("West"),FVector(-2650,0,170),FVector(60,2960,340));
    AddBlock(TEXT("FarBank"),FVector(3170,0,110),FVector(60,800,220));
    for (int32 Side : {-1,1})
    {
        const FString End=Side<0?TEXT("L"):TEXT("R");
        AddBlock(FName(*(TEXT("Tower")+End)),FVector(0,Side*475,560),FVector(400,450,1120));
        AddBlock(FName(*(TEXT("Curtain")+End)),FVector(0,Side*1090,315),FVector(170,780,630));
        AddBlock(FName(*(TEXT("Parapet")+End)),FVector(1600,Side*383,75),FVector(3200,34,150));
        AddBlock(FName(*(TEXT("Bastion")+End)),FVector(-1340,Side*1450,165),FVector(2680,60,330));
        for(int32 I=0;I<5;++I)
        {
            const FName Name(*FString::Printf(TEXT("Merlon%d_%d"),Side,I));
            AddBlock(Name,FVector(-175,Side*475-180+90*I,1185),FVector(50,50,130));
        }
        auto* Torch=CreateDefaultSubobject<UPointLightComponent>(FName(*(TEXT("Torch")+End)));
        Torch->SetupAttachment(GetRootComponent());
        Torch->SetRelativeLocation(FVector(-355,Side*420,290));
        Torch->SetLightColor(Side>0?FLinearColor(1.f,.41f,.045f):FLinearColor(.21f,.53f,1.f));
        Torch->SetIntensity(Side>0?18000.f:6200.f);
        Torch->SetAttenuationRadius(850.f);
    }
    AddBlock(TEXT("Arch"),FVector(0,0,690),FVector(340,510,280));
    Crank=AddBlock(TEXT("Crank"),Winch(),FVector(85,85,180));
    Handle=AddBlock(TEXT("Handle"),Winch()+FVector(0,0,95),FVector(62,235,20));
    Portcullis=AddBlock(TEXT("Gate"),FVector(0,0,275),FVector(42,500,550));
    Portcullis->SetMobility(EComponentMobility::Movable);
    Portcullis->SetCollisionEnabled(ECollisionEnabled::QueryAndPhysics);
    auto* Sun=CreateDefaultSubobject<UDirectionalLightComponent>(TEXT("WinterSun"));
    Sun->SetupAttachment(GetRootComponent());
    Sun->SetRelativeRotation(FRotator(-42,26,0));
    Sun->SetIntensity(3.8f);
    Sun->SetLightColor(FLinearColor(1.f,.86f,.63f));
}
UStaticMeshComponent* AKingYard::GateAnchor() const { return Portcullis.Get(); }
void AKingYard::OnRep_Raised(){ Portcullis->SetRelativeLocation(FVector(0,0,bRaised?825:275)); }
void AKingYard::SetOpen(bool bValue)
{
    if(!HasAuthority()) return;
    // Only stop the clearance polling we started. Nightwatch runs its own
    // presentation tick on a listen server even when SetOpen is unchanged.
    if(bWaitingForClearance)
    {
        bWaitingForClearance=false;
        SetActorTickEnabled(false);
    }
    if(bRaised==bValue) return;
    if(!bValue)
    {
        // A player straddling the threshold must be able to clear it on either
        // side. This is a safe blocking test, not a production siege policy.
        for(TActorIterator<AKingRider> It(GetWorld());It;++It)
        {
            const FVector Local=GetActorTransform().InverseTransformPosition(It->GetActorLocation());
            if(FMath::Abs(Local.X)<94. && FMath::Abs(Local.Y)<312. && Local.Z<650.)
            {
                bWaitingForClearance=true;
                SetActorTickEnabled(true);
                return;
            }
        }
    }
    bRaised=bValue;
    OnRep_Raised();
    ForceNetUpdate();
}
void AKingYard::Tick(float DeltaTime)
{
    Super::Tick(DeltaTime);
    if(HasAuthority() && bWaitingForClearance) SetOpen(false);
}
void AKingYard::GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const
{
    Super::GetLifetimeReplicatedProps(OutLifetimeProps);
    DOREPLIFETIME(AKingYard,bRaised);
}
