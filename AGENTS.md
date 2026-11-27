# AGENTS.md — AI Agent Collaboration Guide

This file defines conventions, responsibilities, and verification gates for AI agents working in **DocumentFlow**.

## 1. Repository Overview

- `aspnet-core/` — ASP.NET Boilerplate 10.2 (.NET 9) backend (`Core`, `Application`, `EntityFrameworkCore`, `Web.Core`, `Web.Host`, `Tests`, `Web.Tests`).
- `frontend/` — Target React + Vite + TypeScript + Ant Design + Tailwind CSS + Zustand frontend.
- `reactjs/` — Legacy ABP CRA template (reference only for ABP auth/session/API contracts).
- `docs/` — Architecture, DB schema, test reports, and AI usage/assumptions log.

---

## 2. Agent Guardrails

1. **Verify Against Actual Files**: Always inspect existing ABP entities, `DocumentFlowAuthorizationProvider`, `DocumentFlowDbContext`, and `appsettings.json` before assuming symbols or routes.
2. **Never Hardcode Business Scenarios**: Do not encode specific approval rules (e.g., `amount < 10_000_000`) in C# or TypeScript. Implement a generic rule/expression evaluator and configure sample scenarios via seed data or UI.
3. **Protect Submitted Documents**: Never mutate a published `FormVersion` or `WorkflowVersion` in place once documents reference it. Always create a new version.
4. **Concurrency & Idempotency**: Approval endpoints must handle duplicate/concurrent clicks safely (e.g., `RowVersion` check + checking step status is still `Pending` inside a DB transaction).
5. **Security First**: Enforce `[AbpAuthorize]` and row-level/department-level data scoping on all document endpoints. Never leak unauthorized documents in list/search/stats APIs.
6. **Log Assumptions & AI Fixes**: Whenever making a design assumption for an underspecified requirement or resolving a non-trivial bug, record it in `docs/AI_USAGE_AND_ASSUMPTIONS.md`.

---

## 3. Recommended Execution Workflow

When implementing a feature end-to-end:
1. **Domain & DB (`DocumentFlow.Core` + `DocumentFlow.EntityFrameworkCore`)**:
   - Define entities, enums, domain services, and EF Core configurations.
   - Add and apply EF Core migration.
   - Register permissions in `DocumentFlowAuthorizationProvider`.
2. **Application & API (`DocumentFlow.Application` + `DocumentFlow.Web.Core`)**:
   - Implement DTOs, AutoMapper mappings, validation, and AppServices.
   - Add SignalR notifications where applicable.
3. **Backend Tests (`DocumentFlow.Tests`)**:
   - Write xUnit tests covering happy paths, edge cases, concurrency, permissions, and invalid workflow graphs.
   - Run `dotnet test aspnet-core\DocumentFlow.sln`.
4. **Frontend (`frontend/`)**:
   - Build typed API services, Zustand store slices, and Ant Design + Tailwind UI components.
   - Run `npm run build` to verify TypeScript and Vite bundling.
5. **E2E Verification (Playwright)**:
   - Add/update Playwright specs for the critical user flow and run `npx playwright test`.

---

## 4. Definition of Done (DoD)

A task is complete only when:
- `dotnet build aspnet-core\DocumentFlow.sln` succeeds with 0 errors.
- `dotnet test aspnet-core\DocumentFlow.sln` passes all tests.
- `frontend` builds cleanly (`npm run build`).
- Relevant Playwright E2E tests pass against the running backend + frontend.
- Permissions, audit logs, and version pinning are verified.
