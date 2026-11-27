using System;
using Abp.UI;
using DocumentFlow.Delegations;
using Shouldly;
using Xunit;

namespace DocumentFlow.Tests.Delegations;

public class Delegation_Tests
{
    [Fact]
    public void Should_Throw_When_Self_Delegating()
    {
        var start = DateTime.UtcNow;
        var ex = Should.Throw<UserFriendlyException>(() =>
            new Delegation(Guid.NewGuid(), 1, 10, 10, start, start.AddDays(1)));

        ex.Code.ShouldBe(DelegationErrorCodes.SelfDelegationNotAllowed);
    }

    [Fact]
    public void Should_Throw_When_EndDate_Not_After_StartDate()
    {
        var start = DateTime.UtcNow;
        var ex = Should.Throw<UserFriendlyException>(() =>
            new Delegation(Guid.NewGuid(), 1, 10, 20, start, start));

        ex.Code.ShouldBe(DelegationErrorCodes.InvalidDateRange);
    }

    [Fact]
    public void Should_Evaluate_IsEffectiveAt_And_Deactivate_Correctly()
    {
        var start = new DateTime(2026, 1, 10, 0, 0, 0, DateTimeKind.Utc);
        var end = new DateTime(2026, 1, 20, 0, 0, 0, DateTimeKind.Utc);
        var delegation = new Delegation(Guid.NewGuid(), 1, 10, 20, start, end, "  Annual leave  ");

        delegation.IsActive.ShouldBeTrue();
        delegation.Reason.ShouldBe("Annual leave");
        delegation.IsEffectiveAt(start.AddDays(-1)).ShouldBeFalse();
        delegation.IsEffectiveAt(start.AddDays(3)).ShouldBeTrue();
        delegation.IsEffectiveAt(end.AddDays(1)).ShouldBeFalse();

        delegation.Deactivate();
        delegation.IsActive.ShouldBeFalse();
        delegation.IsEffectiveAt(start.AddDays(3)).ShouldBeFalse();

        var ex = Should.Throw<UserFriendlyException>(() => delegation.Deactivate());
        ex.Code.ShouldBe(DelegationErrorCodes.AlreadyInactive);
    }
}
