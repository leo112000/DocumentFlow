# Quy chuẩn lập trình — DocumentFlow

Tài liệu quy ước kỹ thuật thống nhất cho toàn bộ codebase **DocumentFlow** (ASP.NET Boilerplate 10.2 / .NET 9 + React/Vite/TypeScript). Mọi tính năng mới phải tuân theo các mẫu chuẩn dưới đây.

---

## 1. Quy ước đặt tên

| Thành phần | Quy ước | Ví dụ |
| --- | --- | --- |
| Entity & Domain Service | PascalCase, số ít | `Delegation`, `WorkflowEngine` |
| Error Codes | Static class `<Feature>ErrorCodes` + hằng `int` | `DelegationErrorCodes.SelfDelegationNotAllowed` |
| Permission | `<Project>.<Feature>[.<Action>]` | `DocumentFlow.Delegations.ManageAll` |
| AppService & Interface | `I<Feature>AppService` / `<Feature>AppService` | `IDelegationAppService`, `DelegationAppService` |
| DTO | `<Entity>Dto`, `Create<Entity>Input`, `Update<Entity>Input`, `Get<Entities>Input` | `DelegationDto`, `CreateDelegationInput` |
| EF Configuration | `<Entity>Configuration : IEntityTypeConfiguration<Entity>` | `DelegationConfiguration` |
| Bảng DB | PascalCase, số nhiều | `Delegations` |
| Unit / Integration Test | `<Target>_Tests.cs` | `Delegation_Tests.cs`, `DelegationAppService_Tests.cs` |

---

## 2. Cấu trúc thư mục cho một tính năng

```text
aspnet-core/
├── src/DocumentFlow.Core/<FeaturePlural>/
│   ├── <Entity>.cs                    # Entity + <Feature>ErrorCodes (hoặc Domain Service)
│   └── (Authorization/PermissionNames.cs, DocumentFlowAuthorizationProvider.cs, Localization/*.xml)
├── src/DocumentFlow.EntityFrameworkCore/EntityFrameworkCore/
│   ├── Configurations/<Entity>Configuration.cs
│   └── DocumentFlowDbContext.cs       # Đăng ký DbSet + ApplyConfiguration
├── src/DocumentFlow.Application/<FeaturePlural>/
│   ├── Dto/<Entity>Dto.cs
│   ├── Dto/Create<Entity>Input.cs
│   ├── Dto/Get<Entities>Input.cs
│   ├── Dto/<Entity>MapProfile.cs
│   ├── I<Entity>AppService.cs
│   └── <Entity>AppService.cs
└── test/DocumentFlow.Tests/<FeaturePlural>/
    ├── <Entity>_Tests.cs              # Pure domain unit tests (không cần DB)
    └── <Entity>AppService_Tests.cs    # Application tests (DocumentFlowTestBase + InMemory DB)
```

---

## 3. Quy tắc DTO, Paging, Error Code & Localization

- **DTO**: Không bao giờ trả Entity trực tiếp ra API; luôn map hoặc project sang DTO. Input DTO dùng DataAnnotations (`[Required]`, `[StringLength]`, `[Range]`) và `ICustomValidate` cho ràng buộc liên trường.
- **Offset Paging**: Mọi API danh sách kế thừa `PagedAndSortedResultRequestDto`, giới hạn `MaxResultCount <= 100` (`[Range(1, 100)]` + `Math.Min(...)`), dùng `.AsNoTracking()` và projection (`.Select(...)`) trước khi phân trang.
- **Sorting**: Luôn kiểm tra cột sort qua `AllowedSortColumns` whitelist (`IReadOnlyDictionary<string, string>`), không truyền chuỗi `input.Sorting` thô vào `OrderBy`.
- **Error Code**: Lỗi nghiệp vụ ném `UserFriendlyException(errorCode, message)` với mã lỗi định nghĩa rõ trong `*ErrorCodes`.
- **Localization**: Khai báo key mới trong cả `DocumentFlow.xml` (`en`) và `DocumentFlow-vi.xml` (`vi`).

---

## 4. Code mẫu chuẩn trong repo

### 4.1. Entity (Core)
- **File mẫu:** `aspnet-core/src/DocumentFlow.Core/Delegations/Delegation.cs`
- Kế thừa `FullAuditedAggregateRoot<Guid>` (kèm `IMayHaveTenant` dùng explicit interface implementation để giữ `private set` cho `TenantId`).
- Mọi property dùng `private set;` — tuyệt đối không mở public setter.
- Constructor kiểm tra toàn bộ invariant (`FromUserId != ToUserId`, `EndDate > StartDate`, độ dài chuỗi) và ném `UserFriendlyException(code, message)`.
- Có constructor `private` không tham số phục vụ EF Core materialize.
- Mọi thay đổi trạng thái đi qua method nghiệp vụ (`Deactivate()`), không sửa flag trực tiếp từ bên ngoài.
- Các hàm kiểm tra logic thuần (`IsEffectiveAt(DateTime at)`) đặt ngay trên Entity để dễ unit test không cần DB.

### 4.2. EF Core Configuration
- **File mẫu:** `aspnet-core/src/DocumentFlow.EntityFrameworkCore/EntityFrameworkCore/Configurations/DelegationConfiguration.cs`
- Tách riêng mỗi Entity thành 1 class triển khai `IEntityTypeConfiguration<T>`, đăng ký trong `DocumentFlowDbContext.OnModelCreating`.
- Chỉ định rõ tên bảng (`ToTable("Delegations")`), khóa chính (`HasKey`), độ dài tối đa cho mọi cột chuỗi (`HasMaxLength`).
- Khai báo khóa ngoại tường minh sang `AbpUsers` (`long`) với `DeleteBehavior.Restrict` để tránh cascade delete ngoài ý muốn.
- Tạo composite index cho các cột hay lọc/truy vấn (`IX_Delegations_FromUserId_Active_Range`, `IX_Delegations_ToUserId_Active_Range`).
- Không tự ý chạy `dotnet ef migrations add` hay sửa các file trong `Migrations/` đã có.

### 4.3. AppService & Phân quyền
- **File mẫu:** `aspnet-core/src/DocumentFlow.Application/Delegations/DelegationAppService.cs`
- Gắn `[AbpAuthorize(...)]` ở cấp class và từng method ghi/xử lý (`DocumentFlow.Delegations.Manage`).
- Truy vấn danh sách dùng `.AsNoTracking()`, lọc theo data scope (`FromUserId == currentUserId || ToUserId == currentUserId` trừ khi có quyền `ManageAll`), whitelist cột sort và offset paging.
- Tác vụ tạo/hủy kiểm tra quyền sở hữu (`FromUserId == currentUserId`) trừ khi người gọi có quyền `ManageAll`, ném `UserFriendlyException` nếu vi phạm.
- Dùng `SequentialGuidGenerator.Instance.Create()` để sinh `Guid` cho Entity mới.

### 4.4. Unit & Application Test
- **File mẫu (Domain):** `aspnet-core/test/DocumentFlow.Tests/Delegations/Delegation_Tests.cs`
- **File mẫu (AppService):** `aspnet-core/test/DocumentFlow.Tests/Delegations/DelegationAppService_Tests.cs`
- Domain test không kế thừa `DocumentFlowTestBase`, chạy thuần trên bộ nhớ để kiểm tra mọi invariant và nhánh lỗi (`Should.Throw<UserFriendlyException>` kèm kiểm tra `ex.Code`).
- AppService test kế thừa `DocumentFlowTestBase` (sử dụng EF Core InMemory DB và DI container của ABP), kiểm tra đầy đủ luồng `CreateAsync` -> `GetListAsync` -> `DeactivateAsync` và đối chiếu trạng thái lưu trong DB qua `UsingDbContextAsync`.

---

## 5. Lỗi thường gặp

*(Mục này để trống để bổ sung dần trong quá trình phát triển.)*
