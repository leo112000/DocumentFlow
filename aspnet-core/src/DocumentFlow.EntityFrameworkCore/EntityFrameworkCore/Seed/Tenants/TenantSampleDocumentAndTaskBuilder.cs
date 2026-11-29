using System;
using System.Collections.Generic;
using System.Linq;
using Abp.Authorization.Users;
using Abp.Notifications;
using DocumentFlow.Authorization.Users;
using DocumentFlow.Documents;
using DocumentFlow.Templates;
using DocumentFlow.Workflows;
using Microsoft.EntityFrameworkCore;

namespace DocumentFlow.EntityFrameworkCore.Seed.Tenants;

/// <summary>
/// Tạo dữ liệu mẫu khởi tạo cho Hồ sơ (Documents), Việc cần làm (Pending Tasks)
/// và Thông báo (Notifications) cho tenant mặc định.
/// Thiết kế chuẩn phân quyền theo phòng ban, gán việc đúng người đúng việc,
/// và hỗ trợ chạy lại nhiều lần (idempotent, tự bù đắp assignees thiếu).
/// </summary>
public class TenantSampleDocumentAndTaskBuilder
{
    private readonly DocumentFlowDbContext _context;
    private readonly int _tenantId;

    public TenantSampleDocumentAndTaskBuilder(DocumentFlowDbContext context, int tenantId)
    {
        _context = context;
        _tenantId = tenantId;
    }

    public void Create()
    {
        var adminUser = _context.Users
            .IgnoreQueryFilters()
            .FirstOrDefault(u => u.TenantId == _tenantId && u.UserName == AbpUserBase.AdminUserName);

        if (adminUser == null)
        {
            return;
        }

        var giamdoc = _context.Users
            .IgnoreQueryFilters()
            .FirstOrDefault(u => u.TenantId == _tenantId && u.UserName == "giamdoc") ?? adminUser;

        var ketoantruong = _context.Users
            .IgnoreQueryFilters()
            .FirstOrDefault(u => u.TenantId == _tenantId && u.UserName == "ketoantruong") ?? adminUser;

        var ketoan = _context.Users
            .IgnoreQueryFilters()
            .FirstOrDefault(u => u.TenantId == _tenantId && u.UserName == "ketoan") ?? adminUser;

        var tpCntt = _context.Users
            .IgnoreQueryFilters()
            .FirstOrDefault(u => u.TenantId == _tenantId && u.UserName == "tp_cntt") ?? adminUser;

        var nvCntt1 = _context.Users
            .IgnoreQueryFilters()
            .FirstOrDefault(u => u.TenantId == _tenantId && u.UserName == "nv_cntt1") ?? adminUser;

        var nvCntt2 = _context.Users
            .IgnoreQueryFilters()
            .FirstOrDefault(u => u.TenantId == _tenantId && u.UserName == "nv_cntt2") ?? adminUser;

        var tpHcns = _context.Users
            .IgnoreQueryFilters()
            .FirstOrDefault(u => u.TenantId == _tenantId && u.UserName == "tp_hcns") ?? adminUser;

        var nvHcns = _context.Users
            .IgnoreQueryFilters()
            .FirstOrDefault(u => u.TenantId == _tenantId && u.UserName == "nv_hcns") ?? adminUser;

        var tpKd = _context.Users
            .IgnoreQueryFilters()
            .FirstOrDefault(u => u.TenantId == _tenantId && u.UserName == "tp_kinhdoanh") ?? adminUser;

        var nvKd = _context.Users
            .IgnoreQueryFilters()
            .FirstOrDefault(u => u.TenantId == _tenantId && u.UserName == "nv_kinhdoanh") ?? adminUser;

        var templates = _context.DocumentTemplates
            .IgnoreQueryFilters()
            .Include(t => t.Versions)
            .Where(t => !t.IsDeleted)
            .ToDictionary(t => t.Code, StringComparer.OrdinalIgnoreCase);

        var orgUnits = _context.OrganizationUnits
            .IgnoreQueryFilters()
            .Where(o => o.TenantId == _tenantId)
            .ToDictionary(o => o.DisplayName, StringComparer.OrdinalIgnoreCase);

        long GetOuId(string key, long fallback)
        {
            var match = orgUnits.Values.FirstOrDefault(o => o.DisplayName.Contains(key, StringComparison.OrdinalIgnoreCase));
            return match?.Id ?? fallback;
        }

        long defaultOuId = _context.UserOrganizationUnits.FirstOrDefault(uou => uou.UserId == adminUser.Id)?.OrganizationUnitId
            ?? orgUnits.Values.FirstOrDefault()?.Id
            ?? 1L;

        long ouCntt = GetOuId("Công Nghệ", defaultOuId);
        long ouHcns = GetOuId("Hành Chính", defaultOuId);
        long ouKd = GetOuId("Kinh Doanh", defaultOuId);
        long ouTckt = GetOuId("Tài Chính", defaultOuId);
        long ouBgd = GetOuId("Ban Giám Đốc", defaultOuId);

        var now = DateTime.UtcNow;

        // -----------------------------------------------------------------
        // 1. TẠO HỒ SƠ MẪU VÀ GÁN NHIỆM VỤ ĐÚNG THEO PHÂN QUYỀN
        // -----------------------------------------------------------------
        EnsureSampleDocumentsAndTasks(
            adminUser, giamdoc, ketoantruong, ketoan,
            tpCntt, nvCntt1, nvCntt2,
            tpHcns, nvHcns,
            tpKd, nvKd,
            templates,
            ouCntt, ouHcns, ouKd, ouTckt, ouBgd,
            now);

        // -----------------------------------------------------------------
        // 2. TẠO THÔNG BÁO MẪU CHO CÁC TÀI KHOẢN
        // -----------------------------------------------------------------
        EnsureSampleNotifications(
            adminUser, giamdoc, ketoantruong, ketoan,
            tpCntt, tpHcns, tpKd,
            nvHcns, nvCntt1,
            now);
    }

    private sealed record SeedCompletedStep(
        string NodeId,
        string StepName,
        User Actor,
        AssigneeAction Action,
        string Comment,
        DateTime ActedTime);

    private sealed record SeedPendingStep(
        string NodeId,
        string StepName,
        User[] Assignees);

    private void EnsureSampleDocumentsAndTasks(
        User adminUser,
        User giamdoc,
        User ketoantruong,
        User ketoan,
        User tpCntt,
        User nvCntt1,
        User nvCntt2,
        User tpHcns,
        User nvHcns,
        User tpKd,
        User nvKd,
        Dictionary<string, DocumentTemplate> templates,
        long ouCntt,
        long ouHcns,
        long ouKd,
        long ouTckt,
        long ouBgd,
        DateTime now)
    {
        // 1. Hồ sơ 1: Đã duyệt (Approved) - Người duyệt là tpHcns
        EnsureDocument(
            documentNo: "LEAVE-2026-0001",
            templateCode: "LEAVE_REQ",
            title: "Đơn xin nghỉ phép năm — Bùi Thanh Thảo",
            creator: nvHcns,
            ouId: ouHcns,
            status: DocumentStatus.Approved,
            currentStepName: null,
            data: "{\"leaveType\":\"annual\",\"startDate\":\"2026-11-20\",\"endDate\":\"2026-11-22\",\"totalDays\":3,\"reason\":\"Nghỉ phép năm theo kế hoạch cá nhân\"}",
            submittedTime: now.AddDays(-5),
            completedTime: now.AddDays(-3),
            templates: templates,
            completedSteps: new[]
            {
                new SeedCompletedStep(
                    "step_manager",
                    "Trưởng phòng duyệt",
                    tpHcns,
                    AssigneeAction.Approved,
                    "Đồng ý duyệt nghỉ phép theo kế hoạch.",
                    now.AddDays(-3))
            });

        // 2. Hồ sơ 2: Đang xử lý -> Bước 1: Trưởng phòng CNTT duyệt (tp_cntt) + Admin đồng duyệt
        EnsureDocument(
            documentNo: "PR-2026-0001",
            templateCode: "PURCHASE_REQ",
            title: "Đề xuất mua màn hình đồ họa 4K cho phòng CNTT",
            creator: nvCntt1,
            ouId: ouCntt,
            status: DocumentStatus.InProgress,
            currentStepName: "Trưởng phòng duyệt",
            data: "{\"purpose\":\"Phục vụ công tác thiết kế giao diện và kiểm thử màn hình độ phân giải cao\",\"neededDate\":\"2026-12-05\",\"items\":[{\"itemName\":\"Dell UltraSharp U2723QE 27 inch 4K\",\"quantity\":2,\"unitPrice\":12500000,\"note\":\"Bảo hành chính hãng 3 năm\"}],\"totalAmount\":25000000}",
            submittedTime: now.AddHours(-18),
            completedTime: null,
            templates: templates,
            pendingStep: new SeedPendingStep(
                "step_manager",
                "Trưởng phòng duyệt",
                new[] { tpCntt, adminUser }));

        // 3. Hồ sơ 3: Đang xử lý -> Kế toán trưởng duyệt (ketoantruong) + Admin đồng duyệt
        EnsureDocument(
            documentNo: "PAY-2026-0001",
            templateCode: "PAYMENT_REQ",
            title: "Đề nghị thanh toán chi phí hạ tầng Cloud Server Q4/2026",
            creator: tpCntt,
            ouId: ouCntt,
            status: DocumentStatus.InProgress,
            currentStepName: "Kế toán duyệt chi",
            data: "{\"beneficiary\":\"Công ty Cổ phần Giải pháp Đám Mây\",\"bankAccount\":\"19034567890123\",\"bankName\":\"Techcombank\",\"amount\":18500000,\"paymentTerm\":\"immediate\",\"reason\":\"Gia hạn cụm máy chủ Cloud Server Production tháng 11/2026\"}",
            submittedTime: now.AddHours(-12),
            completedTime: null,
            templates: templates,
            completedSteps: new[]
            {
                new SeedCompletedStep(
                    "step_manager",
                    "Trưởng phòng xác nhận",
                    tpCntt,
                    AssigneeAction.Approved,
                    "Xác nhận nhu cầu gia hạn hạ tầng Cloud Server Q4/2026.",
                    now.AddHours(-10))
            },
            pendingStep: new SeedPendingStep(
                "step_accountant",
                "Kế toán duyệt chi",
                new[] { ketoantruong, adminUser }));

        // 4. Hồ sơ 4: Đang xử lý -> Giám đốc phê duyệt (giamdoc) + Admin đồng duyệt
        EnsureDocument(
            documentNo: "PR-2026-0002",
            templateCode: "PURCHASE_REQ",
            title: "Đề xuất trang bị máy chủ AI thử nghiệm hệ thống",
            creator: tpCntt,
            ouId: ouCntt,
            status: DocumentStatus.InProgress,
            currentStepName: "Giám đốc phê duyệt",
            data: "{\"purpose\":\"Nghiên cứu ứng dụng trí tuệ nhân tạo hỗ trợ phân tích và duyệt tài liệu tự động\",\"neededDate\":\"2026-12-10\",\"items\":[{\"itemName\":\"NVIDIA RTX 4090 Workstation\",\"quantity\":1,\"unitPrice\":85000000,\"note\":\"Máy trạm AI chuyên dụng\"}],\"totalAmount\":85000000}",
            submittedTime: now.AddHours(-8),
            completedTime: null,
            templates: templates,
            completedSteps: new[]
            {
                new SeedCompletedStep(
                    "step_manager",
                    "Trưởng phòng duyệt",
                    tpCntt,
                    AssigneeAction.Approved,
                    "Đồng ý đề xuất trang bị máy trạm AI phục vụ R&D.",
                    now.AddHours(-7)),
                new SeedCompletedStep(
                    "step_accountant_high",
                    "Kế toán thẩm định (> 10tr)",
                    ketoantruong,
                    AssigneeAction.Approved,
                    "Đã thẩm định ngân sách và báo giá hợp lệ, trình Giám đốc phê duyệt.",
                    now.AddHours(-5))
            },
            pendingStep: new SeedPendingStep(
                "step_director",
                "Giám đốc phê duyệt",
                new[] { giamdoc, adminUser }));

        // 5. Hồ sơ 5: Đang xử lý -> Trưởng phòng CNTT duyệt nghỉ phép (tp_cntt) + Admin đồng duyệt
        EnsureDocument(
            documentNo: "LEAVE-2026-0002",
            templateCode: "LEAVE_REQ",
            title: "Đơn xin nghỉ phép việc riêng — Vũ Đức Anh",
            creator: nvCntt1,
            ouId: ouCntt,
            status: DocumentStatus.InProgress,
            currentStepName: "Trưởng phòng duyệt",
            data: "{\"leaveType\":\"personal\",\"startDate\":\"2026-12-01\",\"endDate\":\"2026-12-03\",\"totalDays\":3,\"reason\":\"Về quê giải quyết công việc gia đình\",\"handoverNote\":\"Đã bàn giao tài liệu cho Hoàng Minh Tú tiếp quản\"}",
            submittedTime: now.AddHours(-4),
            completedTime: null,
            templates: templates,
            pendingStep: new SeedPendingStep(
                "step_manager",
                "Trưởng phòng duyệt",
                new[] { tpCntt, adminUser }));

        // 6. Hồ sơ 6: Đang xử lý -> Kế toán duyệt chi (ketoan, ketoantruong) + Admin đồng duyệt
        EnsureDocument(
            documentNo: "PAY-2026-0002",
            templateCode: "PAYMENT_REQ",
            title: "Đề nghị thanh toán chi phí bảo trì mạng văn phòng",
            creator: tpHcns,
            ouId: ouHcns,
            status: DocumentStatus.InProgress,
            currentStepName: "Kế toán duyệt chi",
            data: "{\"beneficiary\":\"VNPT Telecom Hà Nội\",\"bankAccount\":\"0011002233445\",\"bankName\":\"Vietcombank\",\"amount\":6200000,\"paymentTerm\":\"regular\",\"reason\":\"Thanh toán định kỳ bảo dưỡng hệ thống switch mạng nội bộ tầng 2 và tầng 3\"}",
            submittedTime: now.AddHours(-2),
            completedTime: null,
            templates: templates,
            completedSteps: new[]
            {
                new SeedCompletedStep(
                    "step_manager",
                    "Trưởng phòng xác nhận",
                    tpHcns,
                    AssigneeAction.Approved,
                    "Xác nhận đã nghiệm thu bảo trì mạng văn phòng.",
                    now.AddHours(-1))
            },
            pendingStep: new SeedPendingStep(
                "step_accountant",
                "Kế toán duyệt chi",
                new[] { ketoan, ketoantruong, adminUser }));

        // 7. Hồ sơ 7: Bị trả lại (Returned) - Người trả lại là tpHcns
        EnsureDocument(
            documentNo: "PR-2026-0003",
            templateCode: "PURCHASE_REQ",
            title: "Đề xuất mua sắm bàn ghế công thái học phòng HCNS",
            creator: nvHcns,
            ouId: ouHcns,
            status: DocumentStatus.Returned,
            currentStepName: "Trả lại người tạo bổ sung",
            data: "{\"purpose\":\"Thay thế dãy ghế cũ đã hỏng đệm mút cho nhân viên HCNS\",\"neededDate\":\"2026-11-28\",\"items\":[{\"itemName\":\"Ghế Ergonomic Sihoo M57\",\"quantity\":5,\"unitPrice\":4200000,\"note\":\"Bảo hành 2 năm\"}],\"totalAmount\":21000000}",
            submittedTime: now.AddDays(-2),
            completedTime: null,
            templates: templates,
            completedSteps: new[]
            {
                new SeedCompletedStep(
                    "step_manager",
                    "Trưởng phòng duyệt",
                    tpHcns,
                    AssigneeAction.Returned,
                    "Cần bổ sung thêm báo giá 3 bên cạnh tranh và giải trình rõ nhu cầu.",
                    now.AddDays(-1))
            });

        // 8. Hồ sơ 8: Hồ sơ đề xuất của phòng Kinh Doanh -> Trưởng phòng KD (tp_kinhdoanh) + Admin
        EnsureDocument(
            documentNo: "PR-2026-0004",
            templateCode: "PURCHASE_REQ",
            title: "Đề xuất in ấn catalogue giới thiệu giải pháp Q1/2027",
            creator: nvKd,
            ouId: ouKd,
            status: DocumentStatus.InProgress,
            currentStepName: "Trưởng phòng duyệt",
            data: "{\"purpose\":\"In ấn tài liệu tiếp thị cho hội thảo doanh nghiệp đầu năm 2027\",\"neededDate\":\"2026-12-15\",\"items\":[{\"itemName\":\"Cuốn Catalogue giới thiệu hệ thống DocumentFlow (A4 màu)\",\"quantity\":500,\"unitPrice\":17000,\"note\":\"Bìa cán màng mờ\"}],\"totalAmount\":8500000}",
            submittedTime: now.AddHours(-1),
            completedTime: null,
            templates: templates,
            pendingStep: new SeedPendingStep(
                "step_manager",
                "Trưởng phòng duyệt",
                new[] { tpKd, adminUser }));

        // 9. Hồ sơ 9: Bản nháp (Draft)
        EnsureDocument(
            documentNo: null,
            templateCode: "PAYMENT_REQ",
            title: "Kinh phí tổ chức tổng kết và Team Building cuối năm (Bản thảo)",
            creator: adminUser,
            ouId: ouCntt,
            status: DocumentStatus.Draft,
            currentStepName: null,
            data: "{\"beneficiary\":\"Ban Công đoàn nội bộ\",\"bankAccount\":\"1234567890\",\"bankName\":\"Vietcombank\",\"amount\":45000000,\"reason\":\"Kế hoạch kinh phí tổ chức dã ngoại gắn kết nhân sự cuối năm 2026\"}",
            submittedTime: null,
            completedTime: null,
            templates: templates);
    }

    private void EnsureDocument(
        string documentNo,
        string templateCode,
        string title,
        User creator,
        long ouId,
        DocumentStatus status,
        string currentStepName,
        string data,
        DateTime? submittedTime,
        DateTime? completedTime,
        Dictionary<string, DocumentTemplate> templates,
        SeedCompletedStep[] completedSteps = null,
        SeedPendingStep pendingStep = null)
    {
        DocumentTemplate template;
        if (!templates.TryGetValue(templateCode, out template) && templates.Count > 0)
        {
            template = templates.Values.First();
        }

        if (template == null)
        {
            return;
        }

        var version = template.Versions.FirstOrDefault(v => v.Status == TemplateVersionStatus.Published)
            ?? template.Versions.FirstOrDefault();

        if (version == null)
        {
            return;
        }

        // Kiểm tra xem hồ sơ đã tồn tại chưa (theo title hoặc documentNo)
        var existing = _context.Documents
            .IgnoreQueryFilters()
            .FirstOrDefault(d => d.TenantId == _tenantId && (documentNo != null && d.DocumentNo == documentNo || d.Title == title));

        if (existing == null)
        {
            var docId = Guid.NewGuid();
            var doc = new Document(
                id: docId,
                templateId: template.Id,
                templateVersionId: version.Id,
                title: title,
                creatorOuId: ouId,
                data: data,
                tenantId: _tenantId);

            doc.CreatorUserId = creator.Id;
            doc.CreationTime = submittedTime ?? DateTime.UtcNow.AddDays(-1);

            if (status != DocumentStatus.Draft)
            {
                doc.MarkSubmitted(documentNo, version.Id, currentStepName, submittedTime ?? DateTime.UtcNow);
                if (status != DocumentStatus.InProgress)
                {
                    doc.TransitionStatus(status, currentStepName, completedTime);
                }
            }

            _context.Documents.Add(doc);

            WorkflowInstance instance = null;
            if (status != DocumentStatus.Draft)
            {
                var instanceId = Guid.NewGuid();
                instance = new WorkflowInstance(
                    id: instanceId,
                    documentId: doc.Id,
                    templateVersionId: version.Id,
                    roundNo: 1,
                    startedTime: submittedTime ?? DateTime.UtcNow,
                    tenantId: _tenantId);

                if (status == DocumentStatus.Approved)
                {
                    instance.Finish(WorkflowInstanceStatus.Completed, completedTime ?? DateTime.UtcNow);
                }
                else if (status == DocumentStatus.Returned)
                {
                    var returnedTime = completedSteps?.LastOrDefault()?.ActedTime ?? DateTime.UtcNow;
                    instance.Finish(WorkflowInstanceStatus.Returned, returnedTime);
                }
                else if (status == DocumentStatus.Rejected)
                {
                    instance.Finish(WorkflowInstanceStatus.Rejected, completedTime ?? DateTime.UtcNow);
                }

                _context.WorkflowInstances.Add(instance);
            }

            // Ghi lịch sử tạo / gửi
            _context.DocumentHistories.Add(new DocumentHistory(
                documentId: doc.Id,
                action: DocumentHistoryAction.Created,
                actorUserId: creator.Id,
                instanceId: instance?.Id,
                comment: "Tạo mới hồ sơ từ biểu mẫu " + template.Name,
                tenantId: _tenantId));

            if (status != DocumentStatus.Draft)
            {
                _context.DocumentHistories.Add(new DocumentHistory(
                    documentId: doc.Id,
                    action: DocumentHistoryAction.Submitted,
                    actorUserId: creator.Id,
                    instanceId: instance?.Id,
                    comment: "Gửi hồ sơ vào quy trình phê duyệt",
                    tenantId: _tenantId));
            }

            // Tạo các bước đã hoàn tất trước đó (nếu có)
            if (instance != null && completedSteps != null)
            {
                foreach (var step in completedSteps)
                {
                    var tokenId = Guid.NewGuid();
                    var token = new ExecutionToken(
                        id: tokenId,
                        instanceId: instance.Id,
                        nodeId: step.NodeId,
                        creationTime: step.ActedTime.AddMinutes(-30));

                    if (step.Action == AssigneeAction.Approved)
                    {
                        token.Complete(step.ActedTime);
                    }
                    else
                    {
                        token.Cancel();
                    }

                    _context.ExecutionTokens.Add(token);

                    var taskId = Guid.NewGuid();
                    var task = new WorkflowTask(
                        id: taskId,
                        instanceId: instance.Id,
                        documentId: doc.Id,
                        tokenId: token.Id,
                        nodeId: step.NodeId,
                        stepName: step.StepName,
                        approvalMode: ApprovalMode.Any,
                        creationTime: step.ActedTime.AddMinutes(-30),
                        dueTime: step.ActedTime.AddDays(3),
                        tenantId: _tenantId);

                    var taskStatus = step.Action switch
                    {
                        AssigneeAction.Approved => WorkflowTaskStatus.Approved,
                        AssigneeAction.Returned => WorkflowTaskStatus.Returned,
                        _ => WorkflowTaskStatus.Rejected
                    };
                    task.Complete(taskStatus, step.ActedTime);
                    _context.WorkflowTasks.Add(task);

                    var assignee = new WorkflowTaskAssignee(
                        taskId: task.Id,
                        userId: step.Actor.Id);
                    assignee.RecordAction(step.Action, step.Comment, step.ActedTime);
                    _context.WorkflowTaskAssignees.Add(assignee);

                    var historyAction = step.Action switch
                    {
                        AssigneeAction.Approved => DocumentHistoryAction.Approved,
                        AssigneeAction.Returned => DocumentHistoryAction.Returned,
                        _ => DocumentHistoryAction.Rejected
                    };
                    _context.DocumentHistories.Add(new DocumentHistory(
                        documentId: doc.Id,
                        action: historyAction,
                        actorUserId: step.Actor.Id,
                        instanceId: instance.Id,
                        taskId: task.Id,
                        nodeId: step.NodeId,
                        stepName: step.StepName,
                        comment: step.Comment,
                        tenantId: _tenantId));
                }
            }

            if (instance != null && status == DocumentStatus.Approved)
            {
                _context.DocumentHistories.Add(new DocumentHistory(
                    documentId: doc.Id,
                    action: DocumentHistoryAction.Completed,
                    actorUserId: null,
                    instanceId: instance.Id,
                    comment: "Hồ sơ đã hoàn tất phê duyệt",
                    tenantId: _tenantId));
            }

            // Tạo ExecutionToken và Task đang chờ duyệt (khớp NodeId trong WorkflowDefinition)
            if (instance != null && pendingStep != null && pendingStep.Assignees != null && pendingStep.Assignees.Length > 0)
            {
                var tokenId = Guid.NewGuid();
                var token = new ExecutionToken(
                    id: tokenId,
                    instanceId: instance.Id,
                    nodeId: pendingStep.NodeId,
                    creationTime: submittedTime ?? DateTime.UtcNow);
                _context.ExecutionTokens.Add(token);

                var taskId = Guid.NewGuid();
                var task = new WorkflowTask(
                    id: taskId,
                    instanceId: instance.Id,
                    documentId: doc.Id,
                    tokenId: token.Id,
                    nodeId: pendingStep.NodeId,
                    stepName: pendingStep.StepName,
                    approvalMode: ApprovalMode.Any,
                    creationTime: submittedTime ?? DateTime.UtcNow,
                    dueTime: DateTime.UtcNow.AddDays(3),
                    tenantId: _tenantId);
                _context.WorkflowTasks.Add(task);

                foreach (var assigneeUser in pendingStep.Assignees.DistinctBy(u => u.Id))
                {
                    _context.WorkflowTaskAssignees.Add(new WorkflowTaskAssignee(
                        taskId: task.Id,
                        userId: assigneeUser.Id));
                }
            }

            _context.SaveChanges();
        }
        else
        {
            // Hồ sơ đã tồn tại: tự động bù đắp các assignees còn thiếu nếu có task đang chờ
            if (pendingStep?.Assignees != null && pendingStep.Assignees.Length > 0)
            {
                var pendingTask = _context.WorkflowTasks
                    .IgnoreQueryFilters()
                    .FirstOrDefault(t => t.TenantId == _tenantId && t.DocumentId == existing.Id && t.Status == WorkflowTaskStatus.Pending);

                if (pendingTask != null)
                {
                    foreach (var assigneeUser in pendingStep.Assignees.DistinctBy(u => u.Id))
                    {
                        var alreadyAssigned = _context.WorkflowTaskAssignees
                            .IgnoreQueryFilters()
                            .Any(a => a.TaskId == pendingTask.Id && a.UserId == assigneeUser.Id);

                        if (!alreadyAssigned)
                        {
                            _context.WorkflowTaskAssignees.Add(new WorkflowTaskAssignee(
                                taskId: pendingTask.Id,
                                userId: assigneeUser.Id));
                        }
                    }
                    _context.SaveChanges();
                }
            }
        }
    }

    private void EnsureSampleNotifications(
        User adminUser,
        User giamdoc,
        User ketoantruong,
        User ketoan,
        User tpCntt,
        User tpHcns,
        User tpKd,
        User nvHcns,
        User nvCntt1,
        DateTime now)
    {
        var userNotifMap = new (User TargetUser, (string Name, string Message, NotificationSeverity Severity, UserNotificationState State)[] Notifs)[]
        {
            (
                adminUser,
                new (string Name, string Message, NotificationSeverity Severity, UserNotificationState State)[]
                {
                    ("DocumentFlow.TaskAssigned", "Bạn có nhiệm vụ mới cần xử lý: Phê duyệt đề xuất mua màn hình đồ họa 4K (PR-2026-0001)", NotificationSeverity.Info, UserNotificationState.Unread),
                    ("DocumentFlow.TaskAssigned", "Bạn có nhiệm vụ mới cần xử lý: Phê duyệt đề nghị thanh toán Cloud Server Q4/2026 (PAY-2026-0001)", NotificationSeverity.Info, UserNotificationState.Unread),
                    ("DocumentFlow.TaskAssigned", "Bạn có nhiệm vụ mới cần xử lý: Ban Giám đốc phê duyệt máy chủ AI (PR-2026-0002)", NotificationSeverity.Info, UserNotificationState.Unread),
                    ("DocumentFlow.DocumentApproved", "Hồ sơ LEAVE-2026-0001 (Đơn xin nghỉ phép năm) đã được phê duyệt hoàn tất.", NotificationSeverity.Success, UserNotificationState.Read),
                    ("DocumentFlow.DocumentReturned", "Hồ sơ PR-2026-0003 đã bị trả lại: Cần bổ sung báo giá 3 bên cạnh tranh.", NotificationSeverity.Warn, UserNotificationState.Unread)
                }
            ),
            (
                tpCntt,
                new (string Name, string Message, NotificationSeverity Severity, UserNotificationState State)[]
                {
                    ("DocumentFlow.TaskAssigned", "Bạn có nhiệm vụ mới cần xử lý: Phê duyệt đề xuất mua màn hình đồ họa 4K cho phòng CNTT (PR-2026-0001)", NotificationSeverity.Info, UserNotificationState.Unread),
                    ("DocumentFlow.TaskAssigned", "Bạn có nhiệm vụ mới cần xử lý: Đơn xin nghỉ phép việc riêng — Vũ Đức Anh (LEAVE-2026-0002)", NotificationSeverity.Info, UserNotificationState.Unread)
                }
            ),
            (
                ketoantruong,
                new (string Name, string Message, NotificationSeverity Severity, UserNotificationState State)[]
                {
                    ("DocumentFlow.TaskAssigned", "Bạn có nhiệm vụ mới cần xử lý: Kế toán trưởng phê duyệt đề nghị thanh toán Cloud Server (PAY-2026-0001)", NotificationSeverity.Info, UserNotificationState.Unread),
                    ("DocumentFlow.TaskAssigned", "Bạn có nhiệm vụ mới cần xử lý: Kiểm tra hồ sơ thanh toán bảo trì mạng (PAY-2026-0002)", NotificationSeverity.Info, UserNotificationState.Unread)
                }
            ),
            (
                giamdoc,
                new (string Name, string Message, NotificationSeverity Severity, UserNotificationState State)[]
                {
                    ("DocumentFlow.TaskAssigned", "Bạn có nhiệm vụ mới cần xử lý: Ban Giám đốc phê duyệt đề xuất trang bị máy chủ AI (PR-2026-0002)", NotificationSeverity.Info, UserNotificationState.Unread)
                }
            ),
            (
                ketoan,
                new (string Name, string Message, NotificationSeverity Severity, UserNotificationState State)[]
                {
                    ("DocumentFlow.TaskAssigned", "Bạn có nhiệm vụ mới cần xử lý: Kiểm tra đề nghị thanh toán chi phí bảo trì mạng (PAY-2026-0002)", NotificationSeverity.Info, UserNotificationState.Unread)
                }
            ),
            (
                tpKd,
                new (string Name, string Message, NotificationSeverity Severity, UserNotificationState State)[]
                {
                    ("DocumentFlow.TaskAssigned", "Bạn có nhiệm vụ mới cần xử lý: Phê duyệt đề xuất in ấn catalogue giới thiệu giải pháp (PR-2026-0004)", NotificationSeverity.Info, UserNotificationState.Unread)
                }
            ),
            (
                nvHcns,
                new (string Name, string Message, NotificationSeverity Severity, UserNotificationState State)[]
                {
                    ("DocumentFlow.DocumentApproved", "Hồ sơ LEAVE-2026-0001 (Đơn xin nghỉ phép năm) của bạn đã được phê duyệt.", NotificationSeverity.Success, UserNotificationState.Read),
                    ("DocumentFlow.DocumentReturned", "Hồ sơ PR-2026-0003 của bạn đã bị trả lại: Cần bổ sung thêm báo giá 3 bên cạnh tranh.", NotificationSeverity.Warn, UserNotificationState.Unread)
                }
            ),
            (
                nvCntt1,
                new (string Name, string Message, NotificationSeverity Severity, UserNotificationState State)[]
                {
                    ("DocumentFlow.TaskAssigned", "Hồ sơ PR-2026-0001 của bạn đã được gửi tới Trưởng phòng phê duyệt.", NotificationSeverity.Info, UserNotificationState.Read),
                    ("DocumentFlow.TaskAssigned", "Đơn xin nghỉ phép LEAVE-2026-0002 của bạn đã được gửi tới Trưởng phòng duyệt.", NotificationSeverity.Info, UserNotificationState.Read)
                }
            )
        };

        var rnd = new Random();

        foreach (var mapping in userNotifMap)
        {
            var user = mapping.TargetUser;
            var existingCount = _context.UserNotifications
                .IgnoreQueryFilters()
                .Count(u => u.TenantId == _tenantId && u.UserId == user.Id);

            if (existingCount >= mapping.Notifs.Length)
            {
                continue;
            }

            foreach (var item in mapping.Notifs)
            {
                var tenantNotif = new TenantNotificationInfo
                {
                    Id = Guid.NewGuid(),
                    TenantId = _tenantId,
                    NotificationName = item.Name,
                    Data = "{\"Message\":\"" + item.Message + "\",\"Properties\":{}}",
                    DataTypeName = typeof(MessageNotificationData).AssemblyQualifiedName,
                    Severity = item.Severity,
                    CreationTime = now.AddHours(-rnd.Next(1, 24))
                };
                _context.TenantNotifications.Add(tenantNotif);

                var userNotif = new UserNotificationInfo
                {
                    Id = Guid.NewGuid(),
                    TenantId = _tenantId,
                    UserId = user.Id,
                    TenantNotificationId = tenantNotif.Id,
                    State = item.State,
                    CreationTime = tenantNotif.CreationTime
                };
                _context.UserNotifications.Add(userNotif);
            }
        }

        _context.SaveChanges();
    }
}
