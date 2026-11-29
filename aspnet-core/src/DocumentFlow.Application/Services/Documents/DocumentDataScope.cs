using System;
using System.Collections.Generic;
using System.Linq;

namespace DocumentFlow.Documents;

/// <summary>
/// Lớp tập trung duy nhất áp dụng phạm vi dữ liệu (Data Scope) cho mọi truy vấn Document.
/// Mọi API list, detail, thống kê, export hồ sơ BẮT BUỘC phải đi qua ApplyDataScope().
///
/// Quy tắc hiển thị:
/// - Hồ sơ Draft: CHỈ người tạo nhìn thấy (chưa gửi = chưa ai cần biết).
/// - Hồ sơ đã gửi (InProgress trở đi): hiện cho người tạo, người được giao duyệt,
///   trưởng phòng (ViewDepartment) và admin (ViewAll).
/// </summary>
public static class DocumentDataScope
{
    /// <summary>
    /// Các trạng thái mà người khác (ngoài người tạo) có thể nhìn thấy hồ sơ.
    /// Draft bị loại trừ: chỉ chính chủ mới thấy bản nháp của mình.
    /// (Returned vẫn hiển thị cho người duyệt/trưởng phòng để theo dõi lịch sử, nhưng chỉ người tạo mới được sửa/gửi lại.)
    /// </summary>
    private static readonly DocumentStatus[] VisibleToOthersStatuses =
    [
        DocumentStatus.InProgress,
        DocumentStatus.Returned,
        DocumentStatus.Approved,
        DocumentStatus.Rejected,
        DocumentStatus.Cancelled,
    ];

    public static IQueryable<Document> ApplyDataScope(
        this IQueryable<Document> query,
        long currentUserId,
        bool canViewAll,
        bool canViewDepartment,
        IReadOnlyCollection<string> myOuCodes,
        IQueryable<Guid> assignedDocumentIds)
    {
        if (canViewAll)
        {
            // Admin: thấy hết hồ sơ đã gửi + bản nháp của chính mình
            return query.Where(d =>
                d.CreatorUserId == currentUserId ||
                VisibleToOthersStatuses.Contains(d.Status));
        }

        if (canViewDepartment && myOuCodes != null && myOuCodes.Count > 0)
        {
            // Trưởng phòng: thấy hồ sơ đã gửi trong phòng + được giao duyệt + bản nháp của mình
            return query.Where(d =>
                d.CreatorUserId == currentUserId ||
                (VisibleToOthersStatuses.Contains(d.Status) &&
                    (assignedDocumentIds.Contains(d.Id) ||
                     myOuCodes.Any(code => d.CreatorOu.Code.StartsWith(code)))));
        }

        // Nhân viên thường: thấy bản nháp của mình + hồ sơ đã gửi mà mình được giao duyệt
        return query.Where(d =>
            d.CreatorUserId == currentUserId ||
            (VisibleToOthersStatuses.Contains(d.Status) &&
                assignedDocumentIds.Contains(d.Id)));
    }
}
