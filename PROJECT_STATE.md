# JY School Project State

> ⚠️ **CRITICAL — ఈ ప్రాజెక్ట్‌లో `npx prisma db push` / `prisma migrate` ఎప్పుడూ run చేయకూడదు.**
> Tables/columns అన్నీ runtime లో `ensure*Tables()` raw DDL (`CREATE TABLE IF NOT EXISTS`, `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`) ద్వారా మేనేజ్ అవుతాయి — [server.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/server.ts#L210-L213). Live DB లో `schema.prisma` లో లేని tables/columns ఉద్దేశపూర్వకంగా ఉన్నాయి (`db push` చేస్తే data పోతుంది).
> **సరైన deploy:** `git pull` → `npx prisma generate` → `npm run build` (backend + frontend) → `pm2 restart all` — boot లో తప్పిపోయిన tables auto-create అవుతాయి.

## చివరి సంభాషణ - Phase 1 ఫిక్స్‌లు పూర్తి (Student Add/List, Settings Delete, Caches & Photos) (December 15, 2026)
- **యూజర్ నిర్ణయం:** `StudentListPage` లో Delete బటన్ అవసరం లేదని, `Settings -> Danger Zone` లో మాత్రమే ఉండి పర్ఫెక్ట్‌గా పనిచేయాలని, మరియు **Phase 1** పూర్తి చేయాలని ఆదేశించారు.
- **అమలు చేసిన మార్పులు:**
  - **Backend ([cacheMiddleware.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/middlewares/cacheMiddleware.ts), [students.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/students.controller.ts), [users.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/users.controller.ts)):**
    - `clearCache(pattern)` ను `getCurrentDbKey()` టెనంట్ ప్రిఫిక్స్‌తో ఐసోలేట్ చేశాము; `students.controller.ts` లోని అన్ని mutations లో `invalidateStudentCaches()` (`clearCache('/api/students')` + `/api/classes` + Redis + `clearDashboardCache()`), `refresh=true` బైపాస్, మరియు `deleteStudent` లో pre-transaction `StudentFeedback` క్లీనప్ జోడించాము.
    - `getUserPhoto` లో Master DB లో లేకపోతే టెనంట్ DBs లో చెక్ చేసే ఫాల్‌బ్యాక్ యాడ్ చేశాము.
  - **Frontend ([queryClient.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/utils/queryClient.ts), [main.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/main.tsx), [dataCache.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/services/dataCache.ts), [AuthContext.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/contexts/AuthContext.tsx), [AcademicYearContext.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/contexts/AcademicYearContext.tsx), [photo.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/utils/photo.ts)):**
    - `AuthContext` login/logout లో `clearReactQueryPersistence()` (`IndexedDB`), `DataCache.invalidateAll()`, మరియు `sl_*`/`tl_teachers_cache`/`jy_rbac_matrix_v1`/`selected_academic_year`/`fin_*`/`jy_exams_cache_*` కీలను క్లియర్ చేసి `authTenantChanged` ఈవెంట్ ఫైర్ చేశాము.
    - `DataCache` ను tenant-scoped చేశాము; `photo.ts` లో `?schoolCode=` ఆటో-జోడింపు & HTTPS/IP URL ఫిక్స్ చేశాము.
  - **Student & Settings UI ([StudentListPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/students/StudentListPage.tsx), [StudentFormPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/students/StudentFormPage.tsx), [DeleteRecordsTab.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/settings/DeleteRecordsTab.tsx), [AdmitCardTab.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/exams/AdmitCardTab.tsx)):**
    - Client School `ADMIN` రోల్ కు Upload/Photos/Print/Excel/AdmitCard బటన్లు కనిపించేలా చేశాము; `StudentFormPage` క్లాస్ లేకున్నా `?filter=unassigned&fresh=1` లో నేరుగా చూపిస్తుంది; `Settings -> Danger Zone` లో `All Students` & `Unassigned (No Class)` తో సహా వెంటనే Delete అయ్యి క్యాష్ క్లియర్ అయ్యేలా ఫిక్స్ చేశాము.

## చివరి సంభాషణ - పూర్తి SaaS & Multi-Tenant Deep Audit (December 15, 2026)
- **మిగిలిన Phases (తదుపరి చేయవలసినవి):**
  - **Phase 2:** 7 `new PrismaClient()` bypass ఫైల్స్ (`admissions.routes.ts`, `fees.ts`, `omrAnswerKey`, `slipTests`, `generatedPapers`, `answerKeys`, `addressCollection`), 11 global boolean DDL ఫ్లాగ్స్, `prismaLocal` `QuestionPaper`, `chairman`/`appPermissions`/`birthday_posters`/`socket` ఐసోలేషన్.
  - **Phase 3:** SaaS Control Plane owner-only check, `TEACHER` RBAC బైపాస్, Backend + Frontend `SUSPENDED`/Expiry lock, `forgotPassword`/`resetPassword` tenant DB ఫిక్స్, `SaaS Billing/Plan Upgrade/Mass-Reactivate` ఫిక్స్.
  - **Phase 4:** 30+ ఫైల్స్‌లో hardcoded `JY SCHOOL` బ్రాండింగ్, `axios.ts` (`:5000`) & URLల క్లీనప్.
