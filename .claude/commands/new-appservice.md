Trước khi bắt đầu, hãy đọc kỹ `AGENTS.md` và `docs/conventions.md`.

Yêu cầu: Tạo AppService CRUD theo chỉ định: `$ARGUMENTS`

Các bước thực hiện:
1. Đọc file mẫu `aspnet-core/src/DocumentFlow.Application/Delegations/DelegationAppService.cs` và `aspnet-core/test/DocumentFlow.Tests/Delegations/DelegationAppService_Tests.cs`.
2. Khai báo permission trong `PermissionNames.cs`, `DocumentFlowAuthorizationProvider.cs`, và localization trong `DocumentFlow.xml` + `DocumentFlow-vi.xml`.
3. Tạo interface `I<Feature>AppService` và class `<Feature>AppService` kế thừa `DocumentFlowAppServiceBase`:
   - Gắn `[AbpAuthorize(...)]` ở class và từng method ghi/duyệt.
   - `GetListAsync`: dùng offset paging (`SkipCount`, `MaxResultCount <= 100`), `.AsNoTracking()`, projection sang DTO, whitelist cột sort.
   - Nếu liên quan đến `Document`, mọi truy vấn bắt buộc đi qua `ApplyDataScope()`.
   - Nếu là thao tác duyệt, dùng `RowVersion` + `Idempotency-Key` chống xử lý trùng.
4. Viết integration test trong `DocumentFlow.Tests` kế thừa `DocumentFlowTestBase` kiểm tra CRUD, phân trang, sắp xếp, phân quyền và data scope.
5. Chạy `dotnet build` và `dotnet test aspnet-core\test\DocumentFlow.Tests\DocumentFlow.Tests.csproj` pass 100% trước khi báo xong.
