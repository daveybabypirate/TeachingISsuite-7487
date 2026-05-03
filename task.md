# Student Portal Task — COMPLETE

## What was built

### DB Migration (0002_student_portal.sql)
- assignments: +question, +answer_key, +rubric
- graded_responses: +letter_grade, +status, +user_id (auth user FK)

### Backend Routes (src/api/index.ts)
- GET  /student/me
- GET  /student/classrooms
- GET  /student/classrooms/:id/assignments (with myResponse for each)
- POST /student/assignments/:id/submit (→ pending → AI graded async)
- GET  /student/assignments/:id/response
- GET  /student/progress (score trend per classroom)
- Role: students blocked from all teacher write routes (403)
- Role: teachers blocked from all /student/* routes (403)

### Frontend
- StudentLayout.tsx — teal accent oklch(0.65 0.18 185), 3 nav items
- StudentClasses.tsx — enrolled classrooms list
- StudentAssignments.tsx — submit answer, view graded result w/ score+feedback+strengths/weaknesses
- StudentProgress.tsx — SVG score trend chart per classroom
- app.tsx — role-based routing (student → /student/*, teacher → existing)
- Join.tsx — redirects to /student/classes after join

## Verified
- ✅ Student login → routes to /student/classes  
- ✅ Teacher login → routes to /dashboard
- ✅ Student classrooms, assignments APIs work
- ✅ Submit → pending → auto-graded (AI) → grade shows
- ✅ Progress chart with teal SVG
- ✅ Students can't POST to teacher endpoints (403)
- ✅ Teachers can't hit /student/* endpoints (403)
- ✅ Zero TypeScript errors
