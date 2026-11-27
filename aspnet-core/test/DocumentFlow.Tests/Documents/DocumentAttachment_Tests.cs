using System;
using Abp.UI;
using DocumentFlow.Documents;
using Shouldly;
using Xunit;

namespace DocumentFlow.Tests.Documents;

public class DocumentAttachment_Tests
{
    [Fact]
    public void Should_Throw_When_FileName_Empty_Or_Size_NonPositive()
    {
        Should.Throw<UserFriendlyException>(() =>
            new DocumentAttachment(Guid.NewGuid(), "", "application/pdf", 100, "2026/11/test.pdf"));

        Should.Throw<UserFriendlyException>(() =>
            new DocumentAttachment(Guid.NewGuid(), "test.pdf", "application/pdf", 0, "2026/11/test.pdf"));
    }

    [Fact]
    public void Should_Link_To_Document()
    {
        var attachment = new DocumentAttachment(
            Guid.NewGuid(),
            "bao-gia.pdf",
            "application/pdf",
            1024,
            "2026/11/abc.pdf");

        attachment.DocumentId.ShouldBeNull();

        var docId = Guid.NewGuid();
        attachment.LinkToDocument(docId, "quotes");

        attachment.DocumentId.ShouldBe(docId);
        attachment.FieldKey.ShouldBe("quotes");
    }
}
