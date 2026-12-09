# Question Bank (Academic) — Comprehensive Feature Plan

> **ఫీచర్:** సాధారణ (Academic / Board) పరీక్ష పేపర్‌ల రూపొందింపు కోసం సబ్జెక్ట్-వారీ, మల్టీ-టైప్ Question Bank.
> **వర్షం:** 2026 · **స్థాయి:** High-impact, Multi-module (Backend + Frontend + Flutter)
> **ఆధారం:** ప్రస్తుత Question Bank Hub (`/question-bank`) — ఇప్పటికే MCQ, 2M/4M/8M, Assertion-Reason, Match, Diagram పేపర్ జనరేషన్‌ను raw-text sections గా సపోర్ట్ చేస్తోంది; కానీ వ్యక్తిగత ప్రశ్నలు సేవ్/సెర్చ్/రీయూజ్ చేయగల ట్రూ Question Bank లేదు.

---

## 1. Executive Summary

ప్రస్తుతం:
- **MCQ Paper Generator** — కేవలం MCQ ప్రశ్నలకు పరిమితం (`Question` Prisma model → Physics/Chemistry/Maths, `MCQ_SINGLE`/`MCQ_MULTI`/`NUMERICAL`).
- **Question Paper Generator** — అన్ని రకాల ప్రశ్నలు (MCQ, 2M, 4M, 8M, Assertion-Reason, Match, Diagram) కు sections-based raw-text సపోర్ట్, కానీ ప్రతి ప్రశ్న లేదా సేవ్ చేసిన బ్యాంక్‌లో ప్రశ్నలు వేర్వేరుగా నిల్వ అవ్వవు (మొత్తం paper `GeneratedPaper.content` లో text గా ఉంటుంది).

**కొత్త ఫీచర్ లక్ష్యం:**
1. **సబ్జెక్ట్-వారీ ట్రూ Question Bank** — అన్ని రకాల ప్రశ్నలు (MCQ, 2M, 4M, 8M, Passage/Case-Study, Assertion-Reason, Matching, Fill-in-the-Blanks, Diagram) వ్యక్తిగత రికార్డులుగా సేవ్ చేయబడతాయి.
2. **Exam-type tagging** — SA-1, FA-1, SA-2, FA-2, Unit Test, State Board (100M / 80M / 50M), Model Grand Test.
3. **Question Paper Builder** — బ్యాంక్ నుండి ఫిల్టర్ చేసి ప్రశ్నలను ఎంచుకుని, స్వతంత్రంగా sections + marks distribution తో paper రూపొందించడం.
4. **Reusability** — ఒక్కో ప్రశ్న అనేక పేపర్‌లలో వాడవచ్చు; paper export → print/PDF, LaTeX rendering వద్దు.

---

## 2. Complete Functionality (పూర్తి కార్యాచరణ)

### 2.1 Question Bank (సబ్జెక్ట్-వారీ)

**ప్రశ్న రకాలు (`QuestionType`):**

| రకం | వివరణ | మార్కులు |
|-----|--------|----------|
| `MCQ` | 4 options, single correct | 1M (default) |
| `VSA_2M` | Very Short Answer | 2M |
| `SA_4M` | Short Answer | 4M |
| `LA_8M` | Long Answer / Essay (with optional OR choice) | 8M |
| `ASSERTION_REASON` | Assertion (A) + Reason (R) + 4 standard options | 1M |
| `MATCH` | Match List-A with List-B (pipe table) | 4M (default) |
| `FILL_BLANKS` | Fill in the blanks | 1M |
| `PASSAGE` | Passage / Case-Study + sub-questions (i), (ii)... | variable |
| `DIAGRAM` | Diagram / image-based question | variable |
| `DESCRIPTIVE` | Generic descriptive (catch-all) | variable |

**ప్రతి ప్రశ్నకు metadata:**
- `subjectId` + `classId` (sబ్జెక్ట్ + క్లాస్)
- `chapter`, `topic`
- `examType` — `SA_1`, `FA_1`, `SA_2`, `FA_2`, `UNIT`, `STATE_BOARD`, `MODEL`, `CUSTOM`
- `difficulty` — `EASY`, `MEDIUM`, `HARD`
- `marks` (per-question override)
- `tags` (comma-separated)
- `questionText` (@db.Text, LaTeX-enabled)
- Type-specific fields: `optionsJson` (MCQ), `assertion`/`reason` (A-R), `matchRowsJson`, `passageText`, `imageUrl`, `solution`/`answerKey`
- `createdById`, `createdAt`, `updatedAt`

### 2.2 Question Bank Management UI

- **List view** — subject, class, chapter, type, exam-type, difficulty, search text ద్వారా ఫిల్టర్.
- **Add / Edit** — dynamic form based on `QuestionType`; LaTeX preview; image upload (`/api/uploads/image`).
- **Bulk import** — DOCX / text paste (Gemini parse reuse) + manual JSON.
- **Delete** (SUPER_ADMIN/ADMIN only).
- **Stats** — total questions per subject, per type, per exam-type.

### 2.3 Question Paper Builder (స్వతంత్ర paper రూపొందింపు)

- **Step 1 — Paper meta**: title, class, subject, exam type, total marks (100/80/50/custom), duration, instructions.
- **Step 2 — Section builder**: add sections (SECTION-A, B, C...); each section has type, marks-per-question, count, attempt-count, instructions, layout (1-col/2-col).
- **Step 3 — Pick questions**:
  - Browse bank with filters (subject, chapter, type, marks, difficulty, exam-type).
  - Multi-select questions → add to selected section.
  - Auto-fill by rule (e.g. "10 MCQ of 1M from Chapter 1-3").
  - Live total-marks counter (must match paper total or show warning).
- **Step 4 — Reorder / numbering**: drag-drop within section; continuous or restart numbering.
- **Step 5 — Preview & Save**:
  - Live print preview (A4, LaTeX math, diagrams).
  - Save paper (references question IDs + custom overrides).
  - Print / Export PDF.
  - Scramble → Set A/B/C/D.

### 2.4 Saved Papers & Re-export

- Existing `SavedPapersPage` ను enhance చేయడం — bank-originated papers కు question-level edit option.
- Versioning (optional, Phase 2).

### 2.5 RBAC

- **SUPER_ADMIN / ADMIN**: full CRUD on questions + papers; delete.
- **TEACHER**: create/edit own questions; create papers; cannot delete others'.
- **STUDENT**: read-only published papers (via existing `QuestionPaper` publish flow).

---

## 3. Technical Requirements (సాంకేతిక అవసరాలు)

### 3.1 Database (Prisma) — కొత్త models

**ఇప్పటి `Question` model (JEE-focused) ను మార్చకుండా**, కొత్త డెడికేటెడ్ academic models జోడించడం:

```prisma
// ===== ACADEMIC QUESTION BANK =====

model AcademicQuestion {
  id            String   @id @default(uuid())
  classId       String
  class         Class    @relation(fields: [classId], references: [id], onDelete: Cascade)
  subjectId     String
  subject       Subject  @relation(fields: [subjectId], references: [id], onDelete: Cascade)

  examType      String   @default("CUSTOM")   // SA_1 | FA_1 | SA_2 | FA_2 | UNIT | STATE_BOARD | MODEL | CUSTOM
  chapter       String?
  topic         String?
  difficulty    String   @default("MEDIUM")   // EASY | MEDIUM | HARD

  type          String   // MCQ | VSA_2M | SA_4M | LA_8M | ASSERTION_REASON | MATCH | FILL_BLANKS | PASSAGE | DIAGRAM | DESCRIPTIVE
  marks         Float    @default(1)

  questionText  String   @db.Text             // LaTeX enabled
  imageUrl      String?

  // Type-specific payloads (JSON strings)
  optionsJson   String?  @db.Text             // MCQ: ["optA","optB","optC","optD"]; index of correct in correctAnswer
  correctAnswer String?  @db.Text             // MCQ: "A" | "B" | "C" | "D"; others: model answer text
  assertion     String?  @db.Text             // ASSERTION_REASON
  reason        String?  @db.Text
  matchRowsJson String?  @db.Text             // MATCH: [{left,right}, ...]
  passageText   String?  @db.Text             // PASSAGE: the passage/case-study

  solution      String?  @db.Text             // answer key / explanation
  tags          String   @default("")         // comma-separated

  createdById   String?
  createdBy     User?    @relation(fields: [createdById], references: [id], onDelete: SetNull)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  paperItems    AcademicPaperItem[]

  @@index([classId, subjectId])
  @@index([type])
  @@index([examType])
}

model AcademicPaper {
  id            String   @id @default(uuid())
  title         String
  classId       String
  class         Class    @relation(fields: [classId], references: [id], onDelete: Cascade)
  subjectId     String?
  subject       Subject? @relation(fields: [subjectId], references: [id], onDelete: SetNull)

  examType      String   @default("CUSTOM")
  totalMarks    Float    @default(80)
  duration      Int      @default(180)        // minutes
  instructions  String?  @db.Text
  sectionsJson  String   @db.Text             // [{id,name,type,marksPerQuestion,totalQuestions,attemptCount,instructions,layout,numberingMode,questionIds:[...]}]
  isPublished   Boolean  @default(false)
  createdById   String?
  createdBy     User?    @relation(fields: [createdById], references: [id], onDelete: SetNull)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  items         AcademicPaperItem[]
}

model AcademicPaperItem {
  id              String           @id @default(uuid())
  paperId         String
  paper           AcademicPaper    @relation(fields: [paperId], references: [id], onDelete: Cascade)
  questionId      String?
  question        AcademicQuestion? @relation(fields: [questionId], references: [id], onDelete: SetNull)
  sectionId       String           // which section of the paper
  orderNo         Int              @default(0)
  marksOverride   Float?           // if different from question.marks
  customText      String?  @db.Text// allow one-off text edits inside paper
  createdAt       DateTime         @default(now())

  @@index([paperId, sectionId])
}
```

> **ఎందుకు కొత్త models?** ఇప్పటి `Question` model Physics/Chemistry/Maths + JEE types కు hardcoded. Academic bank అన్ని సబ్జెక్ట్‌లకు + 10 types కు వ్యాప్తి చెందుతుంది. పాత flow ను బ్రేక్ చేయకుండా వేరే model బెస్ట్.

### 3.2 Backend API (Express + Prisma)

కొత్త route file: `backend/src/routes/academicQuestionBank.ts`, mounted at `/api/academic-question-bank`.

**Questions:**
| Method | Path | Purpose | RBAC |
|--------|------|---------|------|
| GET | `/questions` | list with filters (classId, subjectId, type, examType, difficulty, chapter, search, page, limit) | authenticated |
| GET | `/questions/:id` | single question | authenticated |
| GET | `/questions/meta` | distinct chapters/topics/types per subject | authenticated |
| POST | `/questions` | create | SA/ADMIN/TEACHER |
| PUT | `/questions/:id` | update | owner or SA/ADMIN |
| DELETE | `/questions/:id` | delete | SA/ADMIN |
| POST | `/questions/bulk` | bulk create | SA/ADMIN/TEACHER |
| POST | `/questions/import-docx` | DOCX parse → questions (reuse Gemini) | SA/ADMIN/TEACHER |

**Papers:**
| Method | Path | Purpose | RBAC |
|--------|------|---------|------|
| GET | `/papers` | list papers (filters: classId, subjectId, examType, isPublished) | authenticated |
| GET | `/papers/:id` | paper detail with populated questions | authenticated |
| GET | `/papers/:id/scramble?set=A` | scrambled set | authenticated |
| POST | `/papers` | create (with sections + questionIds) | SA/ADMIN/TEACHER |
| PUT | `/papers/:id` | update | owner or SA/ADMIN |
| PUT | `/papers/:id/publish` | publish | SA/ADMIN |
| DELETE | `/papers/:id` | delete | SA/ADMIN |

**Stats:**
| GET | `/stats` | counts per subject/type/exam-type | authenticated |

### 3.3 Frontend (React + TypeScript + Tailwind)

కొత్త pages (`frontend/src/pages/question-bank/`):
- `AcademicQuestionBankPage.tsx` — list + filters + add/edit drawer/modal.
- `AcademicQuestionForm.tsx` — dynamic form by type (reuse `questionBlockCodec.ts` types).
- `AcademicPaperBuilderPage.tsx` — 4-step wizard (meta → sections → pick questions → preview/save).
- `AcademicPaperPreview.tsx` — A4 print preview (reuse `LiveLatexPreview`).

Enhance `QuestionBankDashboard.tsx` — 4 కార్డులు: Saved AI Papers, **Question Bank (new)**, Question Paper Generator, MCQ Paper Generator.

Router entries:
- `/question-bank/academic` → bank list
- `/question-bank/academic/new` → add question
- `/question-bank/academic/builder` → paper builder
- `/question-bank/academic/papers/:id` → paper detail/preview

### 3.4 Flutter (Mobile)

Phase-2 scope (optional): teacher app లో quick question add + paper list view. Web-first in Phase-1.

---

## 4. Implementation Phases (అమలు దశలు)

### Phase 1 — Backend Foundation (Day 1-2)
1. Prisma models జోడించడం (`AcademicQuestion`, `AcademicPaper`, `AcademicPaperItem`) + relations in `Class`/`Subject`/`User`.
2. `prisma generate` + `prisma db push` (local + VPS).
3. Controllers: `academicQuestion.controller.ts`, `academicPaper.controller.ts` (CRUD + scramble + stats).
4. Routes + mount in `server.ts`.
5. Input validation (Zod or manual).

### Phase 2 — Question Bank UI (Day 3-4)
1. `AcademicQuestionBankPage.tsx` — list, filters (subject, class, type, exam-type, difficulty, search), pagination.
2. `AcademicQuestionForm.tsx` — dynamic fields by type; LaTeX preview; image upload.
3. Bulk import (paste text → parse using `questionBlockCodec.parseContentToQuestionItems`).
4. Stats cards.

### Phase 3 — Paper Builder (Day 5-6)
1. 4-step wizard UI.
2. Question picker drawer with multi-select + auto-fill-by-rule.
3. Section editor (type, marks, count, instructions).
4. Live total-marks validation.
5. Reorder (drag-drop).
6. Save paper → `AcademicPaper` + `AcademicPaperItem`.

### Phase 4 — Preview, Print & Scramble (Day 7)
1. A4 print preview (reuse LaTeX renderer; diagrams via `imageUrl`).
2. Scramble Set A/B/C/D (seeded shuffle — reuse paper.controller logic).
3. Publish flow.
4. Saved papers list integration.

### Phase 5 — Hardening & Deploy (Day 8)
1. RBAC enforcement checks.
2. Error handling + response format (consistent with existing `utils/response.ts`).
3. VPS deploy (backend build + prisma generate + PM2 restart).
4. Frontend build + VPS deploy.

---

## 5. Testing Standards (పరీక్షా ప్రమాణాలు)

### 5.1 Unit Tests (Backend)
- `AcademicQuestion.create`: validates required fields; rejects invalid `type`; sets defaults.
- `AcademicPaper.create`: validates sections + questionIds exist; computes total.
- `scramble`: same set-code → deterministic order; MCQ options shuffled, correctAnswer remapped.
- Filter query: all filter combos return correct subset.

### 5.2 Integration Tests (API)
- `GET /api/academic-question-bank/questions?subjectId=X&type=MCQ` → 200, filtered.
- `POST /questions` → 201, question persisted.
- `POST /papers` with questionIds → paper + items created.
- `GET /papers/:id/scramble?set=B` → deterministic.
- RBAC: STUDENT → 403 on POST/DELETE.

### 5.3 Frontend Tests (Manual + Smoke)
- Form: switching type changes visible fields; LaTeX renders; image upload shows preview.
- Builder: selecting questions updates total marks; mismatched total shows warning.
- Print preview: A4 layout, math rendering, diagrams visible.
- Filters: all dropdowns populate; search works.

### 5.4 Acceptance Criteria
- [ ] 100M / 80M / 50M papers సఫలంగా సేవ్ + ప్రింట్ అవుతాయి.
- [ ] MCQ, 2M, 4M, 8M, Assertion-Reason, Match, Passage, Diagram అన్నీ bank లో సేవ్ అవుతాయి.
- [ ] ఒక ప్రశ్నను 2+ papers లో reuse చేయవచ్చు.
- [ ] Scramble Set B ఎల్లప్పుడూ అదే order లో వస్తుంది.
- [ ] Existing MCQ Generator + Question Paper Generator బ్రేక్ కావడం లేదు.

---

## 6. Deliverables (డెలివరేబుల్స్)

| # | Deliverable | Path |
|---|-------------|------|
| 1 | Prisma schema additions | `backend/prisma/schema.prisma` |
| 2 | Question + Paper controllers | `backend/src/controllers/academic-question-bank/` |
| 3 | Routes | `backend/src/routes/academicQuestionBank.ts` |
| 4 | Server mount | `backend/src/server.ts` |
| 5 | Bank list page | `frontend/src/pages/question-bank/AcademicQuestionBankPage.tsx` |
| 6 | Question form | `frontend/src/pages/question-bank/AcademicQuestionForm.tsx` |
| 7 | Paper builder | `frontend/src/pages/question-bank/AcademicPaperBuilderPage.tsx` |
| 8 | Dashboard card + router | `QuestionBankDashboard.tsx`, `router/index.tsx` |
| 9 | VPS deploy commands block | (provided to user) |
| 10 | `progress_log.md` Telugu live updates | workspace root |

---

## 7. Quality Standards (నాణ్యత ప్రమాణాలు)

1. **Zero regression** — existing `/question-bank` pages (MCQ Generator, Question Paper Generator, Saved Papers) పూర్తిగా intact.
2. **Type safety** — Prisma + TypeScript strict; any type usage నిలువు.
3. **Input validation** — server-side; never trust client.
4. **RBAC** — every write endpoint role-guarded via `authorize(...)`.
5. **Performance** — list endpoints paginated; indexes on filter columns.
6. **Light theme** — all new UI strictly light theme (`#F4F7FC` bg, white cards, accent colors); NO dark/navy backgrounds.
7. **English UI strings** — all labels/buttons/tooltips in English (per AGENTS.md rule).
8. **LaTeX fidelity** — math + diagrams render crisply in print preview.
9. **Deterministic scramble** — set-code seeded; answer key integrity preserved.
10. **Consistent API shape** — `{ success, data, message }` or existing response util format.

---

## 8. Risks & Mitigation

| Risk | Mitigation |
|------|-----------|
| Existing `Question` model conflict | Use separate `AcademicQuestion` model; no schema changes to old tables. |
| Large `questionText` / passage | Use `@db.Text`; paginate list; avoid loading solution in list query. |
| DOCX import quality | Reuse existing Gemini parser; manual edit fallback always available. |
| Marks mismatch in paper | Live counter + hard warning; allow save with warning, block publish. |
| Scramble answer-key drift | Seeded LCG; remap `correctAnswer` after option shuffle; unit test. |
| VPS prisma migration fails | Use `prisma db push` (no migration files needed for additive models); backup first. |

---

## 9. Out of Scope (Phase-1)
- Student mobile app paper-taking (existing exam flow handles it).
- Auto-marking of descriptive questions.
- Question versioning / diff history.
- Collaborative paper editing (multi-user real-time).
- Flutter mobile builder (Phase-2).

---

## 10. Next Steps (ముందుకు)

1. **Approval** — ప్రణాళిక ఆమోదించిన వెంటనే Phase-1 (Prisma models) నుంచి ప్రారంభిస్తాను.
2. **Deploy note** — backend changes కు VPS `prisma generate` + `prisma db push` + PM2 restart అవసరం; exact SSH command block ఆ సమయంలో ఇస్తాను.
3. **Shorebird** — ఇది web + backend ఫీచర్ కాబట్టి Flutter app update లేదు; ఉంటే Phase-2 mobile add కు pre-approval తీసుకుంటాను.
