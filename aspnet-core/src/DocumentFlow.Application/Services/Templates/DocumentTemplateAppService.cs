using System;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Dynamic.Core;
using System.Threading.Tasks;
using Abp;
using Abp.Application.Services.Dto;
using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.Extensions;
using Abp.Linq.Extensions;
using Abp.Organizations;
using Abp.Runtime.Caching;
using Abp.Runtime.Session;
using Abp.Timing;
using Abp.UI;
using DocumentFlow.Authorization;
using DocumentFlow.Authorization.Roles;
using DocumentFlow.Authorization.Users;
using DocumentFlow.Documents;
using DocumentFlow.Templates.Dto;
using DocumentFlow.Workflows.Engine;
using Microsoft.EntityFrameworkCore;

namespace DocumentFlow.Templates;

[AbpAuthorize]
public class DocumentTemplateAppService : DocumentFlowAppServiceBase, IDocumentTemplateAppService
{
    private static readonly IReadOnlyDictionary<string, string> AllowedSortColumns =
        new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            ["creationTime"] = "CreationTime",
            ["code"] = "Code",
            ["name"] = "Name",
            ["isActive"] = "IsActive"
        };

    private readonly IRepository<DocumentTemplate, Guid> _templateRepository;
    private readonly IRepository<TemplateVersion, Guid> _versionRepository;
    private readonly IRepository<Document, Guid> _documentRepository;
    private readonly IRepository<User, long> _userRepository;
    private readonly IRepository<Role, int> _roleRepository;
    private readonly IRepository<OrganizationUnit, long> _organizationUnitRepository;
    private readonly ICacheManager _cacheManager;

    public DocumentTemplateAppService(
        IRepository<DocumentTemplate, Guid> templateRepository,
        IRepository<TemplateVersion, Guid> versionRepository,
        IRepository<Document, Guid> documentRepository,
        IRepository<User, long> userRepository,
        IRepository<Role, int> roleRepository,
        IRepository<OrganizationUnit, long> organizationUnitRepository,
        ICacheManager cacheManager)
    {
        _templateRepository = templateRepository;
        _versionRepository = versionRepository;
        _documentRepository = documentRepository;
        _userRepository = userRepository;
        _roleRepository = roleRepository;
        _organizationUnitRepository = organizationUnitRepository;
        _cacheManager = cacheManager;
    }

    [AbpAuthorize(PermissionNames.DocumentFlow_Templates, PermissionNames.DocumentFlow_Documents_Create)]
    public async Task<PagedResultDto<DocumentTemplateDto>> GetListAsync(GetDocumentTemplatesInput input)
    {
        var query = _templateRepository.GetAll()
            .AsNoTracking()
            .WhereIf(input.IsActive.HasValue, x => x.IsActive == input.IsActive.Value);

        if (!input.Keyword.IsNullOrWhiteSpace())
        {
            var kw = input.Keyword.Trim();
            query = query.Where(x => x.Code.Contains(kw) || x.Name.Contains(kw));
        }

        var totalCount = await query.CountAsync();
        var sorting = ResolveSorting(input.Sorting);
        var maxCount = Math.Min(input.MaxResultCount, GetDocumentTemplatesInput.MaxPageSize);

        var items = await query
            .OrderBy(sorting)
            .Skip(input.SkipCount)
            .Take(maxCount)
            .Select(x => new DocumentTemplateDto
            {
                Id = x.Id,
                Code = x.Code,
                Name = x.Name,
                Description = x.Description,
                IsActive = x.IsActive,
                CurrentPublishedVersionId = x.CurrentPublishedVersionId,
                CurrentVersionNo = x.CurrentPublishedVersion != null ? x.CurrentPublishedVersion.VersionNo : (int?)null,
                DraftVersionId = x.Versions
                    .Where(v => v.Status == TemplateVersionStatus.Draft)
                    .Select(v => (Guid?)v.Id)
                    .FirstOrDefault(),
                DraftVersionNo = x.Versions
                    .Where(v => v.Status == TemplateVersionStatus.Draft)
                    .Select(v => (int?)v.VersionNo)
                    .FirstOrDefault(),
                CreationTime = x.CreationTime
            })
            .ToListAsync();

        return new PagedResultDto<DocumentTemplateDto>(totalCount, items);
    }

    [AbpAuthorize(PermissionNames.DocumentFlow_Templates)]
    public async Task<DocumentTemplateDetailDto> GetAsync(Guid id)
    {
        var template = await _templateRepository.GetAll()
            .AsNoTracking()
            .Where(x => x.Id == id)
            .Select(x => new DocumentTemplateDetailDto
            {
                Id = x.Id,
                Code = x.Code,
                Name = x.Name,
                Description = x.Description,
                IsActive = x.IsActive,
                CurrentPublishedVersionId = x.CurrentPublishedVersionId,
                CurrentVersionNo = x.CurrentPublishedVersion != null ? x.CurrentPublishedVersion.VersionNo : (int?)null,
                CreationTime = x.CreationTime,
                Versions = x.Versions
                    .OrderByDescending(v => v.VersionNo)
                    .Select(v => new TemplateVersionDto
                    {
                        Id = v.Id,
                        TemplateId = v.TemplateId,
                        VersionNo = v.VersionNo,
                        Status = v.Status,
                        FormSchema = v.FormSchema,
                        WorkflowDefinition = v.WorkflowDefinition,
                        ChangeNote = v.ChangeNote,
                        PublishedTime = v.PublishedTime,
                        CreationTime = v.CreationTime
                    })
                    .ToList()
            })
            .FirstOrDefaultAsync();

        if (template == null)
        {
            throw new UserFriendlyException("Không tìm thấy loại hồ sơ.");
        }

        var draft = template.Versions.FirstOrDefault(v => v.Status == TemplateVersionStatus.Draft);
        template.DraftVersionId = draft?.Id;
        template.DraftVersionNo = draft?.VersionNo;

        return template;
    }

    [AbpAuthorize(PermissionNames.DocumentFlow_Templates, PermissionNames.DocumentFlow_Documents, PermissionNames.DocumentFlow_Documents_Create)]
    public async Task<TemplateVersionDto> GetVersionAsync(Guid versionId)
    {
        // P2 Performance: Cache các phiên bản biểu mẫu theo VersionId
        var cacheKey = versionId.ToString();
        return await _cacheManager.GetCache<string, TemplateVersionDto>("TemplateVersions").GetAsync(cacheKey, async _ =>
        {
            var version = await _versionRepository.GetAll()
                .AsNoTracking()
                .Where(x => x.Id == versionId)
                .Select(v => new TemplateVersionDto
                {
                    Id = v.Id,
                    TemplateId = v.TemplateId,
                    VersionNo = v.VersionNo,
                    Status = v.Status,
                    FormSchema = v.FormSchema,
                    WorkflowDefinition = v.WorkflowDefinition,
                    ChangeNote = v.ChangeNote,
                    PublishedTime = v.PublishedTime,
                    CreationTime = v.CreationTime
                })
                .FirstOrDefaultAsync();

            if (version == null)
            {
                throw new UserFriendlyException("Không tìm thấy phiên bản biểu mẫu.");
            }

            return version;
        });
    }

    [AbpAuthorize(PermissionNames.DocumentFlow_Templates_Manage)]
    public async Task<DocumentTemplateDto> CreateAsync(CreateDocumentTemplateInput input)
    {
        var normalizedCode = input.Code.Trim().ToUpperInvariant();
        var exists = await _templateRepository.GetAll().AnyAsync(x => x.Code == normalizedCode);
        if (exists)
        {
            throw new UserFriendlyException($"Mã loại hồ sơ '{normalizedCode}' đã tồn tại.");
        }

        var templateId = SequentialGuidGenerator.Instance.Create();
        var template = new DocumentTemplate(
            templateId,
            normalizedCode,
            input.Name,
            input.Description,
            AbpSession.TenantId);

        await _templateRepository.InsertAsync(template);

        var draftId = SequentialGuidGenerator.Instance.Create();
        var v1 = new TemplateVersion(
            draftId,
            templateId,
            versionNo: 1,
            formSchema: "{\"fields\":[]}",
            workflowDefinition: "{\"nodes\":[],\"edges\":[]}",
            changeNote: "Phiên bản khởi tạo",
            tenantId: AbpSession.TenantId);

        await _versionRepository.InsertAsync(v1);
        await CurrentUnitOfWork.SaveChangesAsync();

        var dto = ObjectMapper.Map<DocumentTemplateDto>(template);
        dto.DraftVersionId = v1.Id;
        dto.DraftVersionNo = v1.VersionNo;
        return dto;
    }

    [AbpAuthorize(PermissionNames.DocumentFlow_Templates_Manage)]
    public async Task<DocumentTemplateDto> UpdateAsync(UpdateDocumentTemplateInput input)
    {
        var template = await _templateRepository.FirstOrDefaultAsync(input.Id);
        if (template == null)
        {
            throw new UserFriendlyException("Không tìm thấy loại hồ sơ.");
        }

        template.UpdateInfo(input.Name, input.Description);
        if (input.IsActive)
        {
            template.Activate();
        }
        else
        {
            template.Deactivate();
        }

        await CurrentUnitOfWork.SaveChangesAsync();

        return ObjectMapper.Map<DocumentTemplateDto>(template);
    }

    [AbpAuthorize(PermissionNames.DocumentFlow_Templates_Manage)]
    public async Task DeleteAsync(Guid id)
    {
        var template = await _templateRepository.FirstOrDefaultAsync(id);
        if (template == null)
        {
            throw new UserFriendlyException("Không tìm thấy loại hồ sơ.");
        }

        var hasDocuments = await _documentRepository.GetAll().AnyAsync(x => x.TemplateId == id);
        if (hasDocuments)
        {
            throw new UserFriendlyException(
                "Không thể xóa loại hồ sơ đã phát sinh hồ sơ. Vui lòng chuyển sang trạng thái Ngừng hoạt động.");
        }

        await _templateRepository.DeleteAsync(template);
    }

    [AbpAuthorize(PermissionNames.DocumentFlow_Templates_Manage)]
    public async Task<TemplateVersionDto> SaveDraftAsync(SaveTemplateDraftInput input)
    {
        FormSchemaValidator.Validate(input.FormSchema);

        var version = await _versionRepository.FirstOrDefaultAsync(input.VersionId);
        if (version == null)
        {
            throw new UserFriendlyException("Không tìm thấy phiên bản biểu mẫu.");
        }

        var workflowJson = string.IsNullOrWhiteSpace(input.WorkflowDefinition)
            ? version.WorkflowDefinition
            : input.WorkflowDefinition;

        if (!string.IsNullOrWhiteSpace(input.WorkflowDefinition))
        {
            var parsed = System.Text.Json.JsonSerializer.Deserialize<WorkflowDefinitionModel>(workflowJson);
            if (parsed != null && parsed.Nodes.Count > 0)
            {
                WorkflowDefinitionValidator.Validate(parsed, requireAtLeastOneApproval: false);
            }
        }

        version.UpdateSchema(input.FormSchema, workflowJson, input.ChangeNote);
        await CurrentUnitOfWork.SaveChangesAsync();

        // Xóa cache để cập nhật phiên bản mới nhất
        await _cacheManager.GetCache("TemplateVersions").RemoveAsync(input.VersionId.ToString());

        return ObjectMapper.Map<TemplateVersionDto>(version);
    }

    [AbpAuthorize(PermissionNames.DocumentFlow_Templates_Manage)]
    public async Task<TemplateVersionDto> PublishVersionAsync(PublishTemplateVersionInput input)
    {
        var version = await _versionRepository.FirstOrDefaultAsync(input.VersionId);
        if (version == null)
        {
            throw new UserFriendlyException("Không tìm thấy phiên bản biểu mẫu.");
        }

        version.EnsureEditable();
        FormSchemaValidator.Validate(version.FormSchema);

        if (!string.IsNullOrWhiteSpace(version.WorkflowDefinition))
        {
            var parsedWf = System.Text.Json.JsonSerializer.Deserialize<WorkflowDefinitionModel>(version.WorkflowDefinition);
            if (parsedWf != null && parsedWf.Nodes.Count > 0)
            {
                WorkflowDefinitionValidator.Validate(parsedWf, requireAtLeastOneApproval: true);
            }
        }

        var template = await _templateRepository.FirstOrDefaultAsync(version.TemplateId);
        if (template == null)
        {
            throw new UserFriendlyException("Không tìm thấy loại hồ sơ.");
        }

        if (template.CurrentPublishedVersionId.HasValue)
        {
            var oldPublished = await _versionRepository.FirstOrDefaultAsync(template.CurrentPublishedVersionId.Value);
            if (oldPublished != null && oldPublished.Status == TemplateVersionStatus.Published)
            {
                oldPublished.Archive();
            }
        }

        if (!string.IsNullOrWhiteSpace(input.ChangeNote))
        {
            version.UpdateSchema(version.FormSchema, version.WorkflowDefinition, input.ChangeNote);
        }

        version.Publish(AbpSession.GetUserId(), Clock.Now);
        template.SetPublishedVersion(version.Id);

        await CurrentUnitOfWork.SaveChangesAsync();

        // Xóa cache khi publish phiên bản
        await _cacheManager.GetCache("TemplateVersions").RemoveAsync(version.Id.ToString());

        return ObjectMapper.Map<TemplateVersionDto>(version);
    }

    [AbpAuthorize(PermissionNames.DocumentFlow_Templates_Manage)]
    public async Task<TemplateVersionDto> CreateNewDraftAsync(CreateNewDraftInput input)
    {
        var template = await _templateRepository.FirstOrDefaultAsync(input.TemplateId);
        if (template == null)
        {
            throw new UserFriendlyException("Không tìm thấy loại hồ sơ.");
        }

        var hasDraft = await _versionRepository.GetAll()
            .AnyAsync(x => x.TemplateId == input.TemplateId && x.Status == TemplateVersionStatus.Draft);

        if (hasDraft)
        {
            throw new UserFriendlyException("Loại hồ sơ này đang có một bản nháp chưa phát hành. Vui lòng sử dụng bản nháp đó.");
        }

        TemplateVersion sourceVersion;
        if (input.SourceVersionId.HasValue)
        {
            sourceVersion = await _versionRepository.GetAll()
                .AsNoTracking()
                .FirstOrDefaultAsync(x => x.Id == input.SourceVersionId.Value && x.TemplateId == input.TemplateId);

            if (sourceVersion == null)
            {
                throw new UserFriendlyException("Không tìm thấy phiên bản nguồn để nhân bản.");
            }
        }
        else
        {
            sourceVersion = await _versionRepository.GetAll()
                .AsNoTracking()
                .Where(x => x.TemplateId == input.TemplateId)
                .OrderByDescending(x => x.VersionNo)
                .FirstOrDefaultAsync();
        }

        var latestVersion = await _versionRepository.GetAll()
            .AsNoTracking()
            .Where(x => x.TemplateId == input.TemplateId)
            .OrderByDescending(x => x.VersionNo)
            .FirstOrDefaultAsync();

        var nextVersionNo = (latestVersion?.VersionNo ?? 0) + 1;
        var changeNote = sourceVersion != null
            ? $"Nhân bản từ phiên bản v{sourceVersion.VersionNo}"
            : "Khởi tạo bản nháp mới";

        var newDraft = new TemplateVersion(
            SequentialGuidGenerator.Instance.Create(),
            input.TemplateId,
            nextVersionNo,
            sourceVersion?.FormSchema ?? "{\"fields\":[]}",
            sourceVersion?.WorkflowDefinition ?? "{\"nodes\":[],\"edges\":[]}",
            changeNote,
            AbpSession.TenantId);

        await _versionRepository.InsertAsync(newDraft);
        await CurrentUnitOfWork.SaveChangesAsync();

        return ObjectMapper.Map<TemplateVersionDto>(newDraft);
    }

    /// <summary>
    /// Trả về danh sách rút gọn người dùng, vai trò và đơn vị để cấu hình người duyệt trong thiết kế quy trình
    /// mà không yêu cầu quyền quản trị hệ thống (Pages.Users / Pages.Roles / Pages.OrganizationUnits).
    /// </summary>
    [AbpAuthorize(PermissionNames.DocumentFlow_Templates, PermissionNames.DocumentFlow_Documents_Create)]
    public async Task<WorkflowAssigneeLookupsDto> GetWorkflowAssigneeLookupsAsync()
    {
        var users = await _userRepository.GetAll()
            .AsNoTracking()
            .Where(u => u.IsActive)
            .OrderBy(u => u.Name)
            .ThenBy(u => u.Surname)
            .Select(u => new WorkflowUserLookupDto
            {
                Id = u.Id,
                UserName = u.UserName,
                FullName = (u.Surname + " " + u.Name).Trim()
            })
            .ToListAsync();

        var roles = await _roleRepository.GetAll()
            .AsNoTracking()
            .OrderBy(r => r.DisplayName)
            .Select(r => new WorkflowRoleLookupDto
            {
                Id = r.Id,
                Name = r.Name,
                DisplayName = r.DisplayName
            })
            .ToListAsync();

        var ous = await _organizationUnitRepository.GetAll()
            .AsNoTracking()
            .OrderBy(o => o.Code)
            .Select(o => new WorkflowOuLookupDto
            {
                Id = o.Id,
                DisplayName = o.DisplayName
            })
            .ToListAsync();

        return new WorkflowAssigneeLookupsDto
        {
            Users = users,
            Roles = roles,
            OrganizationUnits = ous
        };
    }

    private static string ResolveSorting(string sorting)
    {
        if (sorting.IsNullOrWhiteSpace())
        {
            return "CreationTime DESC";
        }

        var parts = sorting.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries);
        var columnKey = parts[0];
        if (!AllowedSortColumns.TryGetValue(columnKey, out var mappedColumn))
        {
            throw new UserFriendlyException($"Cột sắp xếp '{columnKey}' không hợp lệ.");
        }

        var direction = parts.Length > 1 && parts[1].Equals("ASC", StringComparison.OrdinalIgnoreCase)
            ? "ASC"
            : "DESC";

        return $"{mappedColumn} {direction}";
    }
}
