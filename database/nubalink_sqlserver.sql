/* ============================================================================
   NubaLink - Script de Base de Datos para Microsoft SQL Server (T-SQL)
   Compatible con SQL Server 2016 / 2019 / 2022 / Express
   ============================================================================ */

-- 1. Crear Base de Datos (si no existe)
IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'NubaLinkDB')
BEGIN
    CREATE DATABASE NubaLinkDB;
END
GO

USE NubaLinkDB;
GO

-- 2. Tabla Principal: Tickets
IF OBJECT_ID(N'dbo.Tickets', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Tickets (
        Id                VARCHAR(30)   NOT NULL PRIMARY KEY,           -- Ej: TIC-101
        Title             NVARCHAR(250) NOT NULL,                       -- Título del ticket
        Description       NVARCHAR(MAX) NULL,                           -- Descripción detallada
        Status            VARCHAR(20)   NOT NULL DEFAULT 'to_work',     -- to_work, progress, review, completed
        StatusLabel       NVARCHAR(50)  NULL,                           -- Por Hacer, En Progreso, En Revisión, Completado
        Priority          VARCHAR(20)   NOT NULL DEFAULT 'normal',      -- low, normal, high, urgent
        PriorityLabel     NVARCHAR(50)  NULL,                           -- Baja, Media, Alta, Urgente
        Space             NVARCHAR(100) NOT NULL,                       -- Tecnología & TI, Operaciones, Finanzas & Facturas, Soporte al Cliente
        Reporter          NVARCHAR(150) NOT NULL,                       -- Nombre del solicitante
        RequesterArea     NVARCHAR(150) NULL,                           -- Área del solicitante
        RequesterPosition NVARCHAR(150) NULL,                           -- Puesto del solicitante
        RequesterEmail    NVARCHAR(200) NULL,                           -- Correo electrónico del solicitante
        Responsables      NVARCHAR(500) NULL,                           -- Lista separada por comas (ej: "OJEAN, MLOPEZ")
        PrimaryAssignee   NVARCHAR(100) NULL,                           -- Responsable principal (ej: "OJEAN")
        DueDate           DATE          NOT NULL,                       -- Fecha límite / solicitada
        CreatedDate       DATE          NOT NULL DEFAULT CAST(GETDATE() AS DATE),
        UserRole          VARCHAR(20)   NULL,                           -- admin, requester
        ModifiedBy        NVARCHAR(150) NULL,                           -- Último usuario que modificó
        LastAction        VARCHAR(50)   NULL,                           -- create, status_update, assignee_update
        CreatedAt         DATETIME2     NOT NULL DEFAULT GETDATE(),
        UpdatedAt         DATETIME2     NOT NULL DEFAULT GETDATE(),
        CompletedAt       DATETIME2     NULL,

        CONSTRAINT CK_Tickets_Status CHECK (Status IN ('to_work', 'todo', 'progress', 'review', 'completed')),
        CONSTRAINT CK_Tickets_Priority CHECK (Priority IN ('low', 'normal', 'high', 'urgent'))
    );

    CREATE INDEX IX_Tickets_Status ON dbo.Tickets(Status);
    CREATE INDEX IX_Tickets_Priority ON dbo.Tickets(Priority);
    CREATE INDEX IX_Tickets_DueDate ON dbo.Tickets(DueDate);
    CREATE INDEX IX_Tickets_Reporter ON dbo.Tickets(Reporter);
END
GO

-- 3. Tabla Hija: Responsables por Ticket (Relación 1 a muchos)
IF OBJECT_ID(N'dbo.TicketAssignees', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.TicketAssignees (
        Id             INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        TicketId       VARCHAR(30)       NOT NULL,
        AssigneeName   NVARCHAR(100)     NOT NULL,
        AvatarInitials VARCHAR(5)        NOT NULL,
        AssignedAt     DATETIME2         NOT NULL DEFAULT GETDATE(),

        CONSTRAINT FK_TicketAssignees_Tickets FOREIGN KEY (TicketId)
            REFERENCES dbo.Tickets(Id) ON DELETE CASCADE
    );

    CREATE INDEX IX_TicketAssignees_TicketId ON dbo.TicketAssignees(TicketId);
    CREATE INDEX IX_TicketAssignees_AssigneeName ON dbo.TicketAssignees(AssigneeName);
END
GO

-- 4. Tabla Hija: Comentarios por Ticket
IF OBJECT_ID(N'dbo.TicketComments', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.TicketComments (
        Id          INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        TicketId    VARCHAR(30)       NOT NULL,
        Author      NVARCHAR(150)     NOT NULL,
        CommentText NVARCHAR(MAX)     NOT NULL,
        DisplayTime NVARCHAR(60)      NULL,
        CreatedAt   DATETIME2         NOT NULL DEFAULT GETDATE(),

        CONSTRAINT FK_TicketComments_Tickets FOREIGN KEY (TicketId)
            REFERENCES dbo.Tickets(Id) ON DELETE CASCADE
    );

    CREATE INDEX IX_TicketComments_TicketId ON dbo.TicketComments(TicketId);
END
GO

-- 5. Tabla de Historial / Auditoría de Eventos (Webhooks n8n)
IF OBJECT_ID(N'dbo.TicketHistory', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.TicketHistory (
        Id             INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        TicketId       VARCHAR(30)       NOT NULL,
        ActionType     VARCHAR(50)       NOT NULL, -- create, status_update, assignee_update
        PreviousStatus VARCHAR(20)       NULL,
        NewStatus      VARCHAR(20)       NULL,
        ModifiedBy     NVARCHAR(150)     NULL,
        Details        NVARCHAR(MAX)     NULL,
        CreatedAt      DATETIME2         NOT NULL DEFAULT GETDATE(),

        CONSTRAINT FK_TicketHistory_Tickets FOREIGN KEY (TicketId)
            REFERENCES dbo.Tickets(Id) ON DELETE CASCADE
    );

    CREATE INDEX IX_TicketHistory_TicketId ON dbo.TicketHistory(TicketId);
    CREATE INDEX IX_TicketHistory_CreatedAt ON dbo.TicketHistory(CreatedAt);
END
GO

-- 6. Procedimiento Almacenado para Insertar o Actualizar desde n8n (Upsert + Historial)
CREATE OR ALTER PROCEDURE dbo.sp_UpsertTicketFromWebhook
    @Id                VARCHAR(30),
    @Title             NVARCHAR(250),
    @Description       NVARCHAR(MAX) = NULL,
    @Status            VARCHAR(20)   = 'to_work',
    @StatusLabel       NVARCHAR(50)  = NULL,
    @Priority          VARCHAR(20)   = 'normal',
    @PriorityLabel     NVARCHAR(50)  = NULL,
    @Space             NVARCHAR(100) = N'Tecnología & TI',
    @Reporter          NVARCHAR(150),
    @RequesterArea     NVARCHAR(150) = NULL,
    @RequesterPosition NVARCHAR(150) = NULL,
    @RequesterEmail    NVARCHAR(200) = NULL,
    @Responsables      NVARCHAR(500) = NULL,
    @PrimaryAssignee   NVARCHAR(100) = NULL,
    @DueDate           DATE,
    @CreatedDate       DATE          = NULL,
    @UserRole          VARCHAR(20)   = NULL,
    @ModifiedBy        NVARCHAR(150) = NULL,
    @ActionType        VARCHAR(50)   = 'create',
    @PreviousStatus    VARCHAR(20)   = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF @CreatedDate IS NULL
        SET @CreatedDate = CAST(GETDATE() AS DATE);

    IF EXISTS (SELECT 1 FROM dbo.Tickets WHERE Id = @Id)
    BEGIN
        UPDATE dbo.Tickets
        SET
            Title             = @Title,
            Description       = @Description,
            Status            = @Status,
            StatusLabel       = COALESCE(@StatusLabel, StatusLabel),
            Priority          = @Priority,
            PriorityLabel     = COALESCE(@PriorityLabel, PriorityLabel),
            Space             = @Space,
            Reporter          = @Reporter,
            RequesterArea     = COALESCE(@RequesterArea, RequesterArea),
            RequesterPosition = COALESCE(@RequesterPosition, RequesterPosition),
            RequesterEmail    = COALESCE(@RequesterEmail, RequesterEmail),
            Responsables      = @Responsables,
            PrimaryAssignee   = @PrimaryAssignee,
            DueDate           = @DueDate,
            UserRole          = COALESCE(@UserRole, UserRole),
            ModifiedBy        = @ModifiedBy,
            LastAction        = @ActionType,
            UpdatedAt         = GETDATE(),
            CompletedAt       = CASE WHEN @Status = 'completed' AND CompletedAt IS NULL THEN GETDATE() ELSE CompletedAt END
        WHERE Id = @Id;
    END
    ELSE
    BEGIN
        INSERT INTO dbo.Tickets (
            Id, Title, Description, Status, StatusLabel, Priority, PriorityLabel,
            Space, Reporter, RequesterArea, RequesterPosition, RequesterEmail,
            Responsables, PrimaryAssignee, DueDate, CreatedDate, UserRole,
            ModifiedBy, LastAction, CreatedAt, UpdatedAt, CompletedAt
        )
        VALUES (
            @Id, @Title, @Description, @Status, @StatusLabel, @Priority, @PriorityLabel,
            @Space, @Reporter, @RequesterArea, @RequesterPosition, @RequesterEmail,
            @Responsables, @PrimaryAssignee, @DueDate, @CreatedDate, @UserRole,
            @ModifiedBy, @ActionType, GETDATE(), GETDATE(),
            CASE WHEN @Status = 'completed' THEN GETDATE() ELSE NULL END
        );
    END

    -- Registrar evento en el historial
    INSERT INTO dbo.TicketHistory (TicketId, ActionType, PreviousStatus, NewStatus, ModifiedBy, Details)
    VALUES (
        @Id,
        @ActionType,
        @PreviousStatus,
        @Status,
        @ModifiedBy,
        CONCAT(N'Responsables: ', COALESCE(@Responsables, N'Sin asignar'))
    );
END
GO
