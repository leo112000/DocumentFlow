using Abp.Application.Services;

namespace DocumentFlow.Documents;

/// <summary>
/// Facade Interface hợp nhất Query và Command cho Document Module.
/// Đảm bảo tương thích ngược 100% với Dynamic Web API controller và các Unit Test hiện có.
/// </summary>
public interface IDocumentAppService : IDocumentQueryAppService, IDocumentCommandAppService
{
}
