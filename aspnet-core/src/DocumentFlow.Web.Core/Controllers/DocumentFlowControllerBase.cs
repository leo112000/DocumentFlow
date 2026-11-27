using Abp.AspNetCore.Mvc.Controllers;
using Abp.IdentityFramework;
using Microsoft.AspNetCore.Identity;

namespace DocumentFlow.Controllers
{
    public abstract class DocumentFlowControllerBase : AbpController
    {
        protected DocumentFlowControllerBase()
        {
            LocalizationSourceName = DocumentFlowConsts.LocalizationSourceName;
        }

        protected void CheckErrors(IdentityResult identityResult)
        {
            identityResult.CheckErrors(LocalizationManager);
        }
    }
}
