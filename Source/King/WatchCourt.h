#pragma once

#include "CoreMinimal.h"
#include "KingCourt.h"
#include "WinchMotion.h"
#include "GameFramework/GameStateBase.h"
#include "GameFramework/Pawn.h"
#include "WatchCourt.generated.h"

class UStaticMeshComponent;
class USkeletalMeshComponent;
class USpringArmComponent;
class UPointLightComponent;

// Only the public view replicates. The mode retains the absent captain's plan.
UCLASS()
class KING_API AKingWatchState : public AGameStateBase
{
    GENERATED_BODY()
public:
    AKingWatchState();
    virtual void GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const override;
    UPROPERTY(Replicated) TArray<int32> View;
    // One local interpolation clock for the crank and both of the operator's hands.
    WinchMotion::Pose ReadWinch();
private:
    WinchMotion::Pose Previous{}, Latest{};
    int32 LastSequence=INDEX_NONE, PoseNight=INDEX_NONE;
    double ReceivedAt=0.;
};

UCLASS()
class KING_API AKingWatchYard : public AKingYard
{
    GENERATED_BODY()
public:
    AKingWatchYard();
    virtual void BeginPlay() override;
    virtual void Tick(float DeltaSeconds) override;
    void ShowStandard(bool bVisible);
    virtual void GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const override;
    UFUNCTION() void OnRep_Standard();
    UPROPERTY(ReplicatedUsing=OnRep_Standard) bool bAtStand=true;
private:
    UPROPERTY() TObjectPtr<UStaticMeshComponent> Standard;
    UPROPERTY() TObjectPtr<UStaticMeshComponent> Cloth;
    UPROPERTY() TObjectPtr<UStaticMeshComponent> ImportedStandard;
    UPROPERTY() TObjectPtr<USceneComponent> Grille;
    UPROPERTY() TObjectPtr<UStaticMeshComponent> Capstan;
    UPROPERTY() TObjectPtr<UPointLightComponent> Brazier;
};

// Movement is derived from the authoritative centimetre coordinates on every
// machine, including the owning client. The pawn never supplies a position.
UCLASS()
class KING_API AKingWatchKnight : public APawn
{
    GENERATED_BODY()
public:
    AKingWatchKnight();
    virtual void Tick(float DeltaSeconds) override;
    virtual void GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const override;
    UPROPERTY(Replicated) int32 HouseIndex=INDEX_NONE;
private:
    UPROPERTY() TObjectPtr<UStaticMeshComponent> Staff;
    UPROPERTY() TObjectPtr<UStaticMeshComponent> Pennant;
    UPROPERTY() TObjectPtr<UStaticMeshComponent> Shield;
    UPROPERTY() TObjectPtr<UStaticMeshComponent> Cape;
    UPROPERTY() TObjectPtr<UStaticMeshComponent> Harness;
    UPROPERTY() TObjectPtr<USkeletalMeshComponent> TurnRig;
    UPROPERTY() TObjectPtr<USceneComponent> Mannequin;
    UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> UpperArms;
    UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Forearms;
    UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Hands;
    UPROPERTY() TObjectPtr<USpringArmComponent> Boom;
    double WinchView=0.;
    void FrameWinch(double Time, float DeltaSeconds);
    void LoadArmour(int32 House);
    void Reach(double Grip);
    int32 LastNight=0;
    float Gait=0.f;
};

UCLASS()
class KING_API AKingWatchController : public APlayerController
{
    GENERATED_BODY()
public:
    virtual void PlayerTick(float DeltaTime) override;
    virtual void GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const override;
    UFUNCTION(Server, Unreliable) void ServerIntent(int32 NightId, int32 Serial, int32 Right, int32 Inward, bool bAction);
    UFUNCTION(Server, Reliable) void ServerCouncil(int32 NightId, int32 Estate, int32 ExpectedOwner);
    UFUNCTION(Server, Reliable) void ServerContinue(int32 NightId);
    UPROPERTY(Replicated) int32 HouseIndex=INDEX_NONE;
    int32 Side=0;
    int32 InwardAxis=0;
    int32 Remaining=0;
    bool bHeld=false;
    bool bTap=false;
private:
    float SendElapsed=0.f;
    bool bLastButton=false;
    int32 SentSerial=0;
    int32 ReceivedSerial=0;
};

UCLASS()
class KING_API AKingWatchMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    AKingWatchMode();
    virtual void InitGameState() override;
    virtual void RestartPlayer(AController* Player) override;
    virtual void PostLogin(APlayerController* NewPlayer) override;
    virtual void Logout(AController* Exiting) override;
    virtual void Tick(float DeltaTime) override;
    void Council(AKingWatchController* Caller, int32 NightId, int32 Estate, int32 ExpectedOwner);
    void ContinueWatch(AKingWatchController* Caller, int32 NightId);
private:
    UPROPERTY() TObjectPtr<AKingWatchYard> Yard;
    UPROPERTY() TArray<TObjectPtr<AKingWatchKnight>> Knights;
    TArray<TWeakObjectPtr<AKingWatchController>> Seats;
    TArray<int32> Fields;
    float Accumulator=0.f;
    void SpawnHouse(int32 H);
    void AdvanceFrame();
    void Publish();
};

UCLASS()
class KING_API AKingWatchHUD : public AHUD
{
    GENERATED_BODY()
public:
    virtual void DrawHUD() override;
};
