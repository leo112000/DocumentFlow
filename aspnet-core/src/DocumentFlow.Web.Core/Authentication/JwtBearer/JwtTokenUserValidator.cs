using System;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Abp.Dependency;
using Abp.Domain.Repositories;
using Abp.Domain.Uow;
using Abp.Runtime.Security;
using DocumentFlow.Authorization.Users;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;

namespace DocumentFlow.Authentication.JwtBearer
{
    /// <summary>
    /// Kiểm tra người dùng trong JWT token vẫn tồn tại, đang hoạt động và khớp SecurityStamp với cơ sở dữ liệu.
    /// Giúp trả về HTTP 401 khi token cũ không còn hợp lệ (sau khi reset DB, khóa tài khoản hoặc đổi mật khẩu).
    /// </summary>
    public class JwtTokenUserValidator : ITransientDependency
    {
        private const string SecurityStampClaimType = "AspNet.Identity.SecurityStamp";

        private readonly IRepository<User, long> _userRepository;
        private readonly IUnitOfWorkManager _unitOfWorkManager;

        public JwtTokenUserValidator(
            IRepository<User, long> userRepository,
            IUnitOfWorkManager unitOfWorkManager)
        {
            _userRepository = userRepository;
            _unitOfWorkManager = unitOfWorkManager;
        }

        /// <summary>
        /// Xác thực thông tin người dùng từ ngữ cảnh JWT đã được kiểm tra chữ ký.
        /// </summary>
        public async Task ValidateAsync(TokenValidatedContext context)
        {
            var failureReason = await ValidatePrincipalAsync(context.Principal);
            if (!string.IsNullOrEmpty(failureReason))
            {
                context.Fail(failureReason);
            }
        }

        /// <summary>
        /// Kiểm tra <see cref="ClaimsPrincipal"/> với dữ liệu người dùng hiện tại trong DB.
        /// Trả về <c>null</c> nếu hợp lệ, ngược lại trả về lý do từ chối.
        /// </summary>
        public async Task<string> ValidatePrincipalAsync(ClaimsPrincipal principal)
        {
            var userIdClaim = principal?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (!long.TryParse(userIdClaim, out var userId))
            {
                return "Mã người dùng trong token không hợp lệ.";
            }

            int? tenantId = null;
            var tenantIdClaim = principal.FindFirst(AbpClaimTypes.TenantId)?.Value;
            if (!string.IsNullOrEmpty(tenantIdClaim))
            {
                if (!int.TryParse(tenantIdClaim, out var parsedTenantId))
                {
                    return "TenantId trong token không hợp lệ.";
                }

                tenantId = parsedTenantId;
            }

            var stampClaim = principal.FindFirst(SecurityStampClaimType)?.Value;

            using (var uow = _unitOfWorkManager.Begin())
            using (_unitOfWorkManager.Current.SetTenantId(tenantId))
            {
                var userInfo = await _userRepository.GetAll()
                    .IgnoreQueryFilters()
                    .AsNoTracking()
                    .Where(u => u.Id == userId && u.TenantId == tenantId)
                    .Select(u => new
                    {
                        u.IsActive,
                        u.IsDeleted,
                        u.SecurityStamp
                    })
                    .FirstOrDefaultAsync();

                await uow.CompleteAsync();

                if (userInfo == null || userInfo.IsDeleted || !userInfo.IsActive)
                {
                    return "Tài khoản không tồn tại hoặc đã bị vô hiệu hóa.";
                }

                if (!string.IsNullOrEmpty(stampClaim) &&
                    !string.Equals(userInfo.SecurityStamp, stampClaim, StringComparison.Ordinal))
                {
                    return "Phiên đăng nhập đã hết hiệu lực do thông tin bảo mật thay đổi.";
                }
            }

            return null;
        }
    }
}
