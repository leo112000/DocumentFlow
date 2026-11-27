using Abp.AspNetCore.Mvc.ViewComponents;

namespace DocumentFlow.Web.Views;

public abstract class DocumentFlowViewComponent : AbpViewComponent
{
    protected DocumentFlowViewComponent()
    {
        LocalizationSourceName = DocumentFlowConsts.LocalizationSourceName;
    }
}
