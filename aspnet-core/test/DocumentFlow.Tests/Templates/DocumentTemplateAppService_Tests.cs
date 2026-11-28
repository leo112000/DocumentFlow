using System.Threading.Tasks;
using Abp.UI;
using DocumentFlow.Templates;
using DocumentFlow.Templates.Dto;
using Shouldly;
using Xunit;

namespace DocumentFlow.Tests.Templates;

public class DocumentTemplateAppService_Tests : DocumentFlowTestBase
{
    private readonly IDocumentTemplateAppService _templateAppService;

    public DocumentTemplateAppService_Tests()
    {
        _templateAppService = Resolve<IDocumentTemplateAppService>();
    }

    [Fact]
    public async Task Should_Create_SaveDraft_Publish_And_Clone_New_Draft()
    {
        // 1. Tạo mới template -> tự động có v1 Draft
        var created = await _templateAppService.CreateAsync(new CreateDocumentTemplateInput
        {
            Code = "muasam",
            Name = "Đề nghị mua sắm",
            Description = "Biểu mẫu mua sắm thiết bị"
        });

        created.Code.ShouldBe("MUASAM");
        created.DraftVersionId.ShouldNotBeNull();
        created.DraftVersionNo.ShouldBe(1);

        // 2. Lưu bản nháp với 6 loại trường
        var schemaJson = """
        {
          "fields": [
            { "key": "title", "label": "Tiêu đề", "type": "text", "required": true },
            { "key": "amount", "label": "Số tiền", "type": "number", "required": true, "min": 0 },
            { "key": "neededDate", "label": "Ngày cần", "type": "date" },
            { "key": "urgency", "label": "Mức độ", "type": "dropdown", "options": [{"label":"Thường","value":"normal"},{"label":"Gấp","value":"urgent"}] },
            { "key": "attachment", "label": "Tệp đính kèm", "type": "file" },
            { "key": "items", "label": "Chi tiết", "type": "table", "columns": [{"key":"name","label":"Tên","type":"text"}] }
          ]
        }
        """;

        var saved = await _templateAppService.SaveDraftAsync(new SaveTemplateDraftInput
        {
            VersionId = created.DraftVersionId.Value,
            FormSchema = schemaJson,
            ChangeNote = "Thêm đầy đủ 6 loại trường"
        });

        saved.Status.ShouldBe(TemplateVersionStatus.Draft);

        // 3. Publish v1
        var published = await _templateAppService.PublishVersionAsync(new PublishTemplateVersionInput
        {
            VersionId = saved.Id,
            ChangeNote = "Phát hành v1"
        });

        published.Status.ShouldBe(TemplateVersionStatus.Published);
        published.PublishedTime.ShouldNotBeNull();

        // 4. Không được sửa bản đã Publish
        await Should.ThrowAsync<UserFriendlyException>(() =>
            _templateAppService.SaveDraftAsync(new SaveTemplateDraftInput
            {
                VersionId = published.Id,
                FormSchema = "{\"fields\":[]}"
            }));

        // 5. Clone thành bản Draft v2
        var v2 = await _templateAppService.CreateNewDraftAsync(created.Id);
        v2.VersionNo.ShouldBe(2);
        v2.Status.ShouldBe(TemplateVersionStatus.Draft);

        // 6. Không cho tạo thêm Draft nếu đã có Draft
        await Should.ThrowAsync<UserFriendlyException>(() =>
            _templateAppService.CreateNewDraftAsync(created.Id));

        // 7. Publish v2 -> v1 tự chuyển thành Archived
        var publishedV2 = await _templateAppService.PublishVersionAsync(new PublishTemplateVersionInput
        {
            VersionId = v2.Id
        });

        publishedV2.Status.ShouldBe(TemplateVersionStatus.Published);

        var detail = await _templateAppService.GetAsync(created.Id);
        detail.CurrentVersionNo.ShouldBe(2);
        detail.Versions.Count.ShouldBe(2);
        detail.Versions.Find(v => v.VersionNo == 1)?.Status.ShouldBe(TemplateVersionStatus.Archived);

        // 8. Clone từ phiên bản v1 cụ thể (rollback / fork)
        var v1 = detail.Versions.Find(v => v.VersionNo == 1);
        v1.ShouldNotBeNull();
        var v3 = await _templateAppService.CreateNewDraftAsync(new CreateNewDraftInput
        {
            TemplateId = created.Id,
            SourceVersionId = v1.Id
        });

        v3.VersionNo.ShouldBe(3);
        v3.Status.ShouldBe(TemplateVersionStatus.Draft);
        v3.ChangeNote.ShouldContain("v1");
    }

    [Fact]
    public async Task Should_Reject_Duplicate_Template_Code()
    {
        await _templateAppService.CreateAsync(new CreateDocumentTemplateInput
        {
            Code = "NGHIPHEP",
            Name = "Đơn xin nghỉ phép"
        });

        await Should.ThrowAsync<UserFriendlyException>(() =>
            _templateAppService.CreateAsync(new CreateDocumentTemplateInput
            {
                Code = "nghiphep",
                Name = "Đơn xin nghỉ phép 2"
            }));
    }

    [Fact]
    public async Task Should_Delete_Template_When_No_Documents_Exist()
    {
        var created = await _templateAppService.CreateAsync(new CreateDocumentTemplateInput
        {
            Code = "TO_DELETE",
            Name = "Mẫu cần xóa"
        });

        await _templateAppService.DeleteAsync(created.Id);

        await Should.ThrowAsync<UserFriendlyException>(() =>
            _templateAppService.GetAsync(created.Id));
    }
}
