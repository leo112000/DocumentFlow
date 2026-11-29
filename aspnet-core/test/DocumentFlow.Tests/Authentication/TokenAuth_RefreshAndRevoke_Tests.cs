using System;
using System.Collections.Generic;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using Abp.Authorization.Users;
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

public class TokenAuth_RefreshAndRevoke_Tests : DocumentFlowTestBase
{
    private const string RefreshTokenProvider = "DocumentFlow";
    private const string RefreshTokenName = "RefreshToken";

    private readonly IUserAppService _userAppService;
    private readonly UserManager _userManager;
    private readonly IRepository<UserToken, long> _userTokenRepository;
    private readonly IRepository<User, long> _userRepository;
    private readonly IUnitOfWorkManager _unitOfWorkManager;

    public TokenAuth_RefreshAndRevoke_Tests()
    {
        _userAppService = Resolve<IUserAppService>();
        _userManager = Resolve<UserManager>();
        _userTokenRepository = Resolve<IRepository<UserToken, long>>();
        _userRepository = Resolve<IRepository<User, long>>();
        _unitOfWorkManager = Resolve<IUnitOfWorkManager>();
    }

    private static string HashToken(string raw)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(raw));
        return Convert.ToHexString(bytes);
    }

    [Fact]
    public async Task Should_Persist_ExpireDate_And_Invalidate_Old_Token_On_Rotation()
    {
        var created = await _userAppService.CreateAsync(new CreateUserDto
        {
            UserName = "refresh.rotation.user",
            Name = "Refresh",
            Surname = "User",
            EmailAddress = "refresh.rotation@example.com",
            Password = "Password123!",
            IsActive = true
        });

        var oldHash = HashToken("old-refresh-token");
        var expiry = DateTime.UtcNow.AddDays(7);

        await WithUnitOfWorkAsync(async () =>
        {
            var user = await _userManager.FindByIdAsync(created.Id.ToString());
            await _userManager.SetAuthenticationTokenAsync(user, RefreshTokenProvider, RefreshTokenName, oldHash);
            await _unitOfWorkManager.Current.SaveChangesAsync();

            var saved = await _userTokenRepository.FirstOrDefaultAsync(t =>
                t.UserId == user.Id &&
                t.LoginProvider == RefreshTokenProvider &&
                t.Name == RefreshTokenName);
            saved.ShouldNotBeNull();
            saved.ExpireDate = expiry;
            await _userTokenRepository.UpdateAsync(saved);
        });

        await WithUnitOfWorkAsync(async () =>
        {
            var token = await _userTokenRepository.FirstOrDefaultAsync(t =>
                t.LoginProvider == RefreshTokenProvider &&
                t.Name == RefreshTokenName &&
                t.Value == oldHash);
            token.ShouldNotBeNull();
            token.ExpireDate.ShouldNotBeNull();

            // Mô phỏng rotation: xóa token cũ, SaveChanges trước khi cấp token mới qua SetAuthenticationTokenAsync
            await _userTokenRepository.DeleteAsync(token);
            await _unitOfWorkManager.Current.SaveChangesAsync();

            var user = await _userManager.FindByIdAsync(created.Id.ToString());
            var newHash = HashToken("new-refresh-token");
            await _userManager.SetAuthenticationTokenAsync(user, RefreshTokenProvider, RefreshTokenName, newHash);
            await _unitOfWorkManager.Current.SaveChangesAsync();
        });

        await WithUnitOfWorkAsync(async () =>
        {
            var oldTokenAfterRotate = await _userTokenRepository.FirstOrDefaultAsync(t =>
                t.LoginProvider == RefreshTokenProvider &&
                t.Name == RefreshTokenName &&
                t.Value == oldHash);
            oldTokenAfterRotate.ShouldBeNull();

            var newTokenAfterRotate = await _userTokenRepository.FirstOrDefaultAsync(t =>
                t.UserId == created.Id &&
                t.LoginProvider == RefreshTokenProvider &&
                t.Name == RefreshTokenName);
            newTokenAfterRotate.ShouldNotBeNull();
            newTokenAfterRotate.Value.ShouldBe(HashToken("new-refresh-token"));
        });
    }

    [Fact]
    public async Task Should_Revoke_RefreshToken_And_Invalidate_AccessToken_Via_SecurityStamp()
    {
        var created = await _userAppService.CreateAsync(new CreateUserDto
        {
            UserName = "revoke.session.user",
            Name = "Revoke",
            Surname = "User",
            EmailAddress = "revoke.session@example.com",
            Password = "Password123!",
            IsActive = true
        });

        string oldStamp = null;
        var tokenHash = HashToken("active-refresh-token");

        await WithUnitOfWorkAsync(async () =>
        {
            var user = await _userManager.FindByIdAsync(created.Id.ToString());
            oldStamp = user.SecurityStamp;
            await _userManager.SetAuthenticationTokenAsync(user, RefreshTokenProvider, RefreshTokenName, tokenHash);
        });

        // Mô phỏng RevokeSessions: xóa RefreshToken và cập nhật SecurityStamp
        await WithUnitOfWorkAsync(async () =>
        {
            await _userTokenRepository.DeleteAsync(t =>
                t.UserId == created.Id &&
                t.LoginProvider == RefreshTokenProvider &&
                t.Name == RefreshTokenName);

            var user = await _userManager.FindByIdAsync(created.Id.ToString());
            await _userManager.UpdateSecurityStampAsync(user);
        });

        // Kiểm tra RefreshToken đã bị xóa và AccessToken cũ bị JwtTokenUserValidator từ chối
        await WithUnitOfWorkAsync(async () =>
        {
            var remaining = await _userTokenRepository.FirstOrDefaultAsync(t =>
                t.UserId == created.Id &&
                t.LoginProvider == RefreshTokenProvider &&
                t.Name == RefreshTokenName);
            remaining.ShouldBeNull();
        });

        var claims = new List<Claim>
        {
            new Claim(ClaimTypes.NameIdentifier, created.Id.ToString()),
            new Claim("AspNet.Identity.SecurityStamp", oldStamp)
        };
        if (AbpSession.TenantId.HasValue)
        {
            claims.Add(new Claim(AbpClaimTypes.TenantId, AbpSession.TenantId.Value.ToString()));
        }

        var validator = new JwtTokenUserValidator(_userRepository, _unitOfWorkManager);
        var failure = await validator.ValidatePrincipalAsync(new ClaimsPrincipal(new ClaimsIdentity(claims, "JwtBearer")));
        failure.ShouldNotBeNullOrWhiteSpace();
    }
}
