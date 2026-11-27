# ADR-0001: Dùng ASP.NET Boilerplate (ABP) thay vì ABP.io Framework

**Trạng thái:** Accepted  
**Ngày:** 2024

---

## Bối cảnh

Dự án cần một framework backend .NET hỗ trợ sẵn: multi-tenant, authentication/authorization, audit logging, unit of work, localization, và scaffolding CRUD nhanh.

Hai lựa chọn chính:
- **ASP.NET Boilerplate (aspnetboilerplate.com)** — framework open-source cũ, stable, có Module Zero (users/roles/tenants/permissions sẵn).
- **ABP.io (abp.io)** — phiên bản mới hơn, kiến trúc DDD rõ ràng hơn, nhiều module thương mại.

## Quyết định

Dùng **ASP.NET Boilerplate 10.2.0** với module **Abp.ZeroCore.EntityFrameworkCore**.

## Phương án đã cân nhắc

| Phương án | Ưu | Nhược |
|---|---|---|
| ASP.NET Boilerplate | Mature, stable, free, scaffold code sẵn, Module Zero đầy đủ | API style cũ hơn, ít tài liệu mới |
| ABP.io | DDD tốt hơn, module phong phú, tài liệu tốt | Nhiều tính năng thương mại trả phí; migration phức tạp |
| Tự xây | Kiểm soát hoàn toàn | Mất nhiều thời gian, thiếu tính năng |

## Hệ quả

- Cấu trúc project: `Core` / `Application` / `EntityFrameworkCore` / `Web.Core` / `Web.Host` / `Migrator` (không phải `Domain` / `HttpApi` / `DbMigrator` như ABP.io).
- Base class: `FullAuditedEntity<T>`, `FullAuditedAggregateRoot<T>`, không phải `AggregateRoot<T>` của ABP.io.
- Module registration qua `[DependsOn]` attribute trên module class.
- InMemory provider EF Core dùng cho unit test (không có Testcontainers sẵn).
- **Lưu ý:** Tài liệu gốc của dự án đôi khi nhầm lẫn ký hiệu ABP.io — cần đọc code thực tế.
