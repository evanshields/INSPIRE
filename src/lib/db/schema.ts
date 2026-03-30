import {
  pgTable,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// ========================================
// QUICK APPLICATIONS (Tier 1 — Quick App)
// ========================================
export const quickApplications = pgTable(
  "quick_applications",
  {
    id: varchar("id")
      .primaryKey()
      .default(sql`'QA-' || UPPER(SUBSTRING(gen_random_uuid()::text, 1, 8))`),
    fullName: text("full_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    loanType: text("loan_type").notNull(),
    propertyState: text("property_state").notNull(),
    propertyValue: text("property_value").notNull(),
    financingNeeded: text("financing_needed").notNull(),
    experienceLevel: text("experience_level").notNull(),
    closingTimeline: text("closing_timeline").notNull(),
    entityName: text("entity_name"),
    propertyAddress: text("property_address"),
    propertyAddress2: text("property_address_2"),
    propertyCity: text("property_city"),
    propertyZip: text("property_zip"),
    rehabBudget: text("rehab_budget"),
    constructionBudget: text("construction_budget"),
    arv: text("arv"),
    monthlyRent: text("monthly_rent"),
    estimatedInsurance: text("estimated_insurance"),
    monthlyHoa: text("monthly_hoa"),
    creditScoreRange: text("credit_score_range"),
    // Pre-approval PII (collected post-submission)
    ssn: text("ssn"), // encrypted at rest
    dob: text("dob"),
    guarantorAddress: text("guarantor_address"),
    guarantorCity: text("guarantor_city"),
    guarantorState: text("guarantor_state"),
    guarantorZip: text("guarantor_zip"),
    preApprovalDecision: text("pre_approval_decision"), // approved | not_approved | in_review
    linkedPrequalId: varchar("linked_prequal_id"),
    linkedFullAppId: varchar("linked_full_app_id"),
    score: integer("score"),
    decision: text("decision"),
    status: text("status").notNull().default("submitted"),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    utmTerm: text("utm_term"),
    utmContent: text("utm_content"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_quick_apps_email").on(table.email),
    index("idx_quick_apps_status").on(table.status),
    index("idx_quick_apps_created").on(table.createdAt),
  ]
);

// ========================================
// PRE-APPROVAL APPLICATIONS (Tier 2 — Pre-Qual)
// ========================================
export const preapprovalApplications = pgTable(
  "preapproval_applications",
  {
    id: varchar("id")
      .primaryKey()
      .default(
        sql`'USDV-' || UPPER(SUBSTRING(gen_random_uuid()::text, 1, 8))`
      ),
    firstName: text("first_name"),
    lastName: text("last_name"),
    email: text("email"),
    phone: text("phone"),
    loanDetails: jsonb("loan_details"),
    propertyInfo: jsonb("property_info"),
    entityInfo: jsonb("entity_info"),
    assets: jsonb("assets"),
    guarantors: jsonb("guarantors"),
    additionalComments: text("additional_comments"),
    termsAccepted: text("terms_accepted"),
    status: text("status").notNull().default("draft"),
    statusReason: text("status_reason"),
    currentStep: integer("current_step").notNull().default(0),
    decision: text("decision"),
    decisionReason: text("decision_reason"),
    score: integer("score"),
    adminNotes: text("admin_notes"),
    assignedTo: text("assigned_to"),
    lastContactedAt: timestamp("last_contacted_at"),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    utmTerm: text("utm_term"),
    utmContent: text("utm_content"),
    refSource: text("ref_source"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_preapproval_email").on(table.email),
    index("idx_preapproval_status").on(table.status),
    index("idx_preapproval_created").on(table.createdAt),
  ]
);

// ========================================
// FULL APPLICATIONS (Tier 3 — Comprehensive)
// ========================================
export const fullApplications = pgTable(
  "full_applications",
  {
    id: varchar("id")
      .primaryKey()
      .default(
        sql`'USDV-FA-' || UPPER(SUBSTRING(gen_random_uuid()::text, 1, 8))`
      ),
    linkedPrequalId: varchar("linked_prequal_id"),
    linkedQuickAppId: varchar("linked_quick_app_id"),
    status: text("status").notNull().default("draft"),
    currentSection: integer("current_section").notNull().default(0),
    loanType: text("loan_type"),
    entityInfo: jsonb("entity_info"),
    ownershipStructure: jsonb("ownership_structure"),
    primaryGuarantor: jsonb("primary_guarantor"),
    additionalGuarantors: jsonb("additional_guarantors"),
    backgroundAnswers: jsonb("background_answers"),
    financialStatement: jsonb("financial_statement"),
    financialStatementFile: text("financial_statement_file"),
    experience: jsonb("experience"),
    sreoOwned: jsonb("sreo_owned"),
    sreoSold: jsonb("sreo_sold"),
    trackRecordFile: text("track_record_file"),
    properties: jsonb("properties"),
    scopeOfWork: jsonb("scope_of_work"),
    scopeOfWorkFiles: jsonb("scope_of_work_files"),
    thirdPartyContacts: jsonb("third_party_contacts"),
    documents: jsonb("documents"),
    certificationSigned: boolean("certification_signed").default(false),
    creditAuthSigned: boolean("credit_auth_signed").default(false),
    signatureName: text("signature_name"),
    signatureDate: timestamp("signature_date"),
    adminNotes: text("admin_notes"),
    assignedTo: text("assigned_to"),
    submittedAt: timestamp("submitted_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_full_apps_status").on(table.status),
    index("idx_full_apps_created").on(table.createdAt),
    index("idx_full_apps_prequal").on(table.linkedPrequalId),
    index("idx_full_apps_quickapp").on(table.linkedQuickAppId),
  ]
);

// ========================================
// BORROWER LEADS (legacy lead capture)
// ========================================
export const borrowerLeads = pgTable(
  "borrower_leads",
  {
    id: varchar("id")
      .primaryKey()
      .default(
        sql`'LEAD-' || UPPER(SUBSTRING(gen_random_uuid()::text, 1, 8))`
      ),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    propertyType: text("property_type").notNull(),
    loanAmount: text("loan_amount").notNull(),
    propertyAddress: text("property_address"),
    timeline: text("timeline"),
    message: text("message"),
    formType: text("form_type").notNull(),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    utmTerm: text("utm_term"),
    utmContent: text("utm_content"),
    refSource: text("ref_source"),
    honeypot: text("honeypot"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_borrower_leads_email").on(table.email),
    index("idx_borrower_leads_created").on(table.createdAt),
  ]
);

// ========================================
// ADMIN USERS
// ========================================
export const adminUsers = pgTable(
  "admin_users",
  {
    id: varchar("id")
      .primaryKey()
      .default(sql`gen_random_uuid()::text`),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    firstName: text("first_name"),
    lastName: text("last_name"),
    role: text("role").notNull().default("admin"),
    isActive: text("is_active").notNull().default("true"),
    lastLoginAt: timestamp("last_login_at"),
    lastLoginIp: text("last_login_ip"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("idx_admin_users_email").on(table.email)]
);

// ========================================
// ADMIN SESSIONS (not in original SQL — needed for auth)
// ========================================
export const adminSessions = pgTable("admin_sessions", {
  id: varchar("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  email: text("email").notNull(),
  role: text("role").notNull(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  expiresAt: timestamp("expires_at").notNull(),
});

// ========================================
// BORROWER SESSIONS (Magic Link Auth)
// ========================================
export const borrowerSessions = pgTable(
  "borrower_sessions",
  {
    id: varchar("id")
      .primaryKey()
      .default(sql`gen_random_uuid()::text`),
    email: text("email").notNull(),
    token: varchar("token").notNull().unique(),
    isUsed: boolean("is_used").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    expiresAt: timestamp("expires_at").notNull(),
  },
  (table) => [
    index("idx_borrower_sessions_token").on(table.token),
    index("idx_borrower_sessions_email").on(table.email),
  ]
);

// ========================================
// ACTIVITY LOGS (Audit Trail)
// ========================================
export const activityLogs = pgTable(
  "activity_logs",
  {
    id: varchar("id")
      .primaryKey()
      .default(sql`gen_random_uuid()::text`),
    applicationId: varchar("application_id").notNull(),
    activityType: text("activity_type").notNull(),
    description: text("description").notNull(),
    previousValue: jsonb("previous_value"),
    newValue: jsonb("new_value"),
    performedBy: text("performed_by"),
    performedByName: text("performed_by_name"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_activity_logs_app").on(table.applicationId),
    index("idx_activity_logs_created").on(table.createdAt),
  ]
);

// ========================================
// CRON JOB RUNS (Scheduled Task History)
// ========================================
export const cronJobRuns = pgTable(
  "cron_job_runs",
  {
    id: varchar("id")
      .primaryKey()
      .default(sql`gen_random_uuid()::text`),
    jobName: text("job_name").notNull(),
    status: text("status").notNull().default("running"), // running | success | error
    result: jsonb("result"),
    error: text("error"),
    durationMs: integer("duration_ms"),
    startedAt: timestamp("started_at").notNull().defaultNow(),
    completedAt: timestamp("completed_at"),
  },
  (table) => [
    index("idx_cron_runs_job").on(table.jobName),
    index("idx_cron_runs_started").on(table.startedAt),
  ]
);

// ─── Documents ────────────────────────────────────────────────────────────────

export const documents = pgTable(
  "documents",
  {
    id: varchar("id")
      .primaryKey()
      .default(sql`'DOC-' || UPPER(SUBSTRING(gen_random_uuid()::text, 1, 8))`),
    dealId: varchar("deal_id").notNull(),
    dealType: text("deal_type").notNull(), // quick | prequal | full
    filename: text("filename").notNull(),
    originalFilename: text("original_filename").notNull(),
    fileUrl: text("file_url"),
    driveFileId: text("drive_file_id"),
    driveFolderId: text("drive_folder_id"),
    fileSize: integer("file_size"),
    mimeType: text("mime_type"),
    uploadedBy: text("uploaded_by"),
    uploadedByName: text("uploaded_by_name"),
    uploadMethod: text("upload_method").notNull().default("admin"),
    category: text("category"),
    documentType: text("document_type"),
    classificationConfidence: integer("classification_confidence"),
    extractedData: jsonb("extracted_data"),
    expirationDate: timestamp("expiration_date"),
    version: integer("version").notNull().default(1),
    isCurrentVersion: boolean("is_current_version").notNull().default(true),
    status: text("status").notNull().default("pending"),
    rejectionReason: text("rejection_reason"),
    rejectionNotes: text("rejection_notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_documents_deal").on(table.dealId),
    index("idx_documents_category").on(table.category),
    index("idx_documents_status").on(table.status),
    index("idx_documents_created").on(table.createdAt),
  ]
);

export const uploadTokens = pgTable(
  "upload_tokens",
  {
    id: varchar("id")
      .primaryKey()
      .default(sql`gen_random_uuid()::text`),
    dealId: varchar("deal_id").notNull(),
    dealType: text("deal_type").notNull(),
    token: varchar("token").notNull().unique(),
    label: text("label"),
    allowedCategories: jsonb("allowed_categories"),
    createdBy: text("created_by").notNull(),
    maxUploads: integer("max_uploads").default(50),
    uploadCount: integer("upload_count").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    expiresAt: timestamp("expires_at").notNull(),
  },
  (table) => [
    index("idx_upload_tokens_token").on(table.token),
    index("idx_upload_tokens_deal").on(table.dealId),
  ]
);

// ─── Checklist Items (Document Needs List) ───────────────────────────────────

export const checklistItems = pgTable(
  "checklist_items",
  {
    id: varchar("id")
      .primaryKey()
      .default(sql`'CHK-' || UPPER(SUBSTRING(gen_random_uuid()::text, 1, 8))`),
    dealId: varchar("deal_id").notNull(),
    dealType: text("deal_type").notNull(),
    itemKey: text("item_key").notNull(),
    label: text("label").notNull(),
    source: text("source").notNull(), // 'borrower' | 'internal'
    group: text("group_name").notNull(),
    category: text("category"), // maps to documents.category
    required: boolean("required").notNull().default(true),
    status: text("status").notNull().default("missing"),
    documentId: varchar("document_id"),
    currencyDays: integer("currency_days"),
    expiresAt: timestamp("expires_at"),
    requestedAt: timestamp("requested_at"),
    orderedAt: timestamp("ordered_at"),
    receivedAt: timestamp("received_at"),
    approvedAt: timestamp("approved_at"),
    vendorName: text("vendor_name"),
    vendorNotes: text("vendor_notes"),
    notes: text("notes"),
    conditional: text("conditional"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_checklist_deal").on(table.dealId),
    index("idx_checklist_source").on(table.source),
    index("idx_checklist_status").on(table.status),
  ]
);

export const checklistRequests = pgTable(
  "checklist_requests",
  {
    id: varchar("id")
      .primaryKey()
      .default(sql`'REQ-' || UPPER(SUBSTRING(gen_random_uuid()::text, 1, 8))`),
    dealId: varchar("deal_id").notNull(),
    recipientEmail: text("recipient_email").notNull(),
    recipientName: text("recipient_name"),
    itemIds: jsonb("item_ids").notNull(),
    channel: text("channel").notNull().default("email"),
    messageId: text("message_id"),
    sentBy: text("sent_by"),
    sentByName: text("sent_by_name"),
    sentAt: timestamp("sent_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_checklist_requests_deal").on(table.dealId),
  ]
);

// ─── Deals (Pipeline) ────────────────────────────────────────────────────────

export const deals = pgTable(
  "deals",
  {
    id: varchar("id")
      .primaryKey()
      .default(sql`'DEAL-' || UPPER(SUBSTRING(gen_random_uuid()::text, 1, 8))`),
    quickAppId: varchar("quick_app_id"),
    prequalId: varchar("prequal_id"),
    fullAppId: varchar("full_app_id"),
    pipelineStage: text("pipeline_stage").notNull().default("prospect"),
    stageEnteredAt: timestamp("stage_entered_at").notNull().defaultNow(),
    stageHistory: jsonb("stage_history").default(sql`'[]'::jsonb`),
    // Denormalized display fields (for fast card rendering)
    borrowerName: text("borrower_name"),
    borrowerEmail: text("borrower_email"),
    loanType: text("loan_type"),
    loanAmount: text("loan_amount"),
    propertyAddress: text("property_address"),
    propertyState: text("property_state"),
    // Assignment & tracking
    assignedTo: text("assigned_to"),
    targetCloseDate: timestamp("target_close_date"),
    priority: text("priority").notNull().default("normal"),
    // Vendor report extracted data
    creditScores: jsonb("credit_scores"), // { equifax?: number, experian?: number, transunion?: number, middle?: number, pulledAt?: string }
    backgroundFlags: jsonb("background_flags"), // { criminal?: {...}, eviction?: {...}, ofac?: {...}, ... }
    // Metadata
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_deals_stage").on(table.pipelineStage),
    index("idx_deals_assigned").on(table.assignedTo),
    index("idx_deals_quick_app").on(table.quickAppId),
    index("idx_deals_prequal").on(table.prequalId),
    index("idx_deals_full_app").on(table.fullAppId),
    index("idx_deals_created").on(table.createdAt),
  ]
);

// ─── Tasks ───────────────────────────────────────────────────────────────────

export const tasks = pgTable(
  "tasks",
  {
    id: varchar("id")
      .primaryKey()
      .default(sql`'TASK-' || UPPER(SUBSTRING(gen_random_uuid()::text, 1, 8))`),
    dealId: varchar("deal_id").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    category: text("category").notNull().default("general"),
    priority: text("priority").notNull().default("medium"),
    status: text("status").notNull().default("open"),
    dueDate: timestamp("due_date"),
    assignedTo: text("assigned_to"),
    assignedBy: text("assigned_by"),
    completedAt: timestamp("completed_at"),
    completedBy: text("completed_by"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_tasks_deal").on(table.dealId),
    index("idx_tasks_assigned").on(table.assignedTo),
    index("idx_tasks_status").on(table.status),
    index("idx_tasks_due").on(table.dueDate),
  ]
);

// ─── Vendor Reports (Third-Party API Results) ──────────────────────────────

export const vendorReports = pgTable(
  "vendor_reports",
  {
    id: varchar("id")
      .primaryKey()
      .default(sql`'RPT-' || UPPER(SUBSTRING(gen_random_uuid()::text, 1, 8))`),
    dealId: varchar("deal_id").notNull(),
    checklistItemId: varchar("checklist_item_id").notNull(),
    reportType: text("report_type").notNull(), // credit | criminal | ofac
    vendorName: text("vendor_name").notNull().default("CRS Credit"),
    requestPayload: jsonb("request_payload"), // sanitized (no raw SSN)
    responsePayload: jsonb("response_payload"),
    vendorRequestId: text("vendor_request_id"), // CRS RequestID for 2-step/async
    pdfDocumentId: varchar("pdf_document_id"), // links to documents.id
    status: text("status").notNull().default("pending"), // pending | submitted | processing | completed | failed
    errorMessage: text("error_message"),
    metadata: jsonb("metadata"), // extracted scores, flags, summary
    requestedBy: text("requested_by"),
    requestedByName: text("requested_by_name"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    completedAt: timestamp("completed_at"),
  },
  (table) => [
    index("idx_vendor_reports_deal").on(table.dealId),
    index("idx_vendor_reports_checklist").on(table.checklistItemId),
    index("idx_vendor_reports_type").on(table.reportType),
    index("idx_vendor_reports_status").on(table.status),
  ]
);

// ─── Quotes ─────────────────────────────────────────────────────────────────

export const quotes = pgTable(
  "quotes",
  {
    id: varchar("id")
      .primaryKey()
      .default(sql`'QTE-' || UPPER(SUBSTRING(gen_random_uuid()::text, 1, 8))`),
    dealId: varchar("deal_id").notNull(),
    status: text("status").notNull().default("draft"),
    // draft | sent | accepted | expired | withdrawn
    loanType: text("loan_type").notNull(),
    loanAmount: integer("loan_amount").notNull(),
    rate: text("rate").notNull(), // "10.50"
    points: text("points").notNull(), // "2.00"
    term: integer("term"), // months
    structure: text("structure"), // "io" | "amortizing"
    prepayPenalty: text("prepay_penalty"), // "none" | "1yr" | "2yr" | "3yr" | "5yr"
    lenderFee: integer("lender_fee"),
    originationCost: integer("origination_cost"),
    monthlyPayment: integer("monthly_payment"),
    estimatedCashToClose: integer("estimated_cash_to_close"),
    pricingSnapshot: jsonb("pricing_snapshot"),
    expiresAt: timestamp("expires_at"),
    sentAt: timestamp("sent_at"),
    acceptedAt: timestamp("accepted_at"),
    notes: text("notes"),
    createdBy: text("created_by").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_quotes_deal").on(table.dealId),
    index("idx_quotes_status").on(table.status),
    index("idx_quotes_created").on(table.createdAt),
  ]
);

// Type exports for use in API routes
export type QuickApplication = typeof quickApplications.$inferSelect;
export type NewQuickApplication = typeof quickApplications.$inferInsert;
export type PreapprovalApplication =
  typeof preapprovalApplications.$inferSelect;
export type NewPreapprovalApplication =
  typeof preapprovalApplications.$inferInsert;
export type FullApplication = typeof fullApplications.$inferSelect;
export type NewFullApplication = typeof fullApplications.$inferInsert;
export type AdminUser = typeof adminUsers.$inferSelect;
export type NewAdminUser = typeof adminUsers.$inferInsert;
export type AdminSession = typeof adminSessions.$inferSelect;
export type BorrowerSession = typeof borrowerSessions.$inferSelect;
export type ActivityLog = typeof activityLogs.$inferSelect;
export type CronJobRun = typeof cronJobRuns.$inferSelect;
export type Document = typeof documents.$inferSelect;
export type NewDocument = typeof documents.$inferInsert;
export type UploadToken = typeof uploadTokens.$inferSelect;
export type ChecklistItem = typeof checklistItems.$inferSelect;
export type NewChecklistItem = typeof checklistItems.$inferInsert;
export type ChecklistRequest = typeof checklistRequests.$inferSelect;
export type Deal = typeof deals.$inferSelect;
export type NewDeal = typeof deals.$inferInsert;
export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
export type VendorReport = typeof vendorReports.$inferSelect;
export type NewVendorReport = typeof vendorReports.$inferInsert;
export type Quote = typeof quotes.$inferSelect;
export type NewQuote = typeof quotes.$inferInsert;
