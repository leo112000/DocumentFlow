using Abp.AutoMapper;
using Abp.Modules;
using Abp.Reflection.Extensions;
using DocumentFlow.Authorization;

namespace DocumentFlow;

[DependsOn(
    typeof(DocumentFlowCoreModule),
    typeof(AbpAutoMapperModule))]
public class DocumentFlowApplicationModule : AbpModule
{
    public override void PreInitialize()
    {
        Configuration.Authorization.Providers.Add<DocumentFlowAuthorizationProvider>();
    }

    public override void Initialize()
    {
        var thisAssembly = typeof(DocumentFlowApplicationModule).GetAssembly();

        IocManager.RegisterAssemblyByConvention(thisAssembly);

        Configuration.Modules.AbpAutoMapper().Configurators.Add(
            // Scan the assembly for classes which inherit from AutoMapper.Profile
            cfg => cfg.AddMaps(thisAssembly)
        );
    }
}
