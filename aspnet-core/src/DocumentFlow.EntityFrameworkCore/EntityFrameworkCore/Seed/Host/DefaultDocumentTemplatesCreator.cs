using System;
using System.Linq;
using Abp;
using Abp.Timing;
using DocumentFlow.Authorization.Roles;
using DocumentFlow.Templates;
using Microsoft.EntityFrameworkCore;

namespace DocumentFlow.EntityFrameworkCore.Seed.Host;

/// <summary>
/// Tạo dữ liệu mẫu ban đầu cho Vai trò nghiệp vụ và 2 Loại hồ sơ mẫu (MUASAM, NGHIPHEP).
/// </summary>
public class DefaultDocumentTemplatesCreator
{
    private readonly DocumentFlowDbContext _context;

    public DefaultDocumentTemplatesCreator(DocumentFlowDbContext context)
    {
        _context = context;
    }

    public void Create()
    {
        CreateSampleRoles();
        CreatePurchaseTemplate();
        CreateLeaveTemplate();
    }

    private void CreateSampleRoles()
    {
        var sampleRoles = new[]
        {
            ("TruongPhong", "Trưởng phòng"),
            ("KeToanTruong", "Kế toán trưởng"),
            ("BanGiamDoc", "Ban Giám đốc")
        };

        foreach (var (name, displayName) in sampleRoles)
        {
            var exists = _context.Roles.IgnoreQueryFilters()
                .Any(r => r.TenantId == null && r.Name == name);

            if (!exists)
            {
                _context.Roles.Add(new Role(null, name, displayName) { IsStatic = false });
            }
        }

        _context.SaveChanges();
    }

    private void CreatePurchaseTemplate()
    {
        if (_context.DocumentTemplates.IgnoreQueryFilters().Any(t => t.Code == "MUASAM"))
        {
            return;
        }

        var adminUser = _context.Users.IgnoreQueryFilters()
            .FirstOrDefault(u => u.TenantId == null && u.UserName == "admin");
        var publisherId = adminUser?.Id ?? 1;

        var templateId = SequentialGuidGenerator.Instance.Create();
        var versionId = SequentialGuidGenerator.Instance.Create();

        var template = new DocumentTemplate(
            templateId,
            "MUASAM",
            "Đề nghị mua sắm",
            "Quy trình đề xuất mua sắm tài sản, trang thiết bị theo hạn mức phê duyệt.");

        var formSchema = """
        {
          "fields": [
            { "key": "title", "label": "Tiêu đề đề xuất", "type": "text", "required": true, "maxLength": 250, "indexed": true },
            { "key": "amount", "label": "Tổng số tiền dự kiến (VNĐ)", "type": "number", "required": true, "min": 0, "indexed": true },
            { "key": "neededDate", "label": "Ngày cần hàng", "type": "date", "required": true },
            {
              "key": "urgency",
              "label": "Mức độ ưu tiên",
              "type": "dropdown",
              "defaultValue": "normal",
              "options": [
                { "label": "Bình thường", "value": "normal" },
                { "label": "Khẩn cấp", "value": "urgent" }
              ]
            },
            {
              "key": "urgentReason",
              "label": "Lý do khẩn cấp",
              "type": "text",
              "required": true,
              "visibleCondition": { "field": "urgency", "operator": "==", "value": "urgent" }
            },
            {
              "key": "items",
              "label": "Danh sách mặt hàng chi tiết",
              "type": "table",
              "columns": [
                { "key": "itemName", "label": "Tên mặt hàng", "type": "text", "required": true },
                { "key": "quantity", "label": "Số lượng", "type": "number", "required": true },
                { "key": "unitPrice", "label": "Đơn giá", "type": "number", "required": true }
              ]
            },
            { "key": "quotes", "label": "Tệp báo giá đính kèm", "type": "file", "allowedExtensions": ".pdf,.xlsx,.docx,.png,.jpg", "maxSizeMb": 10 }
          ]
        }
        """;

        var workflowJson = """
        {
          "nodes": [
            { "id": "start", "type": "start", "label": "Bắt đầu" },
            {
              "id": "step_tp",
              "type": "approval",
              "label": "Trưởng phòng phê duyệt",
              "approvalMode": 0,
              "assigneeConfig": { "type": "creatorOuRole", "roleName": "TruongPhong" }
            },
            { "id": "cond_amount", "type": "condition", "label": "Kiểm tra hạn mức" },
            {
              "id": "step_ktt_only",
              "type": "approval",
              "label": "Kế toán trưởng duyệt (10-100tr)",
              "approvalMode": 0,
              "assigneeConfig": { "type": "role", "roleName": "KeToanTruong" }
            },
            { "id": "split_100m", "type": "parallelSplit", "label": "Tách duyệt song song (>= 100tr)" },
            {
              "id": "step_ktt_parallel",
              "type": "approval",
              "label": "Kế toán trưởng duyệt",
              "approvalMode": 0,
              "assigneeConfig": { "type": "role", "roleName": "KeToanTruong" }
            },
            {
              "id": "step_bgd_parallel",
              "type": "approval",
              "label": "Ban Giám đốc duyệt",
              "approvalMode": 0,
              "assigneeConfig": { "type": "role", "roleName": "BanGiamDoc" }
            },
            { "id": "join_100m", "type": "parallelJoin", "label": "Hợp nhất kết quả" },
            { "id": "end", "type": "end", "label": "Hoàn tất phê duyệt" }
          ],
          "edges": [
            { "id": "e1", "source": "start", "target": "step_tp" },
            { "id": "e2", "source": "step_tp", "target": "cond_amount" },
            {
              "id": "e3",
              "source": "cond_amount",
              "target": "end",
              "label": "Dưới 10 triệu",
              "isDefault": false,
              "condition": { "op": "<", "left": { "field": "amount" }, "right": { "const": 10000000 } }
            },
            {
              "id": "e4",
              "source": "cond_amount",
              "target": "step_ktt_only",
              "label": "Từ 10tr đến dưới 100tr",
              "isDefault": false,
              "condition": {
                "op": "and",
                "children": [
                  { "op": ">=", "left": { "field": "amount" }, "right": { "const": 10000000 } },
                  { "op": "<", "left": { "field": "amount" }, "right": { "const": 100000000 } }
                ]
              }
            },
            { "id": "e5", "source": "cond_amount", "target": "split_100m", "label": "Từ 100 triệu trở lên (Mặc định)", "isDefault": true },
            { "id": "e6", "source": "step_ktt_only", "target": "end" },
            { "id": "e7", "source": "split_100m", "target": "step_ktt_parallel" },
            { "id": "e8", "source": "split_100m", "target": "step_bgd_parallel" },
            { "id": "e9", "source": "step_ktt_parallel", "target": "join_100m" },
            { "id": "e10", "source": "step_bgd_parallel", "target": "join_100m" },
            { "id": "e11", "source": "join_100m", "target": "end" }
          ]
        }
        """;

        var v1 = new TemplateVersion(versionId, templateId, 1, formSchema, workflowJson, "Dữ liệu mẫu khởi tạo");
        v1.Publish(publisherId, Clock.Now);

        _context.DocumentTemplates.Add(template);
        _context.TemplateVersions.Add(v1);
        _context.SaveChanges();

        template.SetPublishedVersion(versionId);
        _context.SaveChanges();
    }

    private void CreateLeaveTemplate()
    {
        if (_context.DocumentTemplates.IgnoreQueryFilters().Any(t => t.Code == "NGHIPHEP"))
        {
            return;
        }

        var adminUser = _context.Users.IgnoreQueryFilters()
            .FirstOrDefault(u => u.TenantId == null && u.UserName == "admin");
        var publisherId = adminUser?.Id ?? 1;

        var templateId = SequentialGuidGenerator.Instance.Create();
        var versionId = SequentialGuidGenerator.Instance.Create();

        var template = new DocumentTemplate(
            templateId,
            "NGHIPHEP",
            "Đơn xin nghỉ phép",
            "Đơn xin nghỉ phép năm, nghỉ ốm hoặc việc riêng.");

        var formSchema = """
        {
          "fields": [
            {
              "key": "leaveType",
              "label": "Loại nghỉ phép",
              "type": "dropdown",
              "required": true,
              "defaultValue": "annual",
              "options": [
                { "label": "Nghỉ phép năm", "value": "annual" },
                { "label": "Nghỉ ốm", "value": "sick" },
                { "label": "Nghỉ việc riêng", "value": "personal" }
              ]
            },
            { "key": "fromDate", "label": "Từ ngày", "type": "date", "required": true },
            { "key": "toDate", "label": "Đến ngày", "type": "date", "required": true },
            { "key": "reason", "label": "Lý do xin nghỉ", "type": "text", "required": true, "maxLength": 500 }
          ]
        }
        """;

        var workflowJson = """
        {
          "nodes": [
            { "id": "start", "type": "start", "label": "Bắt đầu" },
            {
              "id": "step_tp",
              "type": "approval",
              "label": "Trưởng phòng phê duyệt",
              "approvalMode": 0,
              "assigneeConfig": { "type": "creatorOuRole", "roleName": "TruongPhong" }
            },
            { "id": "end", "type": "end", "label": "Đã duyệt nghỉ phép" }
          ],
          "edges": [
            { "id": "e1", "source": "start", "target": "step_tp" },
            { "id": "e2", "source": "step_tp", "target": "end" }
          ]
        }
        """;

        var v1 = new TemplateVersion(versionId, templateId, 1, formSchema, workflowJson, "Dữ liệu mẫu khởi tạo");
        v1.Publish(publisherId, Clock.Now);

        _context.DocumentTemplates.Add(template);
        _context.TemplateVersions.Add(v1);
        _context.SaveChanges();

        template.SetPublishedVersion(versionId);
        _context.SaveChanges();
    }
}
