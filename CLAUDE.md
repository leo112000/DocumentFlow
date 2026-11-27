# CLAUDE.md — DocumentFlow

This file provides guidance to Claude Code and other AI coding assistants working on **DocumentFlow** — an Enterprise Document & Dynamic Approval Workflow Management System.

## 1. Project Mission & Scope

Build a configurable enterprise document and approval workflow platform where administrators can configure:
1. **Organization & RBAC**: Users, multi-level tree Departments (`OrganizationUnit` / custom tree), Roles & Permissions (many-to-many User–Department and User–Role).
2. **Dynamic Form Builder**: Configurable fields (`text`, `number`, `date`, `select`, `file`, `table` multi-row), required rules, default values, conditional visibility, and validation rules.
3. **Dynamic Approval Workflow Engine**: Multi-step workflows supporting sequential approval, parallel approval, conditional branching on form data, return to previous/submitter, reject, delegation, and dynamic assignee resolution (by user, role, or department). **Never hardcode example workflows in source code.**
4. **Document Processing**: Drafts, submission, task inbox, progress tracking, approval history & comments, real-time/in-app notifications, search, filtering, and dashboard statistics.
5. **Versioning**: Modifying a form or workflow publishes a new version; in-flight/submitted documents remain pinned to the exact form & workflow version active at submission time, and historical logs remain immutable.

---

## 2. Tech Stack

### Backend (`aspnet-core/`)
- **Framework**: ASP.NET Core on **.NET 9.0** (`net9.0`) with **ASP.NET Boilerplate (ABP) 10.2.0** (`Abp.ZeroCore.EntityFrameworkCore`).
- **ORM & DB**: Entity Framework Core 9.0 + SQL Server (`DocumentFlowDb` on `localhost`).
- **Auth & Real-time**: JWT Bearer (`TokenAuthController`), ABP Permissions (`DocumentFlowAuthorizationProvider`), SignalR.
- **Mapping & API**: AutoMapper, Swagger/OpenAPI (`https://localhost:44311/swagger`).
- **Tests (`aspnet-core/test/`)**:
  - `DocumentFlow.Tests`: xUnit 2.9.3, Shouldly 4.3.0, NSubstitute 5.3.0, EF Core InMemory 9.0.5, `Abp.TestBase`.
  - `DocumentFlow.Web.Tests`: Integration/web layer tests.

### Frontend (`frontend/` — Target Stack)
- **Framework**: **React + TypeScript + Vite** (replacing the legacy CRA template in `reactjs/`).
- **UI & Styling**: **Ant Design (`antd` v5)** + **Tailwind CSS**.
- **State Management**: **Zustand** (auth/session, notifications, form builder state, workflow designer state).
- **E2E Testing**: **Playwright** (`@playwright/test`) covering critical end-to-end user journeys.

> Note: `reactjs/` is the legacy ABP Create-React-App 4.7 template kept only as reference for ABP API integration (`TokenAuth`, `AbpUserConfiguration`, `Session`). All new UI development goes into the Vite + React + Antd + Tailwind + Zustand frontend.

---

## 3. Common Commands

### Backend (`aspnet-core/`)
```powershell
# Build solution
dotnet build aspnet-core\DocumentFlow.sln

# Apply EF Core migrations to SQL Server (DocumentFlowDb)
dotnet ef database update -p aspnet-core\src\DocumentFlow.EntityFrameworkCore -s aspnet-core\src\DocumentFlow.Web.Host

# Add a new EF Core migration
dotnet ef migrations add <MigrationName> -p aspnet-core\src\DocumentFlow.EntityFrameworkCore -s aspnet-core\src\DocumentFlow.Web.Host

# Run Backend API (https://localhost:44311)
dotnet run --project aspnet-core\src\DocumentFlow.Web.Host\DocumentFlow.Web.Host.csproj

# Run Backend Unit & Integration Tests
dotnet test aspnet-core\DocumentFlow.sln
```

### Frontend (`frontend/` — React + Vite + Antd + Tailwind + Zustand)
```powershell
cd frontend
npm install
npm run dev      # Start Vite dev server (http://localhost:5173 or configured port)
npm run build    # Type-check & production build
```

### E2E Tests (Playwright)
```powershell
npx playwright test
npx playwright test --ui
```

---

## 4. Solution Structure (`aspnet-core/`)

- `src/DocumentFlow.Core/`: Domain entities, domain services, authorization permissions (`Authorization/DocumentFlowAuthorizationProvider.cs`), localization (`Localization/SourceFiles/`), constants.
- `src/DocumentFlow.EntityFrameworkCore/`: `DocumentFlowDbContext`, EF Core configurations, migrations, and seed data (`EntityFrameworkCore/Seed/`).
- `src/DocumentFlow.Application/`: Application services (`IApplicationService` / `DocumentFlowAppServiceBase`), DTOs, AutoMapper profiles, business orchestration.
- `src/DocumentFlow.Web.Core/`: `TokenAuthController`, JWT config, SignalR hubs, web module wiring.
- `src/DocumentFlow.Web.Host/`: Host startup (`Startup.cs`, `appsettings.json`), Swagger, Kestrel (`https://localhost:44311/`).
- `test/DocumentFlow.Tests/`: xUnit unit/application tests using `AbpTestBase` + InMemory DB.

---

## 5. Non-Negotiable Architecture & Business Rules

1. **No Hardcoded Workflows or Forms**: Example scenarios (e.g., procurement <10M, 10M–100M, >=100M) must be created via seed data or admin UI using the generic Form Builder & Workflow Engine—never via `if/switch` logic in code.
2. **Version Pinning & Immutability**:
   - Forms and Workflows have `Version` + `Status` (`Draft`, `Published`, `Archived`).
   - Submitting a document snapshots/pins `FormVersionId` and `WorkflowVersionId`.
   - Editing a published form/workflow creates a new version; existing submitted documents continue on their pinned version without losing history.
3. **Workflow Graph Validation**:
   - Before publishing a workflow, validate: exactly one Start node, at least one End node, no cycles (DAG), no unreachable nodes, no dead-end non-End nodes, valid condition expressions on branches, and valid assignee rules.
4. **No Step Skipping & Concurrency Safety**:
   - Approval actions (`Approve`, `Reject`, `Return`, `Delegate`) must verify that the caller is an active assignee (direct user, role member, department manager/member, or active delegate) for a `Pending` step.
   - Use optimistic concurrency (`RowVersion` / `ConcurrencyStamp`) or transactional locking inside ABP UnitOfWork so simultaneous requests cannot double-approve or corrupt parallel-join state.
5. **Security & Data Scope**:
   - Every AppService method must enforce `[AbpAuthorize(...)]`.
   - Document queries must filter by user's access scope (creator, current/past approver, department scope, or admin permission).
   - `JwtBearer:SecurityKey` in `appsettings.json` must be >= 32 characters (>= 256 bits) for HS256.
6. **Audit Trail**:
   - Record every state transition, approval decision, comment, return reason, and delegation with actor, timestamp, and step info.

---

## 6. Coding Conventions

- **Backend**:
  - Follow ABP layered architecture: Domain logic in `DocumentFlow.Core` (Entities/Managers), orchestration & DTOs in `DocumentFlow.Application`, EF mappings in `DocumentFlow.EntityFrameworkCore`.
  - Use ABP `UserFriendlyException` for domain/validation errors with clear messages.
  - Keep AppService methods transactional (ABP UoW is enabled by default for AppServices).
- **Frontend**:
  - Functional components + TypeScript strict types.
  - Use Ant Design (`antd`) for forms, tables, trees, modals, and layout; Tailwind CSS for spacing, flex/grid, and utility styling.
  - Use Zustand stores for shared client state; keep API client calls cleanly typed in `src/api/` or `src/services/`.
- **Testing**:
  - Write xUnit tests in `DocumentFlow.Tests` for: workflow graph validation, conditional branching, parallel join, return/reject/delegation, concurrency/double-submit prevention, version pinning, and permission/scope enforcement.
  - Write Playwright E2E tests for: login, org tree setup, dynamic form creation, dynamic workflow creation, document submit + multi-step approval flow, and version isolation.

---

## 7. Deliverables Tracking

Keep documentation up to date for final handoff:
- Setup & run instructions (`README.md`)
- Seed data & test accounts
- System architecture & DB schema diagrams
- Completed vs. incomplete feature checklist
- Test scenarios & results (xUnit + Playwright)
- Assumptions & AI usage log (`docs/AI_USAGE_AND_ASSUMPTIONS.md`)
