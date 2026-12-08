# Study Pets Implementation Plan

> Execute inline using executing-plans; review the complete change independently before completion.

**Goal:** Six persistent pets, server-authoritative correct-answer XP and a dedicated collection/leaderboard page.
**Architecture:** Prisma pet ownership and unique reward ledger, Express pet API, transactional grading integration, React API-backed state and lazy Three.js scenes.
**Tech Stack:** Existing Express/Prisma/PostgreSQL and React/TypeScript/Three.js.
**Spec:** ../specs/2026-12-08-study-pets-design.md

## Global Constraints

- Branch `feature/pet`; preserve all pre-existing edits; no blanket staging/commits.
- Six species; 10 XP per correct PRACTICE/MOCK_EXAM answer; tiers 0/100/300/700.
- No client-supplied XP, no duplicate reward for an attempt/question, no exam answer oracle.
- Default owl for new sessions; legacy sessions without a pet receive no rewards.
- No production migration, reset, push or deployment; verify against a disposable database if available.

## Review Focus

1. Concurrent submit/save: lock the attempt before mutation, recheck status and use unique rewards.
2. Foreign questions/answers and pet ownership: reject before writing.
3. Species switching: pin the owned pet when starting a session; retain independent XP.
4. Empty/restricted users and tied scores: exclude blocked users, return stable ranks and no private fields.
5. API failures and reduced motion: visible recoverable errors and no fabricated progress.

## Tasks

### 1. Persistence and pet service
Files: `quiz-backend/src/prisma/Pet.prisma`, User/QuizAttempt relations, additive migration, `services/pet.service.js`, `domain/pets.js`, `tests/pet.test.js`.
Interfaces: `ensureActivePet(tx,userId)`, `awardPetXp(tx,attempt,questionIds)`, `getCollection`, `adopt`, `select`, `getLeaderboard`.
- [x] RED: node tests fail before domain/service modules exist.
- [x] GREEN: catalog, service, schemas and Prisma client implemented.
- [x] Schema validates; additive migration generated from the pre-pet schema.

### 2. Grading integration and API
Files: attempt service/controller, `routes/pet.route.js`, route index, API types.
- [x] PostgreSQL tests exercise practice/mock rewards, duplicate/concurrent requests, ownership and question membership.
- [x] Fixed concurrent submission failure using schema-correct ORM row locking; pinned pet and authenticated API implemented.
- [x] 12 backend tests pass including real PostgreSQL integration in a disposable schema.

### 3. Collection, leaderboard and feedback
Files: existing `features/pet`, `services/api/Pet.api.ts`, router/sidebar, taking/result pages.
Interfaces: collection includes catalog, owned pet progress, active pet; leaderboard includes paginated rows and own rank.
- [x] Frontend tests cover exact growth thresholds and progress boundaries; server XP is tested in backend.
- [x] Six distinct models, preview thumbnails, collection/leaderboard, API-backed card and answer XP feedback implemented; local awards removed.
- [x] Build, focused lint and desktop/390px checks pass. Browser verified adopt/select, leaderboard, correct answer +10 XP, submission and result reload.

### 4. Review and delivery
- [x] Independent review found two issues: late submit and wrong result companion. Both fixed; expiry regression observed failing before fix and passing afterward; companion verified in browser after switching active pet.
- [x] Setup/verification documented in front-end/PET-SETUP.md; research notes mark localStorage prototype as superseded.
- [x] Branch feature/pet confirmed; unrelated category/subject/skill edits preserved. No merge, push or application-schema migration.

## Ledger

- Design approved. User requested a branch, so using `git switch -c feature/pet` in the existing workspace rather than moving their uncommitted work into a different checkout.
- Execution is inline: user approved implementation; no further process approval needed. Existing unrelated edits stay uncommitted and untouched.
- Kept existing indigo palette despite detector style warnings because the approved scope preserves Quiz's identity. No mechanical detector errors were reported.
- Database tests create and delete their own random schemas; the configured public application schema has not been migrated.
