import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf-8');
}

test('Phase 10 Removal 1: ProblemSolvingView excludes calculator feature while preserving engineering problem workspace', () => {
  const source = readProjectFile('src/components/ProblemSolvingView.tsx');
  assert.equal(source.includes('Engineering Scientific Calculator'), false);
  assert.equal(source.includes('evaluateCalc'), false);
  assert.equal(source.includes('calcExpr'), false);
  assert.equal(source.includes('calcResult'), false);
  assert.match(source, /Engineering Problem Solving Lab/);
  assert.match(source, /handleSubmitAnswer/);
  assert.match(source, /Step-by-Step Solution/);
});

test('Phase 10 Removal 2: Learning Material module and dedicated StudentLearningMaterialsView are removed', () => {
  const removedComponent = path.resolve(process.cwd(), 'src/components/StudentLearningMaterialsView.tsx');
  assert.equal(fs.existsSync(removedComponent), false);

  const typesSource = readProjectFile('src/types/aerolearn.ts');
  assert.equal(typesSource.includes("'my-learning'"), false);

  const appSource = readProjectFile('src/App.tsx');
  assert.equal(appSource.includes('StudentLearningMaterialsView'), false);
  assert.equal(appSource.includes("id: 'my-learning'"), false);
  assert.equal(appSource.includes("activeView === 'my-learning'"), false);
});

test('Phase 10 Removal 3 & Preservation 1: Lecturer Chat is removed while Campus Chat is fully preserved', () => {
  const curriculumSource = readProjectFile('src/data/curriculum.ts');
  assert.equal(curriculumSource.includes('LECTURER_CONTACTS'), false);

  const dashboardSource = readProjectFile('src/components/DashboardView.tsx');
  assert.equal(dashboardSource.includes('Text Lecturer'), false);
  assert.equal(dashboardSource.includes('onOpenLecturerChat'), false);
  assert.match(dashboardSource, /id:\s*'friends'/);
  assert.match(dashboardSource, /Campus & Chat/);

  const friendsSource = readProjectFile('src/components/FriendsIptaView.tsx');
  assert.equal(friendsSource.includes('LECTURER_CONTACTS'), false);
  assert.equal(friendsSource.includes('Text Lecturer'), false);
  assert.equal(friendsSource.includes("'lecturer'"), false);
  assert.match(friendsSource, /IPTA & Politeknik Friends & Campus Chat/);
  assert.match(friendsSource, /id:\s*'chat'/);
  assert.match(friendsSource, /label:\s*'Campus Chat'/);
  assert.match(friendsSource, /id:\s*'same-ipta'/);
  assert.match(friendsSource, /id:\s*'all-ipta'/);
  assert.match(friendsSource, /id:\s*'friends'/);
  assert.match(friendsSource, /id:\s*'requests'/);
  assert.match(friendsSource, /onSendDirectMessage/);

  const appSource = readProjectFile('src/App.tsx');
  assert.equal(appSource.includes('LECTURER_CONTACTS'), false);
  assert.equal(appSource.includes('Campus & Lecturer Chat'), false);
  assert.match(appSource, /label:\s*'Campus Chat'/);
});

test('Phase 10 Removal 4 & Preservation 4-6: Lecturer Portal removed while Admin Portal and Auth remain intact', () => {
  const removedLecturerPortal = path.resolve(process.cwd(), 'src/components/lecturer/LecturerPortalView.tsx');
  assert.equal(fs.existsSync(removedLecturerPortal), false);

  const typesSource = readProjectFile('src/types/aerolearn.ts');
  assert.equal(typesSource.includes("'lecturer-portal'"), false);

  const appSource = readProjectFile('src/App.tsx');
  assert.equal(appSource.includes('LecturerPortalView'), false);
  assert.equal(appSource.includes("activeView === 'lecturer-portal'"), false);
  assert.equal(appSource.includes("'Lecturer Panel'"), false);

  // Admin Portal preserved untouched
  const adminPortalPath = path.resolve(process.cwd(), 'src/components/admin/AdminPortalView.tsx');
  assert.equal(fs.existsSync(adminPortalPath), true);
  assert.match(appSource, /activeView === 'admin-portal'/);
  assert.match(appSource, /<AdminPortalView/);

  // Auth & StudyTools Discussion Forum preserved
  const loginSource = readProjectFile('src/components/LoginView.tsx');
  assert.match(loginSource, /onGoogleLogin/);
  assert.match(loginSource, /onEmailLogin/);
  assert.match(loginSource, /onEmailRegister/);
  assert.match(loginSource, /onPasswordReset/);

  const studyToolsSource = readProjectFile('src/components/StudyToolsView.tsx');
  assert.match(studyToolsSource, /mode === 'forum'/);
  assert.equal(studyToolsSource.includes('<option value="lecturer">Lecturer</option>'), false);
});
