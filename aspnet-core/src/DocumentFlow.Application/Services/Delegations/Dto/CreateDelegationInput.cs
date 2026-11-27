using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using Abp.Runtime.Validation;

namespace DocumentFlow.Delegations.Dto;

public class CreateDelegationInput : ICustomValidate
{
    /// <summary>
    /// Nếu bỏ trống sẽ lấy Id người dùng đang đăng nhập. Chỉ người có quyền ManageAll mới được chỉ định người khác.
    /// </summary>
    public long? FromUserId { get; set; }

    [Range(1, long.MaxValue)]
    public long ToUserId { get; set; }

    [Required]
    public DateTime StartDate { get; set; }

    [Required]
    public DateTime EndDate { get; set; }

    [StringLength(Delegation.MaxReasonLength)]
    public string Reason { get; set; }

    public void AddValidationErrors(CustomValidationContext context)
    {
        if (EndDate <= StartDate)
        {
            context.Results.Add(new ValidationResult(
                "Thời gian kết thúc phải lớn hơn thời gian bắt đầu.",
                new[] { nameof(EndDate) }));
        }
    }
}
