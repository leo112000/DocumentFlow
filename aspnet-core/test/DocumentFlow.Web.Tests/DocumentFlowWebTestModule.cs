using Abp.AspNetCore;
using Abp.AspNetCore.TestBase;
using Abp.Modules;
using Abp.Reflection.Extensions;
using DocumentFlow.EntityFrameworkCore;
using DocumentFlow.Web.Startup;
using Microsoft.AspNetCore.Mvc.ApplicationParts;

namespace DocumentFlow.Web.Tests;

[DependsOn(
    typeof(DocumentFlowWebMvcModule),
    typeof(AbpAspNetCoreTestBaseModule)
)]
public class DocumentFlowWebTestModule : AbpModule
{
    public DocumentFlowWebTestModule(DocumentFlowEntityFrameworkModule abpProjectNameEntityFrameworkModule)
    {
        abpProjectNameEntityFrameworkModule.SkipDbContextRegistration = true;
    }

    public override void PreInitialize()
    {
        Configuration.UnitOfWork.IsTransactional = false; //EF Core InMemory DB does not support transactions.
    }

    public override void Initialize()
    {
        IocManager.RegisterAssemblyByConvention(typeof(DocumentFlowWebTestModule).GetAssembly());
    }

    public override void PostInitialize()
    {
        IocManager.Resolve<ApplicationPartManager>()
            .AddApplicationPartsIfNotAddedBefore(typeof(DocumentFlowWebMvcModule).Assembly);
    }
}