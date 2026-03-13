# INSPIRE - Phase 9 Product Requirements Document

**Product Name:** INSPIRE
**Company:** USDV Capital
**Document Type:** Phase 9 PRD (Tasks & Activity)
**Version:** 1.0
**Last Updated:** January 2026

---

## 1. Overview

Phase 9 introduces the dedicated **Tasks & Activity** page in INSPIRE's loan origination platform. This page consolidates two previously separate sections into a unified workspace that enables loan officers, underwriters, and processors to manage their workflow tasks and monitor deal-related activity in real-time.

### 1.1 Purpose

The Tasks & Activity page serves as the operational hub for INSPIRE users, providing:

- **Task Management** - Create, assign, track, and complete tasks tied to loan deals and workflow stages
- **Activity Monitoring** - Real-time feed of all deal-related actions, status changes, and system events
- **Unified Workflow** - Single interface combining action items and audit trail to reduce context switching
- **Team Coordination** - Visibility into team members' tasks and activities across all active deals

### 1.2 User Personas

**Primary Users:**

1. **Loan Officers**
   - Create tasks for themselves and team members
   - Monitor deal progression through activity feed
   - Track pre-closing and post-closing tasks
   - Respond to borrower requests and document submissions

2. **Underwriters**
   - Manage underwriting review tasks
   - Track document submissions and reviews
   - Monitor exception approvals and denials
   - Coordinate with processors on document collection

3. **Processors**
   - Handle document collection tasks
   - Track third-party coordinator tasks (appraisal, title, insurance)
   - Monitor closing timeline tasks
   - Coordinate with loan officers and underwriters

**Secondary Users:**

4. **Operations Managers**
   - Monitor team workload and task completion
   - Identify bottlenecks in deal pipeline
   - Review activity patterns for process optimization

5. **Executives/Partners**
   - High-level visibility into team activity
   - Monitor key milestones (applications, approvals, fundings)

---

## 2. Goals & Success Metrics

### 2.1 Goals

1. **Increase Operational Efficiency** - Reduce time spent searching for task information and deal updates
2. **Improve Task Completion Rates** - Ensure critical tasks are completed on time through better visibility and reminders
3. **Enhance Team Collaboration** - Enable seamless handoffs between loan officers, underwriters, and processors
4. **Provide Audit Trail** - Comprehensive activity log for compliance and quality assurance
5. **Reduce Context Switching** - Single page for both action items (tasks) and information (activity)

### 2.2 Success Metrics

| Metric | Target | Measurement Method |
|--------|--------|-------------------|
| Task completion rate (on time) | >85% | Tasks completed by due date / total tasks |
| Average time to complete critical tasks | <4 hours | Time from creation to completion for high-priority tasks |
| Activity page daily active usage | >80% of users | Users viewing activity feed / total active users |
| Task creation rate | >5 tasks per deal | Tasks created / active deals |
| User satisfaction with task management | >4.2/5 | Post-launch user survey |
| Time spent searching for updates | <2 min/day | User behavioral tracking |

---

## 3. User Flows

### 3.1 High-Level User Journey

```
┌────────────────────────────────────────────────────────────────────┐
│                    TASKS & ACTIVITY PAGE FLOWS                      │
├────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  TASK MANAGEMENT FLOW                                              │
│  ────────────────────                                              │
│  Navigate to Tasks & Activity → View My Tasks → Filter/Sort →     │
│  Create New Task → Assign → Set Due Date → Save                    │
│                    ↓                                                │
│  Monitor Task → Mark Complete → Task appears in Activity Feed      │
│                                                                     │
│  ACTIVITY MONITORING FLOW                                          │
│  ────────────────────────                                          │
│  Navigate to Tasks & Activity → View Activity Feed → Filter by    │
│  Deal/Type/User → Click Activity → Navigate to Related Entity →   │
│  Take Action                                                        │
│                                                                     │
│  DEAL-CENTRIC WORKFLOW                                             │
│  ────────────────────────                                          │
│  View Deal → Navigate to Tasks & Activity → Filter by Deal →      │
│  See All Tasks for Deal → See All Activity for Deal → Create      │
│  New Task → Complete Tasks                                         │
│                                                                     │
│  TEAM COORDINATION FLOW                                            │
│  ───────────────────────                                           │
│  View All Tasks → Filter by Assignee → See Team Member Workload → │
│  Reassign Task → Add Comment → Notify Assignee                     │
│                                                                     │
└────────────────────────────────────────────────────────────────────┘
```

### 3.2 Task Creation Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                                                                      │
│  Quick Task Creation (Dashboard)                                    │
│  ───────────────────────────────                                    │
│  Click "+ Add Task" → Quick Modal → Enter Title, Deal, Due Date →  │
│  Save → Task appears in My Tasks                                    │
│                                                                      │
│  Detailed Task Creation (Tasks & Activity Page)                     │
│  ─────────────────────────────────────────────                      │
│  Click "New Task" → Full Form → Enter:                              │
│    - Title (required)                                               │
│    - Description (optional)                                         │
│    - Deal (required or "General")                                   │
│    - Assignee (required, default: me)                               │
│    - Due Date (required)                                            │
│    - Priority (High/Medium/Low)                                     │
│    - Task Type (Document Request, Review, Follow-up, etc.)          │
│    - Dependencies (optional, requires other task completion)        │
│  → Save → Task appears in filtered view                             │
│                                                                      │
│  Template-Based Task Creation                                       │
│  ────────────────────────────────                                   │
│  Select Deal → Click "Add Stage Tasks" → Select Stage Template →   │
│  System creates 5-10 tasks based on stage → Review → Confirm →     │
│  All tasks created                                                  │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

### 3.3 Activity Feed Interaction Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                                                                      │
│  View Activity Entry → See:                                         │
│    - Actor (who did it)                                             │
│    - Action (what happened)                                         │
│    - Object (what was affected)                                     │
│    - Deal (which deal)                                              │
│    - Timestamp (when)                                               │
│                                                                      │
│  Click Activity → Navigate to Related Entity:                       │
│    - Document upload → View document                                │
│    - Stage change → View deal overview                              │
│    - Task completion → View task details                            │
│    - Comment added → View comment thread                            │
│                                                                      │
│  Filter Activity → By:                                              │
│    - Deal (single or multiple)                                      │
│    - Activity Type (documents, tasks, stages, comments)             │
│    - User (team member)                                             │
│    - Date Range (last 24hrs, 7 days, 30 days, custom)              │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 4. Functional Requirements

### 4.1 Tasks Section

#### 4.1.1 Task List & Views

**View Options:**

| View | Description | Default Filters |
|------|-------------|----------------|
| **My Tasks** | Tasks assigned to current user | Assignee = Me, Status = Open |
| **All Tasks** | All tasks across all deals | None |
| **Deal Tasks** | Tasks for specific deal | Deal = Selected Deal |
| **Team Tasks** | Tasks for current user's team | Team = My Team |
| **Overdue** | Tasks past due date | Due Date < Today, Status = Open |
| **Completed** | Recently completed tasks | Status = Completed, Last 30 days |

**List Display Columns:**

- Checkbox (for bulk actions)
- Task Title
- Deal (clickable link)
- Assignee (avatar + name)
- Due Date (with overdue highlighting)
- Priority (High/Medium/Low badge)
- Task Type (icon)
- Status (Open/In Progress/Completed)
- Actions (Edit, Complete, Delete)

**Sorting Options:**

- Due Date (ascending/descending)
- Priority (High → Low, Low → High)
- Created Date (newest/oldest)
- Deal Name (A-Z, Z-A)
- Assignee Name (A-Z, Z-A)

**Filtering Options:**

| Filter | Type | Options |
|--------|------|---------|
| Status | Multi-select | Open, In Progress, Completed |
| Priority | Multi-select | High, Medium, Low |
| Assignee | Multi-select | Team member names |
| Deal | Multi-select | Active deal names |
| Task Type | Multi-select | Document Request, Review, Follow-up, Closing, Post-Closing, General |
| Due Date | Range picker | Overdue, Today, This Week, This Month, Custom Range |

#### 4.1.2 Task Creation

**Quick Task (Modal):**

| Field | Type | Required | Default |
|-------|------|----------|---------|
| Title | Text | Yes | Empty |
| Deal | Autocomplete | No | Current deal (if in deal context) |
| Assignee | Dropdown | Yes | Current user |
| Due Date | Date picker | Yes | Tomorrow |
| Priority | Radio | No | Medium |

**Detailed Task (Full Form):**

| Field | Type | Required | Validation | Notes |
|-------|------|----------|------------|-------|
| Title | Text | Yes | Max 255 chars | |
| Description | Rich text | No | Max 5000 chars | Supports markdown |
| Deal | Autocomplete | No | Valid deal ID | Or "General" for non-deal tasks |
| Assignee | Dropdown | Yes | Team member | Can reassign later |
| Due Date | Date + Time | Yes | Future date | Can set time (default EOD) |
| Priority | Dropdown | No | High/Medium/Low | Default: Medium |
| Task Type | Dropdown | Yes | See task types | Affects templates |
| Dependencies | Multi-select | No | Other task IDs | "Blocked by" tasks |
| Attachments | File upload | No | Max 5 files, 10MB each | |
| Comments | Text | No | | Add initial context |

**Task Types:**

- Document Request (e.g., "Request bank statements from borrower")
- Review (e.g., "Review appraisal report")
- Follow-up (e.g., "Follow up with title company on commitment")
- Closing (e.g., "Send closing instructions to escrow")
- Post-Closing (e.g., "Verify funding disbursement")
- Exception (e.g., "Submit LTV variance exception request")
- Third-Party Coordination (e.g., "Order appraisal")
- General (non-categorized)

#### 4.1.3 Task Templates

Pre-configured task sets for common workflows:

**Stage-Based Templates:**

| Stage | Template Tasks | Auto-Assignee |
|-------|---------------|---------------|
| **Application** | • Review application completeness<br>• Request missing documents<br>• Verify borrower information<br>• Order credit report | Processor |
| **Underwriting** | • Review credit report<br>• Analyze deal sizing<br>• Review appraisal<br>• Identify exceptions<br>• Generate credit memo | Underwriter |
| **Approval** | • Submit to credit committee<br>• Communicate approval to borrower<br>• Send term sheet | Loan Officer |
| **Closing** | • Order title commitment<br>• Order insurance<br>• Coordinate closing date<br>• Prepare closing docs<br>• Send closing instructions | Processor |
| **Post-Closing** | • Verify funding<br>• Send welcome package<br>• Set up servicing<br>• File final documents | Processor |

**Custom Templates:**

Users can create and save custom task templates for repeated workflows.

#### 4.1.4 Task Management Actions

**Individual Task Actions:**

| Action | Description | Permissions |
|--------|-------------|-------------|
| **Edit** | Modify task fields | Creator or Assignee |
| **Complete** | Mark as complete (timestamp recorded) | Assignee |
| **Delete** | Remove task | Creator or Admin |
| **Reassign** | Change assignee (notification sent) | Creator, Assignee, or Admin |
| **Change Priority** | Update urgency level | Creator or Assignee |
| **Reschedule** | Change due date | Creator or Assignee |
| **Add Comment** | Add note to task thread | Anyone |
| **Attach File** | Upload related document | Anyone |
| **Link to Deal** | Associate with deal | Creator or Assignee |

**Bulk Actions (Multi-select):**

- Complete Selected
- Reassign Selected
- Change Priority
- Reschedule
- Delete Selected

#### 4.1.5 Task Notifications

**Notification Triggers:**

| Event | Recipient | Channel | Timing |
|-------|-----------|---------|--------|
| Task assigned to you | Assignee | Email, In-app | Immediate |
| Task due today | Assignee | Email, In-app | 9:00 AM on due date |
| Task overdue | Assignee, Creator | Email, In-app | Daily at 9:00 AM |
| Task completed | Creator (if different from assignee) | In-app | Immediate |
| Task reassigned | New assignee | Email, In-app | Immediate |
| Comment added to your task | Assignee | In-app | Immediate |
| Dependent task completed | Task creators | In-app | Immediate |

**Notification Settings:**

Users can configure notification preferences:
- Email notifications (on/off per event type)
- In-app notifications (on/off per event type)
- Digest emails (daily summary of tasks)

#### 4.1.6 Task Search

**Search Capabilities:**

- **Full-text search** across task titles and descriptions
- **Search filters** (same as list filters)
- **Quick search** from header (global)
- **Saved searches** for frequently used filters

**Search Results Display:**

- Matching text highlighted
- Relevance scoring (title match > description match)
- Sort by relevance or date

#### 4.1.7 Task Dependencies

**Dependency Types:**

- **Blocked By** - This task cannot start until specified task(s) are complete
- **Blocks** - Other tasks cannot start until this task is complete

**Dependency Behavior:**

- Tasks with incomplete dependencies show "Blocked" status
- Completing a task auto-notifies creators of dependent tasks
- Visual indicator on task list (lock icon for blocked tasks)
- Dependency chain view (see all related tasks)

---

### 4.2 Activity Section

#### 4.2.1 Activity Feed Display

**Activity Entry Format:**

```
[Avatar] [Actor] [Action] [Object] [Additional Context]
         [Deal Link] • [Timestamp]
```

**Example Entries:**

- **John Smith** uploaded **Appraisal_123_Main_St.pdf**
  *123 Main St, Austin TX • 10 minutes ago*

- **Sarah Johnson** moved **456 Oak Ave** to **Closing**
  *456 Oak Ave, Dallas TX • 25 minutes ago*

- **System** generated **Credit Memo** for 789 Pine Rd
  *789 Pine Rd, Houston TX • 45 minutes ago*

- **987 Cedar Ln** has been **funded**! **$425,000**
  *987 Cedar Ln, Dallas TX • Yesterday 4:30 PM*

**Activity Types Tracked:**

| Category | Activity Types |
|----------|----------------|
| **Documents** | Upload, Download, Delete, Share, Sign |
| **Deals** | Create, Stage Change, Status Change, Archive |
| **Tasks** | Create, Assign, Complete, Delete, Overdue |
| **Comments** | Add, Edit, Delete, Mention |
| **Approvals** | Submit, Approve, Deny, Exception Request |
| **Sizing** | Quote Generated, Quote Updated, Terms Changed |
| **Credit** | Credit Report Ordered, Credit Memo Generated, Credit Approved |
| **Closing** | Closing Date Set, Closing Docs Sent, Funded |
| **System** | Automated reminders, Scheduled reports, Data imports |

#### 4.2.2 Activity Feed Features

**Real-time Updates:**

- New activities appear automatically (WebSocket or polling)
- Visual indicator for new activity ("New Activity" badge)
- Auto-scroll to new activity (optional, user preference)

**Pagination:**

- Load 50 activities at a time
- "Load More" button at bottom
- Infinite scroll option (user preference)

**Grouping:**

- Group by Date (Today, Yesterday, This Week, Last Week, Older)
- Group by Deal (all activities for same deal clustered)
- Group by User (all activities by same user clustered)
- Group by Type (all document uploads together, etc.)

**Activity Details:**

- Click activity to see expanded details
- Show before/after values for changes (e.g., stage change: "Application → Underwriting")
- Show attached documents/files
- Show related comments
- Navigate to related entity (deal, document, task)

#### 4.2.3 Activity Filtering

**Filter Options:**

| Filter | Type | Options |
|--------|------|---------|
| **Deal** | Multi-select | All active deals |
| **Activity Type** | Multi-select | Documents, Tasks, Deals, Comments, Approvals, Sizing, Credit, Closing, System |
| **User** | Multi-select | Team members + System |
| **Date Range** | Range picker | Last 24 hours, Last 7 days, Last 30 days, Custom range |
| **Deal Stage** | Multi-select | Prospect, Application, Underwriting, Approval, Closing, Post-Closing |

**Saved Filters:**

- Save frequently used filter combinations
- Quick access dropdown
- Share filters with team

#### 4.2.4 Activity Search

**Search Capabilities:**

- Full-text search across activity descriptions
- Search within filtered results
- Search by deal name, user name, document name

**Search Results:**

- Highlight matching text
- Maintain filters while searching
- Sort by relevance or date

#### 4.2.5 Activity Export

**Export Formats:**

- CSV (for spreadsheet analysis)
- PDF (for audit reports)
- JSON (for data integration)

**Export Scope:**

- Current filtered view
- All activities for selected deal(s)
- All activities for date range
- Custom selection (max 10,000 entries)

**Export Fields:**

- Timestamp, Actor, Action, Object, Deal, Additional Context, Activity Type

#### 4.2.6 Activity Notifications

**Activity-Based Notifications:**

| Trigger | Recipient | Channel |
|---------|-----------|---------|
| Mentioned in comment | Mentioned user | Email, In-app |
| Document uploaded to my deal | Deal owner | In-app |
| Deal stage changed | Deal owner, Assigned underwriter | In-app |
| Exception approved/denied | Deal owner | Email, In-app |

---

### 4.3 Combined Features (Tasks + Activity)

#### 4.3.1 Unified View Options

**View Modes:**

1. **Split View (Default)**
   - Left panel: Tasks (60% width)
   - Right panel: Activity Feed (40% width)
   - Resizable divider

2. **Tasks Only**
   - Full-width task list
   - Activity feed hidden (accessible via tab)

3. **Activity Only**
   - Full-width activity feed
   - Tasks hidden (accessible via tab)

4. **Timeline View**
   - Combined chronological view of tasks and activity
   - Tasks shown as milestone markers
   - Activity shown as timeline entries
   - Filter to show: All, Tasks Only, Activity Only

#### 4.3.2 Cross-Linking

**Task-Activity Integration:**

- Completing a task creates an activity entry
- Activity entry links back to task details
- Creating task from activity (e.g., "Document uploaded" → "Create task to review document")

**Deal-Centric View:**

- Filter both tasks and activity by same deal
- See all tasks for deal + all activity for deal simultaneously
- Quick toggle between deal contexts

#### 4.3.3 Dashboard Integration

**Dashboard Summary Cards:**

On the main Dashboard page, show:

1. **Tasks Card** (compact view)
   - My tasks due today (up to 5)
   - Overdue task count
   - "View All Tasks" link → navigates to Tasks & Activity page

2. **Recent Activity Card** (compact view)
   - Last 10 activities
   - "View All Activity" link → navigates to Tasks & Activity page

#### 4.3.4 Deal Page Integration

From any Deal Detail page:

- **Tasks Tab** - Show all tasks for this deal
- **Activity Tab** - Show all activity for this deal
- Quick "Add Task" button in deal header
- Activity timeline in deal sidebar

---

## 5. Technical Requirements

### 5.1 Performance

| Requirement | Target | Measurement |
|-------------|--------|-------------|
| Task list initial load | <500ms | Time to render 100 tasks |
| Activity feed initial load | <500ms | Time to render 50 activities |
| Real-time activity update latency | <2s | Time from action to feed update |
| Search response time | <300ms | Time to display search results |
| Filter application | <200ms | Time to re-render filtered list |
| Task creation/update | <300ms | API round-trip time |

**Scalability:**

- Handle 10,000+ tasks per user
- Handle 100,000+ activity entries per month
- Support 50+ concurrent users
- Efficient pagination (cursor-based)

### 5.2 Real-Time Updates

**Technology Options:**

1. **WebSocket** (preferred)
   - Persistent connection for real-time updates
   - Push new activities to connected clients
   - Connection state management

2. **Server-Sent Events (SSE)** (fallback)
   - One-way server → client updates
   - Simpler than WebSocket

3. **Polling** (fallback for incompatible clients)
   - Poll every 30 seconds for new activities
   - Reduce polling frequency when tab inactive

**Update Strategy:**

- New activities: Push immediately
- Activity count badges: Update on push
- Task status changes: Push immediately
- Optimistic UI updates (show change before server confirmation)

### 5.3 Data Models

**Task Model:**

```typescript
interface Task {
  id: string;
  title: string;
  description?: string;
  dealId?: string; // null for general tasks
  assigneeId: string;
  creatorId: string;
  dueDate: Date;
  dueTime?: string; // HH:mm format
  priority: 'high' | 'medium' | 'low';
  status: 'open' | 'in_progress' | 'completed';
  taskType: 'document_request' | 'review' | 'follow_up' | 'closing' | 'post_closing' | 'exception' | 'third_party' | 'general';
  dependsOn?: string[]; // task IDs this task is blocked by
  blocks?: string[]; // task IDs blocked by this task
  attachments?: Attachment[];
  comments?: Comment[];
  completedAt?: Date;
  completedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

**Activity Model:**

```typescript
interface Activity {
  id: string;
  actorId: string; // user ID or 'system'
  actorName: string;
  actorType: 'user' | 'system';
  action: string; // 'uploaded', 'moved', 'generated', 'completed', etc.
  objectType: 'document' | 'deal' | 'task' | 'comment' | 'approval' | 'sizing' | 'credit';
  objectId: string;
  objectName: string;
  dealId?: string;
  dealName?: string;
  additionalContext?: Record<string, any>; // e.g., { from: 'Application', to: 'Underwriting' }
  metadata?: Record<string, any>; // flexible data
  timestamp: Date;
  category: 'documents' | 'deals' | 'tasks' | 'comments' | 'approvals' | 'sizing' | 'credit' | 'closing' | 'system';
}
```

**Comment Model:**

```typescript
interface Comment {
  id: string;
  taskId?: string; // for task comments
  dealId?: string; // for deal comments
  authorId: string;
  authorName: string;
  content: string; // markdown supported
  mentions?: string[]; // user IDs mentioned
  createdAt: Date;
  updatedAt?: Date;
  deletedAt?: Date;
}
```

### 5.4 API Endpoints

```typescript
// Tasks
GET    /api/tasks                    // List tasks (with filters)
POST   /api/tasks                    // Create task
GET    /api/tasks/:id                // Get task details
PUT    /api/tasks/:id                // Update task
DELETE /api/tasks/:id                // Delete task
POST   /api/tasks/:id/complete       // Mark complete
POST   /api/tasks/:id/comments       // Add comment
POST   /api/tasks/bulk-complete      // Bulk complete
POST   /api/tasks/bulk-reassign      // Bulk reassign

// Task Templates
GET    /api/task-templates           // List templates
POST   /api/task-templates           // Create template
POST   /api/deals/:dealId/apply-template // Apply template to deal

// Activity
GET    /api/activity                 // List activities (with filters)
GET    /api/activity/:id             // Get activity details
POST   /api/activity/export          // Export activities

// Real-time
WS     /api/ws/activity              // WebSocket for real-time updates
GET    /api/activity/poll            // Polling endpoint (fallback)

// Search
GET    /api/search/tasks             // Search tasks
GET    /api/search/activity          // Search activity
```

### 5.5 Security

**Permissions:**

| Action | Loan Officer | Underwriter | Processor | Operations Manager | Executive |
|--------|--------------|-------------|-----------|-------------------|-----------|
| View own tasks | ✓ | ✓ | ✓ | ✓ | ✓ |
| View team tasks | ✓ | ✓ | ✓ | ✓ | ✓ |
| Create task | ✓ | ✓ | ✓ | ✓ | ✗ |
| Edit own task | ✓ | ✓ | ✓ | ✓ | ✗ |
| Edit any task | ✗ | ✗ | ✗ | ✓ | ✗ |
| Delete task | Creator only | Creator only | Creator only | ✓ | ✗ |
| View activity | ✓ | ✓ | ✓ | ✓ | ✓ |
| Export activity | ✓ | ✓ | ✓ | ✓ | ✓ |

**Data Security:**

- Task descriptions may contain PII → encrypt at rest
- Activity logs contain audit trail → immutable, append-only
- Access logs for all activity views and exports
- Role-based access control (RBAC) on all endpoints

---

## 6. UI/UX Requirements

### 6.1 Layout Structure

**Page Layout:**

```
┌─────────────────────────────────────────────────────────────┐
│  Header: "Tasks & Activity"  [View Mode Tabs]  [+ New Task] │
├─────────────────────────────────────────────────────────────┤
│  Filters: [Deal ▼] [Status ▼] [Assignee ▼] [Due Date ▼]    │
│          [Clear Filters]           [Search: ____________]    │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────────────────────┬──────────────────────────┐    │
│  │  TASKS (60%)             │  ACTIVITY (40%)          │    │
│  │                          │                          │    │
│  │  [Sort: Due Date ▼]      │  [Group: Date ▼]         │    │
│  │                          │                          │    │
│  │  ☐ Task 1 (High)         │  ● Activity 1            │    │
│  │  ☐ Task 2 (Medium)       │  ● Activity 2            │    │
│  │  ☐ Task 3 (High)         │  ● Activity 3            │    │
│  │  ☐ Task 4 (Low)          │  ● Activity 4            │    │
│  │  ...                     │  ...                     │    │
│  │                          │                          │    │
│  │  [Load More]             │  [Load More]             │    │
│  └──────────────────────────┴──────────────────────────┘    │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

**View Mode Tabs:**

- Split View (default)
- Tasks Only
- Activity Only
- Timeline

### 6.2 Design System Compliance

**ShadCN Components to Use:**

| UI Element | ShadCN Component |
|------------|------------------|
| Task list checkboxes | `checkbox` |
| Priority badges | `badge` |
| Filters | `select`, `multi-select`, `date-picker` |
| Task modal | `dialog` |
| Task form | `form`, `input`, `textarea`, `select` |
| Activity cards | `card` |
| Tabs (view modes) | `tabs` |
| Search | `input` with search icon |
| Avatars | `avatar` |
| Tooltips (help text) | `tooltip` |
| Dropdown menus | `dropdown-menu` |
| Buttons | `button` |
| Alerts (overdue tasks) | `alert` |
| Toast notifications | `toast` |

**Color Palette:**

- High Priority: Red (`bg-red-100`, `text-red-800`)
- Medium Priority: Yellow (`bg-yellow-100`, `text-yellow-800`)
- Low Priority: Green (`bg-green-100`, `text-green-800`)
- Completed: Gray (`bg-gray-100`, `text-gray-600`)
- Overdue: Red background highlight
- New Activity: Blue dot indicator

### 6.3 Responsive Design

| Breakpoint | Layout Changes |
|------------|----------------|
| **Desktop (1280px+)** | Split view (60/40), all filters visible |
| **Tablet (768px-1279px)** | Tabs instead of split, single column |
| **Mobile (<768px)** | Tabs, collapsed filters (expandable), single column |

**Mobile-Specific:**

- Swipe gestures: Swipe right on task to complete, swipe left to edit
- Bottom sheet for task creation (instead of modal)
- Sticky "Add Task" button (floating action button)
- Condensed task cards (show title + due date only, expand on tap)

### 6.4 Accessibility

| Requirement | Implementation |
|-------------|----------------|
| **ARIA labels** | All interactive elements labeled |
| **Keyboard navigation** | Tab through tasks, Enter to open, Space to check |
| **Focus management** | Focus on first task when filtering |
| **Screen reader** | Announce task count, new activities |
| **Color contrast** | WCAG AA minimum (4.5:1 for text) |
| **Alt text** | Activity type icons have text alternatives |

---

## 7. Integration Points

### 7.1 Deal Detail Pages

**Integration:**

- Deal page has "Tasks" tab showing all tasks for that deal
- Deal page has "Activity" tab showing all activity for that deal
- "Add Task" button in deal header
- Activity timeline in deal sidebar

**Behavior:**

- Clicking task/activity in Tasks & Activity page can navigate to deal
- Creating task from deal auto-associates with that deal
- Activity generated from deal actions auto-links to deal

### 7.2 Pipeline Board

**Integration:**

- Each pipeline card shows task count badge
- Clicking task badge filters Tasks & Activity page to that deal
- Overdue task indicator on pipeline cards

**Task Templates:**

- Moving deal to new stage prompts: "Create stage tasks?" → applies template

### 7.3 Dashboard

**Integration:**

- Dashboard shows "Tasks" summary card (top 5 tasks due today)
- Dashboard shows "Recent Activity" summary card (last 10 activities)
- "View All" links navigate to Tasks & Activity page with appropriate filters

### 7.4 Documents

**Integration:**

- Document uploads/downloads create activity entries
- "Request Document" task type creates task + sends notification
- Completing document upload task auto-marks task complete

### 7.5 Notifications System

**Integration:**

- Task notifications (due, overdue, assigned) sent via notification system
- Activity notifications (mentions, comments) sent via notification system
- In-app notification bell shows unread task/activity notifications
- Notification click navigates to Tasks & Activity page with filter applied

---

## 8. User Stories

### 8.1 Loan Officer Stories

**Story 1:**
As a **Loan Officer**, I want to **see all my tasks due today** so that **I can prioritize my work**.

**Acceptance Criteria:**
- [ ] Navigate to Tasks & Activity page
- [ ] Default view shows "My Tasks" filtered to "Due Today"
- [ ] Tasks sorted by due time (earliest first)
- [ ] Overdue tasks appear at top with red highlight

**Story 2:**
As a **Loan Officer**, I want to **create a task for my processor to request bank statements** so that **I can track document collection**.

**Acceptance Criteria:**
- [ ] Click "New Task" button
- [ ] Select task type "Document Request"
- [ ] Assign to processor
- [ ] Set due date
- [ ] Save task
- [ ] Processor receives email notification

**Story 3:**
As a **Loan Officer**, I want to **see all activity for a specific deal** so that **I know what's happened since I last checked**.

**Acceptance Criteria:**
- [ ] Filter activity feed by deal name
- [ ] See all activities for that deal in chronological order
- [ ] New activities appear automatically (real-time)

### 8.2 Underwriter Stories

**Story 4:**
As an **Underwriter**, I want to **mark a review task as complete** so that **I can track my progress**.

**Acceptance Criteria:**
- [ ] Click checkbox or "Complete" button on task
- [ ] Task moves to completed section
- [ ] Activity entry created: "Underwriter completed 'Review appraisal'"
- [ ] Task creator notified (if different from underwriter)

**Story 5:**
As an **Underwriter**, I want to **see when an appraisal was uploaded** so that **I know when to start my review**.

**Acceptance Criteria:**
- [ ] Activity feed shows "John Smith uploaded Appraisal_123_Main_St.pdf"
- [ ] Click activity to view document
- [ ] Timestamp shows when upload occurred

### 8.3 Processor Stories

**Story 6:**
As a **Processor**, I want to **use a template to create all closing tasks** so that **I don't forget any steps**.

**Acceptance Criteria:**
- [ ] Navigate to deal in "Closing" stage
- [ ] Click "Add Stage Tasks"
- [ ] Select "Closing Template"
- [ ] System creates 8 tasks (title, insurance, closing date, etc.)
- [ ] Review tasks and confirm

**Story 7:**
As a **Processor**, I want to **reassign a task to another team member** so that **workload is balanced**.

**Acceptance Criteria:**
- [ ] Open task details
- [ ] Click "Reassign"
- [ ] Select new assignee
- [ ] Add comment explaining reassignment
- [ ] Save
- [ ] New assignee receives notification

### 8.4 Operations Manager Stories

**Story 8:**
As an **Operations Manager**, I want to **see all overdue tasks across the team** so that **I can identify bottlenecks**.

**Acceptance Criteria:**
- [ ] Navigate to Tasks & Activity page
- [ ] Select "Overdue" view
- [ ] See all tasks past due date
- [ ] Group by assignee to see workload distribution

**Story 9:**
As an **Operations Manager**, I want to **export activity for a specific deal** so that **I can create an audit report**.

**Acceptance Criteria:**
- [ ] Filter activity by deal
- [ ] Click "Export"
- [ ] Select format (PDF)
- [ ] Download report with all activities for that deal

---

## 9. Open Questions

| # | Question | Impact | Owner |
|---|----------|--------|-------|
| 1 | Should we support recurring tasks (e.g., "Monthly portfolio review")? | Feature complexity | Product |
| 2 | What is the retention policy for completed tasks and old activity? | Database size, performance | Engineering |
| 3 | Should activity feed support reactions/likes (like Slack)? | UX engagement | Product |
| 4 | Do we need task time tracking (e.g., "time spent on this task")? | Reporting, analytics | Product |
| 5 | Should we integrate with external calendars (Google Cal, Outlook)? | Integration complexity | Engineering |
| 6 | Should tasks support file attachments or just links to existing docs? | Storage, UX | Product |
| 7 | What level of activity detail should be shown (e.g., field-level changes)? | Activity noise, audit requirements | Product, Compliance |

---

## 10. Future Enhancements (Out of Scope for Phase 9)

**Post-Launch Roadmap:**

1. **Task Analytics Dashboard**
   - Task completion rates by user/team
   - Average task completion time
   - Overdue task trends
   - Bottleneck identification

2. **Advanced Task Dependencies**
   - Gantt chart view
   - Critical path analysis
   - Automatic due date adjustment when dependencies change

3. **Activity Insights**
   - Most active deals
   - Most active users
   - Activity heatmap (by hour/day)
   - Anomaly detection (unusual activity patterns)

4. **AI-Powered Features**
   - Smart task suggestions based on deal stage
   - Auto-assignment based on workload
   - Predicted task completion times
   - Activity summaries (daily digest)

5. **Mobile App**
   - Native iOS/Android apps
   - Push notifications
   - Offline mode for tasks

6. **Integration Enhancements**
   - Slack integration (task notifications in Slack)
   - Email integration (create tasks from emails)
   - Calendar integration (sync tasks to calendar)
   - Zapier integration (connect to other tools)

---

*End of Phase 9 PRD*
