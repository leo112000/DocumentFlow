using Abp.Application.Services;
using DocumentFlow.MultiTenancy.Dto;

namespace DocumentFlow.MultiTenancy;

public interface ITenantAppService : IAsyncCrudAppService<TenantDto, int, PagedTenantResultRequestDto, CreateTenantDto, TenantDto>
{
}

