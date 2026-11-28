using System;
using Abp.Dependency;
using Abp.Domain.Repositories;
using Abp.Domain.Uow;
using Abp.Threading.BackgroundWorkers;
using Abp.Threading.Timers;
using Abp.Timing;
using Castle.Core.Logging;
using DocumentFlow.Common;

namespace DocumentFlow.Services.Common;

/// <summary>
/// Background worker tự động dọn dẹp các bản ghi IdempotencyRecord đã quá 24 giờ.
/// Chạy định kỳ mỗi 6 giờ một lần để đảm bảo bảng không bị phình to theo thời gian.
/// </summary>
public class IdempotencyCleanupWorker : PeriodicBackgroundWorkerBase, ISingletonDependency
{
    private readonly IRepository<IdempotencyRecord, long> _idempotencyRepository;

    public IdempotencyCleanupWorker(
        AbpTimer timer,
        IRepository<IdempotencyRecord, long> idempotencyRepository)
        : base(timer)
    {
        _idempotencyRepository = idempotencyRepository;
        Timer.Period = (int)TimeSpan.FromHours(6).TotalMilliseconds; // Chạy mỗi 6 giờ
    }

    [UnitOfWork]
    protected override void DoWork()
    {
        try
        {
            var cutoff = Clock.Now.AddHours(-24);
            _idempotencyRepository.Delete(r => r.CreationTime < cutoff);
            Logger.Info($"[IdempotencyCleanupWorker] Đã xóa các IdempotencyRecord cũ trước thời điểm {cutoff:yyyy-MM-dd HH:mm:ss}.");
        }
        catch (Exception ex)
        {
            Logger.Error("[IdempotencyCleanupWorker] Lỗi khi dọn dẹp IdempotencyRecord: " + ex.Message, ex);
        }
    }
}
