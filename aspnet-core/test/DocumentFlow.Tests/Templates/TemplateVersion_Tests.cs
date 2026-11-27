using System;
using Abp.UI;
using DocumentFlow.Templates;
using Shouldly;
using Xunit;

namespace DocumentFlow.Tests.Templates;

public class TemplateVersion_Tests
{
    [Fact]
    public void Should_Throw_When_Code_Or_Name_Empty()
    {
        Should.Throw<UserFriendlyException>(() =>
            new DocumentTemplate(Guid.NewGuid(), "", "Đề xuất"));

        Should.Throw<UserFriendlyException>(() =>
            new DocumentTemplate(Guid.NewGuid(), "MUASAM", "   "));
    }

    [Fact]
    public void Should_Normalize_Code_To_Upper()
    {
        var template = new DocumentTemplate(Guid.NewGuid(), "  muasam ", "Đề nghị mua sắm");
        template.Code.ShouldBe("MUASAM");
        template.IsActive.ShouldBeTrue();
    }

    [Fact]
    public void Published_Version_Must_Be_Immutable()
    {
        var version = new TemplateVersion(Guid.NewGuid(), Guid.NewGuid(), 1);
        version.Publish(1, DateTime.UtcNow);

        version.Status.ShouldBe(TemplateVersionStatus.Published);

        Should.Throw<UserFriendlyException>(() =>
            version.UpdateSchema("{\"fields\":[]}", "{}"));
    }

    [Fact]
    public void FormSchemaValidator_Should_Reject_Duplicate_Keys_And_Missing_Condition_Target()
    {
        var duplicateJson = "{\"fields\":[{\"key\":\"a\",\"type\":\"text\"},{\"key\":\"a\",\"type\":\"number\"}]}";
        Should.Throw<UserFriendlyException>(() => FormSchemaValidator.Validate(duplicateJson));

        var badCondJson = "{\"fields\":[{\"key\":\"reason\",\"type\":\"text\",\"visibleCondition\":{\"field\":\"non_exist\",\"operator\":\"==\",\"value\":\"1\"}}]}";
        Should.Throw<UserFriendlyException>(() => FormSchemaValidator.Validate(badCondJson));

        var validJson = "{\"fields\":[{\"key\":\"urgency\",\"type\":\"dropdown\"},{\"key\":\"reason\",\"type\":\"text\",\"visibleCondition\":{\"field\":\"urgency\",\"operator\":\"==\",\"value\":\"urgent\"}}]}";
        Should.NotThrow(() => FormSchemaValidator.Validate(validJson));
    }
}
