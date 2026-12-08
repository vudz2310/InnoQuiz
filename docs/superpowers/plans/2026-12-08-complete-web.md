# Complete the existing Quiz-Hubt workflows

User scope confirmed: the whole Quiz-Hubt, on feature/pet. Preserve pending subject/category changes. Finish exposed workflows, use real persistence and authorization, then API and browser E2E in an isolated database schema. Do not publish or merge main.

## Work areas

1. Accounts: real forgotten/reset password flow using existing email infrastructure; remove dead authentication controls; preserve login/register/OTP/profile/session behavior.
2. Student utilities: server-backed favorites, feature requests/votes/status, contact submissions, major browsing, privacy/terms pages.
3. Staff workspace: faculties, user administration, question bank, activity/room/submission views and class/question analytics with real scoped data; reuse existing quiz editor/import/export rather than fake controls.
4. Learning activities: teacher-owned study classes, student enrollment by class code, assigned tests/homework, scheduled exam rooms, student attempts, teacher monitoring and results. Enforce ownership and membership in the server, not just navigation.
5. Existing core: practice/mock/flashcard route mode, quiz search/filter, truthful recent/favorite sections, real history, quiz draft/publish/edit, scoring and pet integration.
6. Validation: existing test suites, schema/build, HTTP E2E through actual Express routes and real isolated PostgreSQL; browser student/teacher/admin smoke including desktop/mobile and failure states.

## Shared interfaces for implementation

Root owns shared Prisma relation files, main router files and activity models. Other work areas add modules and report mount/relationship changes; do not edit shared route indexes.

- Faculty: id/code(unique)/name/description?/status(ACTIVE default)/createdAt/updatedAt; Major.facultyId optional relation.
- StudyClass: id/code(unique)/name/teacherId/categoryId?/createdAt/updatedAt; teacher User, category Category, members StudyClassMember[], activities LearningActivity[].
- StudyClassMember: id/classId/userId/joinedAt, unique(classId,userId).
- LearningActivity: id/title/description?/quizId/teacherId/classId?/mode(ExamMode: TEST,ASSIGNMENT,MOCK_EXAM)/status(OPEN default; DRAFT,CLOSED allowed)/code(unique)/duration?(seconds)/maxAttempts(default1)/startAt?/dueAt?/showAnswers(default false)/showAnswersAt?/createdAt/updatedAt, attempts QuizAttempt[].
- QuizAttempt.activityId optional relation; existing pet/session behavior retained.
- ExamViolation: id/attemptId/eventType/createdAt. Event types TAB_HIDDEN and WINDOW_BLUR; visible to activity owner/admin only. A visibility event is a warning, never automatic proof of cheating.

Activity API prefix /activities:
- GET /classes: student memberships or staff-owned (admin all), class with teacher/category/member count.
- POST /classes {name,categoryId?}: teacher/admin creates; code generated server-side.
- POST /classes/join {code}: authenticated student enrollment idempotently.
- GET /, POST /: list/create learning activities; creation fields as model. Staff must own published/draft quiz; selected class owned by teacher. Admin may manage all.
- GET /: query kind=assignments|rooms (TEST/ASSIGNMENT vs MOCK_EXAM), status=active|history; paging page/limit. Students only open accessible class activities or public rooms; no protected quiz answers.
- POST /join {code}: return accessible activity info; does not create attempt yet.
- GET /:id: safe activity details.
- POST /:id/start: validates dates/status/membership/max attempts; creates standard attempt response, pins activity config, returns /quiz/:quizId/take/:sessionId route metadata.
- GET /:id/monitor: teacher owner/admin sees participant status, result summaries, violations.
- PATCH /:id/status {status}: owner/admin closes/reopens activity.
- POST /attempts/:attemptId/violations {eventType}: current attempt owner, in-progress activity only.
- POST /attempts/:attemptId/force-submit: owner of activity/admin grades saved answers, no new client answers.

Staff workspace API prefix /workspace, implemented independently over these models. Student personal utility API prefix /community, account recovery API mounted under /auth.

## Safety and verification

- Never create published test content in the shared development public schema: a previous smoke fixture was used by another account. Use a random private schema for E2E and remove only that schema.
- Do not delete user accounts/attempts except fixtures created inside the isolated E2E schema.
- No client XP, grade, owner or elevated role accepted without server checks. Do not offer unsupported OAuth as a working button.
- SMTP/browser external dependencies must be identified honestly; development email capture must never activate in production.
- Record test outcomes and concrete remaining external setup; never equate removing a placeholder with implementing its promised behavior.
