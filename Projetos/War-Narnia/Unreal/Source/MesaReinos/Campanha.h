#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/HUD.h"
#include "Campanha.generated.h"

class AStaticMeshActor;
class ACameraActor;
class UMaterialInstanceDynamic;
class FJsonObject;

UCLASS()
class ACampanhaMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    ACampanhaMode();
};

UCLASS()
class ACampanhaHUD : public AHUD
{
    GENERATED_BODY()
public:
    virtual void BeginPlay() override;
    virtual void DrawHUD() override;
private:
    struct FPiece {
        AStaticMeshActor* Actor = nullptr;
        FTransform Base;
        FVector2D Pos;
        int Team = -1, Count = 0;
        FString Label;
    };
    struct FMove {
        int Id, N;
        FString Kind, From, To, Trade;
    };
    struct FFight {
        FString From, To;
        TArray<int> Dice[2];
        int Loss[2]{}, Team[2]{};
        float Time = -1;
        bool Sea = false;
    } Fight;
    TMap<FString, FPiece> Pieces;
    TArray<FMove> Moves;
    TArray<FVector4> Lines;
    TArray<FString> Cards;
    TArray<FPiece> Ships;
    UPROPERTY() TArray<TObjectPtr<UMaterialInterface>> Colors;
    UPROPERTY() TArray<TObjectPtr<AStaticMeshActor>> Dice;
    UPROPERTY() TObjectPtr<ACameraActor> Camera;
    UPROPERTY() TArray<TObjectPtr<AStaticMeshActor>> Fleet;
    UPROPERTY() TArray<TObjectPtr<UMaterialInstanceDynamic>> Sails;
    FVector Start;
    FRotator Overhead;
    bool Compact=false, Recording=false;
    int ClipFrame=0, TestClick=0;
    FString ClipDir;
    FString Service, Key, Phase, Heading, Mission, Source, Target, Error;
    int Version=-1, Round=0, Turn=0, Left=0, Winner=-1, Bonus=0, Choice=0, TradeChoice=0;
    float Delay=0, Scale=1, OX=0, OY=0, Clock=0;
    bool Pending=false, ShowCards=false, Fast=false, Borders=true, Confirm=false;
    bool Test=false, Snapped=false, Naval=false, Ground=false, WasDown=false;
    void Send(const FString& Path);
    void Receive(const TSharedPtr<FJsonObject>& Data);
    void Animate(float Dt);
    void Label(const FString& S,float X,float Y,float Size,FLinearColor Color,bool Center=false);
    void Box(float X,float Y,float W,float H,FLinearColor Color);
    void Segment(FVector2D A,FVector2D B,FLinearColor Color,float Width);
    void Shot(const FString& File);
};
