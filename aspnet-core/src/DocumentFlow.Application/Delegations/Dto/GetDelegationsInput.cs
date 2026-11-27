using System.ComponentModel.DataAnnotations;
using Abp.Application.Services.Dto;

namespace DocumentFlow.Delegations.Dto;

public class GetDelegationsInput : PagedAndSortedResultRequestDto
{
    public const int MaxPageSize = 100;

    public bool? IsActive { get; set; }

    public string Keyword { get; set; }

    [Range(1, MaxPageSize)]
    public override int MaxResultCount { get; set; } = 10;
}
