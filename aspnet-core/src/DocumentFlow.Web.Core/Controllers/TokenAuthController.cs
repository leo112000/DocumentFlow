using Abp.Authorization;
using Abp.Authorization.Users;
using Abp.Domain.Repositories;
using Abp.MultiTenancy;
using Abp.Runtime.Security;
using Abp.UI;
using DocumentFlow.Authentication.JwtBearer;
using DocumentFlow.Authorization;
using DocumentFlow.Authorization.Users;
using DocumentFlow.Models.TokenAuth;
using DocumentFlow.MultiTenancy;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;

namespace DocumentFlow.Controllers
{
    [Route("api/[controller]/[action]")]
    [EnableRateLimiting("auth-policy")]
    public class TokenAuthController : DocumentFlowControllerBase
    {
        private const string RefreshTokenProvider = "DocumentFlow";
        private const string RefreshTokenName = "RefreshToken";
        private const string RefreshTokenCookieName = "df_refresh_token";

        private readonly LogInManager _logInManager;
        private readonly ITenantCache _tenantCache;
        private readonly AbpLoginResultTypeHelper _abpLoginResultTypeHelper;
        private readonly TokenAuthConfiguration _configuration;
        private readonly IRepository<UserToken, long> _userTokenRepository;
        private readonly UserManager _userManager;
        private readonly UserClaimsPrincipalFactory _claimsPrincipalFactory;

        public TokenAuthController(
            LogInManager logInManager,
            ITenantCache tenantCache,
            AbpLoginResultTypeHelper abpLoginResultTypeHelper,
            TokenAuthConfiguration configuration,
            IRepository<UserToken, long> userTokenRepository,
            UserManager userManager,
            UserClaimsPrincipalFactory claimsPrincipalFactory)
        {
            _logInManager = logInManager;
            _tenantCache = tenantCache;
            _abpLoginResultTypeHelper = abpLoginResultTypeHelper;
            _configuration = configuration;
            _userTokenRepository = userTokenRepository;
            _userManager = userManager;
            _claimsPrincipalFactory = claimsPrincipalFactory;
        }

        [HttpPost]
        public async Task<AuthenticateResultModel> Authenticate([FromBody] AuthenticateModel model)
        {
            var loginResult = await GetLoginResultAsync(
                model.UserNameOrEmailAddress,
                model.Password,
                GetTenancyNameOrNull()
            );

            var accessToken = CreateAccessToken(CreateJwtClaims(loginResult.Identity));

            // P2 Security: Tạo và lưu trữ mã băm RefreshToken kèm Rotation (RTR)
            var (rawRefreshToken, refreshExpiry) = await CreateAndSaveRefreshTokenAsync(
                loginResult.User,
                model.RememberClient);

            return new AuthenticateResultModel
            {
                AccessToken = accessToken,
                EncryptedAccessToken = GetEncryptedAccessToken(accessToken),
                ExpireInSeconds = (int)_configuration.Expiration.TotalSeconds,
                UserId = loginResult.User.Id,
                RefreshToken = rawRefreshToken,
                RefreshTokenExpireDate = refreshExpiry
            };
        }

        [HttpPost]
        public async Task<AuthenticateResultModel> RefreshToken([FromBody] RefreshTokenModel model)
        {
            var rawToken = model?.RefreshToken;
            if (string.IsNullOrWhiteSpace(rawToken))
            {
                Request.Cookies.TryGetValue(RefreshTokenCookieName, out rawToken);
            }

            if (string.IsNullOrWhiteSpace(rawToken))
            {
                throw new UserFriendlyException("Refresh token không hợp lệ hoặc không tìm thấy.");
            }

            var tokenHash = ComputeSha256Hash(rawToken);

            var existingToken = await _userTokenRepository.FirstOrDefaultAsync(t =>
                t.LoginProvider == RefreshTokenProvider &&
                t.Name == RefreshTokenName &&
                t.Value == tokenHash);

            if (existingToken == null)
            {
                // Cảnh báo bảo mật: Nếu token không tìm thấy, có thể token cũ đã bị sử dụng lại (Token Reuse Attack)
                throw new UserFriendlyException("Phiên làm việc không hợp lệ hoặc đã bị thu hồi. Vui lòng đăng nhập lại.");
            }

            if (existingToken.ExpireDate.HasValue && existingToken.ExpireDate.Value < DateTime.UtcNow)
            {
                await _userTokenRepository.DeleteAsync(existingToken);
                throw new UserFriendlyException("Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.");
            }

            var user = await _userManager.FindByIdAsync(existingToken.UserId.ToString());
            if (user == null || !user.IsActive)
            {
                throw new UserFriendlyException("Tài khoản người dùng không tồn tại hoặc đã bị vô hiệu hóa.");
            }

            // Refresh Token Rotation (RTR): Hủy bỏ ngay token hiện tại và sinh token mới
            await _userTokenRepository.DeleteAsync(existingToken);

            var (newRawRefreshToken, newExpiry) = await CreateAndSaveRefreshTokenAsync(
                user,
                rememberClient: true);

            var principal = await _claimsPrincipalFactory.CreateAsync(user);
            var newAccessToken = CreateAccessToken(CreateJwtClaims((ClaimsIdentity)principal.Identity));

            return new AuthenticateResultModel
            {
                AccessToken = newAccessToken,
                EncryptedAccessToken = GetEncryptedAccessToken(newAccessToken),
                ExpireInSeconds = (int)_configuration.Expiration.TotalSeconds,
                UserId = user.Id,
                RefreshToken = newRawRefreshToken,
                RefreshTokenExpireDate = newExpiry
            };
        }

        [HttpPost]
        public async Task LogOut()
        {
            Response.Cookies.Delete(RefreshTokenCookieName);

            if (AbpSession.UserId.HasValue)
            {
                var user = await _userManager.FindByIdAsync(AbpSession.UserId.Value.ToString());
                if (user != null)
                {
                    await _userManager.RemoveAuthenticationTokenAsync(user, RefreshTokenProvider, RefreshTokenName);
                }
            }
        }

        private async Task<(string rawToken, DateTime expiry)> CreateAndSaveRefreshTokenAsync(
            User user,
            bool rememberClient)
        {
            var rawToken = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));
            var tokenHash = ComputeSha256Hash(rawToken);
            var expiry = rememberClient ? DateTime.UtcNow.AddDays(30) : DateTime.UtcNow.AddDays(7);

            // Lưu hash token thông qua UserManager
            await _userManager.SetAuthenticationTokenAsync(user, RefreshTokenProvider, RefreshTokenName, tokenHash);

            // Gắn HttpOnly & Secure cookie vào response
            var cookieOptions = new CookieOptions
            {
                HttpOnly = true,
                Secure = true,
                SameSite = SameSiteMode.Lax,
                Expires = expiry,
                Path = "/"
            };
            Response.Cookies.Append(RefreshTokenCookieName, rawToken, cookieOptions);

            return (rawToken, expiry);
        }

        private static string ComputeSha256Hash(string rawData)
        {
            var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(rawData));
            return Convert.ToHexString(bytes);
        }

        private string GetTenancyNameOrNull()
        {
            if (!AbpSession.TenantId.HasValue)
            {
                return null;
            }

            return _tenantCache.GetOrNull(AbpSession.TenantId.Value)?.TenancyName;
        }

        private async Task<AbpLoginResult<Tenant, User>> GetLoginResultAsync(string usernameOrEmailAddress, string password, string tenancyName)
        {
            var loginResult = await _logInManager.LoginAsync(usernameOrEmailAddress, password, tenancyName);

            switch (loginResult.Result)
            {
                case AbpLoginResultType.Success:
                    return loginResult;
                default:
                    throw _abpLoginResultTypeHelper.CreateExceptionForFailedLoginAttempt(loginResult.Result, usernameOrEmailAddress, tenancyName);
            }
        }

        private string CreateAccessToken(IEnumerable<Claim> claims, TimeSpan? expiration = null)
        {
            var now = DateTime.UtcNow;

            var jwtSecurityToken = new JwtSecurityToken(
                issuer: _configuration.Issuer,
                audience: _configuration.Audience,
                claims: claims,
                notBefore: now,
                expires: now.Add(expiration ?? _configuration.Expiration),
                signingCredentials: _configuration.SigningCredentials
            );

            return new JwtSecurityTokenHandler().WriteToken(jwtSecurityToken);
        }

        private static List<Claim> CreateJwtClaims(ClaimsIdentity identity)
        {
            var claims = identity.Claims.ToList();
            var nameIdClaim = claims.First(c => c.Type == ClaimTypes.NameIdentifier);

            // Specifically add the jti (random nonce), iat (issued timestamp), and sub (subject/user) claims.
            claims.AddRange(new[]
            {
                new Claim(JwtRegisteredClaimNames.Sub, nameIdClaim.Value),
                new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
                new Claim(JwtRegisteredClaimNames.Iat, DateTimeOffset.Now.ToUnixTimeSeconds().ToString(), ClaimValueTypes.Integer64)
            });

            return claims;
        }

        private string GetEncryptedAccessToken(string accessToken)
        {
            return SimpleStringCipher.Instance.Encrypt(accessToken);
        }
    }
}
