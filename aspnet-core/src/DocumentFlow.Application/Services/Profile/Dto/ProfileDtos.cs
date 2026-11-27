using System.ComponentModel.DataAnnotations;
using Abp.Authorization.Users;

namespace DocumentFlow.Profiles.Dto;

public class UserProfileDto
{
    public long Id { get; set; }
    public string UserName { get; set; }
    public string Name { get; set; }
    public string Surname { get; set; }
    public string EmailAddress { get; set; }
    public string AvatarUrl { get; set; }
}

public class UpdateMyProfileInput
{
    [Required]
    [StringLength(AbpUserBase.MaxNameLength)]
    public string Name { get; set; }

    [Required]
    [StringLength(AbpUserBase.MaxSurnameLength)]
    public string Surname { get; set; }

    [Required]
    [EmailAddress]
    [StringLength(AbpUserBase.MaxEmailAddressLength)]
    public string EmailAddress { get; set; }

    [StringLength(500_000)]
    public string AvatarUrl { get; set; }
}
