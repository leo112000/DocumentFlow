using System;
using System.Collections.Generic;
using System.Linq;

namespace DocumentFlow.Documents;

/// <summary>
/// Lớp tập trung duy nhất áp dụng phạm vi dữ liệu (Data Scope) cho mọi truy vấn Document.
/// Mọi API list, detail, thống kê, export hồ sơ BẮT BUỘC phải đi qua ApplyDataScope().
/// </summary>
public static class DocumentDataScope
{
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
            return query;
        }

        if (canViewDepartment && myOuCodes != null && myOuCodes.Count > 0)
        {
            return query.Where(d =>
                d.CreatorUserId == currentUserId ||
                assignedDocumentIds.Contains(d.Id) ||
                myOuCodes.Any(code => d.CreatorOu.Code.StartsWith(code)));
        }

        return query.Where(d =>
            d.CreatorUserId == currentUserId ||
            assignedDocumentIds.Contains(d.Id));
    }
}
