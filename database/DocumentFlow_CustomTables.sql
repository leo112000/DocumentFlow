/* =====================================================================
   DocumentFlow — Bảng nghiệp vụ (SQL Server)
   Chạy SAU khi Migrator của ASP.NET Boilerplate đã tạo các bảng Abp*.
   Script dùng để tham khảo, review, chấm bài. Khi code thật, tạo bằng EF Core Migration.
   ===================================================================== */

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

/* ---------------------------------------------------------------------
   1. TEMPLATE & VERSION
   --------------------------------------------------------------------- */
CREATE TABLE dbo.DocumentTemplates (
    Id                          uniqueidentifier NOT NULL CONSTRAINT PK_DocumentTemplates PRIMARY KEY,
    Code                        nvarchar(50)     NOT NULL,
    Name                        nvarchar(256)    NOT NULL,
    Description                 nvarchar(1000)   NULL,
    IsActive                    bit              NOT NULL CONSTRAINT DF_DocumentTemplates_IsActive DEFAULT (1),
    CurrentPublishedVersionId   uniqueidentifier NULL,
    -- FullAudited
    CreationTime                datetime2        NOT NULL,
    CreatorUserId               bigint           NULL,
    LastModificationTime        datetime2        NULL,
    LastModifierUserId          bigint           NULL,
    IsDeleted                   bit              NOT NULL CONSTRAINT DF_DocumentTemplates_IsDeleted DEFAULT (0),
    DeleterUserId               bigint           NULL,
    DeletionTime                datetime2        NULL
);
CREATE UNIQUE INDEX UX_DocumentTemplates_Code ON dbo.DocumentTemplates(Code) WHERE IsDeleted = 0;
GO

CREATE TABLE dbo.TemplateVersions (
    Id                  uniqueidentifier NOT NULL CONSTRAINT PK_TemplateVersions PRIMARY KEY,
    TemplateId          uniqueidentifier NOT NULL CONSTRAINT FK_TemplateVersions_Template REFERENCES dbo.DocumentTemplates(Id),
    VersionNo           int              NOT NULL,
    Status              tinyint          NOT NULL CONSTRAINT DF_TemplateVersions_Status DEFAULT (0), -- 0 Draft,1 Published,2 Archived
    FormSchema          nvarchar(max)    NOT NULL,
    WorkflowDefinition  nvarchar(max)    NOT NULL,
    ChangeNote          nvarchar(1000)   NULL,
    PublishedTime       datetime2        NULL,
    PublisherUserId     bigint           NULL CONSTRAINT FK_TemplateVersions_Publisher REFERENCES dbo.AbpUsers(Id),
    RowVersion          rowversion       NOT NULL,
    CreationTime        datetime2        NOT NULL,
    CreatorUserId       bigint           NULL,
    LastModificationTime datetime2       NULL,
    LastModifierUserId  bigint           NULL,
    IsDeleted           bit              NOT NULL CONSTRAINT DF_TemplateVersions_IsDeleted DEFAULT (0),
    DeleterUserId       bigint           NULL,
    DeletionTime        datetime2        NULL,
    CONSTRAINT CK_TemplateVersions_Status     CHECK (Status IN (0,1,2)),
    CONSTRAINT CK_TemplateVersions_FormJson   CHECK (ISJSON(FormSchema) = 1),
    CONSTRAINT CK_TemplateVersions_FlowJson   CHECK (ISJSON(WorkflowDefinition) = 1),
    CONSTRAINT CK_TemplateVersions_Published  CHECK (Status = 0 OR PublishedTime IS NOT NULL)
);
CREATE UNIQUE INDEX UX_TemplateVersions_Template_Version ON dbo.TemplateVersions(TemplateId, VersionNo);
CREATE UNIQUE INDEX UX_TemplateVersions_OnePublished ON dbo.TemplateVersions(TemplateId) WHERE Status = 1 AND IsDeleted = 0;
CREATE UNIQUE INDEX UX_TemplateVersions_OneDraft     ON dbo.TemplateVersions(TemplateId) WHERE Status = 0 AND IsDeleted = 0;
GO

ALTER TABLE dbo.DocumentTemplates
  ADD CONSTRAINT FK_DocumentTemplates_CurrentVersion
  FOREIGN KEY (CurrentPublishedVersionId) REFERENCES dbo.TemplateVersions(Id);
GO

CREATE TRIGGER dbo.TR_TemplateVersions_Immutable ON dbo.TemplateVersions
AFTER UPDATE AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (
        SELECT 1 FROM inserted i JOIN deleted d ON d.Id = i.Id
        WHERE d.Status <> 0
          AND (i.FormSchema <> d.FormSchema OR i.WorkflowDefinition <> d.WorkflowDefinition OR i.VersionNo <> d.VersionNo)
    )
    BEGIN
        RAISERROR (N'Không được sửa nội dung phiên bản đã phát hành.', 16, 1);
        ROLLBACK TRANSACTION;
    END
END;
GO

/* ---------------------------------------------------------------------
   2. DOCUMENT
   --------------------------------------------------------------------- */
CREATE TABLE dbo.DocumentNumberSequences (
    TemplateId  uniqueidentifier NOT NULL CONSTRAINT FK_DocNumSeq_Template REFERENCES dbo.DocumentTemplates(Id),
    [Year]      int              NOT NULL,
    LastNumber  int              NOT NULL CONSTRAINT DF_DocNumSeq_Last DEFAULT (0),
    CONSTRAINT PK_DocumentNumberSequences PRIMARY KEY (TemplateId, [Year])
);
GO

CREATE TABLE dbo.Documents (
    Id                  uniqueidentifier NOT NULL CONSTRAINT PK_Documents PRIMARY KEY,
    DocumentNo          nvarchar(30)     NULL,
    TemplateId          uniqueidentifier NOT NULL CONSTRAINT FK_Documents_Template REFERENCES dbo.DocumentTemplates(Id),
    TemplateVersionId   uniqueidentifier NOT NULL CONSTRAINT FK_Documents_TemplateVersion REFERENCES dbo.TemplateVersions(Id),
    Title               nvarchar(500)    NOT NULL,
    Status              tinyint          NOT NULL CONSTRAINT DF_Documents_Status DEFAULT (0), -- 0 Draft,1 InProgress,2 Returned,3 Approved,4 Rejected,5 Cancelled
    Data                nvarchar(max)    NOT NULL CONSTRAINT DF_Documents_Data DEFAULT (N'{}'),
    CreatorOuId         bigint           NOT NULL CONSTRAINT FK_Documents_CreatorOu REFERENCES dbo.AbpOrganizationUnits(Id),
    CurrentStepName     nvarchar(256)    NULL,
    SubmitCount         int              NOT NULL CONSTRAINT DF_Documents_SubmitCount DEFAULT (0),
    SubmittedTime       datetime2        NULL,
    CompletedTime       datetime2        NULL,
    RowVersion          rowversion       NOT NULL,
    CreationTime        datetime2        NOT NULL,
    CreatorUserId       bigint           NOT NULL CONSTRAINT FK_Documents_Creator REFERENCES dbo.AbpUsers(Id),
    LastModificationTime datetime2       NULL,
    LastModifierUserId  bigint           NULL,
    IsDeleted           bit              NOT NULL CONSTRAINT DF_Documents_IsDeleted DEFAULT (0),
    DeleterUserId       bigint           NULL,
    DeletionTime        datetime2        NULL,
    CONSTRAINT CK_Documents_Status   CHECK (Status BETWEEN 0 AND 5),
    CONSTRAINT CK_Documents_DataJson CHECK (ISJSON(Data) = 1),
    CONSTRAINT CK_Documents_DeleteOnlyDraft CHECK (IsDeleted = 0 OR Status = 0),
    CONSTRAINT CK_Documents_NoWhenSubmitted CHECK (Status = 0 OR DocumentNo IS NOT NULL)
);
CREATE UNIQUE INDEX UX_Documents_DocumentNo     ON dbo.Documents(DocumentNo) WHERE DocumentNo IS NOT NULL;
CREATE INDEX IX_Documents_Creator_Status        ON dbo.Documents(CreatorUserId, Status, CreationTime DESC) WHERE IsDeleted = 0;
CREATE INDEX IX_Documents_Ou_Status             ON dbo.Documents(CreatorOuId, Status, SubmittedTime DESC) WHERE IsDeleted = 0;
CREATE INDEX IX_Documents_Template_Status       ON dbo.Documents(TemplateId, Status, SubmittedTime DESC) WHERE IsDeleted = 0;
GO

CREATE TABLE dbo.DocumentFieldValues (
    Id          bigint IDENTITY(1,1) NOT NULL CONSTRAINT PK_DocumentFieldValues PRIMARY KEY,
    DocumentId  uniqueidentifier NOT NULL CONSTRAINT FK_DocFieldValues_Document REFERENCES dbo.Documents(Id) ON DELETE CASCADE,
    FieldKey    nvarchar(100)    NOT NULL,
    NumberValue decimal(19,4)    NULL,
    DateValue   datetime2        NULL,
    TextValue   nvarchar(450)    NULL
);
CREATE UNIQUE INDEX UX_DocumentFieldValues_Doc_Key ON dbo.DocumentFieldValues(DocumentId, FieldKey);
CREATE INDEX IX_DocumentFieldValues_Key_Number ON dbo.DocumentFieldValues(FieldKey, NumberValue) INCLUDE (DocumentId) WHERE NumberValue IS NOT NULL;
CREATE INDEX IX_DocumentFieldValues_Key_Date   ON dbo.DocumentFieldValues(FieldKey, DateValue)   INCLUDE (DocumentId) WHERE DateValue IS NOT NULL;
CREATE INDEX IX_DocumentFieldValues_Key_Text   ON dbo.DocumentFieldValues(FieldKey, TextValue)   INCLUDE (DocumentId) WHERE TextValue IS NOT NULL;
GO

CREATE TABLE dbo.DocumentAttachments (
    Id           uniqueidentifier NOT NULL CONSTRAINT PK_DocumentAttachments PRIMARY KEY,
    DocumentId   uniqueidentifier NULL CONSTRAINT FK_DocAttachments_Document REFERENCES dbo.Documents(Id),
    FieldKey     nvarchar(100)    NULL,
    RowIndex     int              NULL,
    ColumnKey    nvarchar(100)    NULL,
    FileName     nvarchar(260)    NOT NULL,
    ContentType  nvarchar(128)    NOT NULL,
    SizeBytes    bigint           NOT NULL,
    StoragePath  nvarchar(500)    NOT NULL,
    CreationTime datetime2        NOT NULL,
    CreatorUserId bigint          NOT NULL CONSTRAINT FK_DocAttachments_Creator REFERENCES dbo.AbpUsers(Id),
    IsDeleted    bit              NOT NULL CONSTRAINT DF_DocAttachments_IsDeleted DEFAULT (0),
    DeleterUserId bigint          NULL,
    DeletionTime datetime2        NULL,
    CONSTRAINT CK_DocAttachments_Size CHECK (SizeBytes > 0)
);
CREATE INDEX IX_DocumentAttachments_Document ON dbo.DocumentAttachments(DocumentId) WHERE IsDeleted = 0;
CREATE INDEX IX_DocumentAttachments_Orphan   ON dbo.DocumentAttachments(CreationTime) WHERE DocumentId IS NULL;
GO

/* ---------------------------------------------------------------------
   3. DELEGATION (tạo trước vì WorkflowTaskAssignees tham chiếu)
   --------------------------------------------------------------------- */
CREATE TABLE dbo.Delegations (
    Id           uniqueidentifier NOT NULL CONSTRAINT PK_Delegations PRIMARY KEY,
    FromUserId   bigint           NOT NULL CONSTRAINT FK_Delegations_From REFERENCES dbo.AbpUsers(Id),
    ToUserId     bigint           NOT NULL CONSTRAINT FK_Delegations_To   REFERENCES dbo.AbpUsers(Id),
    StartTime    datetime2        NOT NULL,
    EndTime      datetime2        NOT NULL,
    TemplateId   uniqueidentifier NULL CONSTRAINT FK_Delegations_Template REFERENCES dbo.DocumentTemplates(Id),
    Reason       nvarchar(500)    NULL,
    IsActive     bit              NOT NULL CONSTRAINT DF_Delegations_IsActive DEFAULT (1),
    CreationTime datetime2        NOT NULL,
    CreatorUserId bigint          NULL,
    LastModificationTime datetime2 NULL,
    LastModifierUserId bigint     NULL,
    IsDeleted    bit              NOT NULL CONSTRAINT DF_Delegations_IsDeleted DEFAULT (0),
    DeleterUserId bigint          NULL,
    DeletionTime datetime2        NULL,
    CONSTRAINT CK_Delegations_NotSelf   CHECK (FromUserId <> ToUserId),
    CONSTRAINT CK_Delegations_TimeRange CHECK (EndTime > StartTime)
);
CREATE INDEX IX_Delegations_From_Active ON dbo.Delegations(FromUserId, StartTime, EndTime) INCLUDE (ToUserId, TemplateId) WHERE IsActive = 1 AND IsDeleted = 0;
CREATE INDEX IX_Delegations_To          ON dbo.Delegations(ToUserId) WHERE IsDeleted = 0;
GO

/* ---------------------------------------------------------------------
   4. WORKFLOW RUNTIME
   --------------------------------------------------------------------- */
CREATE TABLE dbo.WorkflowInstances (
    Id                uniqueidentifier NOT NULL CONSTRAINT PK_WorkflowInstances PRIMARY KEY,
    DocumentId        uniqueidentifier NOT NULL CONSTRAINT FK_WfInstances_Document REFERENCES dbo.Documents(Id),
    TemplateVersionId uniqueidentifier NOT NULL CONSTRAINT FK_WfInstances_Version  REFERENCES dbo.TemplateVersions(Id),
    RoundNo           int              NOT NULL,
    Status            tinyint          NOT NULL CONSTRAINT DF_WfInstances_Status DEFAULT (0), -- 0 Running,1 Completed,2 Rejected,3 Returned,4 Cancelled
    StartedTime       datetime2        NOT NULL,
    EndedTime         datetime2        NULL,
    RowVersion        rowversion       NOT NULL,
    CONSTRAINT CK_WfInstances_Status CHECK (Status BETWEEN 0 AND 4)
);
CREATE UNIQUE INDEX UX_WorkflowInstances_Doc_Round  ON dbo.WorkflowInstances(DocumentId, RoundNo);
CREATE UNIQUE INDEX UX_WorkflowInstances_OneRunning ON dbo.WorkflowInstances(DocumentId) WHERE Status = 0;
GO

CREATE TABLE dbo.ExecutionTokens (
    Id            uniqueidentifier NOT NULL CONSTRAINT PK_ExecutionTokens PRIMARY KEY,
    InstanceId    uniqueidentifier NOT NULL CONSTRAINT FK_ExecTokens_Instance REFERENCES dbo.WorkflowInstances(Id),
    NodeId        nvarchar(64)     NOT NULL,
    ParentTokenId uniqueidentifier NULL CONSTRAINT FK_ExecTokens_Parent REFERENCES dbo.ExecutionTokens(Id),
    SplitNodeId   nvarchar(64)     NULL,
    Status        tinyint          NOT NULL CONSTRAINT DF_ExecTokens_Status DEFAULT (0), -- 0 Active,1 Waiting,2 Completed,3 Cancelled
    CreationTime  datetime2        NOT NULL,
    CompletedTime datetime2        NULL,
    CONSTRAINT CK_ExecTokens_Status CHECK (Status BETWEEN 0 AND 3)
);
CREATE INDEX IX_ExecutionTokens_Instance_Status ON dbo.ExecutionTokens(InstanceId, Status) INCLUDE (NodeId, SplitNodeId);
GO

CREATE TABLE dbo.WorkflowTasks (
    Id            uniqueidentifier NOT NULL CONSTRAINT PK_WorkflowTasks PRIMARY KEY,
    InstanceId    uniqueidentifier NOT NULL CONSTRAINT FK_WfTasks_Instance REFERENCES dbo.WorkflowInstances(Id),
    DocumentId    uniqueidentifier NOT NULL CONSTRAINT FK_WfTasks_Document REFERENCES dbo.Documents(Id),
    TokenId       uniqueidentifier NOT NULL CONSTRAINT FK_WfTasks_Token    REFERENCES dbo.ExecutionTokens(Id),
    NodeId        nvarchar(64)     NOT NULL,
    StepName      nvarchar(256)    NOT NULL,
    ApprovalMode  tinyint          NOT NULL CONSTRAINT DF_WfTasks_Mode DEFAULT (0),   -- 0 Any,1 All
    Status        tinyint          NOT NULL CONSTRAINT DF_WfTasks_Status DEFAULT (0), -- 0 Pending,1 Approved,2 Returned,3 Rejected,4 Cancelled
    DueTime       datetime2        NULL,
    CreationTime  datetime2        NOT NULL,
    CompletedTime datetime2        NULL,
    RowVersion    rowversion       NOT NULL,
    CONSTRAINT CK_WfTasks_Mode   CHECK (ApprovalMode IN (0,1)),
    CONSTRAINT CK_WfTasks_Status CHECK (Status BETWEEN 0 AND 4),
    CONSTRAINT CK_WfTasks_Done   CHECK (Status = 0 OR CompletedTime IS NOT NULL)
);
CREATE INDEX IX_WorkflowTasks_Document        ON dbo.WorkflowTasks(DocumentId, CreationTime);
CREATE INDEX IX_WorkflowTasks_Instance_Status ON dbo.WorkflowTasks(InstanceId, Status);
CREATE UNIQUE INDEX UX_WorkflowTasks_Token_Pending ON dbo.WorkflowTasks(TokenId) WHERE Status = 0;
GO

CREATE TABLE dbo.WorkflowTaskAssignees (
    Id             bigint IDENTITY(1,1) NOT NULL CONSTRAINT PK_WorkflowTaskAssignees PRIMARY KEY,
    TaskId         uniqueidentifier NOT NULL CONSTRAINT FK_WfAssignees_Task REFERENCES dbo.WorkflowTasks(Id) ON DELETE CASCADE,
    UserId         bigint           NOT NULL CONSTRAINT FK_WfAssignees_User     REFERENCES dbo.AbpUsers(Id),
    OriginalUserId bigint           NULL     CONSTRAINT FK_WfAssignees_Original REFERENCES dbo.AbpUsers(Id),
    DelegationId   uniqueidentifier NULL     CONSTRAINT FK_WfAssignees_Delegation REFERENCES dbo.Delegations(Id),
    Action         tinyint          NULL, -- 1 Approved,2 Returned,3 Rejected
    Comment        nvarchar(2000)   NULL,
    ActedTime      datetime2        NULL,
    CONSTRAINT CK_WfAssignees_Action    CHECK (Action IS NULL OR Action IN (1,2,3)),
    CONSTRAINT CK_WfAssignees_ActedPair CHECK ((Action IS NULL AND ActedTime IS NULL) OR (Action IS NOT NULL AND ActedTime IS NOT NULL)),
    CONSTRAINT CK_WfAssignees_Delegated CHECK ((OriginalUserId IS NULL AND DelegationId IS NULL) OR (OriginalUserId IS NOT NULL AND DelegationId IS NOT NULL))
);
CREATE UNIQUE INDEX UX_WorkflowTaskAssignees_Task_User ON dbo.WorkflowTaskAssignees(TaskId, UserId);
CREATE INDEX IX_WorkflowTaskAssignees_User_Pending     ON dbo.WorkflowTaskAssignees(UserId) INCLUDE (TaskId, OriginalUserId) WHERE ActedTime IS NULL;
CREATE INDEX IX_WorkflowTaskAssignees_User_Done        ON dbo.WorkflowTaskAssignees(UserId, ActedTime DESC) INCLUDE (TaskId) WHERE ActedTime IS NOT NULL;
GO

/* ---------------------------------------------------------------------
   5. HISTORY (append-only)
   --------------------------------------------------------------------- */
CREATE TABLE dbo.DocumentHistories (
    Id               bigint IDENTITY(1,1) NOT NULL CONSTRAINT PK_DocumentHistories PRIMARY KEY,
    DocumentId       uniqueidentifier NOT NULL CONSTRAINT FK_DocHistories_Document REFERENCES dbo.Documents(Id),
    InstanceId       uniqueidentifier NULL     CONSTRAINT FK_DocHistories_Instance REFERENCES dbo.WorkflowInstances(Id),
    TaskId           uniqueidentifier NULL     CONSTRAINT FK_DocHistories_Task     REFERENCES dbo.WorkflowTasks(Id),
    NodeId           nvarchar(64)     NULL,
    StepName         nvarchar(256)    NULL,
    Action           tinyint          NOT NULL, -- 0 Created,1 Updated,2 Submitted,3 Approved,4 Returned,5 Rejected,6 Cancelled,7 StepStarted,8 Completed,9 Resubmitted
    ActorUserId      bigint           NULL     CONSTRAINT FK_DocHistories_Actor  REFERENCES dbo.AbpUsers(Id), -- NULL = hệ thống
    OnBehalfOfUserId bigint           NULL     CONSTRAINT FK_DocHistories_Behalf REFERENCES dbo.AbpUsers(Id),
    Comment          nvarchar(2000)   NULL,
    DataSnapshot     nvarchar(max)    NULL,
    CreationTime     datetime2        NOT NULL,
    CONSTRAINT CK_DocHistories_Action   CHECK (Action BETWEEN 0 AND 9),
    CONSTRAINT CK_DocHistories_Snapshot CHECK (DataSnapshot IS NULL OR ISJSON(DataSnapshot) = 1)
);
CREATE INDEX IX_DocumentHistories_Document ON dbo.DocumentHistories(DocumentId, Id);
GO

CREATE TRIGGER dbo.TR_DocumentHistories_AppendOnly ON dbo.DocumentHistories
INSTEAD OF UPDATE, DELETE AS
BEGIN
    RAISERROR (N'DocumentHistories là bảng chỉ ghi thêm, không được sửa/xóa.', 16, 1);
    ROLLBACK TRANSACTION;
END;
GO

/* ---------------------------------------------------------------------
   6. IDEMPOTENCY
   --------------------------------------------------------------------- */
CREATE TABLE dbo.IdempotencyRecords (
    Id             bigint IDENTITY(1,1) NOT NULL CONSTRAINT PK_IdempotencyRecords PRIMARY KEY,
    [Key]          nvarchar(100)    NOT NULL,
    UserId         bigint           NOT NULL CONSTRAINT FK_Idempotency_User REFERENCES dbo.AbpUsers(Id),
    RequestPath    nvarchar(256)    NOT NULL,
    ResponseStatus int              NOT NULL,
    ResponseBody   nvarchar(max)    NULL,
    CreationTime   datetime2        NOT NULL
);
CREATE UNIQUE INDEX UX_IdempotencyRecords_Key_User ON dbo.IdempotencyRecords([Key], UserId);
CREATE INDEX IX_IdempotencyRecords_Created ON dbo.IdempotencyRecords(CreationTime);
GO

/* ---------------------------------------------------------------------
   7. VIEW TIỆN ÍCH — Inbox "Việc cần xử lý"
   --------------------------------------------------------------------- */
CREATE VIEW dbo.vw_MyPendingTasks AS
SELECT  a.UserId,
        a.OriginalUserId,
        t.Id            AS TaskId,
        t.StepName,
        t.CreationTime  AS AssignedTime,
        t.DueTime,
        d.Id            AS DocumentId,
        d.DocumentNo,
        d.Title,
        d.TemplateId,
        d.CreatorUserId,
        d.CreatorOuId
FROM dbo.WorkflowTaskAssignees a
JOIN dbo.WorkflowTasks t ON t.Id = a.TaskId AND t.Status = 0
JOIN dbo.Documents d     ON d.Id = t.DocumentId AND d.IsDeleted = 0
WHERE a.ActedTime IS NULL;
GO
