#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/HUD.h"
#include "GameFramework/PlayerController.h"
#include "KingCourt.generated.h"

class UStaticMeshComponent;

UCLASS()
class KING_API AKingRider : public ACharacter
{
    GENERATED_BODY()
public:
    AKingRider();
    virtual void SetupPlayerInputComponent(UInputComponent* Input) override;
private:
    void March(float Value);
    void Strafe(float Value);
    void Look(float Value);
    void Turn(float Value);
};

// Constructed from built-in primitives on each machine. Only the public gate
// state replicates here. Client projections live on each owning controller.
UCLASS()
class KING_API AKingYard : public AActor
{
    GENERATED_BODY()
public:
    AKingYard();
    void SetOpen(bool bValue);
    virtual void Tick(float DeltaTime) override;
    virtual void GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const override;
    static FVector Winch();
protected:
    UStaticMeshComponent* GateAnchor() const;
    UPROPERTY() TObjectPtr<UStaticMeshComponent> Crank;
    UPROPERTY() TObjectPtr<UStaticMeshComponent> Handle;
private:
    bool bWaitingForClearance=false;
    UPROPERTY() TObjectPtr<UStaticMeshComponent> Portcullis;
    UPROPERTY(ReplicatedUsing=OnRep_Raised) bool bRaised=false;
    UFUNCTION() void OnRep_Raised();
};

UCLASS()
class KING_API AKingController : public APlayerController
{
    GENERATED_BODY()
public:
    virtual void PlayerTick(float DeltaTime) override;
    UFUNCTION(Server, Reliable) void ServerOrder(int32 Move, int32 Revision);
    UFUNCTION(Client, Reliable) void ClientView(const TArray<int32>& Fields, int32 Seat, const FString& Message);
    TArray<int32> View;
    int32 House=INDEX_NONE;
    FString Hint;
};

UCLASS()
class KING_API AKingMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    AKingMode();
    virtual void InitGameState() override;
    virtual void RestartPlayer(AController* Player) override;
    virtual void PostLogin(APlayerController* NewPlayer) override;
    virtual void Logout(AController* Exiting) override;
    void Submit(AKingController* Player, int32 Move, int32 Expected);
private:
    UPROPERTY() TObjectPtr<AKingYard> Yard;
    TArray<TWeakObjectPtr<AKingController>> Seats;
    TArray<int32> Realm;
    int32 SpawnIndex=0;
    int32 SeatOf(AKingController* PC) const;
    void Send(AKingController* PC, const FString& Message);
};

UCLASS()
class KING_API AKingHUD : public AHUD
{
    GENERATED_BODY()
public:
    virtual void DrawHUD() override;
};
