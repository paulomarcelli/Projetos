using UnrealBuildTool;
public class MesaReinosTarget : TargetRules
{
    public MesaReinosTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
        ExtraModuleNames.Add("MesaReinos");
    }
}
