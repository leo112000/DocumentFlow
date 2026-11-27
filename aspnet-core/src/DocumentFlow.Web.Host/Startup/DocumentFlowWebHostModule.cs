using Abp.Modules;
using Abp.Reflection.Extensions;
using DocumentFlow.Configuration;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;

namespace DocumentFlow.Web.Host.Startup
{
    [DependsOn(
       typeof(DocumentFlowWebCoreModule))]
    public class DocumentFlowWebHostModule : AbpModule
    {
        private readonly IWebHostEnvironment _env;
        private readonly IConfigurationRoot _appConfiguration;

        public DocumentFlowWebHostModule(IWebHostEnvironment env)
        {
            _env = env;
            _appConfiguration = env.GetAppConfiguration();
        }

        public override void Initialize()
        {
            IocManager.RegisterAssemblyByConvention(typeof(DocumentFlowWebHostModule).GetAssembly());
        }
    }
}
