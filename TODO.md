# TaskFlow implementation checklist

Source review of the working tree on December 28, 2026. Priorities reflect user impact. Each checkbox includes a verification step. Source links point to the reviewed revision.

**Scope** covers the Next.js app, active components and API handlers. This was a static review. Live Supabase policies, database triggers, external jobs and deployed provider settings were not inspected. Items marked **Verify first** depend on those conditions. No production credentials or user data are needed for the checks below.

**Deployment** Apply the [task workflow migration](supabase/migrations/20261228000200_task_workflows.sql) before deploying the matching client. Checkmarks indicate local implementation. Verify with the hosted schema and storage policies after deployment.

## 1. Fix broken flows and misleading success states

- [ ] **01 · Authenticate AI document uploads.** The [PDF/DOCX request](components/ai/ai-assistant.tsx#L258) omits the authorization header required by the [parser](app/api/parse-file/route.ts#L21). Send the current session token and handle expiration. Verify both formats attach from a signed-in session and a signed-out request stays blocked. TXT is read locally.
- [ ] **02 · Verify long conversations after the quota update.** The [client](components/ai/ai-assistant.tsx) now submits only the latest 10 messages to the [API](app/api/ai-chat/route.ts). With quota available, reopen a saved conversation containing 50 messages and verify the next two requests receive replies while older history remains visible.
- [x] **03 · Resolve AI proposals once.** [Confirmation and dismissal](components/ai/ai-assistant.tsx) now resolve the saved message inside a database transaction. Concurrent or repeated confirmations of the same proposal cannot insert a second task. Prior confirmations that only changed UI state cannot be identified automatically.
- [x] **04 · Preserve deadlines during edits.** [Deadline helpers](utils/deadline.ts) distinguish date-only values from timed deadlines, omit untouched fields and reject nonexistent local times. Unmarked legacy UTC-midnight deadlines are interpreted as dates.
- [x] **05 · Report partial task saves.** [Assignment writes](utils/task-assignments.ts) check persisted membership. Creation retries reuse the existing task. Editing stays open after failed writes.
- [x] **06 · Recover attachment failures.** [Task uploads](components/tasks/add-task.tsx) retry failed files and metadata. [Comments](components/tasks/task-comments.tsx) retain failed drafts and avoid sending an empty comment. Retry before leaving the screen.
- [ ] **07 · Distinguish failed task requests from empty or successful results.** [Loading](components/core/task-manager-app.tsx#L254) can yield an empty or partial list on error. [Update and delete](components/core/task-manager-app.tsx#L397) log failures without a user-facing result or affected-row check. Preserve known data, roll back failed changes and offer retry. Test an offline fetch, denied edit and zero-row delete.
- [ ] **08 · Confirm invitation responses.** The [API](app/api/tasks/respond-invitation/route.ts#L32) does not verify that a pending row changed. The [client](components/core/task-manager-app.tsx#L319) handles only successful responses. Verify expired sessions, already-handled invitations and server errors show a useful result and keep counts consistent.

## 2. Connect saved preferences to actual behavior

[Workspace preferences](components/core/workspace-preferences.tsx#L19) persist per user in this browser. The controls below have no downstream consumer in the reviewed app. Sidebar theme and accent changes already work.

- [ ] **09 · Apply default priority.** [Settings](components/core/settings.tsx#L128) saves the choice. [Add Task](components/tasks/add-task.tsx#L57) initializes and [resets](components/tasks/add-task.tsx#L268) to medium. Verify a saved high priority appears on two consecutive new tasks and manual overrides win.
- [ ] **10 · Apply default assignee.** [Settings](components/core/settings.tsx#L135) saves a name, while [assignment writes](components/tasks/add-task.tsx#L255) require user IDs. Use a user picker with an explicit unassigned option. Verify two users with the same display name are distinguishable and only the intended user is invited.
- [ ] **11 · Implement automatic due dates.** The [switch](components/core/settings.tsx#L145) has no scheduling rule. Decide the default interval and show it beside the control. Verify enabled, disabled and manually overridden dates.
- [ ] **12 · Honor the selected time zone.** The [selector](components/core/settings.tsx#L139) saves a value, while [day grouping](components/core/studio.tsx#L12) uses the device clock. Apply the selected zone consistently to timed events and relative labels. Test near midnight with the device and workspace set to different zones. Preserve date-only deadlines.
- [ ] **13 · Apply compact mode.** The [Profile switch](components/core/profile-page.tsx#L461) only saves a boolean. Verify task rows visibly change density after saving and retain it after reload.
- [ ] **14 · Apply Show completed tasks.** The [Profile switch](components/core/profile-page.tsx#L462) does not change [task filtering](components/tasks/task-list.tsx#L160). Use it as the default for personal and shared lists. Verify an explicit Completed filter can still reveal finished work.
- [ ] **15 · Deliver task-update emails.** The [email toggle](components/core/settings.tsx#L114) has no delivery integration in this repository. Verify any external delivery first, then connect user preferences to the sender. Test one qualifying task update with the setting on and off. Account recovery emails are a separate flow.
- [ ] **16 · Implement push and desktop notifications.** [Both switches](components/core/settings.tsx#L115) save flags without permission, subscription or delivery handling. Define each channel, expose supported states and avoid duplicate alerts. Verify permission denied, opt-in, delivery and opt-out independently.
- [ ] **17 · Schedule weekly summaries.** The [weekly report switch](components/core/profile-page.tsx#L458) has no visible scheduler or report generator. Verify any external job first. Test that a consenting account receives one accurate summary per week in its selected zone and opting out stops delivery.

## 3. Complete partially implemented features

- [ ] **18 · Refresh assignment details for owners.** [New tasks](components/tasks/add-task.tsx#L239) are returned before assignments are inserted. The [realtime assignment listener](components/core/task-manager-app.tsx#L230) only tracks rows for the signed-in assignee. Refresh the joined task after changes. Verify the owner sees other users added, removed and accepted without a manual refresh.
- [x] **19 · Preserve edit drafts and blank categories.** The [editor](components/tasks/edit-task-modal.tsx) loads avatars separately from draft fields and retains uncategorized tasks.
- [x] **20 · Record activity history.** [Activity](components/core/activity-feed.tsx) reads all event pages for the selected 7 or 30 days. The migration backfills creation and known completion timestamps. Earlier edit and focus events cannot be recovered.
- [ ] **21 · Make Inbox history and read state reliable.** [Inbox](components/tasks/inbox.tsx#L93) derives assignments and completions from current task state. Due is a filter on assigned items. [Entering Inbox](components/core/task-manager-app.tsx#L524) marks every key read under a browser-wide key. Use per-user event IDs and define individual versus bulk read behavior. Verify two accounts on one browser and a reopened task completed a second time.
- [x] **22 · Restore the Focus Mode alert.** [Focus Mode](components/core/focus-mode.tsx) generates a bell at both transitions and displays a visible alert when audio is blocked.
- [ ] **23 · Persist focus time safely.** [Elapsed time](components/core/focus-mode.tsx#L37) is counted in memory and [written on close or completion](components/core/task-manager-app.tsx#L660) using the starting task total. Verify a reload, background tab and concurrent session do not lose or double-count elapsed time.
- [ ] **24 · Keep AI history consistent on write errors.** [Message saves and conversation deletion](components/ai/ai-assistant.tsx#L219) do not check returned database errors. Verify a failed save shows a retry option and a failed delete leaves the conversation accessible.
- [ ] **25 · Verify first — first-time profile saves.** [Profile loading](components/core/profile-page.tsx#L66) allows a missing optional row. [Saving](components/core/profile-page.tsx#L123) only updates it. Check whether a database trigger creates it. If needed, create the row or upsert and verify affected rows. Save a bio on a fresh account and confirm it survives reload.
- [ ] **26 · Verify first — email confirmation flows.** [Signup](components/auth/signup-page.tsx#L36) calls [the login handler](app/page.tsx#L276) when a user is returned without checking for a session. [Profile](components/core/profile-page.tsx#L119) immediately displays the requested email. Test confirmation enabled and disabled. Show pending verification until the authenticated account reflects the change.

## 4. Repair public links and review fixed limits

- [ ] **27 · Fix Integrations and Help center.** Both [footer links](components/core/landing-page.tsx#L461) have null destinations and cancel navigation. Add real destinations or remove them. Verify mouse and keyboard navigation.
- [ ] **28 · Connect resource calls to action.** [Documentation, Guides and Changelog](components/core/landing-page.tsx#L81) use a [shared detail page](components/core/landing-page.tsx#L125) whose primary action always opens signup. Link to actual content or relabel the action. Verify each destination matches its label.
- [ ] **29 · Update fixed footer years.** The [landing page](components/core/landing-page.tsx#L461) says 2025 while [Privacy](app/privacy/page.tsx#L158) and [Terms](app/terms/page.tsx#L157) say 2026. Use a common copyright year rule. Keep document revision dates independent.
- [ ] **30 · Review Smart Suggestions coverage.** The [active planner](components/ai/ai-work-planner.tsx#L50) takes the first 30 tasks, including completed work, and [shows the sample size](components/ai/ai-work-planner.tsx#L110). Decide whether to prioritize urgent open work or allow selection. Test an overdue task at position 31. Keep the requested five suggestions.
- [ ] **31 · Disclose TXT truncation.** [Local TXT parsing](components/ai/ai-assistant.tsx#L254) silently takes 8,000 characters. The document parser already reports truncation. Verify an 8,001-character TXT file warns the user before sending.
- [ ] **32 · Decide whether to enable Google sign-in.** [Login](components/auth/login-page.tsx#L48) and [signup](components/auth/signup-page.tsx#L47) contain commented-out OAuth controls. If wanted, configure the provider and verify a real callback route, cancellation and successful sign-in. The [root page](app/page.tsx#L82) checks a callback pathname, but no dedicated callback page was found.

## Avoid false positives

- [Dashboard metrics](components/core/dashboard.tsx#L69) use loaded tasks. Public landing illustrations intentionally show examples.
- [Smart Suggestions routing](components/core/task-manager-app.tsx#L517) uses AIWorkPlanner. The [older sample suggestions](components/ai/smart-suggestions.tsx#L34) are outside the active route. Treat removing that file as optional cleanup.
- [Password change](components/core/profile-page.tsx#L146) already has validation, reauthentication and an update request. A live account test remains separate. Two-factor UI was deliberately removed.
- Browser-only preference storage is described in the UI. Cross-device synchronization would be an additional feature.
