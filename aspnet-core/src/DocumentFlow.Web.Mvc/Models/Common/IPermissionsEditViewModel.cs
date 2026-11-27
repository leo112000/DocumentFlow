using DocumentFlow.Roles.Dto;
using System.Collections.Generic;

namespace DocumentFlow.Web.Models.Common;

public interface IPermissionsEditViewModel
{
    List<FlatPermissionDto> Permissions { get; set; }
}