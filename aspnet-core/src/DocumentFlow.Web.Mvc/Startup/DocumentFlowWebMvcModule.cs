using Abp.Modules;
using Abp.Reflection.Extensions;
using DocumentFlow.Configuration;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;

namespace DocumentFlow.Web.Startup;

[DependsOn(typeof(DocumentFlowWebCoreModule))]
public class DocumentFlowWebMvcModule : AbpModule
{
    private readonly IWebHostEnvironment _env;
    private readonly IConfigurationRoot _appConfiguration;

    public DocumentFlowWebMvcModule(IWebHostEnvironment env)
    {
        _env = env;
        _appConfiguration = env.GetAppConfiguration();
    }

    public override void PreInitialize()
    {
        Configuration.Navigation.Providers.Add<DocumentFlowNavigationProvider>();
    }

    public override void Initialize()
    {
        IocManager.RegisterAssemblyByConvention(typeof(DocumentFlowWebMvcModule).GetAssembly());
    }
}
