using System.ComponentModel.DataAnnotations;

namespace DocumentFlow.Users.Dto;

public class ChangeUserLanguageDto
{
    [Required]
    public string LanguageName { get; set; }
}