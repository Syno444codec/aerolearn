import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { extractFirebaseAuthCode, formatFirebaseAuthError } from '../src/lib/authErrors.ts';
import {
  buildFirestoreLeaderboardPayload,
  buildFirestoreUserProfilePayload,
  isProductionAuthenticatedUser,
} from '../src/lib/onboarding.ts';

test('extractFirebaseAuthCode and formatFirebaseAuthError surface actionable diagnostics', () => {
  assert.equal(extractFirebaseAuthCode({ code: 'auth/unauthorized-domain' }), 'auth/unauthorized-domain');
  assert.equal(
    extractFirebaseAuthCode(new Error('Firebase: Error (auth/operation-not-allowed).')),
    'auth/operation-not-allowed'
  );

  const domainMsg = formatFirebaseAuthError(
    { code: 'auth/unauthorized-domain' },
    {
      projectId: 'coral-emblem-wg33w',
      hostname: 'ais-dev-shn7ohvyqr2qlitcw6hbl2-1021367448587.asia-east1.run.app',
    }
  );
  assert.match(domainMsg, /coral-emblem-wg33w/);
  assert.match(domainMsg, /ais-dev-shn7ohvyqr2qlitcw6hbl2-1021367448587\.asia-east1\.run\.app/);
  assert.match(domainMsg, /Authorized domains/);

  const providerDisabledMsg = formatFirebaseAuthError(
    { code: 'auth/operation-not-allowed' },
    { projectId: 'coral-emblem-wg33w' }
  );
  assert.match(providerDisabledMsg, /Email\/Password/);
  assert.match(providerDisabledMsg, /coral-emblem-wg33w/);

  const invalidCredMsg = formatFirebaseAuthError({ code: 'auth/invalid-credential' });
  assert.match(invalidCredMsg, /Invalid email or password/);

  const weakPwdMsg = formatFirebaseAuthError({ code: 'auth/weak-password' });
  assert.match(weakPwdMsg, /at least 6 characters/);

  const dupEmailMsg = formatFirebaseAuthError({ code: 'auth/email-already-in-use' });
  assert.match(dupEmailMsg, /already exists/);
});

test('firestore.rules unblocks Email/Password and Google students while keeping admin privilege strict', () => {
  const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
  const rules = fs.readFileSync(rulesPath, 'utf-8');

  // Student-authenticated helper supports email_verified OR google.com / password providers
  assert.match(rules, /function isAuthenticatedProvider\(\)/);
  assert.match(rules, /request\.auth\.token\.firebase\.sign_in_provider in \['google\.com', 'password'\]/);

  // Admin / Lecturer roles remain strictly gated by isVerified() (email_verified == true)
  const adminSection = rules.match(/function isBootstrappedAdmin\(\)\s*\{[\s\S]*?\}/);
  assert.ok(adminSection);
  assert.match(adminSection[0], /isVerified\(\)/);
  assert.equal(adminSection[0].includes('isAuthenticatedProvider'), false);

  const superAdminSection = rules.match(/function isSuperAdmin\(\)\s*\{[\s\S]*?\n\s{4}\}/);
  assert.ok(superAdminSection);
  assert.match(superAdminSection[0], /isVerified\(\)/);
  assert.equal(superAdminSection[0].includes('isAuthenticatedProvider'), false);

  // Student profile creation uses isAuthenticatedProvider() and blocks non-student self-promotion
  const usersSection = rules.match(/match \/users\/\{userId\}\s*\{[\s\S]*?\n\s{4}\}/);
  assert.ok(usersSection);
  assert.match(usersSection[0], /allow create: if isAuthenticatedProvider\(\)/);
  assert.match(usersSection[0], /\(incoming\(\)\.role == 'student' \|\| isSuperAdmin\(\)\)/);

  // Student institution membership helper supports Email/Password students
  assert.match(rules, /function hasApprovedStudentMembership\(instId\)/);
  const sameMemberFn = rules.match(/function isSameInstitutionMember\(instId\)\s*\{[\s\S]*?\n\s{4}\}/);
  assert.ok(sameMemberFn);
  assert.match(sameMemberFn[0], /hasApprovedStudentMembership\(instId\)/);
});

test('Firebase project config preserves coral-emblem-wg33w and named Firestore DB', () => {
  const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as {
    projectId: string;
    authDomain: string;
    firestoreDatabaseId: string;
  };
  assert.equal(cfg.projectId, 'coral-emblem-wg33w');
  assert.equal(cfg.authDomain, 'coral-emblem-wg33w.firebaseapp.com');
  assert.equal(cfg.firestoreDatabaseId, 'ai-studio-28c627b8-1da8-4aa4-99f7-0ef69b04aef5');
});

test('Multi-user onboarding payloads isolate student UIDs cleanly', () => {
  const userA = buildFirestoreUserProfilePayload({
    uid: 'uid-student-a',
    email: 'amirul@siswa.uthm.edu.my',
    fullName: 'Amirul Hakim',
    studentId: 'CD240011',
    university: 'UTHM — Universiti Tun Hussein Onn Malaysia',
    course: 'Bachelor of Aeronautical Engineering (Aircraft Maintenance)',
    semester: 'Semester 2',
    role: 'student',
    photoUrl: '',
    createdAt: 'TS',
    updatedAt: 'TS',
  });

  const userB = buildFirestoreUserProfilePayload({
    uid: 'uid-student-b',
    email: 'nurul@student.utm.my',
    fullName: 'Nurul Izzah',
    studentId: 'A24AE0099',
    university: 'UTM — Universiti Teknologi Malaysia',
    course: 'Bachelor of Mechanical Engineering (Aeronautics)',
    semester: 'Semester 3',
    role: 'student',
    photoUrl: '',
    createdAt: 'TS',
    updatedAt: 'TS',
  });

  assert.equal(userA.uid, 'uid-student-a');
  assert.equal(userA.institutionId, 'uthm');
  assert.equal(userB.uid, 'uid-student-b');
  assert.equal(userB.institutionId, 'utm');

  const lbA = buildFirestoreLeaderboardPayload({
    uid: userA.uid,
    fullName: userA.fullName,
    studentId: userA.studentId,
    university: userA.university,
    course: userA.course,
    streakDays: 1,
    createdAt: 'TS',
    updatedAt: 'TS',
  });
  assert.equal(lbA.uid, 'uid-student-a');
  assert.equal(lbA.xp, 25);

  // Cross-UID profile mismatch must never count as production authenticated
  assert.equal(
    isProductionAuthenticatedUser({ uid: 'uid-student-a' }, { ...userB, isDemo: false }),
    false
  );
  assert.equal(
    isProductionAuthenticatedUser({ uid: 'uid-student-b' }, { ...userB, isDemo: false }),
    true
  );
});

test('Auth client and LoginView expose Email/Password login, registration, password reset, and Google Sign-In', () => {
  const firebaseSource = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/firebase.ts'), 'utf-8');
  assert.match(firebaseSource, /signInWithEmailAndPassword/);
  assert.match(firebaseSource, /createUserWithEmailAndPassword/);
  assert.match(firebaseSource, /sendPasswordResetEmail/);
  assert.match(firebaseSource, /signInWithPopup/);
  assert.match(firebaseSource, /export async function signInWithEmail/);
  assert.match(firebaseSource, /export async function registerWithEmail/);
  assert.match(firebaseSource, /export async function requestPasswordReset/);

  const loginSource = fs.readFileSync(path.resolve(process.cwd(), 'src/components/LoginView.tsx'), 'utf-8');
  assert.match(loginSource, /onEmailLogin/);
  assert.match(loginSource, /onEmailRegister/);
  assert.match(loginSource, /onPasswordReset/);
  assert.match(loginSource, /onGoogleLogin/);
});
