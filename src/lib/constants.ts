// ========================================
// USDV Capital — Shared Constants
// Ported from Replit borrow.usdvcapital.com
// ========================================

export const LOAN_TYPES = [
  "Bridge Loan",
  "Fix & Flip",
  "Ground-Up Construction",
  "Rental DSCR",
] as const;

export const PROPERTY_TYPES = [
  "Single Family",
  "Multi-Family (2-4 units)",
  "Townhouse",
  "Condo",
] as const;

export const PREAPPROVAL_PROPERTY_TYPES = [
  "Single Family",
  "2-4 Unit",
  "Multifamily (5+)",
  "Mixed Use",
  "Commercial",
  "Land",
] as const;

export const ENTITY_TYPES = [
  "LLC",
  "Corporation",
  "Partnership",
  "Trust",
  "Individual",
] as const;

export const EXPERIENCE_LEVELS = [
  "0 projects",
  "1-2 projects",
  "3-5 projects",
  "6-10 projects",
  "10+ projects",
] as const;

export const CREDIT_SCORE_RANGES = [
  "Below 620",
  "620-659",
  "660-699",
  "700-739",
  "740-779",
  "780+",
] as const;

export const APPLICATION_STATUSES = [
  "draft",
  "submitted",
  "approved",
  "denied",
  "needs_review",
  "contacted",
  "in_progress",
  "closed",
  "lost",
  "withdrawn",
  "other",
] as const;

export const DECISION_TYPES = [
  "preliminarily_approved",
  "needs_review",
  "outside_programs",
] as const;

// All 50 states + DC (for entity formation, addresses, etc.)
export const US_STATES = [
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA",
  "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD",
  "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ",
  "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC",
  "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY", "DC",
] as const;

// 42 states we actively lend in
export const LENDING_STATES = [
  "AL", "AZ", "AR", "CA", "CO", "CT", "DC", "FL", "GA", "HI",
  "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD", "MA", "MI",
  "MN", "MS", "MO", "NE", "NV", "NH", "NJ", "NM", "NY", "NC",
  "OH", "OK", "OR", "PA", "RI", "SC", "TN", "TX", "VA", "WA",
  "WI", "WY",
] as const;

export const LOAN_RANGE = { min: 150000, max: 10000000 } as const;

// Quick App specific enums
export const QUICK_APP_LOAN_TYPES = [
  "fix_and_flip",
  "bridge",
  "ground_up",
  "dscr_rental",
  "not_sure",
] as const;

export const QUICK_APP_TIMELINES = [
  "asap",
  "30_days",
  "60_days",
  "90_plus",
  "exploring",
] as const;

export const QUICK_APP_EXPERIENCE = [
  "0",
  "1-2",
  "3-5",
  "6-10",
  "10+",
] as const;

// Full Application specific
export const FULL_APP_STATUSES = [
  "draft",
  "submitted",
  "in_review",
  "approved",
  "denied",
  "withdrawn",
] as const;

export const FULL_APP_LOAN_TYPES = [
  "fix_and_flip",
  "bridge",
  "ground_up",
  "dscr_rental",
] as const;

// Admin roles
export const ADMIN_ROLES = [
  "admin",
  "superadmin",
] as const;

// Activity log types
export const ACTIVITY_TYPES = [
  "application_created",
  "application_created_manual",
  "application_submitted",
  "status_changed",
  "decision_updated",
  "contact_info_updated",
  "loan_details_updated",
  "property_info_updated",
  "entity_info_updated",
  "assets_updated",
  "guarantors_updated",
  "admin_notes_updated",
  "field_edited",
  "section_updated",
  "email_sent",
  "stage_changed",
  "task_created",
  "task_updated",
  "promoted",
  "checklist_status_changed",
  "checklist_item_added",
  "checklist_ordered",
  "document_uploaded",
  "document_request_sent",
  "quote_created",
  "quote_updated",
  "quote_sent",
  "quote_accepted",
  "quote_withdrawn",
] as const;

// Quick app loan type display labels
export const QUICK_APP_LOAN_TYPE_LABELS: Record<string, string> = {
  fix_and_flip: "Fix & Flip",
  bridge: "Bridge Loan",
  ground_up: "Ground-Up Construction",
  dscr_rental: "DSCR Rental",
  not_sure: "Not Sure Yet",
};

export const QUICK_APP_TIMELINE_LABELS: Record<string, string> = {
  asap: "ASAP",
  "30_days": "Within 30 Days",
  "60_days": "Within 60 Days",
  "90_plus": "90+ Days",
  exploring: "Just Exploring",
};

export const QUICK_APP_EXPERIENCE_LABELS: Record<string, string> = {
  "0": "First Deal",
  "1-2": "1-2 Deals",
  "3-5": "3-5 Deals",
  "6-10": "6-10 Deals",
  "10+": "10+ Deals",
};

// State name mapping for display
export const STATE_NAMES: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California",
  CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "Washington D.C.",
  FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois",
  IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana",
  ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan",
  MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana",
  NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey",
  NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota",
  OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania",
  RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota",
  TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia",
  WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
};

// Pipeline stages (Phase 8)
export const PIPELINE_STAGES = [
  "prospect",
  "application",
  "quote",
  "initial_uw",
  "processing",
  "underwriting",
  "closing",
  "funded",
  "archived",
] as const;

export const PIPELINE_STAGE_LABELS: Record<string, string> = {
  prospect: "Prospect",
  application: "Application",
  quote: "Quote",
  initial_uw: "Initial UW",
  processing: "Processing",
  underwriting: "Underwriting",
  closing: "Closing",
  funded: "Funded",
  archived: "Archived",
};

export const PIPELINE_STAGE_CONFIG: Record<string, { label: string; color: string; bgColor: string; order: number }> = {
  prospect: { label: "Prospect", color: "#6366f1", bgColor: "#eef2ff", order: 0 },
  application: { label: "Application", color: "#8b5cf6", bgColor: "#f5f3ff", order: 1 },
  quote: { label: "Quote", color: "#0ea5e9", bgColor: "#f0f9ff", order: 2 },
  initial_uw: { label: "Initial UW", color: "#f59e0b", bgColor: "#fffbeb", order: 3 },
  processing: { label: "Processing", color: "#f97316", bgColor: "#fff7ed", order: 4 },
  underwriting: { label: "Underwriting", color: "#ec4899", bgColor: "#fdf2f8", order: 5 },
  closing: { label: "Closing", color: "#14b8a6", bgColor: "#f0fdfa", order: 6 },
  funded: { label: "Funded", color: "#22c55e", bgColor: "#f0fdf4", order: 7 },
  archived: { label: "Archived", color: "#6b7280", bgColor: "#f9fafb", order: 8 },
};

// Deal priorities
export const DEAL_PRIORITIES = ["normal", "high", "urgent"] as const;

// Task categories
export const TASK_CATEGORIES = [
  "document_collection",
  "borrower_communication",
  "third_party_followup",
  "underwriting",
  "closing",
  "general",
] as const;

export const TASK_CATEGORY_LABELS: Record<string, string> = {
  document_collection: "Document Collection",
  borrower_communication: "Borrower Communication",
  third_party_followup: "Third Party Follow-up",
  underwriting: "Underwriting",
  closing: "Closing",
  general: "General",
};

// Task priorities & statuses
export const TASK_PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export const TASK_STATUSES = ["open", "in_progress", "complete", "cancelled"] as const;

// Quote statuses
export const QUOTE_STATUSES = [
  "draft", "sent", "accepted", "expired", "withdrawn",
] as const;

export const QUOTE_STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  sent: "Sent",
  accepted: "Accepted",
  expired: "Expired",
  withdrawn: "Withdrawn",
};

export const QUOTE_STRUCTURES = ["io", "amortizing"] as const;

export const PREPAY_TERMS = [
  "none",
  "1yr",
  "2yr_stepdown",
  "3yr_stepdown",
  "5yr_stepdown",
  "5yr_min_interest",
  "7yr_stepdown",
  "7yr_min_interest",
] as const;

export const PREPAY_TERM_LABELS: Record<string, string> = {
  none: "No Prepay Penalty",
  "1yr": "1 Year (1%)",
  "2yr_stepdown": "2 Year Step-down (2%/1%)",
  "3yr_stepdown": "3 Year Step-down (3%/2%/1%)",
  "5yr_stepdown": "5 Year Step-down (5%/4%/3%/2%/1%)",
  "5yr_min_interest": "5 Year (60 Mo) Minimum Interest",
  "7yr_stepdown": "7 Year Step-down (7%/6%/5%/4%/3%/2%/1%)",
  "7yr_min_interest": "7 Year (84 Mo) Minimum Interest",
};

// Decision display config
export const DECISION_CONFIG = {
  preliminarily_approved: {
    label: "Preliminarily Approved",
    color: "#22c55e",
    bgColor: "#f0fdf4",
  },
  needs_review: {
    label: "Needs Review",
    color: "#f59e0b",
    bgColor: "#fffbeb",
  },
  outside_programs: {
    label: "Outside Current Programs",
    color: "#ef4444",
    bgColor: "#fef2f2",
  },
} as const;
