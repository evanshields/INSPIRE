# INSPIRE - Phase 10 Product Requirements Document

**Product Name:** INSPIRE
**Company:** USDV Capital
**Document Type:** Phase 10 PRD (Inbox - Unassigned Message Management)
**Version:** 1.0
**Last Updated:** January 2026

---

## 1. Overview

This PRD covers **Phase 10** of INSPIRE's loan origination workflow:

- **Phase 10: Inbox** - Central management of unassigned messages sent to the archive email address (`archive@inspire.usdvcapital.com`)

The **Inbox** feature serves as a central triage point for all incoming communications before they are assigned to specific deals or team members.

### 1.1 Purpose

- **Central Email Archive:** All deal-related emails sent to the archive address are captured and managed in the Inbox
- **Intelligent Message Triage:** AI-powered summaries and deal association suggestions streamline assignment workflow
- **Team Collaboration:** Messages can be assigned to team members or linked to deals for proper routing
- **Reduce Email Overload:** Prevents important emails from getting lost in individual inboxes

### 1.2 User Personas

| Persona | Role | Primary Use Cases |
|---------|------|-------------------|
| **Loan Officer** | Deal ownership, client communication | Assign messages to own deals, create tasks from messages, respond to borrower inquiries |
| **Processor** | Document management, coordination | Assign documents to deals, respond to vendor emails, track third-party communications |
| **Underwriter** | Risk assessment, documentation review | Review submitted documents, respond to clarification requests |
| **Operations Manager** | Oversight, workflow management | Monitor inbox for unassigned items, ensure timely response, quality control |

### 1.3 Email Integration Approach

**Primary Method:** Email Service Provider (ESP) Integration
- **Recommended:** SendGrid Inbound Parse or Mailgun Routes
- **Fallback:** IMAP/POP3 polling
- **Real-time:** Webhook-based delivery for instant notification

---

## 2. Goals & Success Metrics

### 2.1 Goals

1. **Reduce Time to Assign:** Average time from message receipt to assignment <15 minutes during business hours
2. **Zero Lost Messages:** 100% capture rate of emails sent to archive address
3. **Intelligent Triage:** AI suggests correct deal association in >90% of cases
4. **Improve Response Time:** Reduce average response time to borrower/vendor emails by 50%
5. **Enable Team Visibility:** All team members can see unassigned messages needing attention

### 2.2 Success Metrics

| Metric | Target |
|--------|--------|
| Message capture rate | 100% |
| Average assignment time | <15 minutes |
| AI deal association accuracy | >90% |
| Messages older than 24 hours | <5% |
| Average response time | <4 hours (business hours) |
| Percentage assigned correctly on first try | >95% |

---

## 3. User Flows

### 3.1 High-Level Message Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    INBOX MESSAGE FLOW                        │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  Email sent to archive@inspire.usdvcapital.com              │
│                    │                                        │
│                    ▼                                        │
│  Email Service Provider receives message                    │
│                    │                                        │
│                    ▼                                        │
│  Webhook triggers INSPIRE ingestion                         │
│                    │                                        │
│                    ▼                                        │
│  AI Processes Message:                                      │
│    • Extract sender, subject, body, attachments             │
│    • Generate summary                                       │
│    • Detect deal references                                 │
│    • Suggest assignee                                       │
│    • Categorize message type                                │
│    • Detect priority                                        │
│                    │                                        │
│                    ▼                                        │
│  Message appears in Inbox (unassigned)                      │
│                    │                                        │
│                    ▼                                        │
│  Team Member Actions:                                       │
│    ┌──────────────┬──────────────┬──────────────┐          │
│    ▼              ▼              ▼              ▼          │
│  Assign to    Assign to     Create Task    Archive         │
│   Deal        Team Member                                   │
│                    │                                        │
│                    ▼                                        │
│  Message moves to Deal Communications or Tasks              │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### 3.2 Loan Officer Assignment Flow

```
1. LO navigates to Inbox page
2. Sees list of unassigned messages with AI summaries
3. Identifies message relevant to their deal
4. Clicks "Assign" button
5. Selects deal from dropdown (AI suggests most likely deal)
6. Confirms assignment
7. Message moves to Deal detail page > Communications tab
8. Attachments auto-filed to deal data room
9. LO can reply directly from deal page
```

### 3.3 Processor Document Assignment Flow

```
1. Processor receives notification: "New documents in Inbox"
2. Opens Inbox, filters by "Has Attachments"
3. Reviews message from title company with title report
4. AI suggests deal association: "456 Oak Ave"
5. Processor confirms suggested deal
6. Assigns message to deal
7. System:
   - Moves message to deal communications
   - Extracts PDF attachment
   - AI classifies as "Title Report"
   - Auto-files to deal data room > Third-Party Reports
   - Updates diligence checklist (Phase 6)
8. Processor receives confirmation
```

### 3.4 Bulk Message Triage Flow

```
1. Operations Manager opens Inbox
2. Filters: "Last 24 hours" + "Unassigned"
3. Selects multiple messages (checkboxes)
4. Bulk action: "Auto-assign to suggested deals"
5. System processes each message:
   - If high confidence (>90%): Auto-assign
   - If medium confidence (70-90%): Flag for review
   - If low confidence (<70%): Leave unassigned
6. Summary notification: "15 assigned, 3 need review"
```

---

## 4. Functional Requirements

### 4.1 Message Management

#### 4.1.1 Message List View

**Core Features:**
- Display messages in reverse chronological order (newest first)
- Show sender, subject, AI summary, timestamp, status
- Highlight unread/new messages
- Display message priority (High, Medium, Low)
- Show attachment count and types
- Display AI confidence score for deal suggestions

**Message Statuses:**
- `New` - Just received, not viewed
- `Read` - Viewed but not assigned
- `Assigned` - Assigned to deal or team member
- `Archived` - Manually archived (no action needed)
- `Spam` - Marked as spam

**List Columns:**
| Column | Width | Content |
|--------|-------|---------|
| Checkbox | 40px | Bulk selection |
| Priority Icon | 40px | 🔴 High, 🟡 Medium, ⚪ Low |
| From | 200px | Sender name/email |
| Subject | 300px | Subject + preview (truncated) |
| AI Summary | 400px | AI-generated summary |
| Deal/Tags | 150px | Suggested deal or tags |
| Attachments | 80px | Attachment count + icons |
| Time | 100px | Relative time (e.g., "10m ago") |
| Actions | 120px | Assign, Archive, More |

#### 4.1.2 Message Filtering

**Standard Filters:**
| Filter | Options | Default |
|--------|---------|---------|
| Status | New, Read, Assigned, Archived, Spam | New + Read |
| Date Range | Today, Last 3 days, Last 7 days, Last 30 days, Custom | All |
| Sender Type | Borrower, Vendor, Title Company, Appraiser, Insurance, Internal, Other | All |
| Has Attachments | Yes, No | All |
| Priority | High, Medium, Low | All |
| Deal Association | Suggested, No Suggestion, Already Assigned | Unassigned only |

**Advanced Filters:**
| Filter | Type | Purpose |
|--------|------|---------|
| Sender Email | Text search | Find all messages from specific email |
| Subject Contains | Text search | Search subject line |
| Deal Reference | Dropdown | Show messages mentioning deal |
| Assigned To | Team member dropdown | Show assigned to specific person |
| Message Type | Document, Question, Update, Request, Other | Categorize by type |

#### 4.1.3 Message Search

**Search Scope:**
- Subject line
- Message body (full text)
- Sender name/email
- AI summary
- Attachment filenames
- Deal associations

**Search Features:**
- Auto-complete suggestions
- Search history (last 10 searches)
- Boolean operators (AND, OR, NOT)
- Quoted phrase search
- Date range filters

#### 4.1.4 Message Sorting

**Sort Options:**
| Sort By | Direction | Description |
|---------|-----------|-------------|
| Date (default) | Newest first | Most recent at top |
| Priority | High to Low | High priority messages first |
| Sender | A-Z | Alphabetical by sender |
| Deal | A-Z | By associated deal address |
| Unread First | Boolean | Unread messages at top |

#### 4.1.5 Message Grouping

**Grouping Options:**
| Group By | Description |
|----------|-------------|
| None | Flat list (default) |
| Date | Group by Today, Yesterday, This Week, Older |
| Sender | Group by sender email domain |
| Deal | Group by associated deal |
| Type | Group by message category |

---

### 4.2 Message Detail View

#### 4.2.1 Message Detail Panel

**Layout:** Split view or modal overlay

**Sections:**
1. **Header:**
   - From (name + email with avatar)
   - To (archive address)
   - CC/BCC (if applicable)
   - Date/time (full timestamp)
   - Subject (full, no truncation)
   - Priority indicator
   - Status badge

2. **AI Analysis:**
   - AI-generated summary (2-3 sentences)
   - Suggested deal association (with confidence %)
   - Suggested assignee (team member)
   - Detected message type (Document Submission, Question, Update, etc.)
   - Extracted key information (dates, amounts, addresses)
   - Priority classification reasoning

3. **Message Body:**
   - Full HTML-rendered email (if HTML)
   - Plain text with formatting preserved
   - Inline images displayed
   - Email threading (show previous messages in thread)

4. **Attachments:**
   - List of attachments with:
     - Filename
     - File type icon
     - File size
     - Preview thumbnail (for images/PDFs)
     - Download button
     - AI classification (e.g., "Bank Statement", "Purchase Contract")

5. **Actions Panel:**
   - Assign to Deal (dropdown)
   - Assign to Team Member (dropdown)
   - Create Task from Message
   - Reply (opens email composer)
   - Forward (opens email composer)
   - Archive
   - Mark as Spam
   - Add Notes/Comments
   - Add Tags/Labels

6. **Activity Timeline:**
   - Message received timestamp
   - Message viewed by (user, timestamp)
   - Assignment history
   - Related actions (tasks created, replies sent)

#### 4.2.2 Quick Actions

**From List View:**
| Action | Keyboard Shortcut | Description |
|--------|-------------------|-------------|
| Assign to Deal | `D` | Quick assign dropdown |
| Assign to Me | `M` | Assign to current user |
| Archive | `E` | Archive message |
| Create Task | `T` | Create task modal |
| Reply | `R` | Open reply composer |
| Mark Read/Unread | `U` | Toggle read status |
| Star/Flag | `S` | Flag for follow-up |
| Next Message | `J` or `↓` | Navigate down |
| Previous Message | `K` or `↑` | Navigate up |
| Open Detail | `Enter` | Open detail view |

---

### 4.3 Message Assignment

#### 4.3.1 Assign to Deal

**Workflow:**
1. Click "Assign to Deal" button
2. Dropdown shows:
   - AI-suggested deal (highlighted, with confidence score)
   - Recent deals (last 10 accessed)
   - Search box (type to filter all deals)
3. Select deal from dropdown
4. System confirms assignment
5. Message moves to Deal > Communications tab
6. Attachments processed:
   - AI classifies each attachment
   - Files uploaded to deal data room
   - Links created in message thread

**AI Deal Association Logic:**
```typescript
interface DealAssociationSuggestion {
  dealId: string;
  confidence: number; // 0-100
  matchReasons: string[]; // e.g., ["Address match", "Sender matches borrower email"]
}

function suggestDeal(message: InboxMessage): DealAssociationSuggestion | null {
  const matches: DealAssociationSuggestion[] = [];

  // 1. Extract potential addresses from subject/body
  const addresses = extractAddresses(message.subject + message.body);

  // 2. Check sender against borrower/entity emails
  const senderMatches = await Deal.findBySenderEmail(message.from);

  // 3. Check for deal ID references (e.g., "Deal #12345" or "INSP-001")
  const dealIdMatches = extractDealReferences(message.body);

  // 4. Check thread history (in-reply-to headers)
  const threadMatches = await findDealFromEmailThread(message.threadId);

  // 5. Combine and score
  if (dealIdMatches.length > 0) {
    return { dealId: dealIdMatches[0], confidence: 95, matchReasons: ["Deal ID referenced"] };
  }

  if (threadMatches) {
    return { dealId: threadMatches, confidence: 90, matchReasons: ["Email thread match"] };
  }

  if (senderMatches.length === 1 && addresses.length === 1) {
    return { dealId: senderMatches[0].id, confidence: 85, matchReasons: ["Sender + address match"] };
  }

  // ... additional logic

  return null; // No confident match
}
```

#### 4.3.2 Assign to Team Member

**Use Cases:**
- General inquiry not tied to specific deal
- Internal communication
- Message requires specific person's attention

**Workflow:**
1. Click "Assign to Team Member"
2. Dropdown shows:
   - AI-suggested assignee (if applicable)
   - All team members (grouped by role)
   - Filter by typing name
3. Select team member
4. Add optional note (why assigning)
5. System:
   - Assigns message
   - Creates notification for assignee
   - Moves to assignee's "My Messages" view
   - Original remains in Inbox (marked as assigned)

#### 4.3.3 Bulk Assignment

**Features:**
- Select multiple messages via checkboxes
- Bulk actions dropdown:
  - Assign all to suggested deals (high confidence only)
  - Assign all to team member
  - Archive all
  - Mark all as read
  - Add tag to all

**Safety:**
- Confirmation dialog for bulk actions
- Preview before applying
- Undo option (30 seconds)

---

### 4.4 AI Features

#### 4.4.1 AI-Generated Summary

**Requirements:**
- Generate 2-3 sentence summary of email content
- Extract key information (dates, amounts, names, addresses)
- Identify intent (sending documents, asking question, providing update)
- Highlight action items
- Flag urgent/time-sensitive content

**Example:**
```
Original Email:
"Hi, attached are the updated bank statements you requested for the property at 123 Main St.
We also wanted to let you know that the appraisal is scheduled for December 15th at 10am.
Can you confirm if this works? Also, we're still waiting on the title report from First American."

AI Summary:
"Borrower submitted updated bank statements for 123 Main St. Appraisal scheduled for
Dec 15 at 10am - confirmation needed. Still waiting on title report from First American."

Extracted Data:
- Property: 123 Main St
- Document Type: Bank Statements
- Scheduled Event: Appraisal on Dec 15, 10am
- Action Item: Confirm appraisal time
- Outstanding Item: Title report from First American
```

#### 4.4.2 AI Deal Association

**Matching Strategies:**
| Strategy | Confidence Weight | Description |
|----------|-------------------|-------------|
| Deal ID in subject/body | 95% | Explicit reference (e.g., "Deal #123" or "INSP-456") |
| Email thread match | 90% | Reply to email previously linked to deal |
| Sender email + address match | 85% | Sender is borrower AND address mentioned |
| Sender email match only | 70% | Sender associated with single active deal |
| Address match only | 60% | Property address mentioned, single match |
| Domain match | 40% | Vendor domain with single recent deal |

**Confidence Thresholds:**
- **High (≥85%):** Auto-highlight as primary suggestion, allow one-click assign
- **Medium (60-84%):** Show as suggestion with confidence score
- **Low (<60%):** Show in dropdown but not as primary suggestion

#### 4.4.3 AI Assignee Suggestion

**Logic:**
```typescript
function suggestAssignee(message: InboxMessage, deal: Deal): User | null {
  // 1. If message is reply to email sent by specific user
  if (message.inReplyTo) {
    const originalSender = await getOriginalSender(message.inReplyTo);
    if (originalSender) return originalSender;
  }

  // 2. If associated with deal, use deal's assigned LO/Processor
  if (deal) {
    // Categorize message type
    if (isDocumentSubmission(message)) return deal.assignedProcessor;
    if (isBorrowerQuestion(message)) return deal.assignedLO;
    if (isThirdPartyReport(message)) return deal.assignedProcessor;
  }

  // 3. Based on sender type
  if (message.senderType === 'borrower') return deal?.assignedLO;
  if (message.senderType === 'title_company') return deal?.assignedProcessor;

  return null;
}
```

#### 4.4.4 AI Priority Detection

**Priority Levels:**
| Priority | Criteria | Examples |
|----------|----------|----------|
| **High** | Urgent keywords, near-term deadlines, critical issues | "URGENT", "closing tomorrow", "issue with appraisal" |
| **Medium** | Standard business communication | "Please find attached", "Update on" |
| **Low** | Informational, no immediate action | "FYI", "Just wanted to let you know" |

**Detection Logic:**
- Keyword analysis ("urgent", "asap", "deadline")
- Date extraction (mentions tomorrow, today, specific near-term date)
- Sentiment analysis (negative = higher priority)
- Sender importance (borrower = higher than vendor)

#### 4.4.5 AI Categorization

**Message Types:**
| Category | Description | Common Senders |
|----------|-------------|----------------|
| Document Submission | Borrower sending requested documents | Borrower, Appraiser, Title Company |
| Question | Borrower asking for information | Borrower |
| Update | Status update on deal progress | Vendor, Title, Insurance |
| Request | Request for information/action from USDV | Borrower, Vendor |
| Third-Party Report | External report delivery | Appraisal, Title, Credit Bureau |
| Internal | Team communication | USDV team members |
| Marketing/Spam | Promotional content | Various |

---

### 4.5 Email Handling

#### 4.5.1 Email Ingestion

**Method 1: Webhook (Preferred - SendGrid Inbound Parse)**

```typescript
// POST /api/inbox/ingest
interface InboundEmailWebhook {
  to: string; // archive@inspire.usdvcapital.com
  from: string;
  sender_ip: string;
  envelope: {
    to: string[];
    from: string;
  };
  subject: string;
  text: string; // plain text body
  html: string; // HTML body
  headers: Record<string, string>;
  attachments: {
    filename: string;
    type: string;
    content: string; // base64 encoded
    content_id: string;
  }[];
  spam_score: number;
  SPF: string;
  DKIM: string;
}
```

**Processing Steps:**
1. Webhook received at `/api/inbox/ingest`
2. Validate sender (SPF, DKIM)
3. Check spam score (reject if >5.0)
4. Parse email structure
5. Extract attachments, save to temp storage
6. Submit to AI processing queue
7. Store in database with status "processing"
8. AI processing:
   - Generate summary
   - Detect deal association
   - Suggest assignee
   - Categorize message
   - Classify attachments
9. Update message status to "new"
10. Trigger real-time notification to UI
11. Send notification to relevant team members

**Method 2: IMAP Polling (Fallback)**

```typescript
// Background job: every 2 minutes
async function pollInbox() {
  const imap = await connectIMAP({
    host: 'imap.gmail.com',
    port: 993,
    auth: {
      user: 'archive@inspire.usdvcapital.com',
      pass: process.env.ARCHIVE_EMAIL_PASSWORD
    }
  });

  await imap.openBox('INBOX');

  const searchCriteria = ['UNSEEN']; // Unread messages only
  const fetchOptions = {
    bodies: ['HEADER', 'TEXT'],
    markSeen: false
  };

  const messages = await imap.search(searchCriteria, fetchOptions);

  for (const message of messages) {
    await processInboundEmail(message);
    await imap.addFlags(message.uid, ['\\Seen']);
  }

  await imap.end();
}
```

#### 4.5.2 Email Threading

**Requirements:**
- Group related emails in a thread
- Show thread hierarchy (parent → child → grandchild)
- Display thread count in list view
- Expand/collapse thread in detail view

**Threading Logic:**
- Use `In-Reply-To` and `References` headers
- Match `Message-ID` across emails
- Group by subject (with "Re:", "Fwd:" normalization)

**UI:**
```
┌─────────────────────────────────────────────────────────────┐
│  From: john@borrower.com                                     │
│  Subject: Bank Statements - 123 Main St                     │
│  [Thread: 3 messages] [Expand ▼]                            │
├─────────────────────────────────────────────────────────────┤
│  Original message content...                                 │
│                                                              │
│  ┌───────────────────────────────────────────────────────┐  │
│  │ ▼ 1 reply from loans@usdvcapital.com (Yesterday)     │  │
│  │   "Thank you, we've received your bank statements..."│  │
│  └───────────────────────────────────────────────────────┘  │
│                                                              │
│  ┌───────────────────────────────────────────────────────┐  │
│  │ ▼ 1 reply from john@borrower.com (Today)             │  │
│  │   "Great, also attaching the updated..."             │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

#### 4.5.3 Attachment Handling

**Supported File Types:**
- **Documents:** PDF, DOC, DOCX, XLS, XLSX, TXT
- **Images:** JPG, JPEG, PNG, GIF, TIFF
- **Compressed:** ZIP, RAR, 7Z
- **Maximum Size:** 50MB per attachment, 100MB total per email

**Processing:**
1. Extract from email
2. Virus scan (ClamAV or similar)
3. Generate preview thumbnail (images, PDFs)
4. Extract text (OCR for images, text extraction for PDFs)
5. AI classify document type
6. Store in temporary location
7. On assignment:
   - Copy to deal data room (Google Drive)
   - Link to message record
   - Update diligence checklist if applicable

**Preview Features:**
- Inline image preview (in message detail)
- PDF preview (first page thumbnail)
- Click to open full viewer
- Download button
- Share link generation

---

### 4.6 Message Actions

#### 4.6.1 Reply to Message

**Features:**
- Reply from INSPIRE UI (no need to switch to email client)
- Pre-filled:
  - To: original sender
  - Subject: Re: [original subject]
  - CC: any team members on original
- Email composer:
  - Rich text editor
  - Attachment support
  - Email templates (common responses)
  - Signature auto-inserted
- Sent email:
  - Stored in message thread
  - Marked as "Replied" status
  - From address: assigned LO's email or loans@usdvcapital.com

**Email Templates:**
| Template | Use Case | Variables |
|----------|----------|-----------|
| Document Received | Acknowledge document submission | {borrowerName}, {documentType}, {dealAddress} |
| Request More Info | Request additional documents/info | {borrowerName}, {requestedItems}, {deadline} |
| Status Update | Provide deal status update | {borrowerName}, {currentPhase}, {nextSteps} |
| Closing Scheduled | Notify of scheduled closing | {borrowerName}, {closingDate}, {time}, {location} |

#### 4.6.2 Forward Message

**Features:**
- Forward to internal team member
- Forward to external party (borrower, vendor)
- Pre-filled:
  - Subject: Fwd: [original subject]
  - Body: forwarded message quoted
- Add note/context above forwarded content

#### 4.6.3 Create Task from Message

**Workflow:**
1. Click "Create Task" in message detail
2. Task creation modal opens
3. Pre-filled fields:
   - Title: "[Action] from [Sender]" (editable)
   - Description: Link to message + AI summary
   - Associated Deal: AI suggestion (if applicable)
   - Assigned To: Current user (changeable)
   - Due Date: Empty (user sets)
   - Priority: Inherited from message priority
4. User completes and saves
5. Task created, linked to message
6. Message gets "Task Created" badge

#### 4.6.4 Archive Message

**Archive Behavior:**
- Message removed from main Inbox view
- Moved to "Archived" filter view
- Still searchable
- Can be un-archived
- Permanent deletion requires separate action (admin only)

**Use Cases:**
- Informational emails needing no action
- Marketing/promotional emails
- Duplicate messages
- Resolved inquiries

#### 4.6.5 Mark as Spam

**Workflow:**
1. User marks message as spam
2. Confirmation dialog: "Report as spam?"
3. Message:
   - Removed from Inbox
   - Moved to "Spam" folder
   - Sender added to spam filter
4. Future emails from sender auto-flagged
5. Admin review queue for false positives

---

### 4.7 Notifications

#### 4.7.1 Real-Time Notifications

**Channels:**
- In-app badge (Inbox icon shows unread count)
- Browser push notification (if enabled)
- Desktop notification (Roam integration)
- Email digest (optional, configurable frequency)

**Notification Types:**
| Event | Recipients | Frequency |
|-------|------------|-----------|
| New Message Received | All users with Inbox access | Real-time |
| High Priority Message | Assigned LO (if deal suggested) + Ops Manager | Real-time |
| Message Assigned to Me | Specific user | Real-time |
| Message Older than 24 Hours | Ops Manager | Daily digest |
| Bulk Messages (10+ in 1 hour) | Ops Manager | Immediate |

#### 4.7.2 Email Digest

**Configurable Options:**
- Frequency: Hourly, Every 4 hours, Daily, Weekly, Never
- Content: Unassigned only, All new messages, High priority only
- Format: Summary view, Full list

**Example Digest:**
```
Subject: Inbox Digest - 5 New Unassigned Messages

Unassigned Messages (Last 24 Hours):

1. 🔴 HIGH PRIORITY - john@borrower.com
   Subject: Closing Tomorrow - Need Updated HUD
   Summary: Borrower requesting updated HUD for tomorrow's closing on 123 Main St.
   Suggested Deal: 123 Main Street, Austin TX (85% confidence)
   [View Message] [Assign to Deal]

2. 🟡 MEDIUM - title@firstam.com
   Subject: Title Report - 456 Oak Ave
   Summary: Title company sent preliminary title report. No issues detected.
   Suggested Deal: 456 Oak Ave, Dallas TX (95% confidence)
   [View Message] [Assign to Deal]

[View All Messages in Inbox]
```

---

### 4.8 Email Types to Handle

#### 4.8.1 Borrower Communications

**Document Submissions:**
- Bank statements
- Entity documents (Articles, Operating Agreement)
- Identity documents (Driver's License, Passport)
- Property documents (Purchase contract, Lease, etc.)
- Scope of work / Construction budget

**Questions:**
- Loan status inquiries
- Rate/term clarifications
- Document requirements
- Closing process questions

**Updates:**
- Contact information changes
- Property status updates
- Construction progress updates

**Expected Volume:** 40-60% of total inbox

#### 4.8.2 Vendor Communications

**Title Companies:**
- Preliminary title reports
- Title commitments
- Closing protection letters
- Escrow instructions
- HUD/settlement statements

**Appraisers:**
- Appraisal reports
- Inspection scheduling
- Property access requests
- Revision requests

**Insurance Agents:**
- Insurance quotes
- Policy documents (Builders Risk, Property, Flood)
- Certificates of Insurance

**Expected Volume:** 30-40% of total inbox

#### 4.8.3 Internal Communications

**Team to Team:**
- Deal handoffs
- Exception requests
- Underwriting questions
- Processing coordination

**Expected Volume:** 10-15% of total inbox

#### 4.8.4 Marketing/Promotional

**Vendor Marketing:**
- Service provider promotions
- Industry news
- Webinar invitations

**Auto-Filter:** Most should be caught by spam filter, remainder manually archived

**Expected Volume:** 5-10% of total inbox

---

## 5. Technical Requirements

### 5.1 Email Service Integration

**Primary: SendGrid Inbound Parse**

**Configuration:**
```typescript
// DNS Configuration
MX Record: mx.sendgrid.net (priority 10)
Subdomain: archive.inspire.usdvcapital.com

// SendGrid Inbound Parse Settings
Webhook URL: https://api.inspire.usdvcapital.com/api/inbox/ingest
POST Format: Multipart
SPF: Check enabled
DKIM: Check enabled
Spam Check: Enabled (threshold: 5.0)
```

**Fallback: IMAP Polling**
```typescript
// Gmail IMAP settings
Host: imap.gmail.com
Port: 993 (SSL)
Polling Frequency: Every 2 minutes
Max Messages per Poll: 50
```

### 5.2 AI Processing

**AI Model Requirements:**
- **Summarization:** GPT-4o or Claude Sonnet 3.5
- **Classification:** Fine-tuned model or GPT-4o
- **Entity Extraction:** spaCy or GPT-4o

**Processing Pipeline:**
```typescript
async function processInboxMessage(email: InboundEmail): Promise<InboxMessage> {
  // 1. Generate summary
  const summary = await ai.summarize({
    text: email.text,
    html: email.html,
    maxLength: 150
  });

  // 2. Extract entities
  const entities = await ai.extractEntities({
    text: email.text,
    types: ['address', 'date', 'amount', 'person', 'deal_id']
  });

  // 3. Suggest deal association
  const dealSuggestion = await suggestDeal(email, entities);

  // 4. Suggest assignee
  const assigneeSuggestion = await suggestAssignee(email, dealSuggestion?.deal);

  // 5. Categorize message
  const category = await ai.categorize({
    text: email.text,
    categories: ['document', 'question', 'update', 'request', 'report', 'internal', 'spam']
  });

  // 6. Detect priority
  const priority = await ai.detectPriority({
    text: email.text,
    subject: email.subject,
    sender: email.from
  });

  // 7. Classify attachments
  const classifiedAttachments = await Promise.all(
    email.attachments.map(att => ai.classifyDocument(att))
  );

  return {
    ...email,
    summary,
    entities,
    dealSuggestion,
    assigneeSuggestion,
    category,
    priority,
    attachments: classifiedAttachments,
    status: 'new',
    processedAt: new Date()
  };
}
```

### 5.3 Data Storage

**Database Schema:**
```typescript
model InboxMessage {
  id                String   @id @default(uuid())

  // Email Headers
  messageId         String   @unique // RFC 2822 Message-ID
  threadId          String?  // For threading
  inReplyTo         String?  // Reference to parent message
  references        String[] // All references in thread

  // Sender/Recipient
  from              String   // email@domain.com
  fromName          String?  // Display name
  to                String[] // Recipients
  cc                String[] // CC
  bcc               String[] // BCC (if available)

  // Content
  subject           String
  bodyText          String   @db.Text
  bodyHtml          String?  @db.Text

  // Metadata
  receivedAt        DateTime
  sentAt            DateTime? // From email headers
  senderIp          String?
  spfResult         String?  // pass, fail, neutral
  dkimResult        String?  // pass, fail
  spamScore         Float?

  // AI Processing
  summary           String?
  extractedEntities Json?    // Addresses, dates, amounts, etc.
  category          MessageCategory?
  priority          MessagePriority

  // Deal Association
  suggestedDealId   String?
  dealConfidence    Float?   // 0-100
  assignedDealId    String?
  assignedDeal      Deal?    @relation(fields: [assignedDealId], references: [id])

  // Team Assignment
  suggestedAssigneeId String?
  assignedUserId    String?
  assignedUser      User?    @relation(fields: [assignedUserId], references: [id])

  // Status
  status            InboxStatus @default(new)
  isRead            Boolean  @default(false)
  isStarred         Boolean  @default(false)

  // Attachments
  attachments       InboxAttachment[]

  // Actions
  tasks             Task[]   // Tasks created from this message
  replies           InboxMessage[] @relation("Replies")
  replyToId         String?
  replyTo           InboxMessage? @relation("Replies", fields: [replyToId], references: [id])

  // Audit
  viewedBy          String[] // User IDs who viewed
  firstViewedAt     DateTime?
  assignedBy        String?
  assignedAt        DateTime?
  archivedBy        String?
  archivedAt        DateTime?

  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt
}

model InboxAttachment {
  id                String   @id @default(uuid())
  messageId         String
  message           InboxMessage @relation(fields: [messageId], references: [id])

  // File Info
  filename          String
  originalFilename  String
  mimeType          String
  fileSize          Int      // bytes

  // Storage
  storageUrl        String   // Temporary storage URL
  thumbnailUrl      String?  // For images/PDFs

  // AI Classification
  documentType      String?  // Bank Statement, Title Report, etc.
  classificationConfidence Float?
  extractedText     String?  @db.Text

  // Processing
  virusScanStatus   String?  // clean, infected, pending
  virusScanAt       DateTime?

  createdAt         DateTime @default(now())
}

enum InboxStatus {
  new
  read
  assigned
  archived
  spam
}

enum MessageCategory {
  document
  question
  update
  request
  report
  internal
  marketing
  spam
}

enum MessagePriority {
  high
  medium
  low
}
```

### 5.4 API Endpoints

```typescript
// Inbox Management
GET    /api/inbox
       → Get inbox messages (with filters, pagination)

GET    /api/inbox/:id
       → Get single message detail

PUT    /api/inbox/:id/read
       → Mark as read/unread

PUT    /api/inbox/:id/star
       → Star/unstar message

POST   /api/inbox/:id/assign-deal
       → Assign message to deal

POST   /api/inbox/:id/assign-user
       → Assign message to team member

POST   /api/inbox/:id/archive
       → Archive message

POST   /api/inbox/:id/spam
       → Mark as spam

POST   /api/inbox/:id/reply
       → Send reply

POST   /api/inbox/:id/forward
       → Forward message

POST   /api/inbox/:id/create-task
       → Create task from message

// Bulk Actions
POST   /api/inbox/bulk/assign-deal
       → Bulk assign to deals

POST   /api/inbox/bulk/archive
       → Bulk archive

POST   /api/inbox/bulk/mark-read
       → Bulk mark as read

// Email Ingestion
POST   /api/inbox/ingest
       → Webhook for incoming email

// Search & Filter
GET    /api/inbox/search
       → Search inbox messages

GET    /api/inbox/filters
       → Get available filters

// Attachments
GET    /api/inbox/:id/attachments/:attachmentId
       → Download attachment

GET    /api/inbox/:id/attachments/:attachmentId/preview
       → Get attachment preview

// Real-time
WS     /api/inbox/subscribe
       → WebSocket for real-time updates
```

### 5.5 Performance Requirements

| Metric | Target |
|--------|--------|
| Email ingestion latency | <30 seconds from receipt to UI |
| AI processing time | <10 seconds per message |
| List view load time | <1 second (first 50 messages) |
| Search response time | <2 seconds |
| Attachment preview generation | <5 seconds |
| Real-time notification delivery | <2 seconds |

### 5.6 Storage Requirements

**Email Retention:**
- Keep all inbox messages for 2 years
- After assignment, message linked to deal (permanent retention)
- Archived messages: 2 year retention
- Spam: 30 day retention

**Attachment Storage:**
- Temporary storage: 30 days (before assignment)
- Permanent storage: After assignment to deal (via Google Drive)

**Estimated Storage:**
- Average email size: 50KB
- Average attachment size: 2MB
- Expected volume: 500 emails/month
- **Monthly:** ~25GB (500 emails × 50KB + 500 × 2MB)
- **Annual:** ~300GB

---

## 6. UI/UX Requirements

### 6.1 Page Layout

**Desktop Layout (1920px+):**
```
┌─────────────────────────────────────────────────────────────┐
│  Header (INSPIRE nav)                                        │
├──────────┬──────────────────────────────────────────────────┤
│  Sidebar │  Main Content Area                               │
│          │                                                   │
│          │  ┌───────────────────────────────────────────┐   │
│          │  │  Inbox Header                             │   │
│          │  │  [Search] [Filters ▼] [+ New Message]    │   │
│          │  └───────────────────────────────────────────┘   │
│          │                                                   │
│          │  ┌───────────────────────────────────────────┐   │
│          │  │  Filter Chips                             │   │
│          │  │  [New: 12] [Read: 5] [High Priority: 3]  │   │
│          │  └───────────────────────────────────────────┘   │
│          │                                                   │
│          │  ┌───────────────────────────────────────────┐   │
│          │  │  Message List                             │   │
│          │  │  ─────────────                            │   │
│          │  │  [ ] 🔴 john@borrower.com                 │   │
│          │  │      Re: Bank Statements - 123 Main St    │   │
│          │  │      AI: Borrower submitted updated...    │   │
│          │  │      📎 2   🏠 123 Main (85%)  10m ago   │   │
│          │  │  ───────────────────────────────────────  │   │
│          │  │  [ ] 🟡 title@company.com                 │   │
│          │  │      Title Report - 456 Oak Ave           │   │
│          │  │      AI: Title company sent prelim...     │   │
│          │  │      📎 1   🏠 456 Oak (95%)   1h ago    │   │
│          │  │  ───────────────────────────────────────  │   │
│          │  │  ...                                      │   │
│          │  └───────────────────────────────────────────┘   │
│          │                                                   │
│          │  [Showing 1-25 of 127] [Pagination]              │
│          │                                                   │
└──────────┴──────────────────────────────────────────────────┘
```

**Split View (Message Detail):**
```
┌──────────────────────────────────┬───────────────────────────┐
│  Message List (40%)              │  Message Detail (60%)     │
│  ──────────────                  │  ─────────────            │
│  [ ] 🔴 john@borrower.com        │  From: john@borrower.com  │
│      Re: Bank Statements - ...   │  To: archive@inspire...   │
│      AI: Borrower submitted...   │  Date: Dec 10, 10:15am    │
│      📎 2   🏠 123 Main   10m    │  Subject: Re: Bank Stat...│
│  ─────────────────────────────   │                           │
│  [ ] 🟡 title@company.com        │  ┌──────────────────────┐ │
│      Title Report - 456 Oak      │  │ AI Summary           │ │
│      AI: Title company sent...   │  │ Borrower submitted   │ │
│      📎 1   🏠 456 Oak    1h     │  │ updated bank stmts...│ │
│  ─────────────────────────────   │  └──────────────────────┘ │
│  ...                             │                           │
│                                  │  Message body content...  │
│                                  │                           │
│                                  │  ┌──────────────────────┐ │
│                                  │  │ 📎 Attachments (2)   │ │
│                                  │  │ • bank_stmt_nov.pdf  │ │
│                                  │  │ • bank_stmt_dec.pdf  │ │
│                                  │  └──────────────────────┘ │
│                                  │                           │
│                                  │  [Assign to Deal ▼]      │
│                                  │  [Reply] [Forward]       │
└──────────────────────────────────┴───────────────────────────┘
```

### 6.2 Mobile Layout (<768px)

**Mobile Optimization:**
- Stack vertically (list → detail)
- Swipe gestures (left: archive, right: assign)
- Bottom action bar (sticky)
- Condensed list items
- Pull-to-refresh

### 6.3 Design System Compliance

**Use ShadCN Components:**
| Component | Usage |
|-----------|-------|
| `table` | Message list |
| `card` | Message detail panel, filter panel |
| `button` | All CTAs (Assign, Reply, Archive, etc.) |
| `input` | Search box |
| `select` | Filter dropdowns, assign dropdowns |
| `checkbox` | Bulk selection, filter checkboxes |
| `badge` | Status, priority, unread count |
| `avatar` | Sender avatar |
| `dialog` | Assignment confirmation, compose modals |
| `dropdown-menu` | More actions menu |
| `tooltip` | Hover info (AI confidence, message details) |
| `separator` | Visual dividers |
| `scroll-area` | Message list, detail body |
| `tabs` | Filter tabs (All, Unassigned, Assigned, Archived) |

### 6.4 Accessibility

| Requirement | Implementation |
|-------------|----------------|
| Keyboard Navigation | Tab through messages, Enter to open, arrow keys to navigate |
| Screen Reader Support | ARIA labels on all interactive elements, status announcements |
| Color Contrast | WCAG 2.1 AA compliant (4.5:1 minimum) |
| Focus Management | Visible focus indicators, focus trap in modals |
| Text Alternatives | Alt text for icons, descriptions for visual indicators |

---

## 7. Integration Points

### 7.1 Deal Detail Pages

**Integration:**
- Message assigned to deal → appears in Deal > Communications tab
- Attachments → auto-filed to Deal Data Room (Phase 6 integration)
- Create task from message → task appears in Deal > Tasks

**Communications Tab:**
```
┌─────────────────────────────────────────────────────────────┐
│  DEAL: 123 Main Street, Austin TX                           │
│  Tabs: [Overview] [Communications] [Tasks] [Documents] ...  │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  COMMUNICATIONS                                              │
│  ───────────────                                            │
│                                                              │
│  [All] [Emails] [Calls] [Notes] [Texts]                    │
│                                                              │
│  Timeline View:                                              │
│                                                              │
│  Dec 10, 2024 - 10:15am                                     │
│  📧 Email from john@borrower.com                            │
│  Subject: Re: Bank Statements - 123 Main St                 │
│  Summary: Borrower submitted updated bank statements...     │
│  📎 Attachments: bank_stmt_nov.pdf, bank_stmt_dec.pdf      │
│  [View Full Message] [Reply] [Create Task]                  │
│                                                              │
│  Dec 9, 2024 - 3:45pm                                       │
│  📧 Email to john@borrower.com                              │
│  From: loans@usdvcapital.com (Sarah Johnson)                │
│  Subject: Bank Statements Needed                            │
│  [View Message]                                              │
│                                                              │
│  ...                                                         │
└─────────────────────────────────────────────────────────────┘
```

### 7.2 Tasks & Activity Integration

**Create Task from Message:**
- Task auto-linked to message
- Task description includes link back to message
- Task assigned to suggested team member
- Task appears in Tasks page

### 7.3 Dashboard Integration

**Inbox Card on Dashboard:**
- Show unread count
- List 2-3 most recent unassigned messages
- Quick assign button
- Link to full Inbox page

### 7.4 Borrower Portal Integration (Future)

**Future Feature:**
- Borrowers can see their sent messages
- Track status (received, assigned, in progress, resolved)
- Reply to messages
- Upload documents via message

### 7.5 Data Room Integration (Phase 6)

**Automatic Filing:**
- Attachments from assigned messages auto-file to deal data room
- AI classification determines target folder
- Maintains link back to original message
- Updates diligence checklist

---

## 8. Security Requirements

### 8.1 Email Security

| Security Layer | Implementation |
|----------------|----------------|
| SPF Validation | Verify sender domain (reject on fail) |
| DKIM Validation | Verify email signature (reject on fail) |
| Spam Filtering | Reject spam score >5.0, flag >3.0 |
| Virus Scanning | Scan all attachments (ClamAV or cloud service) |
| Rate Limiting | Max 100 emails/hour from single sender |
| Malicious Link Detection | Scan URLs in body, warn before opening |

### 8.2 Data Security

| Protection | Method |
|------------|--------|
| PII Encryption | Encrypt sensitive data at rest (SSN, etc. in attachments) |
| Access Control | Role-based permissions (who can view Inbox) |
| Audit Logging | Log all message views, assignments, downloads |
| Data Retention | Automatic archival/deletion per retention policy |

### 8.3 Access Control

**Permissions:**
| Role | View Inbox | Assign to Deal | Assign to User | Archive | Delete |
|------|------------|----------------|----------------|---------|--------|
| Loan Officer | ✅ | ✅ (own deals) | ✅ (self) | ✅ | ❌ |
| Processor | ✅ | ✅ (all deals) | ✅ (team) | ✅ | ❌ |
| Underwriter | ✅ | ✅ (all deals) | ✅ (team) | ✅ | ❌ |
| Ops Manager | ✅ | ✅ (all deals) | ✅ (all) | ✅ | ✅ |
| Admin | ✅ | ✅ (all deals) | ✅ (all) | ✅ | ✅ |

---

## 9. Testing Requirements

### 9.1 Unit Tests

**Email Processing:**
- Parse email headers correctly
- Extract attachments
- Handle various email formats (HTML, plain text, mixed)
- Thread detection logic
- Spam score calculation

**AI Features:**
- Summary generation accuracy
- Deal association matching
- Assignee suggestion logic
- Priority detection
- Message categorization

### 9.2 Integration Tests

**Email Service:**
- SendGrid webhook ingestion
- IMAP polling fallback
- Attachment download and storage
- Virus scanning
- Email sending (reply, forward)

**Database:**
- Message CRUD operations
- Assignment workflows
- Search and filter queries
- Bulk operations

### 9.3 E2E Tests

**User Workflows:**
1. New email received → appears in Inbox → assign to deal → message moves to deal communications
2. Email with attachment → assign to deal → attachment files to data room
3. High priority message → notification sent → user assigns → task created
4. Bulk selection → bulk assign to suggested deals → verify assignments
5. Reply to message → email sent → reply appears in thread

### 9.4 Load Tests

| Scenario | Target |
|----------|--------|
| Concurrent users viewing Inbox | 50 users |
| Email ingestion rate | 100 emails/minute |
| Search query performance | <2 seconds with 10,000 messages |
| Real-time notification delivery | <2 seconds to all connected clients |

---

## 10. Dependencies

### 10.1 External Services

| Service | Purpose | Status |
|---------|---------|--------|
| SendGrid Inbound Parse | Email ingestion | Required |
| Gmail IMAP (fallback) | Email polling | Required |
| GPT-4o / Claude API | AI processing | Required |
| Google Drive API | Attachment storage | Required |
| ClamAV or cloud service | Virus scanning | Required |

### 10.2 Internal Dependencies

| Dependency | Required For | Status |
|------------|--------------|--------|
| Deal Management System | Deal assignment | Existing |
| User/Team Management | User assignment | Existing |
| Tasks System | Create task from message | Existing (Phase 8) |
| Data Room (Phase 6) | Attachment filing | Existing |
| Communications Tab | Message history | Future |

---

## 11. Launch Checklist

### 11.1 Pre-Launch

- [ ] Email DNS configured (MX record for archive subdomain)
- [ ] SendGrid Inbound Parse webhook configured
- [ ] IMAP fallback credentials configured
- [ ] AI processing pipeline tested and validated
- [ ] Database schema deployed
- [ ] API endpoints implemented and tested
- [ ] UI components built with ShadCN
- [ ] Mobile responsive design verified
- [ ] Accessibility audit passed (WCAG 2.1 AA)
- [ ] Security review completed
- [ ] Virus scanning service integrated
- [ ] Email templates created (replies, forwards)
- [ ] Notification system tested (in-app, email, Roam)
- [ ] Real-time WebSocket connection tested
- [ ] Performance benchmarks met

### 11.2 Launch

- [ ] Beta test with 5-10 internal users (1 week)
- [ ] Monitor email ingestion success rate
- [ ] Validate AI accuracy against sample data
- [ ] Collect user feedback on UX
- [ ] Fix critical bugs
- [ ] Full team rollout
- [ ] Announce to borrowers/vendors (new email address)
- [ ] Monitor for first 48 hours

### 11.3 Post-Launch

- [ ] Weekly AI accuracy review (first month)
- [ ] User feedback survey
- [ ] Performance monitoring and optimization
- [ ] Iterate on AI prompts based on accuracy
- [ ] Add additional email templates based on usage
- [ ] Plan Phase 2 features (auto-replies, email rules, etc.)

---

## 12. Future Enhancements (Phase 10.2+)

### 12.1 Short-Term (3-6 months)

**Auto-Assignment Rules:**
- Configure rules for automatic assignment
- Example: "If sender is borrower AND mentions deal address, auto-assign to deal"
- Example: "If sender domain is 'firstam.com', auto-assign to processor"

**Email Templates Library:**
- Expand template collection
- Allow users to create custom templates
- Track template usage and effectiveness

**Advanced Search:**
- Saved searches
- Search across all deal communications (not just Inbox)
- Regex support

**Collaborative Features:**
- Add notes/comments on messages (internal discussion)
- @mention team members
- Share message with specific users

### 12.2 Long-Term (6-12 months)

**Smart Auto-Replies:**
- AI-generated auto-replies for common inquiries
- Example: "Thank you for submitting documents. Our team will review within 24 hours."
- Requires review before sending

**Sentiment Analysis:**
- Detect frustrated/angry borrowers
- Escalate to LO automatically
- Track sentiment trends

**Email Automation:**
- Trigger workflows based on email content
- Example: Appraisal report received → auto-update deal status → notify underwriter

**WhatsApp Integration:**
- Inbox includes messages from WhatsApp Business API
- Unified communication view

**Voice Transcription:**
- Voicemail transcription → appears in Inbox
- Unified communication across all channels

---

*End of Phase 10 PRD*
