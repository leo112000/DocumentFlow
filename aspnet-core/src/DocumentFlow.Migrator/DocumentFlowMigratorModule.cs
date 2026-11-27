using Abp.Events.Bus;
using Abp.Modules;
using Abp.Reflection.Extensions;
using DocumentFlow.Configuration;
using DocumentFlow.EntityFrameworkCore;
using DocumentFlow.Migrator.DependencyInjection;
using Castle.MicroKernel.Registration;
using Microsoft.Extensions.Configuration;

namespace DocumentFlow.Migrator;

[DependsOn(typeof(DocumentFlowEntityFrameworkModule))]
public class DocumentFlowMigratorModule : AbpModule
{
    private readonly IConfigurationRoot _appConfiguration;

    public DocumentFlowMigratorModule(DocumentFlowEntityFrameworkModule abpProjectNameEntityFrameworkModule)
    {
        abpProjectNameEntityFrameworkModule.SkipDbSeed = true;

        _appConfiguration = AppConfigurations.Get(
            typeof(DocumentFlowMigratorModule).GetAssembly().GetDirectoryPathOrNull()
        );
    }

    public override void PreInitialize()
    {
        Configuration.DefaultNameOrConnectionString = _appConfiguration.GetConnectionString(
            DocumentFlowConsts.ConnectionStringName
        );

        Configuration.BackgroundJobs.IsJobExecutionEnabled = false;
        Configuration.ReplaceService(
            typeof(IEventBus),
            () => IocManager.IocContainer.Register(
                Component.For<IEventBus>().Instance(NullEventBus.Instance)
            )
        );
    }

    public override void Initialize()
    {
        IocManager.RegisterAssemblyByConvention(typeof(DocumentFlowMigratorModule).GetAssembly());
        ServiceCollectionRegistrar.Register(IocManager);
    }
}
