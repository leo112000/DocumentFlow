using System.ComponentModel.DataAnnotations;

namespace DocumentFlow.Settings.Dto;

public class SystemSettingsDto
{
    [Required]
    [StringLength(100)]
    public string AppName { get; set; }

    [StringLength(500_000)]
    public string AppLogoUrl { get; set; }

    [Required]
    [StringLength(20)]
    public string DocumentPrefix { get; set; }

    [Range(1, 100)]
    public int MaxAttachmentSizeMb { get; set; }

    public bool EnableRealtimeNotification { get; set; }
}
