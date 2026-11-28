using System;
using System.Collections.Generic;
using System.IO;
using System.Threading.Tasks;
using Abp;
using Abp.AspNetCore.Mvc.Authorization;
using Abp.Domain.Repositories;
using Abp.Timing;
using Abp.UI;
using DocumentFlow.Documents;
using DocumentFlow.Documents.Dto;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace DocumentFlow.Controllers
{
    [Route("api/[controller]/[action]")]
    [AbpMvcAuthorize]
    public class AttachmentController : DocumentFlowControllerBase
{
    private const long MaxFileSizeBytes = 20 * 1024 * 1024; // 20 MB

    // P1 Security: Whitelist các định dạng tệp tin cho phép tải lên
    private static readonly HashSet<string> AllowedExtensions = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
    {
        // Văn bản & bảng tính
        ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".txt", ".csv", ".rtf",
        // Hình ảnh
        ".png", ".jpg", ".jpeg", ".gif", ".bmp", ".webp",
        // Tệp nén
        ".zip", ".rar", ".7z", ".tar", ".gz"
    };

    private readonly IRepository<DocumentAttachment, Guid> _attachmentRepository;
    private readonly IWebHostEnvironment _env;

    public AttachmentController(
        IRepository<DocumentAttachment, Guid> attachmentRepository,
        IWebHostEnvironment env)
    {
        _attachmentRepository = attachmentRepository;
        _env = env;
    }

    [HttpPost]
    [RequestSizeLimit(MaxFileSizeBytes)]
    public async Task<DocumentAttachmentDto> Upload(
        IFormFile file,
        [FromForm] string fieldKey = null,
        [FromForm] int? rowIndex = null,
        [FromForm] string columnKey = null)
    {
        if (file == null || file.Length == 0)
        {
            throw new UserFriendlyException("Vui lòng chọn tệp tin hợp lệ.");
        }

        if (file.Length > MaxFileSizeBytes)
        {
            throw new UserFriendlyException("Kích thước tệp tin không được vượt quá 20 MB.");
        }

        var originalName = Path.GetFileName(file.FileName);
        var ext = Path.GetExtension(originalName);

        if (string.IsNullOrWhiteSpace(ext) || !AllowedExtensions.Contains(ext))
        {
            throw new UserFriendlyException($"Định dạng tệp '{(string.IsNullOrEmpty(ext) ? "không có phần mở rộng" : ext)}' không được hỗ trợ. Chỉ chấp nhận các tệp tài liệu, bảng tính, hình ảnh và nén thông dụng.");
        }

        var attachmentId = SequentialGuidGenerator.Instance.Create();
        var now = Clock.Now;
        var relativeFolder = Path.Combine(now.ToString("yyyy"), now.ToString("MM"));
        var storedFileName = $"{attachmentId}{ext}";
        var relativePath = Path.Combine(relativeFolder, storedFileName).Replace('\\', '/');

        var physicalFolder = Path.Combine(_env.ContentRootPath, "App_Data", "Attachments", relativeFolder);
        Directory.CreateDirectory(physicalFolder);

        var physicalPath = Path.Combine(physicalFolder, storedFileName);
        using (var stream = new FileStream(physicalPath, FileMode.Create))
        {
            await file.CopyToAsync(stream);
        }

        var entity = new DocumentAttachment(
            attachmentId,
            originalName,
            file.ContentType ?? "application/octet-stream",
            file.Length,
            relativePath,
            documentId: null,
            fieldKey: fieldKey,
            rowIndex: rowIndex,
            columnKey: columnKey,
            tenantId: AbpSession.TenantId);

        await _attachmentRepository.InsertAsync(entity);
        await CurrentUnitOfWork.SaveChangesAsync();

        return new DocumentAttachmentDto
        {
            Id = entity.Id,
            FileName = entity.FileName,
            ContentType = entity.ContentType,
            SizeBytes = entity.SizeBytes,
            CreationTime = entity.CreationTime
        };
    }

    [HttpGet]
    public async Task<IActionResult> Download(Guid id)
    {
        var entity = await _attachmentRepository.FirstOrDefaultAsync(id);
        if (entity == null)
        {
            return NotFound("Không tìm thấy tệp đính kèm.");
        }

        var physicalPath = Path.Combine(
            _env.ContentRootPath,
            "App_Data",
            "Attachments",
            entity.StoragePath.Replace('/', Path.DirectorySeparatorChar));

        if (!System.IO.File.Exists(physicalPath))
        {
            return NotFound("Tệp tin vật lý không tồn tại trên máy chủ.");
        }

        var stream = new FileStream(physicalPath, FileMode.Open, FileAccess.Read, FileShare.Read);
        return File(stream, entity.ContentType, entity.FileName);
    }

    [HttpDelete]
    public async Task Delete(Guid id)
    {
        var entity = await _attachmentRepository.FirstOrDefaultAsync(id);
        if (entity == null)
        {
            return;
        }

        if (entity.DocumentId.HasValue)
        {
            throw new UserFriendlyException("Không thể xóa tệp đã gắn vào hồ sơ chính thức.");
        }

        await _attachmentRepository.DeleteAsync(entity);

        var physicalPath = Path.Combine(
            _env.ContentRootPath,
            "App_Data",
            "Attachments",
            entity.StoragePath.Replace('/', Path.DirectorySeparatorChar));

        if (System.IO.File.Exists(physicalPath))
        {
            System.IO.File.Delete(physicalPath);
        }
    }
}
}
