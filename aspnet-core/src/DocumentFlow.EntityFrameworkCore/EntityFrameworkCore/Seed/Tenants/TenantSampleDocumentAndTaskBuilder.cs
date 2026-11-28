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
/// Thiết kế idempotent: chạy lại nhiều lần không tạo trùng bản ghi.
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

        var nvCntt = _context.Users
            .IgnoreQueryFilters()
            .FirstOrDefault(u => u.TenantId == _tenantId && u.UserName == "nv_cntt1") ?? adminUser;

        var tpCntt = _context.Users
            .IgnoreQueryFilters()
            .FirstOrDefault(u => u.TenantId == _tenantId && u.UserName == "tp_cntt") ?? adminUser;

        var nvHcns = _context.Users
            .IgnoreQueryFilters()
            .FirstOrDefault(u => u.TenantId == _tenantId && u.UserName == "nv_hcns") ?? adminUser;

        var tpHcns = _context.Users
            .IgnoreQueryFilters()
            .FirstOrDefault(u => u.TenantId == _tenantId && u.UserName == "tp_hcns") ?? adminUser;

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

        var now = DateTime.UtcNow;

        // -----------------------------------------------------------------
        // 1. TẠO HỒ SƠ MẪU VÀ CÁC VIỆC CẦN LÀM (PENDING TASKS)
        // -----------------------------------------------------------------
        EnsureSampleDocumentsAndTasks(adminUser, nvCntt, tpCntt, nvHcns, tpHcns, templates, ouCntt, ouHcns, now);

        // -----------------------------------------------------------------
        // 2. TẠO THÔNG BÁO MẪU (NOTIFICATIONS)
        // -----------------------------------------------------------------
        EnsureSampleNotifications(adminUser, now);
    }

    private void EnsureSampleDocumentsAndTasks(
        User adminUser,
        User nvCntt,
        User tpCntt,
        User nvHcns,
        User tpHcns,
        Dictionary<string, DocumentTemplate> templates,
        long ouCntt,
        long ouHcns,
        DateTime now)
    {
        // 1. Hồ sơ 1: Đã duyệt (Approved)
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
            createTaskForAdmin: false,
            taskStepName: null);

        // 2. Hồ sơ 2: Đang xử lý -> Task 1 cho Admin
        EnsureDocument(
            documentNo: "PR-2026-0001",
            templateCode: "PURCHASE_REQ",
            title: "Đề xuất mua màn hình đồ họa 4K cho phòng CNTT",
            creator: nvCntt,
            ouId: ouCntt,
            status: DocumentStatus.InProgress,
            currentStepName: "Trưởng phòng phê duyệt",
            data: "{\"itemCategory\":\"it_equipment\",\"items\":[{\"name\":\"Dell UltraSharp U2723QE 27 inch 4K\",\"quantity\":2,\"unitPrice\":12500000,\"total\":25000000}],\"totalAmount\":25000000,\"reason\":\"Phục vụ công tác thiết kế giao diện và kiểm thử màn hình độ phân giải cao\"}",
            submittedTime: now.AddHours(-18),
            completedTime: null,
            templates: templates,
            createTaskForAdmin: true,
            taskStepName: "Trưởng phòng phê duyệt");

        // 3. Hồ sơ 3: Đang xử lý -> Task 2 cho Admin
        EnsureDocument(
            documentNo: "PAY-2026-0001",
            templateCode: "PAYMENT_REQ",
            title: "Đề nghị thanh toán chi phí hạ tầng Cloud Server Q4/2026",
            creator: tpCntt,
            ouId: ouCntt,
            status: DocumentStatus.InProgress,
            currentStepName: "Kế toán trưởng phê duyệt",
            data: "{\"beneficiaryName\":\"Công ty Cổ phần Giải pháp Đám Mây\",\"bankAccount\":\"19034567890123\",\"bankName\":\"Techcombank\",\"amount\":18500000,\"paymentTerm\":\"immediate\",\"reason\":\"Gia hạn cụm máy chủ Cloud Server Production tháng 11/2026\"}",
            submittedTime: now.AddHours(-12),
            completedTime: null,
            templates: templates,
            createTaskForAdmin: true,
            taskStepName: "Kế toán trưởng phê duyệt");

        // 4. Hồ sơ 4: Đang xử lý -> Task 3 cho Admin
        EnsureDocument(
            documentNo: "PR-2026-0002",
            templateCode: "PURCHASE_REQ",
            title: "Đề xuất trang bị máy chủ AI thử nghiệm hệ thống",
            creator: tpCntt,
            ouId: ouCntt,
            status: DocumentStatus.InProgress,
            currentStepName: "Ban Giám đốc phê duyệt",
            data: "{\"itemCategory\":\"server\",\"items\":[{\"name\":\"NVIDIA RTX 4090 Workstation\",\"quantity\":1,\"unitPrice\":85000000,\"total\":85000000}],\"totalAmount\":85000000,\"reason\":\"Nghiên cứu ứng dụng trí tuệ nhân tạo hỗ trợ phân tích và duyệt tài liệu tự động\"}",
            submittedTime: now.AddHours(-8),
            completedTime: null,
            templates: templates,
            createTaskForAdmin: true,
            taskStepName: "Ban Giám đốc phê duyệt");

        // 5. Hồ sơ 5: Đang xử lý -> Task 4 cho Admin
        EnsureDocument(
            documentNo: "LEAVE-2026-0002",
            templateCode: "LEAVE_REQ",
            title: "Đơn xin nghỉ phép việc riêng — Vũ Đức Anh",
            creator: nvCntt,
            ouId: ouCntt,
            status: DocumentStatus.InProgress,
            currentStepName: "Trưởng phòng duyệt nghỉ phép",
            data: "{\"leaveType\":\"personal\",\"startDate\":\"2026-12-01\",\"endDate\":\"2026-12-03\",\"totalDays\":3,\"reason\":\"Về quê giải quyết công việc gia đình\"}",
            submittedTime: now.AddHours(-4),
            completedTime: null,
            templates: templates,
            createTaskForAdmin: true,
            taskStepName: "Trưởng phòng duyệt nghỉ phép");

        // 6. Hồ sơ 6: Đang xử lý -> Task 5 cho Admin
        EnsureDocument(
            documentNo: "PAY-2026-0002",
            templateCode: "PAYMENT_REQ",
            title: "Đề nghị thanh toán chi phí bảo trì mạng văn phòng",
            creator: tpHcns,
            ouId: ouHcns,
            status: DocumentStatus.InProgress,
            currentStepName: "Kiểm tra hồ sơ thanh toán",
            data: "{\"beneficiaryName\":\"VNPT Telecom Hà Nội\",\"bankAccount\":\"0011002233445\",\"bankName\":\"Vietcombank\",\"amount\":6200000,\"paymentTerm\":\"regular\",\"reason\":\"Thanh toán định kỳ bảo dưỡng hệ thống switch mạng nội bộ tầng 2 và tầng 3\"}",
            submittedTime: now.AddHours(-2),
            completedTime: null,
            templates: templates,
            createTaskForAdmin: true,
            taskStepName: "Kiểm tra hồ sơ thanh toán");

        // 7. Hồ sơ 7: Bị trả lại (Returned)
        EnsureDocument(
            documentNo: "PR-2026-0003",
            templateCode: "PURCHASE_REQ",
            title: "Đề xuất mua sắm bàn ghế công thái học phòng HCNS",
            creator: nvHcns,
            ouId: ouHcns,
            status: DocumentStatus.Returned,
            currentStepName: "Trả lại người tạo bổ sung",
            data: "{\"itemCategory\":\"furniture\",\"items\":[{\"name\":\"Ghế Ergonomic Sihoo M57\",\"quantity\":5,\"unitPrice\":4200000,\"total\":21000000}],\"totalAmount\":21000000,\"reason\":\"Thay thế dãy ghế cũ đã hỏng đệm mút\"}",
            submittedTime: now.AddDays(-2),
            completedTime: null,
            templates: templates,
            createTaskForAdmin: false,
            taskStepName: null);

        // 8. Hồ sơ 8: Bản nháp (Draft)
        EnsureDocument(
            documentNo: null,
            templateCode: "PAYMENT_REQ",
            title: "Kinh phí tổ chức tổng kết và Team Building cuối năm (Bản thảo)",
            creator: adminUser,
            ouId: ouCntt,
            status: DocumentStatus.Draft,
            currentStepName: null,
            data: "{\"amount\":45000000,\"reason\":\"Kế hoạch kinh phí tổ chức dã ngoại gắn kết nhân sự cuối năm 2026\"}",
            submittedTime: null,
            completedTime: null,
            templates: templates,
            createTaskForAdmin: false,
            taskStepName: null);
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
        bool createTaskForAdmin,
        string taskStepName)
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

            // Ghi lịch sử tạo / gửi
            _context.DocumentHistories.Add(new DocumentHistory(
                documentId: doc.Id,
                action: DocumentHistoryAction.Created,
                actorUserId: creator.Id,
                comment: "Tạo mới hồ sơ từ biểu mẫu " + template.Name,
                tenantId: _tenantId));

            if (status != DocumentStatus.Draft)
            {
                _context.DocumentHistories.Add(new DocumentHistory(
                    documentId: doc.Id,
                    action: DocumentHistoryAction.Submitted,
                    actorUserId: creator.Id,
                    comment: "Gửi hồ sơ vào quy trình phê duyệt",
                    tenantId: _tenantId));
            }

            if (status == DocumentStatus.Approved)
            {
                _context.DocumentHistories.Add(new DocumentHistory(
                    documentId: doc.Id,
                    action: DocumentHistoryAction.Approved,
                    actorUserId: creator.Id,
                    comment: "Hồ sơ đã được phê duyệt hoàn tất.",
                    tenantId: _tenantId));
            }

            if (status == DocumentStatus.Returned)
            {
                _context.DocumentHistories.Add(new DocumentHistory(
                    documentId: doc.Id,
                    action: DocumentHistoryAction.Returned,
                    actorUserId: creator.Id,
                    comment: "Cần bổ sung thêm báo giá 3 bên cạnh tranh và giải trình rõ nhu cầu.",
                    tenantId: _tenantId));
            }

            // Tạo WorkflowInstance, ExecutionToken và Task chờ duyệt nếu cần
            if (createTaskForAdmin)
            {
                var instanceId = Guid.NewGuid();
                var instance = new WorkflowInstance(
                    id: instanceId,
                    documentId: doc.Id,
                    templateVersionId: version.Id,
                    roundNo: 1,
                    startedTime: submittedTime ?? DateTime.UtcNow,
                    tenantId: _tenantId);
                _context.WorkflowInstances.Add(instance);

                var tokenId = Guid.NewGuid();
                var token = new ExecutionToken(
                    id: tokenId,
                    instanceId: instance.Id,
                    nodeId: "step_node_" + Guid.NewGuid().ToString("N")[..8],
                    creationTime: submittedTime ?? DateTime.UtcNow);
                _context.ExecutionTokens.Add(token);

                var taskId = Guid.NewGuid();
                var task = new WorkflowTask(
                    id: taskId,
                    instanceId: instance.Id,
                    documentId: doc.Id,
                    tokenId: token.Id,
                    nodeId: token.NodeId,
                    stepName: taskStepName ?? currentStepName ?? "Duyệt hồ sơ",
                    approvalMode: ApprovalMode.Any,
                    creationTime: submittedTime ?? DateTime.UtcNow,
                    dueTime: DateTime.UtcNow.AddDays(3),
                    tenantId: _tenantId);
                _context.WorkflowTasks.Add(task);

                // Giao việc cho Admin (UserId = 2L hoặc creator)
                var assignee = new WorkflowTaskAssignee(
                    taskId: task.Id,
                    userId: creator.Id == 2L ? creator.Id : 2L); // 2L là Admin của tenant 1
                _context.WorkflowTaskAssignees.Add(assignee);
            }

            _context.SaveChanges();
        }
    }

    private void EnsureSampleNotifications(User adminUser, DateTime now)
    {
        var existingCount = _context.UserNotifications
            .IgnoreQueryFilters()
            .Count(u => u.TenantId == _tenantId && u.UserId == adminUser.Id);

        if (existingCount >= 5)
        {
            return;
        }

        var sampleNotifs = new (string Name, string Message, NotificationSeverity Severity, UserNotificationState State)[]
        {
            (
                "DocumentFlow.TaskAssigned",
                "Bạn có nhiệm vụ mới cần xử lý: Phê duyệt đề xuất mua màn hình đồ họa 4K (PR-2026-0001)",
                NotificationSeverity.Info,
                UserNotificationState.Unread
            ),
            (
                "DocumentFlow.TaskAssigned",
                "Bạn có nhiệm vụ mới cần xử lý: Phê duyệt đề nghị thanh toán Cloud Server Q4/2026 (PAY-2026-0001)",
                NotificationSeverity.Info,
                UserNotificationState.Unread
            ),
            (
                "DocumentFlow.TaskAssigned",
                "Bạn có nhiệm vụ mới cần xử lý: Phê duyệt đề xuất trang bị máy chủ AI thử nghiệm (PR-2026-0002)",
                NotificationSeverity.Info,
                UserNotificationState.Unread
            ),
            (
                "DocumentFlow.DocumentApproved",
                "Hồ sơ LEAVE-2026-0001 (Đơn xin nghỉ phép năm) đã được phê duyệt hoàn tất.",
                NotificationSeverity.Success,
                UserNotificationState.Read
            ),
            (
                "DocumentFlow.DocumentReturned",
                "Hồ sơ PR-2026-0003 đã bị trả lại: Cần bổ sung báo giá 3 bên cạnh tranh.",
                NotificationSeverity.Warn,
                UserNotificationState.Unread
            ),
            (
                "DocumentFlow.TaskAssigned",
                "Bạn có nhiệm vụ mới cần xử lý: Đơn xin nghỉ phép việc riêng — Vũ Đức Anh (LEAVE-2026-0002)",
                NotificationSeverity.Info,
                UserNotificationState.Unread
            )
        };

        foreach (var item in sampleNotifs)
        {
            var tenantNotif = new TenantNotificationInfo
            {
                Id = Guid.NewGuid(),
                TenantId = _tenantId,
                NotificationName = item.Name,
                Data = "{\"Message\":\"" + item.Message + "\",\"Properties\":{}}",
                DataTypeName = typeof(MessageNotificationData).AssemblyQualifiedName,
                Severity = item.Severity,
                CreationTime = now.AddHours(-new Random().Next(1, 24))
            };
            _context.TenantNotifications.Add(tenantNotif);

            var userNotif = new UserNotificationInfo
            {
                Id = Guid.NewGuid(),
                TenantId = _tenantId,
                UserId = adminUser.Id,
                TenantNotificationId = tenantNotif.Id,
                State = item.State,
                CreationTime = tenantNotif.CreationTime
            };
            _context.UserNotifications.Add(userNotif);
        }

        _context.SaveChanges();
    }
}
