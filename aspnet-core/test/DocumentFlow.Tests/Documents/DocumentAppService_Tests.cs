using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Abp.Application.Services.Dto;
using Abp.Domain.Entities;
using Abp.UI;
using DocumentFlow.Authorization.Roles;
using DocumentFlow.Delegations;
using DocumentFlow.Delegations.Dto;
using DocumentFlow.Documents;
using DocumentFlow.Documents.Dto;
using DocumentFlow.OrganizationUnits;
using DocumentFlow.OrganizationUnits.Dto;
using DocumentFlow.Roles;
using DocumentFlow.Roles.Dto;
using DocumentFlow.Templates;
using DocumentFlow.Templates.Dto;
using DocumentFlow.Users;
using DocumentFlow.Users.Dto;
using Shouldly;
using Xunit;

namespace DocumentFlow.Tests.Documents;

public class DocumentAppService_Tests : DocumentFlowTestBase
{
    private readonly IDocumentAppService _documentAppService;
    private readonly IDocumentTemplateAppService _templateAppService;
    private readonly IDelegationAppService _delegationAppService;
    private readonly IUserAppService _userAppService;
    private readonly IRoleAppService _roleAppService;
    private readonly IOrganizationUnitAppService _ouAppService;

    public DocumentAppService_Tests()
    {
        _documentAppService = Resolve<IDocumentAppService>();
        _templateAppService = Resolve<IDocumentTemplateAppService>();
        _delegationAppService = Resolve<IDelegationAppService>();
        _userAppService = Resolve<IUserAppService>();
        _roleAppService = Resolve<IRoleAppService>();
        _ouAppService = Resolve<IOrganizationUnitAppService>();
    }

    private async Task<(long staffId, long managerId, long delegateId, long ouId, Guid templateId)> SetupScenarioAsync()
    {
        var ou = await _ouAppService.CreateOrganizationUnit(new CreateOrganizationUnitInput
        {
            DisplayName = "Phòng Kỹ thuật"
        });

        var role = await _roleAppService.CreateAsync(new CreateRoleDto
        {
            Name = "TruongPhongTest",
            DisplayName = "Trưởng phòng",
            GrantedPermissions = new List<string>
            {
                "DocumentFlow.Documents",
                "DocumentFlow.Documents.Create",
                "DocumentFlow.Delegations",
                "DocumentFlow.Delegations.Manage"
            }
        });

        var staffRole = await _roleAppService.CreateAsync(new CreateRoleDto
        {
            Name = "NhanVienTest",
            DisplayName = "Nhân viên",
            GrantedPermissions = new List<string> { "DocumentFlow.Documents", "DocumentFlow.Documents.Create" }
        });

        var manager = await _userAppService.CreateAsync(new CreateUserDto
        {
            UserName = "manager.test",
            Name = "Manager",
            Surname = "Test",
            EmailAddress = "manager.test@example.com",
            IsActive = true,
            Password = "123qwe",
            RoleNames = new[] { role.Name }
        });

        var staff = await _userAppService.CreateAsync(new CreateUserDto
        {
            UserName = "staff.test",
            Name = "Staff",
            Surname = "Test",
            EmailAddress = "staff.test@example.com",
            IsActive = true,
            Password = "123qwe",
            RoleNames = new[] { staffRole.Name }
        });

        var delegateUser = await _userAppService.CreateAsync(new CreateUserDto
        {
            UserName = "delegate.test",
            Name = "Delegate",
            Surname = "Test",
            EmailAddress = "delegate.test@example.com",
            IsActive = true,
            Password = "123qwe",
            RoleNames = new[] { staffRole.Name }
        });

        await _ouAppService.AddUsersToOrganizationUnit(new UsersToOrganizationUnitInput
        {
            OrganizationUnitId = ou.Id,
            UserIds = new[] { manager.Id, staff.Id }
        });

        var tpl = await _templateAppService.CreateAsync(new CreateDocumentTemplateInput
        {
            Code = "TESTDOC",
            Name = "Đề xuất Test"
        });

        var formJson = """{"fields":[{"key":"amount","label":"Số tiền","type":"number","required":true,"indexed":true}]}""";
        var wfJson = """
        {
          "nodes": [
            { "id": "start", "type": "start", "label": "Bắt đầu" },
            {
              "id": "tp",
              "type": "approval",
              "label": "Trưởng phòng duyệt",
              "approvalMode": 0,
              "assigneeConfig": { "type": "creatorOuRole", "roleName": "TruongPhongTest" }
            },
            { "id": "end", "type": "end", "label": "Hoàn tất" }
          ],
          "edges": [
            { "id": "e1", "source": "start", "target": "tp" },
            { "id": "e2", "source": "tp", "target": "end" }
          ]
        }
        """;

        await _templateAppService.SaveDraftAsync(new SaveTemplateDraftInput
        {
            VersionId = tpl.DraftVersionId.Value,
            FormSchema = formJson,
            WorkflowDefinition = wfJson
        });

        await _templateAppService.PublishVersionAsync(new PublishTemplateVersionInput
        {
            VersionId = tpl.DraftVersionId.Value
        });

        return (staff.Id, manager.Id, delegateUser.Id, ou.Id, tpl.Id);
    }

    [Fact]
    public async Task Should_Submit_Approve_And_Complete_Document()
    {
        var (staffId, managerId, _, ouId, templateId) = await SetupScenarioAsync();

        // Nhân viên tạo nháp và gửi
        AbpSession.UserId = staffId;
        var doc = await _documentAppService.CreateAsync(new CreateDocumentInput
        {
            TemplateId = templateId,
            Title = "Mua màn hình",
            CreatorOuId = ouId,
            Data = "{\"amount\":5000000}"
        });

        doc.Status.ShouldBe(DocumentStatus.Draft);

        var submitted = await _documentAppService.SubmitAsync(new SubmitDocumentInput
        {
            DocumentId = doc.Id
        });

        submitted.Status.ShouldBe(DocumentStatus.InProgress);
        submitted.DocumentNo.ShouldStartWith("TESTDOC-");
        submitted.CurrentStepName.ShouldBe("Trưởng phòng duyệt");

        // Trưởng phòng thấy task và duyệt
        AbpSession.UserId = managerId;
        var pending = await _documentAppService.GetMyPendingTasksAsync(new PagedResultRequestDto());
        pending.TotalCount.ShouldBe(1);
        pending.Items[0].DocumentId.ShouldBe(doc.Id);

        var approved = await _documentAppService.ApproveTaskAsync(new ActOnTaskInput
        {
            TaskId = pending.Items[0].TaskId,
            Comment = "Đồng ý mua"
        });

        approved.Status.ShouldBe(DocumentStatus.Approved);
        approved.CompletedTime.ShouldNotBeNull();

        var detail = await _documentAppService.GetDetailAsync(doc.Id);
        detail.Histories.Count.ShouldBeGreaterThanOrEqualTo(4);
    }

    [Fact]
    public async Task Should_Return_Resubmit_And_Support_Delegation()
    {
        var (staffId, managerId, delegateId, ouId, templateId) = await SetupScenarioAsync();

        // Trưởng phòng ủy quyền cho delegateUser
        AbpSession.UserId = managerId;
        await _delegationAppService.CreateAsync(new CreateDelegationInput
        {
            ToUserId = delegateId,
            StartDate = DateTime.UtcNow.AddHours(-1),
            EndDate = DateTime.UtcNow.AddDays(1),
            Reason = "Công tác"
        });

        // Nhân viên gửi hồ sơ
        AbpSession.UserId = staffId;
        var doc = await _documentAppService.CreateAsync(new CreateDocumentInput
        {
            TemplateId = templateId,
            Title = "Đề xuất cần chỉnh sửa",
            CreatorOuId = ouId,
            Data = "{\"amount\":3000000}"
        });
        await _documentAppService.SubmitAsync(new SubmitDocumentInput { DocumentId = doc.Id });

        // Người nhận ủy quyền thấy task với OriginalUserId == managerId và bấm Trả lại
        AbpSession.UserId = delegateId;
        var pending = await _documentAppService.GetMyPendingTasksAsync(new PagedResultRequestDto());
        pending.TotalCount.ShouldBe(1);
        pending.Items[0].OriginalUserId.ShouldBe(managerId);

        var returned = await _documentAppService.ReturnTaskAsync(new ActOnTaskInput
        {
            TaskId = pending.Items[0].TaskId,
            Comment = "Bổ sung báo giá"
        });
        returned.Status.ShouldBe(DocumentStatus.Returned);

        // Nhân viên sửa và gửi lại
        AbpSession.UserId = staffId;
        await _documentAppService.UpdateAsync(new UpdateDocumentInput
        {
            Id = doc.Id,
            Title = "Đề xuất đã bổ sung",
            Data = "{\"amount\":3500000}"
        });
        var resubmitted = await _documentAppService.SubmitAsync(new SubmitDocumentInput { DocumentId = doc.Id });
        resubmitted.SubmitCount.ShouldBe(2);
        resubmitted.Status.ShouldBe(DocumentStatus.InProgress);

        // Trưởng phòng trực tiếp từ chối ở vòng 2
        AbpSession.UserId = managerId;
        var pending2 = await _documentAppService.GetMyPendingTasksAsync(new PagedResultRequestDto());
        var rejected = await _documentAppService.RejectTaskAsync(new ActOnTaskInput
        {
            TaskId = pending2.Items[0].TaskId,
            Comment = "Vượt ngân sách quý"
        });
        rejected.Status.ShouldBe(DocumentStatus.Rejected);
    }

    [Fact]
    public async Task Should_Route_Conditional_Workflow_Branches_By_Amount()
    {
        var ou = await _ouAppService.CreateOrganizationUnit(new CreateOrganizationUnitInput
        {
            DisplayName = "Phòng Mua Hàng"
        });

        var suffix = Guid.NewGuid().ToString("N")[..6];
        var docPerms = new List<string> { "DocumentFlow.Documents", "DocumentFlow.Documents.Create" };
        await _roleAppService.CreateAsync(new CreateRoleDto { Name = $"Staff_{suffix}", DisplayName = "NV", GrantedPermissions = docPerms });
        await _roleAppService.CreateAsync(new CreateRoleDto { Name = $"Acc_{suffix}", DisplayName = "Kế toán", GrantedPermissions = docPerms });
        await _roleAppService.CreateAsync(new CreateRoleDto { Name = $"Dir_{suffix}", DisplayName = "Giám đốc", GrantedPermissions = docPerms });

        var staff = await _userAppService.CreateAsync(new CreateUserDto
        {
            UserName = $"staff_{suffix}", Name = "NV", Surname = "A",
            EmailAddress = $"staff_{suffix}@test.com", Password = "Password123!",
            IsActive = true, RoleNames = new[] { $"Staff_{suffix}" }
        });
        var acc = await _userAppService.CreateAsync(new CreateUserDto
        {
            UserName = $"acc_{suffix}", Name = "KT", Surname = "B",
            EmailAddress = $"acc_{suffix}@test.com", Password = "Password123!",
            IsActive = true, RoleNames = new[] { $"Acc_{suffix}" }
        });
        var dir = await _userAppService.CreateAsync(new CreateUserDto
        {
            UserName = $"dir_{suffix}", Name = "GD", Surname = "C",
            EmailAddress = $"dir_{suffix}@test.com", Password = "Password123!",
            IsActive = true, RoleNames = new[] { $"Dir_{suffix}" }
        });

        var wfJson = $$"""
        {
          "nodes": [
            { "id": "start", "type": "start" },
            { "id": "cond", "type": "condition", "label": "Kiểm tra giá trị" },
            { "id": "acc_low", "type": "approval", "label": "Kế toán duyệt (<=10M)", "approvalMode": 0, "assigneeConfig": { "type": "role", "roleName": "Acc_{{suffix}}" } },
            { "id": "acc_high", "type": "approval", "label": "Kế toán thẩm định (>10M)", "approvalMode": 0, "assigneeConfig": { "type": "role", "roleName": "Acc_{{suffix}}" } },
            { "id": "dir_high", "type": "approval", "label": "Giám đốc duyệt", "approvalMode": 0, "assigneeConfig": { "type": "role", "roleName": "Dir_{{suffix}}" } },
            { "id": "end", "type": "end" }
          ],
          "edges": [
            { "id": "e1", "source": "start", "target": "cond" },
            { "id": "e2", "source": "cond", "target": "acc_low", "isDefault": true },
            { "id": "e3", "source": "cond", "target": "acc_high", "isDefault": false, "condition": { "op": ">", "left": { "field": "totalAmount" }, "right": { "const": 10000000 } } },
            { "id": "e4", "source": "acc_low", "target": "end" },
            { "id": "e5", "source": "acc_high", "target": "dir_high" },
            { "id": "e6", "source": "dir_high", "target": "end" }
          ]
        }
        """;

        var tpl = await _templateAppService.CreateAsync(new CreateDocumentTemplateInput
        {
            Code = $"COND_{suffix}",
            Name = "Đề xuất có điều kiện"
        });
        await _templateAppService.SaveDraftAsync(new SaveTemplateDraftInput
        {
            VersionId = tpl.DraftVersionId!.Value,
            FormSchema = "{\"fields\":[{\"key\":\"totalAmount\",\"label\":\"Tổng tiền\",\"type\":\"number\",\"required\":true}]}",
            WorkflowDefinition = wfJson
        });
        await _templateAppService.PublishVersionAsync(new PublishTemplateVersionInput { VersionId = tpl.DraftVersionId.Value });

        // Trường hợp 1: <= 10M -> Kế toán duyệt xong là Approved ngay
        AbpSession.UserId = staff.Id;
        var lowDoc = await _documentAppService.CreateAsync(new CreateDocumentInput
        {
            TemplateId = tpl.Id, Title = "Mua VPP 5tr", CreatorOuId = ou.Id, Data = "{\"totalAmount\":5000000}"
        });
        var lowSub = await _documentAppService.SubmitAsync(new SubmitDocumentInput { DocumentId = lowDoc.Id });
        lowSub.CurrentStepName.ShouldBe("Kế toán duyệt (<=10M)");

        AbpSession.UserId = acc.Id;
        var accTasks = await _documentAppService.GetMyPendingTasksAsync(new PagedResultRequestDto());
        var lowApproved = await _documentAppService.ApproveTaskAsync(new ActOnTaskInput { TaskId = accTasks.Items.Single(t => t.DocumentId == lowDoc.Id).TaskId });
        lowApproved.Status.ShouldBe(DocumentStatus.Approved);

        // Trường hợp 2: > 10M -> Kế toán duyệt xong phải qua Giám đốc
        AbpSession.UserId = staff.Id;
        var highDoc = await _documentAppService.CreateAsync(new CreateDocumentInput
        {
            TemplateId = tpl.Id, Title = "Mua Server 25tr", CreatorOuId = ou.Id, Data = "{\"totalAmount\":25000000}"
        });
        var highSub = await _documentAppService.SubmitAsync(new SubmitDocumentInput { DocumentId = highDoc.Id });
        highSub.CurrentStepName.ShouldBe("Kế toán thẩm định (>10M)");

        AbpSession.UserId = acc.Id;
        var accTasks2 = await _documentAppService.GetMyPendingTasksAsync(new PagedResultRequestDto());
        var afterAcc = await _documentAppService.ApproveTaskAsync(new ActOnTaskInput { TaskId = accTasks2.Items.Single(t => t.DocumentId == highDoc.Id).TaskId });
        afterAcc.Status.ShouldBe(DocumentStatus.InProgress);
        afterAcc.CurrentStepName.ShouldBe("Giám đốc duyệt");

        AbpSession.UserId = dir.Id;
        var dirTasks = await _documentAppService.GetMyPendingTasksAsync(new PagedResultRequestDto());
        var highApproved = await _documentAppService.ApproveTaskAsync(new ActOnTaskInput { TaskId = dirTasks.Items.Single(t => t.DocumentId == highDoc.Id).TaskId });
        highApproved.Status.ShouldBe(DocumentStatus.Approved);
    }

    [Fact]
    public async Task Should_Require_All_Assignees_When_ApprovalMode_Is_All()
    {
        var ou = await _ouAppService.CreateOrganizationUnit(new CreateOrganizationUnitInput { DisplayName = "Phòng Hội Đồng" });
        var suffix = Guid.NewGuid().ToString("N")[..6];

        await _roleAppService.CreateAsync(new CreateRoleDto
        {
            Name = $"Board_{suffix}",
            DisplayName = "Hội đồng",
            GrantedPermissions = new List<string> { "DocumentFlow.Documents", "DocumentFlow.Documents.Create" }
        });
        var u1 = await _userAppService.CreateAsync(new CreateUserDto
        {
            UserName = $"b1_{suffix}", Name = "U1", Surname = "HĐ",
            EmailAddress = $"b1_{suffix}@test.com", Password = "Password123!",
            IsActive = true, RoleNames = new[] { $"Board_{suffix}" }
        });
        var u2 = await _userAppService.CreateAsync(new CreateUserDto
        {
            UserName = $"b2_{suffix}", Name = "U2", Surname = "HĐ",
            EmailAddress = $"b2_{suffix}@test.com", Password = "Password123!",
            IsActive = true, RoleNames = new[] { $"Board_{suffix}" }
        });

        var wfJson = $$"""
        {
          "nodes": [
            { "id": "start", "type": "start" },
            { "id": "board", "type": "approval", "label": "Hội đồng đồng thuận", "approvalMode": 1, "assigneeConfig": { "type": "role", "roleName": "Board_{{suffix}}" } },
            { "id": "end", "type": "end" }
          ],
          "edges": [
            { "id": "e1", "source": "start", "target": "board" },
            { "id": "e2", "source": "board", "target": "end" }
          ]
        }
        """;

        var tpl = await _templateAppService.CreateAsync(new CreateDocumentTemplateInput { Code = $"ALL_{suffix}", Name = "Đồng thuận" });
        await _templateAppService.SaveDraftAsync(new SaveTemplateDraftInput
        {
            VersionId = tpl.DraftVersionId!.Value,
            FormSchema = "{\"fields\":[{\"key\":\"note\",\"label\":\"Ghi chú\",\"type\":\"text\",\"required\":true}]}",
            WorkflowDefinition = wfJson
        });
        await _templateAppService.PublishVersionAsync(new PublishTemplateVersionInput { VersionId = tpl.DraftVersionId.Value });

        AbpSession.UserId = u1.Id;
        var doc = await _documentAppService.CreateAsync(new CreateDocumentInput
        {
            TemplateId = tpl.Id, Title = "Hồ sơ cần 2 chữ ký", CreatorOuId = ou.Id, Data = "{\"note\":\"OK\"}"
        });
        await _documentAppService.SubmitAsync(new SubmitDocumentInput { DocumentId = doc.Id });

        // Người thứ nhất duyệt -> vẫn InProgress vì approvalMode == All (1)
        var t1 = await _documentAppService.GetMyPendingTasksAsync(new PagedResultRequestDto());
        var afterU1 = await _documentAppService.ApproveTaskAsync(new ActOnTaskInput { TaskId = t1.Items[0].TaskId });
        afterU1.Status.ShouldBe(DocumentStatus.InProgress);

        // Người thứ hai duyệt -> đủ 2/2 -> Approved
        AbpSession.UserId = u2.Id;
        var t2 = await _documentAppService.GetMyPendingTasksAsync(new PagedResultRequestDto());
        var afterU2 = await _documentAppService.ApproveTaskAsync(new ActOnTaskInput { TaskId = t2.Items[0].TaskId });
        afterU2.Status.ShouldBe(DocumentStatus.Approved);
    }

    [Fact]
    public async Task Should_Enforce_DataScope_And_Draft_CreatorOu_Rule()
    {
        var (staffId, managerId, _, ouId, templateId) = await SetupScenarioAsync();
        var ou2 = await _ouAppService.CreateOrganizationUnit(new CreateOrganizationUnitInput { DisplayName = "Phòng Khác" });
        var suffix = Guid.NewGuid().ToString("N")[..6];
        var outsider = await _userAppService.CreateAsync(new CreateUserDto
        {
            UserName = $"outsider_{suffix}", Name = "Ngoài", Surname = "Phòng",
            EmailAddress = $"out_{suffix}@test.com", Password = "Password123!",
            IsActive = true, RoleNames = new[] { "NhanVienTest" }
        });

        // Tạo nháp ở ouId -> đổi sang ou2 khi còn Draft (hợp lệ)
        AbpSession.UserId = staffId;
        var doc = await _documentAppService.CreateAsync(new CreateDocumentInput
        {
            TemplateId = templateId, Title = "Nháp đổi phòng", CreatorOuId = ouId, Data = "{\"amount\":1000}"
        });
        var updated = await _documentAppService.UpdateAsync(new UpdateDocumentInput
        {
            Id = doc.Id, Title = "Nháp đã đổi phòng", CreatorOuId = ou2.Id, Data = "{\"amount\":1000}"
        });
        updated.CreatorOuId.ShouldBe(ou2.Id);

        // Người ngoài phòng ban không có ViewAll -> xem chi tiết bị từ chối (EntityNotFoundException / 404)
        AbpSession.UserId = outsider.Id;
        await Should.ThrowAsync<EntityNotFoundException>(() => _documentAppService.GetDetailAsync(doc.Id));

        // Đưa về lại ouId trước khi gửi để managerId của ouId duyệt & trả lại
        AbpSession.UserId = staffId;
        await _documentAppService.UpdateAsync(new UpdateDocumentInput
        {
            Id = doc.Id, Title = "Nháp gửi duyệt", CreatorOuId = ouId, Data = "{\"amount\":1000}"
        });
        await _documentAppService.SubmitAsync(new SubmitDocumentInput { DocumentId = doc.Id });

        AbpSession.UserId = managerId;
        var pending = await _documentAppService.GetMyPendingTasksAsync(new PagedResultRequestDto());
        await _documentAppService.ReturnTaskAsync(new ActOnTaskInput { TaskId = pending.Items[0].TaskId, Comment = "Trả lại" });

        // Khi đã Returned, không được phép đổi CreatorOuId
        AbpSession.UserId = staffId;
        await Should.ThrowAsync<UserFriendlyException>(() => _documentAppService.UpdateAsync(new UpdateDocumentInput
        {
            Id = doc.Id, Title = "Sửa sau trả lại", CreatorOuId = ou2.Id, Data = "{\"amount\":1000}"
        }));
    }

    [Fact]
    public async Task Should_Reject_Document_And_End_Workflow()
    {
        var (staffId, managerId, _, ouId, templateId) = await SetupScenarioAsync();

        // 1. Staff tạo và gửi hồ sơ
        AbpSession.UserId = staffId;
        var doc = await _documentAppService.CreateAsync(new CreateDocumentInput
        {
            TemplateId = templateId,
            Title = "Hồ sơ xin phê duyệt để test Reject",
            CreatorOuId = ouId,
            Data = "{\"amount\": 5000000}"
        });

        await _documentAppService.SubmitAsync(new SubmitDocumentInput
        {
            DocumentId = doc.Id
        });

        // 2. Manager nhận task và từ chối không có comment -> phải ném UserFriendlyException
        AbpSession.UserId = managerId;
        var pending = await _documentAppService.GetMyPendingTasksAsync(new PagedResultRequestDto());
        pending.Items.Count.ShouldBeGreaterThan(0);
        var taskId = pending.Items[0].TaskId;

        await Should.ThrowAsync<UserFriendlyException>(() =>
            _documentAppService.RejectTaskAsync(new ActOnTaskInput
            {
                TaskId = taskId,
                Comment = "" // Rỗng -> lỗi
            }));

        // 3. Manager từ chối hợp lệ kèm lý do
        var rejectResult = await _documentAppService.RejectTaskAsync(new ActOnTaskInput
        {
            TaskId = taskId,
            Comment = "Hồ sơ không đủ điều kiện ngân sách"
        });

        rejectResult.Status.ShouldBe(DocumentStatus.Rejected);

        // 4. Kiểm tra lại chi tiết hồ sơ: trạng thái phải là Rejected
        var detail = await _documentAppService.GetDetailAsync(doc.Id);
        detail.Status.ShouldBe(DocumentStatus.Rejected);
        detail.Histories.Any(h => h.Action == DocumentHistoryAction.Rejected || h.Comment.Contains("ngân sách")).ShouldBeTrue();

        // 5. Task không còn trong danh sách chờ của Manager
        var remainingPending = await _documentAppService.GetMyPendingTasksAsync(new PagedResultRequestDto());
        remainingPending.Items.Any(t => t.TaskId == taskId).ShouldBeFalse();
    }

    [Fact]
    public async Task Should_Resolve_Assignee_By_SpecificOuRole_Across_Different_Departments()
    {
        // 1. Tạo 2 phòng ban khác nhau: OU1 (Kinh doanh) và OU2 (Kế toán)
        var ouSales = await _ouAppService.CreateOrganizationUnit(new CreateOrganizationUnitInput { DisplayName = "Phòng Kinh Doanh" });
        var ouAccounting = await _ouAppService.CreateOrganizationUnit(new CreateOrganizationUnitInput { DisplayName = "Phòng Kế Toán" });

        var roleKeToan = await _roleAppService.CreateAsync(new CreateRoleDto
        {
            Name = "KeToanTruongRole",
            DisplayName = "Kế toán trưởng",
            GrantedPermissions = new List<string> { "DocumentFlow.Documents", "DocumentFlow.Documents.Create" }
        });

        var roleStaff = await _roleAppService.CreateAsync(new CreateRoleDto
        {
            Name = "StaffSalesRole",
            DisplayName = "Nhân viên Sales",
            GrantedPermissions = new List<string> { "DocumentFlow.Documents", "DocumentFlow.Documents.Create" }
        });

        // 2. Tạo nhân viên Sales (OU1) và Trưởng phòng Kế toán (OU2)
        var salesUser = await _userAppService.CreateAsync(new CreateUserDto
        {
            UserName = "sales.user1",
            Name = "Sales",
            Surname = "User",
            EmailAddress = "sales.user1@example.com",
            IsActive = true,
            Password = "123qwe",
            RoleNames = new[] { roleStaff.Name }
        });

        var accountantUser = await _userAppService.CreateAsync(new CreateUserDto
        {
            UserName = "accountant.mgr",
            Name = "Accountant",
            Surname = "Manager",
            EmailAddress = "accountant.mgr@example.com",
            IsActive = true,
            Password = "123qwe",
            RoleNames = new[] { roleKeToan.Name }
        });

        // Gán thành viên vào phòng
        await _ouAppService.AddUsersToOrganizationUnit(new UsersToOrganizationUnitInput
        {
            OrganizationUnitId = ouSales.Id,
            UserIds = new[] { salesUser.Id }
        });

        await _ouAppService.AddRolesToOrganizationUnit(new RolesToOrganizationUnitInput
        {
            OrganizationUnitId = ouAccounting.Id,
            RoleIds = new[] { roleKeToan.Id }
        });

        await _ouAppService.AddUsersToOrganizationUnit(new UsersToOrganizationUnitInput
        {
            OrganizationUnitId = ouAccounting.Id,
            UserIds = new[] { accountantUser.Id },
            RoleIds = new[] { roleKeToan.Id }
        });

        // 3. Tạo mẫu quy trình: Người ở phòng bất kỳ tạo đơn, nhưng bước duyệt chỉ định đến "Kế toán trưởng của Phòng Kế toán" (SpecificOuRole)
        var tpl = await _templateAppService.CreateAsync(new CreateDocumentTemplateInput
        {
            Code = "EXPENSE_CLAIM",
            Name = "Đề nghị thanh toán"
        });

        var formJson = """{"fields":[{"key":"title","label":"Tiêu đề","type":"text","required":true}]}""";
        var wfJson = $$"""
        {
          "nodes": [
            { "id": "start", "type": "start", "label": "Bắt đầu" },
            {
              "id": "step_ketoan",
              "type": "approval",
              "label": "Kế toán trưởng duyệt",
              "approvalMode": 0,
              "assigneeConfig": {
                "type": "specificOuRole",
                "organizationUnitId": {{ouAccounting.Id}},
                "roleName": "KeToanTruongRole"
              }
            },
            { "id": "end", "type": "end", "label": "Hoàn tất" }
          ],
          "edges": [
            { "id": "e1", "source": "start", "target": "step_ketoan" },
            { "id": "e2", "source": "step_ketoan", "target": "end" }
          ]
        }
        """;

        var draft = tpl.DraftVersionId.Value;
        await _templateAppService.SaveDraftAsync(new SaveTemplateDraftInput
        {
            VersionId = draft,
            FormSchema = formJson,
            WorkflowDefinition = wfJson
        });
        await _templateAppService.PublishVersionAsync(new PublishTemplateVersionInput
        {
            VersionId = draft
        });

        // 4. Nhân viên Sales (ở OU Kinh doanh) tạo và nộp hồ sơ
        AbpSession.UserId = salesUser.Id;

        var doc = await _documentAppService.CreateAsync(new CreateDocumentInput
        {
            TemplateId = tpl.Id,
            Title = "Thanh toán công tác phí",
            CreatorOuId = ouSales.Id,
            Data = "{\"title\":\"Công tác phí HN\"}"
        });

        await _documentAppService.SubmitAsync(new SubmitDocumentInput { DocumentId = doc.Id });

        // 5. Kiểm tra: Nhân viên Sales không có task duyệt
        var salesPending = await _documentAppService.GetMyPendingTasksAsync(new PagedResultRequestDto());
        salesPending.Items.Any(t => t.DocumentId == doc.Id).ShouldBeFalse();

        // 6. Chuyển sang tài khoản Kế toán trưởng (ở OU Kế toán) -> Nhận được task và duyệt thành công!
        AbpSession.UserId = accountantUser.Id;

        var accountantPending = await _documentAppService.GetMyPendingTasksAsync(new PagedResultRequestDto());
        accountantPending.Items.Any(t => t.DocumentId == doc.Id).ShouldBeTrue();

        var task = accountantPending.Items.First(t => t.DocumentId == doc.Id);
        var approveResult = await _documentAppService.ApproveTaskAsync(new ActOnTaskInput
        {
            TaskId = task.TaskId,
            Comment = "Đã kiểm tra hóa đơn hợp lệ"
        });

        approveResult.Status.ShouldBe(DocumentStatus.Approved);
    }

    [Fact]
    public async Task Should_Export_Documents_To_Excel_Xlsx()
    {
        var (staffId, _, _, ouId, templateId) = await SetupScenarioAsync();

        AbpSession.UserId = staffId;
        await _documentAppService.CreateAsync(new CreateDocumentInput
        {
            TemplateId = templateId,
            Title = "Đơn xin nghỉ phép",
            CreatorOuId = ouId,
            Data = "{}"
        });

        var exportResult = await _documentAppService.ExportToExcelAsync(new GetDocumentsInput());

        exportResult.ShouldNotBeNull();
        exportResult.FileName.ShouldEndWith(".xlsx");
        exportResult.ContentType.ShouldBe("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        exportResult.Base64Content.ShouldNotBeNullOrWhiteSpace();

        var bytes = Convert.FromBase64String(exportResult.Base64Content);
        using var ms = new System.IO.MemoryStream(bytes);
        using var workbook = new ClosedXML.Excel.XLWorkbook(ms);
        var worksheet = workbook.Worksheet("Danh sách hồ sơ");
        worksheet.ShouldNotBeNull();
        worksheet.Cell(1, 1).GetString().ShouldBe("Mã hồ sơ");
        worksheet.Cell(2, 2).GetString().ShouldBe("Đơn xin nghỉ phép");
    }
}
