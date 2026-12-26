using UnrealBuildTool;
public class MesaReinos : ModuleRules
{
    public MesaReinos(ReadOnlyTargetRules Target) : base(Target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
        PublicDependencyModuleNames.AddRange(new [] {"Core","CoreUObject","Engine","InputCore","HTTP","Json"});
    }
}
