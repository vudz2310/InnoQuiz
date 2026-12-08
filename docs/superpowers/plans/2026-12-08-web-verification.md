# Quiz-Hubt implementation and verification — 8 December 2026

Branch: `feature/pet`. Existing subject-management changes were preserved. No merge, push, or production deployment was performed.

## Completed functionality

- Replaced every `PlaceholderFeaturePage` route with working community, staff workspace, or learning-activity pages.
- Student favorites, filtered/paginated history, major discovery, feature requests/voting, contact submissions, and administrator support inbox use persisted records.
- Admin faculty management, account permissions/status, question management, teacher subjects/submissions/analytics/reports use scoped server APIs. Grade reviews require a reason and are audited; they do not retroactively award pet XP.
- Teaching classes have unique join codes and membership. Assignments and exam rooms support scheduling, timers, attempt limits, saved answers, monitoring, closing/reopening, and staff submission of saved answers.
- Activity answer release is respected by result pages and the wrong-answer bank. Published practice quizzes intentionally remain available for self-study; use a private draft source when assessment answers must remain confidential.
- Password recovery uses a hashed single-use code with a 15-minute lifetime; password changes revoke sessions. Profile password changes require the current password. Disabled accounts and revoked sessions cannot keep using new access tokens.
- Quiz definitions with recorded attempts cannot be edited or deleted. Definition edits and attempt creation share a row lock and parent version check to preserve history.
- Expired sessions grade previously saved answers and discard late payloads. They produce usable results without late XP.
- Search and study-mode links work. Fake recent/favorite lists, fabricated homepage quiz cards, dead social links, and demo notifications were removed. Fixed the invalid inline script in the HTML entry point and set the document language to Vietnamese.

## Verification results

| Check | Observed result |
| --- | --- |
| Backend `npm test` | 38 passed, 0 failed |
| PostgreSQL pet/attempt integration | 8 passed, 0 failed; includes concurrency, ownership, XP idempotency and expiry/reconnect |
| HTTP E2E `npm run test:web` | 10 groups passed using the real Express application, login/session middleware, and PostgreSQL |
| Frontend production build | Passed; existing large-bundle warning remains |
| Converter text-normalizer unit suite | Passed |
| Converter golden suite | 11 passed, 0 failed |
| Frontend pet tests | Passed |
| Activity-session and discovery/mode regressions | Passed |
| Focused ESLint on new workflow/pages | Passed |
| Whole-project ESLint | Failed: 229 errors and 16 warnings at the time of the audit, mostly existing parser/type/hook/fast-refresh rules. This is not a clean whole-project lint result. |
| Browser route smoke test | 49 pages: 19 admin, 12 teacher, 18 student/public; no visible error alerts or application crashes after loading |

The HTTP E2E covers role separation, persisted/idempotent favorites, concurrent votes, support access, class membership, room access, saved answers, monitoring, force submission, attempt limits, withheld results, hidden wrong answers, practice XP, history/progress, staff management, historical-definition protection, and single-use recovery/session revocation.

Browser interaction checks additionally completed a practice attempt through submission and the result page, observed pet encouragement and +10 XP feedback, verified saved history and a joined class, inspected teacher monitoring/submissions, created a faculty in isolated data, and opened the administrator support inbox. A 390×844 mobile view had no horizontal overflow. Route smoke tests verify loading and rendering; they do not assert every possible interaction on every page.

## Isolation and local setup

All E2E fixtures used random `web_test_*` or `pet_test_*` database schemas. No test content was published into the application's shared schema. HTTP E2E replaces only the mail-delivery boundary with an in-memory capture; real SMTP delivery was not tested and requires working mail credentials.

The additive migration `20261208080000_complete_web` was applied transactionally to the configured development database. Existing application records were preserved. The development app at port 5174 and its quiz API returned HTTP 200 after integration.

The configured database has no Prisma migration baseline. Do not run all historic migrations against it blindly. The remaining schema difference belongs to the pre-existing subject work: `Category.status` nullability and its `majorId` foreign key; this change did not apply those unrelated constraints.

## Repeat checks

Backend: `npm test`, then `npm run test:web`. For the isolated PostgreSQL pet suite set `PET_TEST_USE_CONFIG=1` and run `npm run test:pet`.

Frontend: `npm run build`, `npm run test:unit`, `npm run test:converter`, `npm run test:pet`, and `npm run test:web`.

HTTP E2E requires permission to create/drop an isolated database schema. Its optional `--serve` mode keeps port 3220 available for browser verification until input or termination. Database schema selection is validated and raw pet/quiz SQL uses qualified table names.

## UI consistency follow-up

The added workspace, activity, community, and password-recovery screens now follow the existing slate/indigo interface. Shared scoped styles unify headings, controls, toolbars, surfaces, statuses, tables, pagination, keyboard focus, and empty/error states. Existing quiz cards retain their own controls. Staff edit/detail panels scroll into view and receive focus; account and attempt statuses use readable Vietnamese labels.

Verified production build, focused ESLint, frontend workflow regressions, and 10 HTTP E2E groups after the UI work. Inspected rendered faculty/account editors, room forms and lists, and community screens on desktop, 390px phone and 820px tablet, in light/dark themes. Measured 44px primary actions and no document horizontal overflow at the tested responsive widths. Fixed a search icon/text overlap found during visual inspection. The design scan reported only the intentionally retained incumbent indigo palette. Existing bundle-size and whole-project lint limitations above remain.

## Room source and class selector fix

Fixed the empty room creation selectors: the activity-specific quiz endpoint lists all non-archived quizzes with questions for administrators and authored quizzes for teachers. A separate class-options endpoint combines existing active AcademicClass records and permitted StudyClass records. The form preserves class kind and sends mutually exclusive IDs; rooms now display the assigned academic class name.

Added the nullable LearningActivity.academicClassId relation and applied its additive migration to the configured development schema. Membership is enforced on activity reads, listing, and both start endpoints, including a persisted-user recheck inside the creation transaction. Existing records remain unchanged.

Backend suite: 45 passed. Frontend build and focused lint passed. The HTTP regression verifies administrator selection of another author's quiz, existing academic class choices, empty quiz exclusion, student endpoint denial, foreign-class hiding/denial, and successful start for an assigned student. Browser access was unavailable during this final verification; direct selection in the user's live browser was not rechecked.

## Full result publication fix

The activity publication option now controls student grades as well as answers. Unpublished or future-scheduled result responses omit score, points earned, correct/incorrect counts, pass/fail and earned XP. Result pages show a submission receipt; history/profile history and activity lists show waiting-for-publication labels. Personal learning aggregates exclude unreleased attempts. Internal grading and staff monitoring remain available for review. Hidden activity submission does not award correctness-derived XP that could disclose a grade.

Activity owners/administrators can publish or withdraw results through the scoped publication endpoint and corresponding room-list action. Publication applies to existing attempts on the next fetch. The form label now explicitly says points and answers.

Verified: four focused publication regressions pass, the backend suite before the final aggregate regression passed 48 tests, and all 11 isolated HTTP E2E groups passed including student grade redaction, unauthorized publication denial, publication/retrieval and withdrawal/retrieval. Frontend build, scoped lint, workflow, room-sharing and selector geometry checks pass. Browser interaction was not repeated for this change.

## Release QR repair

Moved room sharing into a focused, dismissible portal dialog so opening it from a scrolled list cannot place the QR outside the viewport. Replaced asynchronous canvas/data-image generation with synchronous QR modules rendered as inline SVG; the download uses the same geometry. An independent jsQR decoder successfully decoded the displayed geometry for both localhost and production URLs. Fixed code/QR re-entry to resume an existing in-progress session instead of consuming the one-attempt limit. Added a same-origin /v1 API fallback for deployments without an explicit frontend API variable.

Pre-merge review found no P0/P1 issues; its P2 re-entry finding was fixed. Frontend production build, converter golden tests (11), text-normalizer, pet, room-sharing, selector positioning/navigation and QR decode tests passed. Backend unit suite: 49 passed. Remaining pre-existing project-wide lint, bundle-size and dependency-audit findings are not claimed resolved by this release.
