#include "KingCourt.h"
#include "RealmRules.h"
#include "Engine/Canvas.h"
#include "Engine/Engine.h"
#include "Engine/World.h"
#include "InputCoreTypes.h"

namespace Rookfall
{
    using namespace KingRules;
    const TCHAR* House(int32 H)
    {
        if(H==0) return TEXT("Ash");
        if(H==1) return TEXT("Reed");
        if(H==2) return TEXT("Flint");
        return TEXT("Free");
    }
    FString Option(const int* S,int M)
    {
        const TCHAR* Marches[]={TEXT("Take Westmill"),TEXT("Take Highford"),TEXT("Take Iron Crag"),TEXT("Take Greyfen"),TEXT("River tolls (+3)")};
        const TCHAR* Bids[]={TEXT("Feint (+2 if recall)"),TEXT("Raid 3 / gift 2"),TEXT("Bribe 4 / force 3"),TEXT("Army 5 / gift 1")};
        const TCHAR* Keys[]={TEXT("Bar gate (+1)"),TEXT("Open for rival"),TEXT("Coup (4 force)")};
        const TCHAR* Return[]={TEXT("Press on (1 guard)"),TEXT("Patrol (3 guard)"),TEXT("Ride home (5, rest tomorrow)")};
        switch(S[Phase])
        {
        case 0:return Marches[M];
        case 1:return FString::Printf(TEXT("Give keys to %s"),House(M));
        case 2:return Bids[M];
        case 3:return Keys[M];
        case 4:return Return[M];
        default:return TEXT("Next day");
        }
    }
}

AKingMode::AKingMode()
{
    DefaultPawnClass=AKingRider::StaticClass();
    HUDClass=AKingHUD::StaticClass();
    PlayerControllerClass=AKingController::StaticClass();
}
void AKingMode::InitGameState()
{
    Super::InitGameState();
    Realm.SetNumZeroed(KingRules::FieldCount);
    KingRules::Init(Realm.GetData());
    Seats.SetNum(3);
    Yard=GetWorld()->SpawnActor<AKingYard>(FVector::ZeroVector,FRotator::ZeroRotator);
}
void AKingMode::RestartPlayer(AController* Player)
{
    if(!IsValid(Player)) return;
    const int32 Slot=SpawnIndex++%21;
    const FVector Start(-1550-190*(Slot/7),((Slot+3)%7-3)*160,105);
    RestartPlayerAtTransform(Player,FTransform(FRotator(0,0,0),Start));
}
int32 AKingMode::SeatOf(AKingController* PC) const
{
    if(GetNetMode()==NM_Standalone) return KingRules::Owner(Realm.GetData());
    for(int32 I=0;I<Seats.Num();++I) if(Seats[I].Get()==PC) return I;
    return INDEX_NONE;
}
void AKingMode::PostLogin(APlayerController* NewPlayer)
{
    Super::PostLogin(NewPlayer);
    auto* PC=Cast<AKingController>(NewPlayer);
    if(!PC) return;
    for(auto& Seat:Seats) if(!Seat.IsValid()){ Seat=PC; break; }
    Send(PC,TEXT(""));
}
void AKingMode::Logout(AController* Exiting)
{
    for(auto& Seat:Seats) if(Seat.Get()==Exiting) Seat.Reset();
    Super::Logout(Exiting);
}
void AKingMode::Send(AKingController* PC,const FString& Message)
{
    TArray<int32> Fields;
    Fields.SetNumUninitialized(KingRules::FieldCount);
    const int32 H=SeatOf(PC);
    KingRules::Project(Realm.GetData(),H,Fields.GetData());
    PC->ClientView(Fields,H,Message);
}
void AKingMode::Submit(AKingController* PC,int32 Move,int32 Expected)
{
    using namespace KingRules;
    const int32 H=SeatOf(PC);
    if(Expected!=Realm[Revision] || !Legal(Realm.GetData(),H,Move))
    {
        Send(PC,TEXT("Order expired or unavailable."));
        return;
    }
    const APawn* Rider=PC->GetPawn();
    if(Realm[Phase]==3 && (!Rider || FVector::Dist(Rider->GetActorLocation(),AKingYard::Winch())>300.))
    {
        Send(PC,TEXT("Move within 3 m of the amber winch."));
        return;
    }
    if(!Apply(Realm.GetData(),H,Move,Expected)) return;
    if(Yard) Yard->SetOpen(Realm[Phase]==5 && Realm[Gate]==1);
    for(auto It=GetWorld()->GetPlayerControllerIterator();It;++It)
    {
        if(auto* Recipient=Cast<AKingController>(It->Get())) Send(Recipient,TEXT(""));
    }
}
void AKingController::ServerOrder_Implementation(int32 Move,int32 Revision)
{
    if(auto* Mode=GetWorld()->GetAuthGameMode<AKingMode>()) Mode->Submit(this,Move,Revision);
}
void AKingController::ClientView_Implementation(const TArray<int32>& Fields,int32 Seat,const FString& Message)
{
    View=Fields; House=Seat; Hint=Message;
}
void AKingController::PlayerTick(float DeltaTime)
{
    Super::PlayerTick(DeltaTime);
    if(!IsLocalController() || View.Num()!=KingRules::FieldCount) return;
    const FKey Keys[]={EKeys::One,EKeys::Two,EKeys::Three,EKeys::Four,EKeys::Five};
    for(int32 I=0;I<5;++I)
    {
        if(WasInputKeyJustPressed(Keys[I]) && KingRules::Legal(View.GetData(),House,I))
        {
            ServerOrder(I,View[KingRules::Revision]);
            break;
        }
    }
}
void AKingHUD::DrawHUD()
{
    Super::DrawHUD();
    using namespace KingRules;
    using Rookfall::House;
    const auto* PC=Cast<AKingController>(GetOwningPlayerController());
    if(!Canvas || !PC || PC->View.Num()!=FieldCount || !GEngine) return;
    const int* S=PC->View.GetData();
    const float Scale=FMath::Clamp(FMath::Min(Canvas->ClipX/900.f,Canvas->ClipY/610.f),.61f,1.5f);
    const FLinearColor Amber(1.f,.72f,.32f),White(.95f,.93f,.85f);
    float Y=23.f;
    auto Line=[&](const FString& Str,FLinearColor Color)
    {
        DrawText(Str,Color,24.f,Y,GEngine->GetMediumFont(),Scale);
        Y+=21.f*Scale;
    };
    DrawRect(FLinearColor(.014f,.023f,.025f,.86f),12,12,412*Scale,354*Scale+22);
    const int Ruler=(S[Phase]==5?S[Victor]:S[Crown]);
    Line(FString::Printf(TEXT("KING    /    ROOKFALL    /    DAY %d"),S[Day]),Amber);
    Line(FString::Printf(TEXT("You: %s    Crown: %s    Keys: %s"),PC->House<0?TEXT("Observer"):House(PC->House),House(Ruler),House(S[Captain])),White);
    Line(FString::Printf(TEXT("Gold    Ash %d    Reed %d    Flint %d"),S[AshGold],S[ReedGold],S[FlintGold]),White);
    Line(FString::Printf(TEXT("Mill %s   Ford %s   Crag %s   Fen %s"),House(S[Mill]),House(S[Ford]),House(S[Crag]),House(S[Fen])),White);
    Y+=8*Scale;
    const TCHAR* Stages[]={TEXT("March"),TEXT("Appoint a captain"),TEXT("Secret offer"),TEXT("Gate command"),TEXT("The bell"),TEXT("Dusk")};
    const int H=KingRules::Owner(S);
    Line(FString::Printf(TEXT("%s   /   House %s"),Stages[S[Phase]],House(H)),Amber);
    if(S[Phase]==3 && PC->House==H)
    {
        Line(FString::Printf(TEXT("Gift %d    Force %d    Winch within 3 m"),Gift(S[Offer]),Might(S[Offer])),White);
        if(const APawn* P=PC->GetPawn())
        {
            const FVector Location=AKingYard::Winch();
            const double Distance=FVector::Dist(P->GetActorLocation(),Location);
            Line(FString::Printf(TEXT("Amber winch: %.1f m"),Distance/100.),Amber);
            FVector2D Marker;
            if(GetOwningPlayerController()->ProjectWorldLocationToScreen(Location+FVector(0,0,150),Marker,true))
                DrawText(TEXT("WINCH"),Amber,Marker.X-25,Marker.Y,GEngine->GetMediumFont(),Scale);
        }
    }
    if(S[Phase]==5)
    {
        Line(FString::Printf(TEXT("Force %d    Guard %d    Paid %d"),S[Force],S[Guard],S[Bribe]),White);
        Line(S[Victor]==S[Crown]?TEXT("The crown holds."):TEXT("The crown has changed hands."),Amber);
    }
    if(S[Tired] && S[Phase]!=5) Line(TEXT("Tired horses. No full recall."),Amber);
    if(PC->House==H)
    {
        for(int M=0;M<5;++M) if(Legal(S,H,M))
        {
            const int Cost=Toll(S,M);
            FString Name=FString::Printf(TEXT("[%d]  %s"),M+1,*Rookfall::Option(S,M));
            if(Cost) Name+=FString::Printf(TEXT("   -%d gold"),Cost);
            Line(Name,White);
        }
    }
    else Line(TEXT("Waiting for their order."),White);
    if(!PC->Hint.IsEmpty()) Line(PC->Hint,Amber);
    Y+=9*Scale;
    Line(TEXT("WASD move   /   Mouse look   /   1-5 order"),Amber);
}
