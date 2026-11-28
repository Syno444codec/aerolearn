# Security Specification — AEROLEARN Firestore Rules

## 1. Data Invariants
1. A `UserProfile` document at `/users/{userId}` can only be read by its owner or an Admin, preventing PII (email) leaks.
2. Self-registration cannot assign `'admin'` or `'lecturer'` roles; non-privileged users must initialize `role == 'student'`.
3. `QuizAttempt`, `ProblemAttempt`, `InspectionReport`, and `PlannerTask` documents must belong to `request.auth.uid` (`userId == request.auth.uid`) and cannot be reassigned on update.
4. `LeaderboardEntry` contains zero PII (no email/phone) and can only be updated by its owner for own XP/marks or by an Admin.
5. `CustomChapter` and `CustomQuiz` writes require trusted Lecturer or Admin status.
6. Announcements (`isAnnouncement == true`) in `ForumPost` can only be authored by Lecturers or Admins.
7. All `createdAt` and `updatedAt` timestamps must match `request.time`.

## 2. Dirty Dozen Attack Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated read**: Unauthenticated client reading `/users/u1`.
2. **Self-assigned Admin role**: Student creating `/users/u1` with `role: 'admin'`.
3. **Shadow field injection**: Creating `/users/u1` with extra `isVerified: true` field.
4. **Cross-user PII read**: Student `u2` reading `/users/u1`.
5. **Cross-user quiz spoofing**: Student `u2` creating `/quizAttempts/a1` with `userId: 'u1'`.
6. **Score inflation / immutable field tamper**: Student updating `userId` or `createdAt` on `/quizAttempts/a1`.
7. **Unauthorized role grant**: Student writing `/admins/u2`.
8. **Student authoring official chapter**: Student creating `/customChapters/c1`.
9. **Student posting lecturer announcement**: Student creating `/forumPosts/p1` with `isAnnouncement: true`.
10. **ID poisoning**: Creating `/plannerTasks/<200-char-invalid-id>` or invalid characters.
11. **Oversized payload DoS**: Creating `/inspectionReports/r1` with 5000-character `observations`.
12. **Client timestamp spoofing**: Creating `/quizAttempts/a1` with backdated `createdAt`.
