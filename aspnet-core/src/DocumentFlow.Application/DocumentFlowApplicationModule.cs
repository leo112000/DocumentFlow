using Abp.AutoMapper;
using Abp.Modules;
using Abp.Reflection.Extensions;
using Abp.Threading.BackgroundWorkers;
using DocumentFlow.Authorization;
using DocumentFlow.Services.Common;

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

    public override void PostInitialize()
    {
        // P2 Performance: Kích hoạt background worker dọn dẹp IdempotencyRecord định kỳ
        var workManager = IocManager.Resolve<IBackgroundWorkerManager>();
        workManager.Add(IocManager.Resolve<IdempotencyCleanupWorker>());
    }
}
