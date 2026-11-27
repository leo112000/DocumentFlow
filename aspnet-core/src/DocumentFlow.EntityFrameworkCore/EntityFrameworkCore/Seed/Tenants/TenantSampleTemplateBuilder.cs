using System;
using System.Linq;
using Abp.Authorization.Users;
using DocumentFlow.Templates;
using Microsoft.EntityFrameworkCore;

namespace DocumentFlow.EntityFrameworkCore.Seed.Tenants;

/// <summary>
/// Tạo dữ liệu mẫu cho Loại hồ sơ (DocumentTemplates) và Phiên bản đã phát hành (TemplateVersions)
/// kèm FormSchema và WorkflowDefinition cho tenant mặc định.
/// Thiết kế idempotent theo Code của DocumentTemplate.
/// </summary>
public class TenantSampleTemplateBuilder
{
    private readonly DocumentFlowDbContext _context;
    private readonly int _tenantId;

    public TenantSampleTemplateBuilder(DocumentFlowDbContext context, int tenantId)
    {
        _context = context;
        _tenantId = tenantId;
    }

    public void Create()
    {
        var adminUser = _context.Users
            .IgnoreQueryFilters()
            .FirstOrDefault(u => u.TenantId == _tenantId && u.UserName == AbpUserBase.AdminUserName);

        var publisherUserId = adminUser?.Id ?? 1L;
        var now = DateTime.UtcNow;

        EnsurePublishedTemplate(
            code: "LEAVE_REQ",
            name: "Đơn xin nghỉ phép",
            description: "Quy trình xin nghỉ phép năm, nghỉ ốm hoặc việc riêng (Trưởng phòng duyệt).",
            publisherUserId: publisherUserId,
            publishedTime: now,
            formSchema: @"{
  ""fields"": [
    {
      ""key"": ""leaveType"",
      ""label"": ""Loại nghỉ phép"",
      ""type"": ""dropdown"",
      ""required"": true,
      ""options"": [
        { ""label"": ""Nghỉ phép năm"", ""value"": ""annual"" },
        { ""label"": ""Nghỉ ốm"", ""value"": ""sick"" },
        { ""label"": ""Nghỉ việc riêng"", ""value"": ""personal"" },
        { ""label"": ""Nghỉ không lương"", ""value"": ""unpaid"" }
      ]
    },
    {
      ""key"": ""startDate"",
      ""label"": ""Từ ngày"",
      ""type"": ""date"",
      ""required"": true
    },
    {
      ""key"": ""endDate"",
      ""label"": ""Đến ngày"",
      ""type"": ""date"",
      ""required"": true
    },
    {
      ""key"": ""totalDays"",
      ""label"": ""Số ngày nghỉ"",
      ""type"": ""number"",
      ""required"": true,
      ""min"": 0.5,
      ""max"": 60
    },
    {
      ""key"": ""reason"",
      ""label"": ""Lý do nghỉ phép"",
      ""type"": ""text"",
      ""required"": true,
      ""maxLength"": 500
    },
    {
      ""key"": ""handoverNote"",
      ""label"": ""Bàn giao công việc"",
      ""type"": ""text"",
      ""required"": false,
      ""maxLength"": 500
    }
  ]
}",
            workflowDefinition: @"{
  ""nodes"": [
    { ""id"": ""start"", ""type"": ""start"", ""label"": ""Bắt đầu"", ""position"": { ""x"": 80, ""y"": 180 } },
    {
      ""id"": ""step_manager"",
      ""type"": ""approval"",
      ""label"": ""Trưởng phòng duyệt"",
      ""approvalMode"": 0,
      ""assigneeConfig"": { ""type"": ""creatorOuRole"", ""roleName"": ""DepartmentManager"" },
      ""position"": { ""x"": 320, ""y"": 180 }
    },
    { ""id"": ""end"", ""type"": ""end"", ""label"": ""Hoàn tất"", ""position"": { ""x"": 580, ""y"": 180 } }
  ],
  ""edges"": [
    { ""id"": ""e1"", ""source"": ""start"", ""target"": ""step_manager"" },
    { ""id"": ""e2"", ""source"": ""step_manager"", ""target"": ""end"" }
  ]
}");

        EnsurePublishedTemplate(
            code: "PURCHASE_REQ",
            name: "Đề xuất mua sắm",
            description: "Quy trình đề xuất mua sắm vật tư/thiết bị có rẽ nhánh theo tổng giá trị (ngưỡng 10 triệu).",
            publisherUserId: publisherUserId,
            publishedTime: now,
            formSchema: @"{
  ""fields"": [
    {
      ""key"": ""purpose"",
      ""label"": ""Mục đích mua sắm"",
      ""type"": ""text"",
      ""required"": true,
      ""maxLength"": 500
    },
    {
      ""key"": ""neededDate"",
      ""label"": ""Ngày cần hàng"",
      ""type"": ""date"",
      ""required"": true
    },
    {
      ""key"": ""items"",
      ""label"": ""Danh sách hạng mục"",
      ""type"": ""table"",
      ""required"": true,
      ""columns"": [
        { ""key"": ""itemName"", ""label"": ""Tên hàng hóa / dịch vụ"", ""type"": ""text"", ""required"": true },
        { ""key"": ""quantity"", ""label"": ""Số lượng"", ""type"": ""number"", ""required"": true },
        { ""key"": ""unitPrice"", ""label"": ""Đơn giá (VNĐ)"", ""type"": ""number"", ""required"": true },
        { ""key"": ""note"", ""label"": ""Ghi chú"", ""type"": ""text"", ""required"": false }
      ]
    },
    {
      ""key"": ""totalAmount"",
      ""label"": ""Tổng tiền dự kiến (VNĐ)"",
      ""type"": ""number"",
      ""required"": true,
      ""min"": 0
    },
    {
      ""key"": ""quotationFile"",
      ""label"": ""Báo giá đính kèm"",
      ""type"": ""file"",
      ""required"": false,
      ""allowedExtensions"": "".pdf,.xlsx,.docx"",
      ""maxSizeMb"": 10
    }
  ]
}",
            workflowDefinition: @"{
  ""nodes"": [
    { ""id"": ""start"", ""type"": ""start"", ""label"": ""Bắt đầu"", ""position"": { ""x"": 60, ""y"": 200 } },
    {
      ""id"": ""step_manager"",
      ""type"": ""approval"",
      ""label"": ""Trưởng phòng duyệt"",
      ""approvalMode"": 0,
      ""assigneeConfig"": { ""type"": ""creatorOuRole"", ""roleName"": ""DepartmentManager"" },
      ""position"": { ""x"": 260, ""y"": 200 }
    },
    {
      ""id"": ""cond_amount"",
      ""type"": ""condition"",
      ""label"": ""Kiểm tra tổng tiền"",
      ""position"": { ""x"": 480, ""y"": 200 }
    },
    {
      ""id"": ""step_accountant_low"",
      ""type"": ""approval"",
      ""label"": ""Kế toán duyệt (<= 10tr)"",
      ""approvalMode"": 0,
      ""assigneeConfig"": { ""type"": ""role"", ""roleName"": ""Accountant"" },
      ""position"": { ""x"": 720, ""y"": 100 }
    },
    {
      ""id"": ""step_accountant_high"",
      ""type"": ""approval"",
      ""label"": ""Kế toán thẩm định (> 10tr)"",
      ""approvalMode"": 0,
      ""assigneeConfig"": { ""type"": ""role"", ""roleName"": ""Accountant"" },
      ""position"": { ""x"": 720, ""y"": 300 }
    },
    {
      ""id"": ""step_director"",
      ""type"": ""approval"",
      ""label"": ""Giám đốc phê duyệt"",
      ""approvalMode"": 0,
      ""assigneeConfig"": { ""type"": ""role"", ""roleName"": ""Director"" },
      ""position"": { ""x"": 960, ""y"": 300 }
    },
    { ""id"": ""end"", ""type"": ""end"", ""label"": ""Hoàn tất"", ""position"": { ""x"": 1180, ""y"": 200 } }
  ],
  ""edges"": [
    { ""id"": ""e1"", ""source"": ""start"", ""target"": ""step_manager"" },
    { ""id"": ""e2"", ""source"": ""step_manager"", ""target"": ""cond_amount"" },
    {
      ""id"": ""e3_low"",
      ""source"": ""cond_amount"",
      ""target"": ""step_accountant_low"",
      ""label"": ""<= 10.000.000"",
      ""isDefault"": true
    },
    {
      ""id"": ""e3_high"",
      ""source"": ""cond_amount"",
      ""target"": ""step_accountant_high"",
      ""label"": ""> 10.000.000"",
      ""isDefault"": false,
      ""condition"": {
        ""op"": "">"",
        ""left"": { ""field"": ""totalAmount"" },
        ""right"": { ""const"": 10000000 }
      }
    },
    { ""id"": ""e4_low"", ""source"": ""step_accountant_low"", ""target"": ""end"" },
    { ""id"": ""e4_high"", ""source"": ""step_accountant_high"", ""target"": ""step_director"" },
    { ""id"": ""e5_high"", ""source"": ""step_director"", ""target"": ""end"" }
  ]
}");

        EnsurePublishedTemplate(
            code: "PAYMENT_REQ",
            name: "Đề nghị thanh toán",
            description: "Quy trình đề nghị thanh toán qua 3 cấp: Trưởng phòng → Kế toán → Giám đốc.",
            publisherUserId: publisherUserId,
            publishedTime: now,
            formSchema: @"{
  ""fields"": [
    {
      ""key"": ""beneficiary"",
      ""label"": ""Đơn vị / Người thụ hưởng"",
      ""type"": ""text"",
      ""required"": true,
      ""maxLength"": 255
    },
    {
      ""key"": ""bankAccount"",
      ""label"": ""Số tài khoản ngân hàng"",
      ""type"": ""text"",
      ""required"": true,
      ""maxLength"": 100
    },
    {
      ""key"": ""amount"",
      ""label"": ""Số tiền thanh toán (VNĐ)"",
      ""type"": ""number"",
      ""required"": true,
      ""min"": 1000
    },
    {
      ""key"": ""paymentMethod"",
      ""label"": ""Hình thức thanh toán"",
      ""type"": ""dropdown"",
      ""required"": true,
      ""options"": [
        { ""label"": ""Chuyển khoản"", ""value"": ""bank_transfer"" },
        { ""label"": ""Tiền mặt"", ""value"": ""cash"" }
      ]
    },
    {
      ""key"": ""invoiceNo"",
      ""label"": ""Số hóa đơn"",
      ""type"": ""text"",
      ""required"": false,
      ""maxLength"": 50
    },
    {
      ""key"": ""description"",
      ""label"": ""Nội dung thanh toán"",
      ""type"": ""text"",
      ""required"": true,
      ""maxLength"": 500
    },
    {
      ""key"": ""attachments"",
      ""label"": ""Hóa đơn / Chứng từ"",
      ""type"": ""file"",
      ""required"": false,
      ""allowedExtensions"": "".pdf,.jpg,.png"",
      ""maxSizeMb"": 10
    }
  ]
}",
            workflowDefinition: @"{
  ""nodes"": [
    { ""id"": ""start"", ""type"": ""start"", ""label"": ""Bắt đầu"", ""position"": { ""x"": 60, ""y"": 180 } },
    {
      ""id"": ""step_manager"",
      ""type"": ""approval"",
      ""label"": ""Trưởng phòng xác nhận"",
      ""approvalMode"": 0,
      ""assigneeConfig"": { ""type"": ""creatorOuRole"", ""roleName"": ""DepartmentManager"" },
      ""position"": { ""x"": 280, ""y"": 180 }
    },
    {
      ""id"": ""step_accountant"",
      ""type"": ""approval"",
      ""label"": ""Kế toán duyệt chi"",
      ""approvalMode"": 0,
      ""assigneeConfig"": { ""type"": ""role"", ""roleName"": ""Accountant"" },
      ""position"": { ""x"": 520, ""y"": 180 }
    },
    {
      ""id"": ""step_director"",
      ""type"": ""approval"",
      ""label"": ""Giám đốc duyệt cuối"",
      ""approvalMode"": 0,
      ""assigneeConfig"": { ""type"": ""role"", ""roleName"": ""Director"" },
      ""position"": { ""x"": 760, ""y"": 180 }
    },
    { ""id"": ""end"", ""type"": ""end"", ""label"": ""Hoàn tất"", ""position"": { ""x"": 1000, ""y"": 180 } }
  ],
  ""edges"": [
    { ""id"": ""e1"", ""source"": ""start"", ""target"": ""step_manager"" },
    { ""id"": ""e2"", ""source"": ""step_manager"", ""target"": ""step_accountant"" },
    { ""id"": ""e3"", ""source"": ""step_accountant"", ""target"": ""step_director"" },
    { ""id"": ""e4"", ""source"": ""step_director"", ""target"": ""end"" }
  ]
}");
    }

    private void EnsurePublishedTemplate(
        string code,
        string name,
        string description,
        long publisherUserId,
        DateTime publishedTime,
        string formSchema,
        string workflowDefinition)
    {
        var existing = _context.DocumentTemplates
            .IgnoreQueryFilters()
            .FirstOrDefault(t => t.TenantId == _tenantId && t.Code == code && !t.IsDeleted);

        if (existing != null)
        {
            return;
        }

        var templateId = Guid.NewGuid();
        var versionId = Guid.NewGuid();

        var template = new DocumentTemplate(templateId, code, name, description, _tenantId);
        _context.DocumentTemplates.Add(template);
        _context.SaveChanges();

        var version = new TemplateVersion(
            versionId,
            templateId,
            versionNo: 1,
            formSchema: formSchema,
            workflowDefinition: workflowDefinition,
            changeNote: "Khởi tạo dữ liệu mẫu ban đầu",
            tenantId: _tenantId);

        version.Publish(publisherUserId, publishedTime);
        _context.TemplateVersions.Add(version);
        _context.SaveChanges();

        template.SetPublishedVersion(versionId);
        _context.SaveChanges();
    }
}
