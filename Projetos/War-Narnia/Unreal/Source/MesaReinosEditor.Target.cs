using UnrealBuildTool;
public class MesaReinosEditorTarget : TargetRules
{
    public MesaReinosEditorTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
        ExtraModuleNames.Add("MesaReinos");
    }
}
