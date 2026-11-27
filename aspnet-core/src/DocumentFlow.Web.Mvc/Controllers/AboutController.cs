using Abp.AspNetCore.Mvc.Authorization;
using DocumentFlow.Controllers;
using Microsoft.AspNetCore.Mvc;

namespace DocumentFlow.Web.Controllers;

[AbpMvcAuthorize]
public class AboutController : DocumentFlowControllerBase
{
    public ActionResult Index()
    {
        return View();
    }
}
