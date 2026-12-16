#include "Campanha.h"
#include "Engine/Canvas.h"
#include "Engine/Engine.h"
#include "Engine/StaticMesh.h"
#include "Engine/StaticMeshActor.h"
#include "EngineUtils.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Materials/MaterialInterface.h"
#include "GameFramework/PlayerController.h"
#include "HttpModule.h"
#include "Interfaces/IHttpResponse.h"
#include "Serialization/JsonSerializer.h"
#include "Misc/FileHelper.h"
#include "UnrealClient.h"

namespace Mesa {
const TCHAR* Names[]={TEXT("Nárnia"),TEXT("Telmar"),TEXT("Inverno"),TEXT("Calormânia")};
const TCHAR* Mat[]={TEXT("vermelho"),TEXT("verde"),TEXT("azul"),TEXT("amarelo")};
const FLinearColor Ink(.009f,.023f,.034f,.96f), Gold(.96f,.63f,.22f), Paper(1,.92f,.75f), Muted(.54f,.67f,.68f);
const FLinearColor Trim[]={{.59f,.022f,.048f},{.008f,.28f,.133f},{.018f,.16f,.59f},{.86f,.407f,.033f}};
float S(float U){ return FMath::SmoothStep(0.f,1.f,U); }
}
using namespace Mesa;

ACampanhaMode::ACampanhaMode()
{
    DefaultPawnClass=nullptr;
    HUDClass=ACampanhaHUD::StaticClass();
}
void ACampanhaHUD::BeginPlay()
{
    Super::BeginPlay();
    PlayerOwner->bShowMouseCursor=true;
    PlayerOwner->bAutoManageActiveCameraTarget=false;
    FInputModeGameAndUI Input;
    Input.SetHideCursorDuringCapture(false).SetLockMouseToViewportBehavior(EMouseLockMode::DoNotLock);
    PlayerOwner->SetInputMode(Input);
    for(TActorIterator<ACameraActor> It(GetWorld());It;++It)
        if(FMath::Abs(It->GetActorLocation().X)<20 && It->GetCameraComponent()->ProjectionMode==ECameraProjectionMode::Orthographic)
        { Camera=*It; Start=It->GetActorLocation(); PlayerOwner->SetViewTarget(Camera);
            auto& PP=Camera->GetCameraComponent()->PostProcessSettings;
            PP.bOverride_VignetteIntensity=true;PP.VignetteIntensity=.34f;
            PP.bOverride_BloomIntensity=true;PP.BloomIntensity=.19f; break; }
    for(const TCHAR* C:Mat)
        Colors.Add(LoadObject<UMaterialInterface>(nullptr,*FString::Printf(TEXT("/Game/Mesa/M_%s.M_%s"),C,C)));
    for(TActorIterator<AStaticMeshActor> It(GetWorld());It;++It){
        UStaticMesh* M=It->GetStaticMeshComponent()->GetStaticMesh();
        if(!M) continue;
        FPiece P; P.Actor=*It; P.Base=It->GetActorTransform();
        if(M->GetName()==TEXT("soldado")&&It->Tags.Num()) Pieces.Add(It->Tags[0].ToString(),P);
        if(M->GetName()==TEXT("navio")){
            P.Team=Colors.IndexOfByKey(It->GetStaticMeshComponent()->GetMaterial(1));
            Ships.Add(P);
        }
    }
    Ships.Sort([](const FPiece& A,const FPiece& B){return A.Team<B.Team;});
    for(int I=0;I<6;I++){
        auto* A=GetWorld()->SpawnActor<AStaticMeshActor>();
        auto* C=A->GetStaticMeshComponent(); C->SetMobility(EComponentMobility::Movable);
        C->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        const FString Id=I<3?TEXT("Ataque"):TEXT("Defesa");
        C->SetStaticMesh(LoadObject<UStaticMesh>(nullptr,*FString::Printf(TEXT("/Game/Mesa/%s.%s"),*Id,*Id)));
        C->SetMaterial(0,LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Mesa/M_Miniaturas.M_Miniaturas")));
        A->SetActorHiddenInGame(true); A->SetActorScale3D(FVector(.55f));Dice.Add(A);
    }
    Test=FParse::Param(FCommandLine::Get(),TEXT("Ensaio"));
    FString File,Info,Port;
    if(!Camera||Pieces.Num()!=42||Ships.Num()!=4||Colors.Contains(nullptr)){
        Error=TEXT("Cena incompleta. Valide o mapa com Gerar.ps1.");return;
    }
    if(!FParse::Value(FCommandLine::Get(),TEXT("MesaSessao="),File)||
       !FFileHelper::LoadFileToString(Info,*File)||!Info.Split(TEXT(" "),&Port,&Key)||!Port.IsNumeric()){
        Error=TEXT("Abra a partida pelo script Unreal/Jogar.ps1.");return;
    }
    Service=TEXT("http://127.0.0.1:")+Port;
    Send(TEXT("/read"));
}

void ACampanhaHUD::Send(const FString& Path)
{
    if(Pending||Service.IsEmpty())return;
    Pending=true;
    auto Req=FHttpModule::Get().CreateRequest();
    Req->SetURL(Service+Path);
    Req->SetVerb(TEXT("POST"));
    Req->SetHeader(TEXT("Authorization"),Key);
    Req->SetTimeout(6);
    Req->OnProcessRequestComplete().BindWeakLambda(this,[this](FHttpRequestPtr,FHttpResponsePtr R,bool Ok){
        Pending=false;
        TSharedPtr<FJsonObject> J;
        if(Ok && R.IsValid() && R->GetResponseCode()==200 &&
            FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(R->GetContentAsString()),J) && J.IsValid()){
            Error.Empty();Receive(J);
        }else Error=TEXT("A conexão local falhou. Clique para reconectar.");
    });
    if(!Req->ProcessRequest()){ Pending=false; Error=TEXT("Falha ao iniciar a conexão local."); }
}

void ACampanhaHUD::Receive(const TSharedPtr<FJsonObject>& D)
{
    Version=D->GetIntegerField(TEXT("version"));Round=D->GetIntegerField(TEXT("round"));
    Turn=D->GetIntegerField(TEXT("turn")); Left=D->GetIntegerField(TEXT("left"));
    Winner=D->GetIntegerField(TEXT("winner")); Bonus=D->GetIntegerField(TEXT("bonus"));
    Phase=D->GetStringField(TEXT("phase"));Heading=D->GetStringField(TEXT("title"));
    Mission=D->GetStringField(TEXT("mission"));
    Source.Reset();Target.Reset();Moves.Reset();Cards.Reset();Choice=0;TradeChoice=0;Confirm=false;
    Delay=Test?.012f:(Fast?.07f:.32f);
    if(D->HasField(TEXT("lines"))){
        Lines.Reset();
        for(auto V:D->GetArrayField(TEXT("lines"))){
            auto& L=V->AsArray();Lines.Emplace(L[0]->AsNumber(),L[1]->AsNumber(),L[2]->AsNumber(),L[3]->AsNumber());
        }
    }
    TMap<FString,FString> Hand;
    for(auto V:D->GetArrayField(TEXT("cards"))){
        auto C=V->AsObject(); Cards.Add(C->GetStringField(TEXT("label")));Hand.Add(C->GetStringField(TEXT("id")),Cards.Last());
    }
    for(auto V:D->GetArrayField(TEXT("moves"))){
        auto M=V->AsObject(); FMove A;
        A.Id=M->GetIntegerField(TEXT("i")); A.N=M->GetIntegerField(TEXT("n"));
        A.Kind=M->GetStringField(TEXT("kind")); A.From=M->GetStringField(TEXT("from")); A.To=M->GetStringField(TEXT("to"));
        for(auto C:M->GetArrayField(TEXT("cards"))){ if(!A.Trade.IsEmpty())A.Trade+=TEXT("   /   "); A.Trade+=Hand.FindRef(C->AsString()); }
        Moves.Add(A);
    }
    if(D->HasField(TEXT("battle"))){
        auto B=D->GetObjectField(TEXT("battle"));
        Fight.From=B->GetStringField(TEXT("from"));Fight.To=B->GetStringField(TEXT("to"));
        Fight.Sea=B->GetBoolField(TEXT("sea"));Fight.Time=0;
        for(int I=0;I<2;I++){
            Fight.Team[I]=B->GetIntegerField(I?TEXT("d"):TEXT("a"));
            Fight.Loss[I]=B->GetIntegerField(I?TEXT("defenderLosses"):TEXT("attackerLosses"));
            Fight.Dice[I].Reset();
            for(auto N:B->GetArrayField(I?TEXT("defenseDice"):TEXT("attackDice")))Fight.Dice[I].Add(int(N->AsNumber()));
        }
    }
    for(auto V:D->GetArrayField(TEXT("pieces"))){
        auto T=V->AsObject();const auto Id=T->GetStringField(TEXT("id"));
        FPiece* P=Pieces.Find(Id);
        if(!P){Error=TEXT("Identificador ausente no mapa: ")+Id;return;}
        P->Pos=FVector2D(T->GetNumberField(TEXT("x")),T->GetNumberField(TEXT("y")));
        P->Label=T->GetStringField(TEXT("name"));P->Count=T->GetIntegerField(TEXT("units"));P->Team=T->GetIntegerField(TEXT("team"));
        if(Fight.Time<0||Id!=Fight.To)P->Actor->GetStaticMeshComponent()->SetMaterial(1,Colors[P->Team]);
    }
    if(Test)UE_LOG(LogTemp,Display,TEXT("PARTIDA %d | rodada %d | %s | vez %d | opcoes %d"),Version,Round,*Phase,Turn,Moves.Num());
}

void ACampanhaHUD::Shot(const FString& File){
    FScreenshotRequest::RequestScreenshot(FPaths::ConvertRelativePathToFull(FPaths::ProjectSavedDir()/TEXT("Frames")/(File+TEXT(".png"))),false,false);
}

void ACampanhaHUD::Animate(float Dt)
{
    Clock+=Dt;
    for(int I=0;I<Ships.Num();++I){
        auto& P=Ships[I];auto R=P.Base.Rotator();
        R.Roll+=2.6f*FMath::Sin(1.7f*Clock+I);R.Pitch+=1.6f*FMath::Sin(1.21f*Clock+2*I);
        P.Actor->SetActorLocationAndRotation(P.Base.GetLocation()+FVector(0,0,2*FMath::Sin(2*Clock+I)),R);
    }
    if(Fight.Time<0)return;
    Fight.Time+=Dt*(Test?2.8f:Fast?2.15f:1.f);
    const float T=Fight.Time;
    auto& A=Pieces.FindChecked(Fight.From);
    auto& B=Pieces.FindChecked(Fight.To);
    const FVector P=A.Base.GetLocation(),Q=B.Base.GetLocation();
    const float Focus=S(T/.43f)*(1-S((T-1.46f)/.54f));
    const float Width=FMath::Lerp(1672.f,float(FMath::Clamp((P-Q).Size()*1.7,600.,1320.)),Focus);
    Camera->GetCameraComponent()->SetOrthoWidth(Width);
    Camera->SetActorLocation(Start+((P+Q)*.5f-FVector(0,0,34))*Focus);
    const float Push=S((T-.18f)/.42f)*(1-S((T-.78f)/.54f));
    const float Brace=S(T/.18f)*(1-S((T-.18f)/.23f));
    const float Impact=S((T-.57f)/.12f)*(1-S((T-.72f)/.56f));
    for(int I=0;I<2;I++){
        auto& Soldier=I?B:A;
        auto& Piece=Fight.Sea?Ships[Fight.Team[I]]:Soldier;
        const FVector Origin=I?Q:P, Direction=((I?P:Q)-Origin).GetSafeNormal();
        float Lunge=(I?.16f:.54f)*Push-.045f*Brace-.13f*Impact*(Fight.Loss[I]>0);
        FVector TargetPos=Origin+(I?P-Q:Q-P)*Lunge;
        TargetPos.Z+=FMath::Sin(PI*Push)*(I?9:19)+6*Push;
        if(Fight.Sea){
            TargetPos.Z+=48;
            TargetPos=FMath::Lerp(Piece.Base.GetLocation(),TargetPos,Focus);
            Soldier.Actor->SetActorHiddenInGame(Focus>.58f);
        }
        auto R=Piece.Base.Rotator();
        R.Yaw+=FMath::FindDeltaAngleDegrees(R.Yaw,Direction.Rotation().Yaw-(Fight.Sea?0:90))*Focus;
        R.Pitch+=(Fight.Loss[I]?24.f:6.f)*Impact-12*Push+6*Brace;
        R.Roll+=(I?1:-1)*Impact*(Fight.Loss[I]?29:8);
        Piece.Actor->SetActorLocationAndRotation(TargetPos,R);
    }
    if(T>1.01f)B.Actor->GetStaticMeshComponent()->SetMaterial(1,Colors[B.Team]);
    for(int I=0;I<6;I++){
        const int Row=I/3,J=I%3;
        auto* Die=Dice[I].Get();
        const float U=FMath::Clamp((T-.1f-.048f*J)/.79f,0.f,1.f);
        const bool Visible=Fight.Dice[Row].IsValidIndex(J)&&U>0&&T<1.65f;
        Die->SetActorHiddenInGame(!Visible);if(!Visible)continue;
        const int N=Fight.Dice[Row][J],Top=Row?6:5,Side=Row?2:1;
        FRotator Face=FRotator::ZeroRotator;
        if(N==7-Top)Face.Roll=180;
        if(N==3||N==4)Face.Pitch=N==3?90:-90;
        if(N==Side||N==7-Side)Face.Roll=N==Side?90:-90;
        const float Bounce=FMath::Abs(FMath::Sin(U*PI*2.9f))*(1-U);
        const float Offset=(Row?1:-1)*(.058f+.049f*J+.11f*(1-S(U)));
        FVector Pos=Camera->GetActorLocation()+Camera->GetActorForwardVector()*2250+
            Camera->GetActorRightVector()*Width*Offset+Camera->GetActorUpVector()*Width*(-.145f+.104f*Bounce);
        const float Spin=(1-S(U))*360;
        FQuat R=FRotator(0,0,53.13f).Quaternion()*FRotator(Spin*2,Spin,Spin).Quaternion()*Face.Quaternion();
        Die->SetActorLocationAndRotation(Pos,R);
        Die->SetActorScale3D(FVector(Width*.00037f*S(U*6)*(1-S((T-1.45f)/.2f))));
    }
    if(Test&&T>=.69f&&T<1.45f&&!(Fight.Sea?Naval:Ground)){
        (Fight.Sea?Naval:Ground)=true;
        Shot(Fight.Sea?TEXT("Naval"):TEXT("Terra"));
    }
    if(T>=2){
        Fight.Time=-1;
        A.Actor->SetActorTransform(A.Base); B.Actor->SetActorTransform(B.Base);
        Delay=Test?.01f:.16f;
    }
}

void ACampanhaHUD::Label(const FString& Str,float X,float Y,float Size,FLinearColor Color,bool Center)
{
    UFont* Font=GEngine->GetMediumFont();
    float W,H; GetTextSize(Str,W,H,Font,1);
    const float Factor=Size*Scale/FMath::Max(H,1.f);
    DrawText(Str,Color,OX+X*Scale-(Center?W*Factor*.5f:0),OY+Y*Scale,Font,Factor);
}
void ACampanhaHUD::Box(float X,float Y,float W,float H,FLinearColor Color)
{
    DrawRect(Color,OX+X*Scale,OY+Y*Scale,W*Scale,H*Scale);
}
void ACampanhaHUD::Segment(FVector2D A,FVector2D B,FLinearColor Color,float Width)
{
    DrawLine(OX+A.X*Scale,OY+A.Y*Scale,OX+B.X*Scale,OY+B.Y*Scale,Color,Width*Scale);
}

void ACampanhaHUD::DrawHUD()
{
    Super::DrawHUD();
    if(!Canvas||!PlayerOwner)return;
    Scale=FMath::Min(Canvas->SizeX/1672.f,Canvas->SizeY/941.f);
    OX=(Canvas->SizeX-1672*Scale)*.5f; OY=(Canvas->SizeY-941*Scale)*.5f;
    const float Dt=FMath::Min(GetWorld()->GetDeltaSeconds(),.08f);
    float MX=-1,MY=-1; PlayerOwner->GetMousePosition(MX,MY);
    const bool Down=PlayerOwner->IsInputKeyDown(EKeys::LeftMouseButton);
    bool Click=Down&&!WasDown;WasDown=Down;
    MX=(MX-OX)/Scale; MY=(MY-OY)/Scale;
    if(!Error.IsEmpty()||Version<0){
        Box(340,421,992,94,Ink);
        Label(Error.IsEmpty()?TEXT("Preparando a campanha…"):Error,836,449,29,Paper,true);
        if(Click&&!Pending)Send(TEXT("/read"));
        return;
    }
    Animate(Dt);
    auto Play=[this](int Id){Send(FString::Printf(TEXT("/play/%d/%d"),Version,Id));};
    auto Button=[&](const FString& Title,float X,float Y,float W,bool Primary=false){
        bool Hot=MX>=X&&MX<X+W&&MY>=Y&&MY<Y+45;
        Box(X,Y,W,45,Hot?Paper:Primary?Gold:FLinearColor(.039f,.085f,.103f));
        Label(Title,X+W/2,Y+10,21,(Hot||Primary)?Ink:Paper,true);
        bool Hit=Hot&&Click&&!Pending;
        if(Hit)Click=false;
        return Hit;
    };
    if(Test&&!Snapped&&Clock>.85f&&Fight.Time<0){Shot(TEXT("Partida"));Snapped=true;}
    if(Test&&((Ground&&Naval&&Fight.Time<0)||Clock>100||Winner>=0)){
        UE_LOG(LogTemp,Display,TEXT("FIM_ENSAIO v%d terra=%d mar=%d"),Version,int(Ground),int(Naval));
        FPlatformMisc::RequestExit(false);return;
    }
    if(Fight.Time>=0){
        Box(385,20,902,82,Ink);Box(385,101,902,2,Gold);
        Label(Fight.Sea?TEXT("CONFRONTO NAVAL"):TEXT("BATALHA TERRESTRE"),836,30,18,Gold,true);
        Label(Pieces[Fight.From].Label+TEXT("   >   ")+Pieces[Fight.To].Label,836,55,30,Paper,true);
        for(int I=0;I<2;I++){
            float X=I?843:399;
            Box(X,812,430,68,Ink);Box(X,812,430,4,Trim[I?3:0]);
            FString Text=FString(Names[Fight.Team[I]])+TEXT("    ");
            if(Fight.Time>.84f){
                for(auto N:Fight.Dice[I])Text+=FString::Printf(TEXT(" %d "),N);
                Text+=FString::Printf(TEXT("     •     -%d"),Fight.Loss[I]);
            } else Text+=I?TEXT("Defesa"):TEXT("Ataque");
            Label(Text,X+215,833,24,Paper,true);
        }
        return;
    }
    if(!Pending&&!ShowCards&&Winner<0&&(Turn!=0||Test)&&(!Test||Snapped)){
        Delay-=Dt;
        if(Delay<=0){
            int Id=Turn?-1:-2;
            if(Test&&!Turn&&Version<35&&Moves.Num()) Id=Moves[0].Id;
            Play(Id);
        }
    }
    if(Borders)for(const auto& L:Lines){
        FVector2D A(L.X,L.Y),B(L.Z,L.W);
        Segment(A,B,{.028f,.016f,.006f,.57f},2.85f);
        Segment(A,B,{1,.81f,.42f,.83f},1.24f);
    }
    FString Hover;
    float Best=51;
    for(auto& KV:Pieces){
        auto& P=KV.Value;const float Dist=FVector2D::Distance(P.Pos-FVector2D(0,12),FVector2D(MX,MY));
        if(Dist<Best){Hover=KV.Key;Best=Dist;}
    }
    if(Click&&!ShowCards&&MY>88&&MY<747&&!Pending&&!Turn){
        if(!Source.IsEmpty()&&Moves.ContainsByPredicate([&](auto& M){return M.From==Source&&M.To==Hover&&!Hover.IsEmpty();})){
            Target=Hover;Choice=0;
        }else{
            Source=Moves.ContainsByPredicate([&](auto& M){return M.From==Hover;})?Hover:FString();
            Target.Reset();Choice=0;
        }
    }
    if(PlayerOwner->WasInputKeyJustPressed(EKeys::RightMouseButton)){Source.Reset();Target.Reset();ShowCards=false;}
    if(!Source.IsEmpty()&&!Target.IsEmpty())Segment(Pieces[Source].Pos,Pieces[Target].Pos,Gold,3);
    for(auto& KV:Pieces){
        const auto& P=KV.Value;
        const bool Selected=KV.Key==Source||KV.Key==Target||KV.Key==Hover;
        bool Legal=Moves.ContainsByPredicate([&](const FMove& M){
            return Source.IsEmpty()?M.From==KV.Key:M.From==Source&&M.To==KV.Key;
        });
        const float X=P.Pos.X,Y=P.Pos.Y;
        if(Selected||Legal){
            for(int I=0;I<24;I++){
                auto Ring=[&](int J){return FVector2D(X+24*cos(J*PI/12),Y-6+12*sin(J*PI/12));};
                Segment(Ring(I),Ring(I+1),Selected?Paper:Gold,Selected?3.1f:2);
            }
        }
        const float W=FMath::Clamp(7.5f*P.Label.Len()+33,65.f,144.f);
        Box(X-W*.5f,Y+4,W,23,Selected?Gold:Ink);
        Box(X-W*.5f,Y+4,24,23,Trim[P.Team]);
        Label(FString::FromInt(P.Count),X-W*.5f+12,Y+6,16,P.Team==3?Ink:Paper,true);
        Label(P.Label,X+12,Y+7,P.Label.Len()>17?13:15,Selected?Ink:Paper,true);
    }
    Box(37,27,1598,58,Ink);Box(37,85,1598,2,Gold);
    Label(TEXT("N Á R N I A"),63,41,26,Gold);
    Label(FString::Printf(TEXT("RODADA  %02d"),Round),256,45,18,Paper);
    for(int I=0;I<4;I++){
        int Total=0;for(auto& KV:Pieces)Total+=KV.Value.Team==I;
        float X=454+I*220;
        Box(X,47,14,14,Trim[I]);if(Turn==I)Box(X,77,175,3,Gold);
        Label(FString::Printf(TEXT("%s   %d"),Names[I],Total),X+23,41,21,Turn==I?Paper:Muted);
    }
    if(Button(FString::Printf(TEXT("Cartas  ·  %d"),Cards.Num()),1442,34,169))ShowCards=!ShowCards;
    Box(95,759,1482,119,Ink); Box(95,759,1482,3,Gold);
    Box(95,762,7,116,Trim[Turn]);
    const bool Mine=Turn==0&&Winner<0;
    FString Note=TEXT("Aguarde a jogada do adversário");
    FString Action=Heading; TArray<FMove> Available,Trades;
    const FMove* End=nullptr;
    for(auto& M:Moves){
        if(M.Kind.StartsWith(TEXT("end-"))&&(!End||M.Kind==TEXT("end-attack")))End=&M;
        if(M.Kind==TEXT("trade-cards"))Trades.Add(M);
        if(M.N&&M.From==Source&&M.To==Target)Available.Add(M);
    }
    if(Winner>=0){
        Action=FString(TEXT("Vitória de "))+Names[Winner];Note=Mission;
        if(Button(Confirm?TEXT("Confirmar"):TEXT("Nova partida"),1306,793,218,true)){
            if(Confirm)Send(TEXT("/new"));else Confirm=true;
        }
    } else if(Mine){
        if(Phase==TEXT("reinforce")){
            Action+=FString::Printf(TEXT("   ·   %d disponíveis"),Left);
            Note=Left?TEXT("Selecione uma peça sua marcada em ouro"):TEXT("Distribuição concluída");
            if(Trades.Num()&&!Available.Num()&&!End)Note=TEXT("Abra Cartas para ver as trocas disponíveis");
        }else if(Phase==TEXT("occupy"))Note=TEXT("Escolha quantos exércitos vão ocupar o território");
        else Note=Source.IsEmpty()?TEXT("Selecione a origem marcada em ouro"):TEXT("Escolha um destino vizinho");
        if(!Source.IsEmpty())Note=Pieces[Source].Label+(Target.IsEmpty()?TEXT("   ·   ")+Note:TEXT("   >   ")+Pieces[Target].Label);
        if(Available.Num()){
            Choice=FMath::Clamp(Choice,0,Available.Num()-1);
            if(Button(TEXT("<"),785,795,43))Choice=(Choice+Available.Num()-1)%Available.Num();
            if(Button(TEXT(">"),909,795,43))Choice=(Choice+1)%Available.Num();
            Label(FString::FromInt(Available[Choice].N),869,804,24,Gold,true);
            FString Verb=Phase==TEXT("attack")?TEXT("Atacar"):Phase==TEXT("fortify")?TEXT("Mover"):Phase==TEXT("occupy")?TEXT("Ocupar"):TEXT("Reforçar");
            if(Button(Verb,978,795,205,true))Play(Available[Choice].Id);
        }
        if(End&&Button(End->Kind==TEXT("end-attack")?TEXT("Remanejar"):End->Kind==TEXT("end-reinforce")&&Round>1?TEXT("Ir ao ataque"):TEXT("Fim do turno"),1262,795,260,true))Play(End->Id);
    }
    Label(FString(Names[Turn])+TEXT("    /    ")+Action,132,781,29,Paper);
    Label(Note,132,824,Note.Len()>80?16:20,Muted);
    if(Button(Fast?TEXT("Ritmo rápido"):TEXT("Ritmo normal"),1191,885,171))Fast=!Fast;
    if(Button(Borders?TEXT("Ocultar divisas"):TEXT("Ver divisas"),1371,885,206))Borders=!Borders;
    Label(TEXT("Você joga com Nárnia     •     Botão direito para cancelar a seleção"),101,895,17,Paper);
    if(ShowCards){
        Box(0,90,1672,851,{0,0,0,.55f});
        Box(284,144,1104,557,Ink);Box(284,144,1104,3,Gold);
        Label(TEXT("OBJETIVO SECRETO    /    NÁRNIA"),335,183,19,Gold);
        Label(Mission,335,227,Mission.Len()>80?16:21,Paper);
        Label(FString::Printf(TEXT("SUA MÃO    ·    PRÓXIMA TROCA +%d"),Bonus),335,302,18,Gold);
        if(!Cards.Num())Label(TEXT("Conquiste um território para receber uma carta ao fim do turno."),335,362,22,Paper);
        for(int I=0;I<Cards.Num();I++)Label(Cards[I],335+490*(I%2),351+36*(I/2),21,Paper);
        if(Trades.Num()){
            TradeChoice=TradeChoice%Trades.Num();
            if(Button(TEXT("Outra combinação"),335,550,217))TradeChoice=(TradeChoice+1)%Trades.Num();
            Label(Trades[TradeChoice].Trade,335,505,17,Gold);
            if(Button(TEXT("Trocar cartas"),572,550,205,true)){ShowCards=false;Play(Trades[TradeChoice].Id);}
        }
        if(Button(TEXT("Voltar ao mapa"),1090,614,232))ShowCards=false;
    }
}
