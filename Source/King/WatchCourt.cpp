#include "WatchCourt.h"
#include "NightWatch.h"
#include "Engine/Canvas.h"
#include "Engine/Engine.h"
#include "Engine/World.h"
#include "InputCoreTypes.h"
#include "Net/UnrealNetwork.h"

namespace WatchCourt
{
    const TCHAR* NameOf(int32 H)
    {
        return H==0?TEXT("Ash"):H==1?TEXT("Reed"):H==2?TEXT("Flint"):TEXT("Observer");
    }
    FRotator Facing(const int* S,int32 H)
    {
        return FRotator(-10.,H==S[NightWatch::Invader]?180.:0.,0.);
    }
}

AKingWatchState::AKingWatchState()
{
    SetNetUpdateFrequency(20.f);
}
void AKingWatchState::GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const
{
    Super::GetLifetimeReplicatedProps(OutLifetimeProps);
    DOREPLIFETIME(AKingWatchState,View);
}

AKingWatchMode::AKingWatchMode()
{
    PrimaryActorTick.bCanEverTick=true;
    PrimaryActorTick.bStartWithTickEnabled=true;
    DefaultPawnClass=AKingWatchKnight::StaticClass();
    PlayerControllerClass=AKingWatchController::StaticClass();
    GameStateClass=AKingWatchState::StaticClass();
    HUDClass=AKingWatchHUD::StaticClass();
}
void AKingWatchMode::InitGameState()
{
    Super::InitGameState();
    Fields.SetNumZeroed(NightWatch::FieldCount);
    NightWatch::Init(Fields.GetData(),FMath::RandRange(1,3));
    Yard=GetWorld()->SpawnActor<AKingWatchYard>(FVector::ZeroVector,FRotator::ZeroRotator);
    Seats.SetNum(3);
    Knights.SetNum(3);
    for(int32 H=0;H<3;++H) SpawnHouse(H);
    Publish();
}
void AKingWatchMode::SpawnHouse(int32 H)
{
    const FVector Start(-Fields[NightWatch::Z0+H],Fields[NightWatch::X0+H],0.);
    const double Yaw=WatchCourt::Facing(Fields.GetData(),H).Yaw;
    Knights[H]=GetWorld()->SpawnActor<AKingWatchKnight>(Start,FRotator(0.,Yaw,0.));
    if(Knights[H]) Knights[H]->HouseIndex=H;
}
void AKingWatchMode::PostLogin(APlayerController* NewPlayer)
{
    auto* PC=Cast<AKingWatchController>(NewPlayer);
    if(PC)
    {
        // Flint starts as captain, so the first local player faces the choice.
        for(int32 H:{2,0,1})
        {
            if(!Seats[H].IsValid())
            {
                Seats[H]=PC;
                PC->HouseIndex=H;
                break;
            }
        }
    }
    Super::PostLogin(NewPlayer);
    if(PC && !PC->GetPawn()) RestartPlayer(PC);
}
void AKingWatchMode::RestartPlayer(AController* Player)
{
    auto* PC=Cast<AKingWatchController>(Player);
    if(!PC || !Knights.Num()) return;
    const int32 H=PC->HouseIndex;
    if(!Seats.IsValidIndex(H) || Seats[H].Get()!=PC)
    {
        if(IsValid(Knights[0])) PC->SetViewTarget(Knights[0]);
        return;
    }
    if(!IsValid(Knights[H])) SpawnHouse(H);
    if(!IsValid(Knights[H])) return;
    if(PC->GetPawn()!=Knights[H].Get()) PC->Possess(Knights[H]);
    PC->SetControlRotation(WatchCourt::Facing(Fields.GetData(),H));
    PC->ClientSetRotation(PC->GetControlRotation(),true);
}
void AKingWatchMode::Logout(AController* Exiting)
{
    for(auto& Seat:Seats)
    {
        if(Seat.Get()==Exiting)
        {
            if(Exiting->GetPawn()) Exiting->UnPossess();
            Seat.Reset();
        }
    }
    Super::Logout(Exiting);
}
void AKingWatchMode::Publish()
{
    auto* GS=GetWorld()->GetGameState<AKingWatchState>();
    if(!GS) return;
    GS->View=Fields;
    GS->View[NightWatch::Plan]=0;
    GS->View[NightWatch::Held]=0;
    GS->ForceNetUpdate();
    if(Yard)
    {
        Yard->SetOpen(NightWatch::GateUp(Fields.GetData())!=0);
        Yard->ShowStandard(Fields[NightWatch::Stage]==0);
    }
}
void AKingWatchMode::Council(AKingWatchController* Caller,int32 NightId,int32 Estate,int32 ExpectedOwner)
{
    if(!Caller || !Seats.IsValidIndex(Caller->HouseIndex) || Seats[Caller->HouseIndex].Get()!=Caller ||
       Fields[NightWatch::Night]!=NightId) return;
    const bool bChanged=Estate==-1?
        NightWatch::Appoint(Fields.GetData(),Caller->HouseIndex,ExpectedOwner):
        NightWatch::Buy(Fields.GetData(),Caller->HouseIndex,Estate,ExpectedOwner);
    if(bChanged) Publish();
}
void AKingWatchMode::ContinueWatch(AKingWatchController* Caller,int32 NightId)
{
    if(!Caller || !Seats.IsValidIndex(Caller->HouseIndex) || Seats[Caller->HouseIndex].Get()!=Caller ||
       Fields[NightWatch::Night]!=NightId || !NightWatch::Next(Fields.GetData(),FMath::RandRange(1,3))) return;
    for(int32 H=0;H<3;++H)
    {
        if(auto* PC=Seats[H].Get())
        {
            PC->Remaining=0;
            PC->bTap=false;
            PC->bHeld=false;
            PC->ClientSetRotation(WatchCourt::Facing(Fields.GetData(),H),true);
        }
    }
    Accumulator=0.f;
    Publish();
}
void AKingWatchMode::Tick(float DeltaTime)
{
    Super::Tick(DeltaTime);
    if(Fields.Num()!=NightWatch::FieldCount || Fields[NightWatch::Stage]==2) return;
    if(!Seats[0].IsValid() && !Seats[1].IsValid() && !Seats[2].IsValid()) return;
    Accumulator+=FMath::Min(DeltaTime,.25f);
    while(Accumulator>=.05f && Fields[NightWatch::Stage]!=2)
    {
        Accumulator-=.05f;
        AdvanceFrame();
    }
}
void AKingWatchMode::AdvanceFrame()
{
    using namespace NightWatch;
    int* S=Fields.GetData();
    int32 Buttons=0;
    for(int32 H=0;H<3;++H)
    {
        if(!IsValid(Knights[H]))
        {
            SpawnHouse(H);
            if(Seats[H].IsValid()) RestartPlayer(Seats[H].Get());
        }
        if(auto* PC=Seats[H].Get())
        {
            if(PC->Remaining>0)
            {
                --PC->Remaining;
                Walk(S,H,PC->Side,PC->InwardAxis);
                if(PC->bHeld || PC->bTap) Buttons|=1<<H;
                PC->bTap=false;
            }
        }
        else
        {
            const int Goal=BotGoal(S,H);
            const double DX=GoalX(S,H,Goal)-S[X0+H];
            const double DZ=GoalZ(S,H,Goal)-S[Z0+H];
            const double Speed=(S[Carrier]==H?78.:68.)/FMath::Max(120.,FMath::Sqrt(DX*DX+DZ*DZ));
            Walk(S,H,FMath::RoundToInt(DX*Speed),FMath::RoundToInt(DZ*Speed));
            if(BotButton(S,H)) Buttons|=1<<H;
        }
    }
    Step(S,Buttons);
    if(S[Stage]==2 && GetNetMode()==NM_Standalone)
    {
        for(int32 H=0;H<3;++H) if(!Seats[H].IsValid()) BotCouncil(S,H);
    }
    Publish();
}

void AKingWatchController::GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const
{
    Super::GetLifetimeReplicatedProps(OutLifetimeProps);
    DOREPLIFETIME(AKingWatchController,HouseIndex);
}
void AKingWatchController::PlayerTick(float DeltaTime)
{
    Super::PlayerTick(DeltaTime);
    if(!IsLocalController() || HouseIndex<0) return;
    const auto* GS=GetWorld()->GetGameState<AKingWatchState>();
    if(!GS || GS->View.Num()!=NightWatch::FieldCount) return;
    const int32 NightId=GS->View[NightWatch::Night];
    if(GS->View[NightWatch::Stage]==2)
    {
        const FKey EstateKeys[]={EKeys::One,EKeys::Two,EKeys::Three,EKeys::Four};
        for(int32 I=0;I<4;++I) if(WasInputKeyJustPressed(EstateKeys[I]))
            ServerCouncil(NightId,I,GS->View[NightWatch::Mill+I]);
        if(WasInputKeyJustPressed(EKeys::C) && HouseIndex==GS->View[NightWatch::Winner])
            ServerCouncil(NightId,-1,3-HouseIndex-NightWatch::CaptainNext(GS->View.GetData()));
        if(WasInputKeyJustPressed(EKeys::Enter)) ServerContinue(NightId);
        return;
    }
    float DX=0.f,DY=0.f;
    GetInputMouseDelta(DX,DY);
    const FRotator Old=GetControlRotation();
    SetControlRotation(FRotator(FMath::Clamp(FRotator::NormalizeAxis(Old.Pitch)+DY*.20,-50.,34.),Old.Yaw+DX*.20,0.));
    const bool bAction=IsInputKeyDown(EKeys::E) || IsInputKeyDown(EKeys::SpaceBar);
    SendElapsed+=DeltaTime;
    if(bLastButton==bAction && SendElapsed<.05f) return;
    bLastButton=bAction;
    SendElapsed=0.f;
    const double Forward=(IsInputKeyDown(EKeys::W)?1.:0.)-(IsInputKeyDown(EKeys::S)?1.:0.);
    const double Sideways=(IsInputKeyDown(EKeys::D)?1.:0.)-(IsInputKeyDown(EKeys::A)?1.:0.);
    const FVector Direction=FRotator(0.,GetControlRotation().Yaw,0.).RotateVector(FVector(Forward,Sideways,0.)).GetSafeNormal();
    ServerIntent(NightId,++SentSerial,FMath::RoundToInt(100.*Direction.Y),FMath::RoundToInt(-100.*Direction.X),bAction);
}
void AKingWatchController::ServerIntent_Implementation(int32 NightId,int32 Serial,int32 Right,int32 Inward,bool bAction)
{
    const auto* GS=GetWorld()->GetGameState<AKingWatchState>();
    if(HouseIndex<0 || Serial<=ReceivedSerial || !GS || GS->View.Num()!=NightWatch::FieldCount ||
       GS->View[NightWatch::Night]!=NightId || GS->View[NightWatch::Stage]==2) return;
    ReceivedSerial=Serial;
    Side=FMath::Clamp(Right,-100,100);
    InwardAxis=FMath::Clamp(Inward,-100,100);
    bTap|=bAction && !bHeld;
    bHeld=bAction;
    Remaining=6;
}
void AKingWatchController::ServerCouncil_Implementation(int32 NightId,int32 Estate,int32 ExpectedOwner)
{
    if(auto* Mode=GetWorld()->GetAuthGameMode<AKingWatchMode>()) Mode->Council(this,NightId,Estate,ExpectedOwner);
}
void AKingWatchController::ServerContinue_Implementation(int32 NightId)
{
    if(auto* Mode=GetWorld()->GetAuthGameMode<AKingWatchMode>()) Mode->ContinueWatch(this,NightId);
}

void AKingWatchHUD::DrawHUD()
{
    Super::DrawHUD();
    using namespace NightWatch;
    using WatchCourt::NameOf;
    auto* PC=Cast<AKingWatchController>(GetOwningPlayerController());
    const auto* GS=GetWorld()->GetGameState<AKingWatchState>();
    if(!Canvas || !GEngine || !PC || !GS || GS->View.Num()!=FieldCount) return;
    const int* S=GS->View.GetData();
    const int H=PC->HouseIndex;
    const float Scale=FMath::Clamp(Canvas->ClipX/1120.f,.63f,1.55f);
    const FLinearColor Gold(.99f,.71f,.29f),Pale(.98f,.92f,.78f);
    float Y=24.f;
    auto Line=[&](const FString& Str,const FLinearColor& Ink)
    {
        DrawText(Str,Ink,24.f,Y,GEngine->GetMediumFont(),Scale);
        Y+=24.f*Scale;
    };
    auto Label=[&](int X,int Z,int Height,const FString& Str)
    {
        FVector2D Marker;
        if(PC->ProjectWorldLocationToScreen(FVector(-Z,X,Height),Marker,true))
        {
            float W=0.f,T=0.f;
            GetTextSize(Str,W,T,GEngine->GetMediumFont(),Scale);
            DrawRect(FLinearColor(.025f,.018f,.013f,.82f),Marker.X-W*.5f-6,Marker.Y-4,W+12,T+8);
            DrawText(Str,Gold,Marker.X-W*.5f,Marker.Y,GEngine->GetMediumFont(),Scale);
        }
    };
    DrawRect(FLinearColor(.007f,.015f,.021f,.85f),12,12,475*Scale,(S[Stage]==2?269:117)*Scale+18);
    Line(FString::Printf(TEXT("KING    /    NIGHT %d    /    %s"),S[Night],NameOf(H)),Gold);
    Line(FString::Printf(TEXT("Crown  %s     Captain  %s     Rival  %s"),NameOf(S[Ruler]),NameOf(S[Warden]),NameOf(S[Invader])),Pale);
    if(S[Stage]==2)
    {
        Line(FString::Printf(TEXT("House %s rules Rookfall.  Captain earned %d."),NameOf(S[Winner]),S[Reward]),Gold);
        Line(FString::Printf(TEXT("Gold    Ash %d    Reed %d    Flint %d"),S[Gold0],S[Gold1],S[Gold2]),Pale);
        Line(FString::Printf(TEXT("Next captain  %s    %s"),NameOf(CaptainNext(S)),H==S[Winner]?TEXT("[C] Change"):TEXT("")),Gold);
        const TCHAR* Estates[]={TEXT("Westmill"),TEXT("Highford"),TEXT("Iron Crag"),TEXT("Greyfen")};
        for(int I=0;I<4;++I)
        {
            const int OwnerHouse=S[Mill+I];
            Line(FString::Printf(TEXT("[%d]  %s    %s    %d gold"),I+1,Estates[I],OwnerHouse<0?TEXT("Free"):NameOf(OwnerHouse),Price(OwnerHouse)),Pale);
        }
        Line(TEXT("One deed per night. Each pays 1 gold at dawn."),Pale);
        if(H>=0) Line(TEXT("Enter    /    Take the next watch"),Gold);
        return;
    }
    if(S[Stage]==0)
    {
        const TCHAR* Names[]={TEXT(""),TEXT("Ring bell"),TEXT("Sell gate"),TEXT("Take standard")};
        for(int I=1;I<=3;++I) Label(SiteX(I),SiteZ(I),I==3?315:275,Names[I]);
        const int At=H>=0?Site(S,H):0;
        if(H==S[Warden] && At>0 && At<4)
        {
            Line(FString::Printf(TEXT("Hold E    /    %s    %d%%"),Names[At],100*S[Charge]/24),Gold);
        }
        else Line(H==S[Warden]?TEXT("Reach the bell, winch or standard. Hold E."):TEXT("The captain holds the keys. Get into position."),Gold);
        Line(TEXT("Loyalty pays 1. A successful sale pays 4."),Pale);
    }
    else
    {
        Label(SiteX(4),SiteZ(4),221,TEXT("KEEP"));
        const int B=S[Carrier];
        Line(FString::Printf(TEXT("%s    /    %ds to dawn    /    Bearer  %s"),GateUp(S)?TEXT("Gate up"):TEXT("Gate barred"),(719-S[Clock])/20,NameOf(B)),Pale);
        if(H<0) Line(TEXT("Observing the struggle for the keep."),Gold);
        else if(S[Stun0+H]) Line(TEXT("Stunned. Regain your footing."),Gold);
        else if(H==B && Site(S,H)==4) Line(FString::Printf(TEXT("Hold E to plant    %d%%"),100*S[Plant]/32),Gold);
        else if(H==B) Line(S[Parry]?TEXT("Guard up!"):S[Rest0+H]?TEXT("Carry the banner. Recovering."):TEXT("Run to the keep. Tap E to parry."),Gold);
        else if(S[Rest0+H]) Line(TEXT("Recovering. Stay close."),Gold);
        else Line(Team(S,H)==Team(S,B)?TEXT("Protect your ally. E strikes a rival."):TEXT("Catch the bearer. E strikes and steals."),Gold);
    }
    Line(TEXT("WASD    /    Mouse    /    E or Space"),Pale);
    for(int I=0;I<3;++I)
    {
        if(H!=I) Label(S[X0+I],S[Z0+I],S[Carrier]==I?344:228,NameOf(I));
    }
}
