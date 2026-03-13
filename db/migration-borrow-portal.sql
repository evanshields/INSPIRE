-- ========================================
-- INSPIRE — Borrow Portal Migration
-- Creates all tables for the unified borrower experience + internal LOS
-- ========================================

-- Enable UUID generation if not already
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ========================================
-- QUICK APPLICATIONS (Tier 1 — Quick App)
-- ========================================
CREATE TABLE IF NOT EXISTS quick_applications (
  id VARCHAR PRIMARY KEY DEFAULT 'QA-' || UPPER(SUBSTRING(gen_random_uuid()::text, 1, 8)),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  loan_type TEXT NOT NULL,
  property_state TEXT NOT NULL,
  property_value TEXT NOT NULL,
  financing_needed TEXT NOT NULL,
  experience_level TEXT NOT NULL,
  closing_timeline TEXT NOT NULL,
  entity_name TEXT,
  property_address TEXT,
  rehab_budget TEXT,
  monthly_rent TEXT,
  credit_score_range TEXT,
  linked_prequal_id VARCHAR,
  linked_full_app_id VARCHAR,
  score INTEGER,
  decision TEXT,
  status TEXT NOT NULL DEFAULT 'submitted',
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  utm_term TEXT,
  utm_content TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ========================================
-- PRE-APPROVAL APPLICATIONS (Tier 2 — Pre-Qual)
-- ========================================
CREATE TABLE IF NOT EXISTS preapproval_applications (
  id VARCHAR PRIMARY KEY DEFAULT 'USDV-' || UPPER(SUBSTRING(gen_random_uuid()::text, 1, 8)),
  -- Contact Info (Step 0)
  first_name TEXT,
  last_name TEXT,
  email TEXT,
  phone TEXT,
  -- Application data as JSONB (progressive saves)
  loan_details JSONB,
  property_info JSONB,
  entity_info JSONB,
  assets JSONB,
  guarantors JSONB,
  additional_comments TEXT,
  terms_accepted TEXT,
  -- Application Status & Decision
  status TEXT NOT NULL DEFAULT 'draft',
  status_reason TEXT,
  current_step INTEGER NOT NULL DEFAULT 0,
  decision TEXT,
  decision_reason TEXT,
  score INTEGER,
  -- Admin tracking
  admin_notes TEXT,
  assigned_to TEXT,
  last_contacted_at TIMESTAMP,
  -- UTM tracking
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  utm_term TEXT,
  utm_content TEXT,
  ref_source TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ========================================
-- FULL APPLICATIONS (Tier 3 — Comprehensive)
-- ========================================
CREATE TABLE IF NOT EXISTS full_applications (
  id VARCHAR PRIMARY KEY DEFAULT 'USDV-FA-' || UPPER(SUBSTRING(gen_random_uuid()::text, 1, 8)),
  linked_prequal_id VARCHAR,
  linked_quick_app_id VARCHAR,
  status TEXT NOT NULL DEFAULT 'draft',
  current_section INTEGER NOT NULL DEFAULT 0,
  loan_type TEXT,
  -- All sections stored as JSONB for flexibility
  entity_info JSONB,
  ownership_structure JSONB,
  primary_guarantor JSONB,
  additional_guarantors JSONB,
  background_answers JSONB,
  financial_statement JSONB,
  financial_statement_file TEXT,
  experience JSONB,
  sreo_owned JSONB,
  sreo_sold JSONB,
  track_record_file TEXT,
  properties JSONB,
  scope_of_work JSONB,
  scope_of_work_files JSONB,
  third_party_contacts JSONB,
  documents JSONB,
  certification_signed BOOLEAN DEFAULT FALSE,
  credit_auth_signed BOOLEAN DEFAULT FALSE,
  signature_name TEXT,
  signature_date TIMESTAMP,
  admin_notes TEXT,
  assigned_to TEXT,
  submitted_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ========================================
-- BORROWER LEADS (legacy lead capture)
-- ========================================
CREATE TABLE IF NOT EXISTS borrower_leads (
  id VARCHAR PRIMARY KEY DEFAULT 'LEAD-' || UPPER(SUBSTRING(gen_random_uuid()::text, 1, 8)),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  property_type TEXT NOT NULL,
  loan_amount TEXT NOT NULL,
  property_address TEXT,
  timeline TEXT,
  message TEXT,
  form_type TEXT NOT NULL,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  utm_term TEXT,
  utm_content TEXT,
  ref_source TEXT,
  honeypot TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ========================================
-- ADMIN USERS
-- ========================================
CREATE TABLE IF NOT EXISTS admin_users (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  first_name TEXT,
  last_name TEXT,
  role TEXT NOT NULL DEFAULT 'admin',
  is_active TEXT NOT NULL DEFAULT 'true',
  last_login_at TIMESTAMP,
  last_login_ip TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ========================================
-- ACTIVITY LOGS (Audit Trail)
-- ========================================
CREATE TABLE IF NOT EXISTS activity_logs (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
  application_id VARCHAR NOT NULL,
  activity_type TEXT NOT NULL,
  description TEXT NOT NULL,
  previous_value JSONB,
  new_value JSONB,
  performed_by TEXT,
  performed_by_name TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ========================================
-- INDEXES
-- ========================================
CREATE INDEX IF NOT EXISTS idx_quick_apps_email ON quick_applications(email);
CREATE INDEX IF NOT EXISTS idx_quick_apps_status ON quick_applications(status);
CREATE INDEX IF NOT EXISTS idx_quick_apps_created ON quick_applications(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_preapproval_email ON preapproval_applications(email);
CREATE INDEX IF NOT EXISTS idx_preapproval_status ON preapproval_applications(status);
CREATE INDEX IF NOT EXISTS idx_preapproval_created ON preapproval_applications(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_full_apps_status ON full_applications(status);
CREATE INDEX IF NOT EXISTS idx_full_apps_created ON full_applications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_full_apps_prequal ON full_applications(linked_prequal_id);
CREATE INDEX IF NOT EXISTS idx_full_apps_quickapp ON full_applications(linked_quick_app_id);

CREATE INDEX IF NOT EXISTS idx_borrower_leads_email ON borrower_leads(email);
CREATE INDEX IF NOT EXISTS idx_borrower_leads_created ON borrower_leads(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_admin_users_email ON admin_users(email);

CREATE INDEX IF NOT EXISTS idx_activity_logs_app ON activity_logs(application_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created ON activity_logs(created_at DESC);

-- ========================================
-- FOREIGN KEYS (soft — nullable references)
-- ========================================
-- quick_applications.linked_prequal_id → preapproval_applications.id
-- quick_applications.linked_full_app_id → full_applications.id
-- full_applications.linked_prequal_id → preapproval_applications.id
-- full_applications.linked_quick_app_id → quick_applications.id
-- Note: Not enforced as hard FK constraints to allow flexible data entry order
