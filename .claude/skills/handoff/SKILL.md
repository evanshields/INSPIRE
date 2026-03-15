---
name: handoff
description: End-of-session handoff — commit, push, update development log, and provide written session summary
disable-model-invocation: true
---

# Session Handoff

Perform all four end-of-session tasks in order:

## 1. Update Development Log

Read `docs/DEVELOPMENT-LOG.md` and add a new entry at the top (below the header). Follow the existing format exactly:

```
## YYYY-MM-DD (Session N) — Short Title

**Built by:** Todd + Claude Code

### Section Heading
- Bullet points describing what was done and why

### New Files (if any)
- List of new files created

### Decisions Made
- Key decisions and rationale
```

- Increment the session number if there's already an entry for today
- Be comprehensive — list every meaningful change, not just code
- Group changes by feature/theme, not chronologically

## 2. Commit All Changes

- Run `git status` to see all changed/new files
- Stage all relevant files (exclude `node_modules`, `.env*`, `images/`, `replit-source/`, `replit-source.zip`, and other non-source artifacts)
- Write a conventional commit message: `feat:`, `fix:`, `refactor:`, `docs:`, etc.
- The commit message should summarize the session's work in a single line, with bullet points in the body for details
- End the commit message with: `Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>`
- Do NOT use `--no-verify` or skip hooks

## 3. Push to Remote

- Push to `origin main`
- Report the commit hash and push result

## 4. Written Session Handoff

Output a structured handoff summary that can be pasted into the next conversation to resume work. Format:

```
## Session Handoff — YYYY-MM-DD

### What Was Completed This Session
- Bullet list of everything done, grouped by feature

### Key Technical Details
- Important implementation details, patterns used, gotchas encountered

### Current State
- Branch, commit status, build status, deploy status

### What Might Come Next
- Pending work, known issues, next priorities

### Files Changed
- List of all files created or modified this session
```

Make the handoff detailed enough that a fresh conversation can pick up seamlessly without re-reading the entire codebase.
