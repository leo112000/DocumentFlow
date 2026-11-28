using System;
using System.Threading.Tasks;
using Abp.Application.Services.Dto;
using Abp.UI;
using DocumentFlow.Authorization.Users;
using DocumentFlow.Delegations;
using DocumentFlow.Delegations.Dto;
using DocumentFlow.Users;
using DocumentFlow.Users.Dto;
using Microsoft.EntityFrameworkCore;
using Shouldly;
using Xunit;

namespace DocumentFlow.Tests.Delegations;

public class DelegationAppService_Tests : DocumentFlowTestBase
{
    private readonly IDelegationAppService _delegationAppService;
    private readonly IUserAppService _userAppService;

    public DelegationAppService_Tests()
    {
        _delegationAppService = Resolve<IDelegationAppService>();
        _userAppService = Resolve<IUserAppService>();
    }

    [Fact]
    public async Task Should_Create_List_And_Deactivate_Delegation()
    {
        var delegateUser = await _userAppService.CreateAsync(new CreateUserDto
        {
            UserName = "delegate.target",
            Name = "Delegate",
            Surname = "Target",
            EmailAddress = "delegate.target@example.com",
            IsActive = true,
            Password = "123qwe"
        });

        var start = DateTime.UtcNow;
        var created = await _delegationAppService.CreateAsync(new CreateDelegationInput
        {
            ToUserId = delegateUser.Id,
            StartDate = start,
            EndDate = start.AddDays(5),
            Reason = "Business trip"
        });

        created.Id.ShouldNotBe(Guid.Empty);
        created.ToUserId.ShouldBe(delegateUser.Id);
        created.ToUserName.ShouldBe("delegate.target");
        created.IsActive.ShouldBeTrue();

        var list = await _delegationAppService.GetListAsync(new GetDelegationsInput
        {
            SkipCount = 0,
            MaxResultCount = 10,
            Sorting = "startDate ASC",
            Keyword = "Business"
        });

        list.TotalCount.ShouldBe(1);
        list.Items[0].Id.ShouldBe(created.Id);

        await _delegationAppService.DeactivateAsync(new EntityDto<Guid>(created.Id));

        await UsingDbContextAsync(async ctx =>
        {
            var entity = await ctx.Delegations.FirstOrDefaultAsync(d => d.Id == created.Id);
            entity.ShouldNotBeNull();
            entity.IsActive.ShouldBeFalse();
        });
    }

    [Fact]
    public async Task Should_Throw_When_Deactivating_With_Empty_Id()
    {
        await Should.ThrowAsync<UserFriendlyException>(async () =>
        {
            await _delegationAppService.DeactivateAsync(new EntityDto<Guid>(Guid.Empty));
        });
    }

    [Fact]
    public async Task Should_Get_Assignable_Users_Excluding_Current_User()
    {
        var otherUser = await _userAppService.CreateAsync(new CreateUserDto
        {
            UserName = "assignable.colleague",
            Name = "Colleague",
            Surname = "Test",
            EmailAddress = "colleague@example.com",
            IsActive = true,
            Password = "123qwe"
        });

        var assignable = await _delegationAppService.GetAssignableUsersAsync();

        assignable.ShouldNotBeNull();
        assignable.Items.ShouldContain(u => u.Id == otherUser.Id);
        assignable.Items.ShouldNotContain(u => u.Id == AbpSession.UserId.Value);
    }
}
