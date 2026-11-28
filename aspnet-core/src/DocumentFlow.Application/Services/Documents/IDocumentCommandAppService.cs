using System;
using System.Threading.Tasks;
using Abp.Application.Services;
using DocumentFlow.Documents.Dto;

namespace DocumentFlow.Documents;

/// <summary>
/// Service chuyên trách xử lý các thao tác ghi và chuyển đổi trạng thái hồ sơ (CQRS Command Service).
/// Quản lý Transaction, WorkflowEngine, RowVersion, Idempotency-Key và SignalR notification.
/// </summary>
public interface IDocumentCommandAppService : IApplicationService
{
    Task<DocumentDto> CreateAsync(CreateDocumentInput input);
    Task<DocumentDto> UpdateAsync(UpdateDocumentInput input);
    Task<DocumentDto> SubmitAsync(SubmitDocumentInput input);
    Task<DocumentDto> ApproveTaskAsync(ActOnTaskInput input);
    Task<DocumentDto> ReturnTaskAsync(ActOnTaskInput input);
    Task<DocumentDto> RejectTaskAsync(ActOnTaskInput input);
}
