<#
.SYNOPSIS
    Script xóa dữ liệu cho dự án DocumentFlow.
.DESCRIPTION
    Hỗ trợ 2 chế độ:
    1. DataOnly: Chỉ xóa dữ liệu nghiệp vụ (Hồ sơ, Task duyệt, Lịch sử, Tệp đính kèm). Giữ nguyên Users, Roles, Phòng ban và Mẫu quy trình.
    2. FullReset: Xóa sạch CSDL DocumentFlowDb (Drop Database) và chạy lại Migrator để khởi tạo dữ liệu mẫu ban đầu.
.EXAMPLE
    .\reset-data.ps1
    (Chạy ở chế độ tương tác, có menu chọn và hỏi xác nhận)
.EXAMPLE
    .\reset-data.ps1 -Mode DataOnly -Force
    (Chạy tự động xóa dữ liệu hồ sơ mà không cần hỏi lại)
.EXAMPLE
    .\reset-data.ps1 -Mode FullReset -Force
    (Chạy tự động xóa sạch CSDL và chạy Migrator seed lại)
#>

[CmdletBinding()]
param (
    [ValidateSet('DataOnly', 'FullReset', 'Interactive')]
    [string]$Mode = 'Interactive',

    [string]$Server = 'localhost',
    [string]$Database = 'DocumentFlowDb',

    [switch]$Force
)

$ErrorActionPreference = 'Stop'
$ScriptRoot = $PSScriptRoot
if (-not $ScriptRoot) { $ScriptRoot = Get-Location }

# Đổi về thư mục gốc của repository
Set-Location $ScriptRoot

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "         DOCUMENTFLOW — CÔNG CỤ DỌN DẸP / RESET DỮ LIỆU   " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# Nếu là chế độ tương tác, hiển thị menu lựa chọn
if ($Mode -eq 'Interactive') {
    Write-Host "`nVui lòng chọn chế độ xóa dữ liệu:" -ForegroundColor Yellow
    Write-Host "  [1] Chỉ xóa dữ liệu hồ sơ (DataOnly)" -ForegroundColor White
    Write-Host "      - Xóa toàn bộ Hồ sơ, Nhiệm vụ duyệt, Lịch sử, Tệp đính kèm vật lý." -ForegroundColor Gray
    Write-Host "      - GIỮ NGUYÊN: Tài khoản người dùng, Vai trò, Cây phòng ban, Loại biểu mẫu." -ForegroundColor Gray
    Write-Host ""
    Write-Host "  [2] Reset toàn bộ CSDL và nạp lại Seed Data (FullReset)" -ForegroundColor White
    Write-Host "      - Xóa sạch database DocumentFlowDb (Drop Database)." -ForegroundColor Gray
    Write-Host "      - Chạy Migrator để tạo lại toàn bộ bảng và tài khoản test mặc định từ đầu." -ForegroundColor Gray
    Write-Host ""
    Write-Host "  [0] Thoát (Hủy bỏ)" -ForegroundColor Red
    Write-Host ""

    $choice = Read-Host "Nhập lựa chọn của bạn (0/1/2)"
    switch ($choice) {
        '1' { $Mode = 'DataOnly' }
        '2' { $Mode = 'FullReset' }
        default {
            Write-Host "Đã hủy thao tác. Không có dữ liệu nào bị xóa." -ForegroundColor Yellow
            return
        }
    }
}

# Xác nhận an toàn nếu không truyền -Force
if (-not $Force) {
    Write-Host ""
    $confirmMsg = if ($Mode -eq 'DataOnly') {
        "CẢNH BÁO: Toàn bộ hồ sơ và lịch sử phê duyệt sẽ bị xóa vĩnh viễn! Bạn có chắc chắn muốn tiếp tục không? (y/N)"
    } else {
        "CẢNH BÁO NGUY HIỂM: Toàn bộ cơ sở dữ liệu [$Database] sẽ bị DROP và tạo lại mới! Bạn có chắc chắn không? (y/N)"
    }
    $answer = Read-Host $confirmMsg
    if ($answer -ne 'y' -and $answer -ne 'Y') {
        Write-Host "Đã hủy thao tác." -ForegroundColor Yellow
        return
    }
}

# Đường dẫn thư mục lưu tệp đính kèm vật lý
$attachmentsPath = Join-Path $ScriptRoot "aspnet-core\src\DocumentFlow.Web.Host\App_Data\Attachments"

# ---------------------------------------------------------------------
# THỰC HIỆN CHẾ ĐỘ 1: XÓA DỮ LIỆU HỒ SƠ (DATA ONLY)
# ---------------------------------------------------------------------
if ($Mode -eq 'DataOnly') {
    Write-Host "`n[1/3] Đang kết nối SQL Server và xóa dữ liệu nghiệp vụ..." -ForegroundColor Cyan

    $sqlDataOnly = @"
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET NOCOUNT ON;
USE [$Database];

-- Tạm vô hiệu hóa Trigger kiểm tra append-only
IF OBJECT_ID('dbo.TR_DocumentHistories_AppendOnly', 'TR') IS NOT NULL
    DISABLE TRIGGER dbo.TR_DocumentHistories_AppendOnly ON dbo.DocumentHistories;

-- Xóa dữ liệu theo thứ tự khóa ngoại (bảng con trước, bảng cha sau)
DELETE FROM dbo.DocumentHistories;
DELETE FROM dbo.WorkflowTaskAssignees;
DELETE FROM dbo.WorkflowTasks;
DELETE FROM dbo.ExecutionTokens;
DELETE FROM dbo.WorkflowInstances;
DELETE FROM dbo.DocumentFieldValues;
DELETE FROM dbo.DocumentAttachments;
DELETE FROM dbo.IdempotencyRecords;
DELETE FROM dbo.Documents;
DELETE FROM dbo.DocumentNumberSequences;

-- Bật lại Trigger bảo vệ
IF OBJECT_ID('dbo.TR_DocumentHistories_AppendOnly', 'TR') IS NOT NULL
    ENABLE TRIGGER dbo.TR_DocumentHistories_AppendOnly ON dbo.DocumentHistories;

PRINT N'>> Xóa dữ liệu các bảng nghiệp vụ thành công.';
"@

    try {
        sqlcmd -S $Server -E -d $Database -Q $sqlDataOnly
        Write-Host ">> Dữ liệu trong CSDL đã được xóa sạch!" -ForegroundColor Green
    } catch {
        Write-Host "LỖI khi thực thi lệnh SQL: $_" -ForegroundColor Red
        return
    }

    Write-Host "`n[2/3] Đang dọn dẹp các tệp đính kèm vật lý..." -ForegroundColor Cyan
    if (Test-Path $attachmentsPath) {
        $files = Get-ChildItem -Path $attachmentsPath -File -Recurse
        foreach ($file in $files) {
            Remove-Item $file.FullName -Force -ErrorAction SilentlyContinue
        }
        Write-Host ">> Đã xóa $($files.Count) tệp đính kèm trong App_Data\Attachments." -ForegroundColor Green
    } else {
        New-Item -ItemType Directory -Path $attachmentsPath -Force | Out-Null
    }

    Write-Host "`n[3/3] HOÀN TẤT!" -ForegroundColor Green
    Write-Host "Hệ thống đã được đưa về trạng thái trắng (chưa có hồ sơ). Tài khoản và biểu mẫu vẫn được giữ nguyên." -ForegroundColor White
}

# ---------------------------------------------------------------------
# THỰC HIỆN CHẾ ĐỘ 2: RESET TOÀN BỘ DATABASE VÀ SEED LẠI (FULL RESET)
# ---------------------------------------------------------------------
if ($Mode -eq 'FullReset') {
    Write-Host "`n[1/4] Đang xóa bỏ Database [$Database] trên SQL Server..." -ForegroundColor Cyan

    $sqlDropDb = @"
USE master;
IF EXISTS (SELECT name FROM sys.databases WHERE name = N'$Database')
BEGIN
    ALTER DATABASE [$Database] SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE [$Database];
    PRINT N'>> Đã xóa database $Database thành công.';
END
ELSE
BEGIN
    PRINT N'>> Database $Database chưa tồn tại, bỏ qua bước Drop.';
END
"@

    try {
        sqlcmd -S $Server -E -d master -Q $sqlDropDb
        Write-Host ">> Đã DROP CSDL [$Database]." -ForegroundColor Green
    } catch {
        Write-Host "LỖI khi xóa CSDL: $_" -ForegroundColor Red
        return
    }

    Write-Host "`n[2/4] Đang dọn dẹp tệp đính kèm cũ..." -ForegroundColor Cyan
    if (Test-Path $attachmentsPath) {
        Get-ChildItem -Path $attachmentsPath -File -Recurse | Remove-Item -Force -ErrorAction SilentlyContinue
    }
    New-Item -ItemType Directory -Path $attachmentsPath -Force | Out-Null
    Write-Host ">> Đã dọn sạch thư mục App_Data\Attachments." -ForegroundColor Green

    Write-Host "`n[3/4] Đang chạy DocumentFlow.Migrator để tạo bảng và Seed dữ liệu mẫu..." -ForegroundColor Cyan
    $migratorProj = Join-Path $ScriptRoot "aspnet-core\src\DocumentFlow.Migrator\DocumentFlow.Migrator.csproj"
    
    dotnet run --project $migratorProj
    if ($LASTEXITCODE -ne 0) {
        Write-Host "LỖI khi chạy Migrator!" -ForegroundColor Red
        return
    }

    Write-Host "`n[4/4] HOÀN TẤT TOÀN DIỆN!" -ForegroundColor Green
    Write-Host "Cơ sở dữ liệu [$Database] đã được tái tạo sạch sẽ kèm toàn bộ tài khoản và quy trình mẫu." -ForegroundColor White
    Write-Host "Tài khoản test mặc định: admin / 123456 (hoặc mật khẩu theo cấu hình seed)." -ForegroundColor Yellow
}
