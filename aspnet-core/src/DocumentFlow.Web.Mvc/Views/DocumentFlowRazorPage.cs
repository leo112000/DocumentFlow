using Abp.AspNetCore.Mvc.Views;
using Abp.Runtime.Session;
using Microsoft.AspNetCore.Mvc.Razor.Internal;

namespace DocumentFlow.Web.Views;

public abstract class DocumentFlowRazorPage<TModel> : AbpRazorPage<TModel>
{
    [RazorInject]
    public IAbpSession AbpSession { get; set; }

    protected DocumentFlowRazorPage()
    {
        LocalizationSourceName = DocumentFlowConsts.LocalizationSourceName;
    }
}
