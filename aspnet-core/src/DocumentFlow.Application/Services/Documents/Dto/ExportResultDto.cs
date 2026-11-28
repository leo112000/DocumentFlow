namespace DocumentFlow.Documents.Dto;

/// <summary>
/// DTO trả về kết quả tệp xuất dữ liệu danh sách hồ sơ.
/// </summary>
public class ExportResultDto
{
    public string FileName { get; set; }
    public string ContentType { get; set; }
    public string Base64Content { get; set; }
}
