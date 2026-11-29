using System.Collections.Generic;
using System.Security.Claims;
using System.Threading.Tasks;
using Abp.Domain.Repositories;
using Abp.Domain.Uow;
using Abp.Runtime.Security;
using DocumentFlow.Authentication.JwtBearer;
using DocumentFlow.Authorization.Users;
using DocumentFlow.Users;
using DocumentFlow.Users.Dto;
using Shouldly;
using Xunit;

namespace DocumentFlow.Tests.Authentication;

public class JwtTokenUserValidator_Tests : DocumentFlowTestBase
{
    private readonly IUserAppService _userAppService;
    private readonly JwtTokenUserValidator _validator;

    public JwtTokenUserValidator_Tests()
    {
        _userAppService = Resolve<IUserAppService>();
        _validator = new JwtTokenUserValidator(
            Resolve<IRepository<User, long>>(),
            Resolve<IUnitOfWorkManager>());
    }

    private static ClaimsPrincipal BuildPrincipal(long userId, int? tenantId, string securityStamp)
    {
        var claims = new List<Claim>
        {
            new Claim(ClaimTypes.NameIdentifier, userId.ToString())
        };

        if (tenantId.HasValue)
        {
            claims.Add(new Claim(AbpClaimTypes.TenantId, tenantId.Value.ToString()));
        }

        if (securityStamp != null)
        {
            claims.Add(new Claim("AspNet.Identity.SecurityStamp", securityStamp));
        }

        return new ClaimsPrincipal(new ClaimsIdentity(claims, "JwtBearer"));
    }

    [Fact]
    public async Task Should_Pass_When_User_Exists_Active_And_Stamp_Matches()
    {
        var created = await _userAppService.CreateAsync(new CreateUserDto
        {
            UserName = "jwt.valid.user",
            Name = "Valid",
            Surname = "User",
            EmailAddress = "jwt.valid@example.com",
            Password = "Password123!",
            IsActive = true
        });

        var stamp = await UsingDbContextAsync(async ctx =>
        {
            var u = await ctx.Users.FindAsync(created.Id);
            return u.SecurityStamp;
        });

        var principal = BuildPrincipal(created.Id, AbpSession.TenantId, stamp);

        var failure = await _validator.ValidatePrincipalAsync(principal);

        failure.ShouldBeNull();
    }

    [Fact]
    public async Task Should_Fail_When_User_Does_Not_Exist()
    {
        var principal = BuildPrincipal(999999L, AbpSession.TenantId, "any-stamp");

        var failure = await _validator.ValidatePrincipalAsync(principal);

        failure.ShouldNotBeNullOrWhiteSpace();
    }

    [Fact]
    public async Task Should_Fail_When_User_Is_Inactive()
    {
        var created = await _userAppService.CreateAsync(new CreateUserDto
        {
            UserName = "jwt.inactive.user",
            Name = "Inactive",
            Surname = "User",
            EmailAddress = "jwt.inactive@example.com",
            Password = "Password123!",
            IsActive = false
        });

        var stamp = await UsingDbContextAsync(async ctx =>
        {
            var u = await ctx.Users.FindAsync(created.Id);
            return u.SecurityStamp;
        });

        var principal = BuildPrincipal(created.Id, AbpSession.TenantId, stamp);

        var failure = await _validator.ValidatePrincipalAsync(principal);

        failure.ShouldNotBeNullOrWhiteSpace();
    }

    [Fact]
    public async Task Should_Fail_When_SecurityStamp_Mismatches()
    {
        var created = await _userAppService.CreateAsync(new CreateUserDto
        {
            UserName = "jwt.stamp.user",
            Name = "Stamp",
            Surname = "User",
            EmailAddress = "jwt.stamp@example.com",
            Password = "Password123!",
            IsActive = true
        });

        var principal = BuildPrincipal(created.Id, AbpSession.TenantId, "outdated-security-stamp");

        var failure = await _validator.ValidatePrincipalAsync(principal);

        failure.ShouldNotBeNullOrWhiteSpace();
    }
}
