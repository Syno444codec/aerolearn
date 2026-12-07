import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  AERO_SECTION_THEME_BACKDROPS,
  type AeroSectionThemeId,
} from '../src/design-system/tokens';
import { aeroAudio, DEFAULT_AUDIO_PREFERENCES } from '../src/lib/audio';

test('Audio engine initializes safely, respects bounds, supports mute toggle, and cleans up section transitions', () => {
  const initial = aeroAudio.getPreferences();
  assert.equal(initial.musicEnabled, DEFAULT_AUDIO_PREFERENCES.musicEnabled);
  assert.equal(initial.ambientEnabled, DEFAULT_AUDIO_PREFERENCES.ambientEnabled);

  let notified = 0;
  const unsubscribe = aeroAudio.subscribe(() => {
    notified += 1;
  });

  aeroAudio.updatePreferences({
    masterVolume: 2.4,
    musicVolume: -0.5,
    sfxVolume: 0.72,
    ambientVolume: 0.35,
  });

  const clamped = aeroAudio.getPreferences();
  assert.equal(clamped.masterVolume, 1);
  assert.equal(clamped.musicVolume, 0);
  assert.equal(clamped.sfxVolume, 0.72);
  assert.equal(clamped.ambientVolume, 0.35);
  assert.ok(notified >= 1);

  const firstMutedPrefs = aeroAudio.toggleMute();
  assert.equal(firstMutedPrefs.muted, true);
  assert.equal(aeroAudio.getPreferences().muted, true);
  const secondMutedPrefs = aeroAudio.toggleMute();
  assert.equal(secondMutedPrefs.muted, false);

  // Rapid section changes must never throw or leak without window AudioContext
  aeroAudio.setActiveSection('login');
  aeroAudio.setActiveSection('aircraft-hangar');
  aeroAudio.setActiveSection('engine-lab');
  aeroAudio.setActiveSection('quiz-centre');

  const flybyHandle = aeroAudio.playFlybySequence({
    category: 'Commercial Aircraft',
    durationSec: 2.5,
  });
  assert.equal(typeof flybyHandle.stop, 'function');
  flybyHandle.stop();

  // Restore defaults cleanly
  aeroAudio.updatePreferences(DEFAULT_AUDIO_PREFERENCES);
  unsubscribe();
});

test('All 11 section theme backdrops reference unique, verified local aircraft photos on disk', () => {
  const themeIds = Object.keys(AERO_SECTION_THEME_BACKDROPS) as AeroSectionThemeId[];
  assert.equal(themeIds.length, 11);

  const seenUrls = new Set<string>();
  for (const id of themeIds) {
    const spec = AERO_SECTION_THEME_BACKDROPS[id];
    assert.ok(spec.photoUrl.startsWith('/assets/aircraft/'), `${id} must use local /assets/aircraft path`);
    assert.equal(seenUrls.has(spec.photoUrl), false, `Duplicate theme backdrop photo detected: ${spec.photoUrl}`);
    seenUrls.add(spec.photoUrl);

    const diskPath = path.resolve('public', spec.photoUrl.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Missing backdrop image file on disk: ${diskPath}`);
    assert.ok(fs.statSync(diskPath).size > 5000, `Backdrop image file suspiciously small: ${diskPath}`);
  }
});

test('LoginView verifies fallback F-16 backdrop photo and safely handles optional background video', () => {
  const fallbackPhotoPath = path.resolve('public/assets/aircraft/lockheed-f16/photo.jpg');
  assert.ok(fs.existsSync(fallbackPhotoPath), 'Missing public/assets/aircraft/lockheed-f16/photo.jpg');
  assert.ok(fs.statSync(fallbackPhotoPath).size > 5000, 'Login fallback photo is unexpectedly small');

  const videoPath = path.resolve('public/assets/video/aviation-login-loop.mp4');
  if (fs.existsSync(videoPath)) {
    const stats = fs.statSync(videoPath);
    assert.ok(stats.size > 1_000_000, `Expected >1MB optimized MP4 loop, got ${stats.size} bytes`);
  }

  const loginSrc = fs.readFileSync(path.resolve('src/components/LoginView.tsx'), 'utf8');
  assert.match(loginSrc, /method:\s*'HEAD'/);
  assert.match(loginSrc, /startsWith\('video\/'\)/);
  assert.match(loginSrc, /<img[\s\S]*?src=\{LOGIN_FALLBACK_PHOTO\}/);
  assert.match(loginSrc, /<video[\s\S]*?onError=/);
  assert.match(loginSrc, /<source[\s\S]*?onError=/);
});

test('LoginView preserves all Firebase auth handlers while delivering uncluttered video-backdrop layout', () => {
  const loginSrc = fs.readFileSync(path.resolve('src/components/LoginView.tsx'), 'utf8');

  assert.ok(loginSrc.includes('/assets/video/aviation-login-loop.mp4'));
  assert.ok(loginSrc.includes('/assets/aircraft/lockheed-f16/photo.jpg'));
  assert.ok(loginSrc.includes('Other Sign-in Options'));
  assert.ok(loginSrc.includes('onGoogleLogin'));
  assert.ok(loginSrc.includes('onEmailLogin'));
  assert.ok(loginSrc.includes('onEmailRegister'));
  assert.ok(loginSrc.includes('onPasswordReset'));
  assert.ok(loginSrc.includes('onDemoLogin'));

  // Old cluttered turbofan cutaway & 3-pillar cards removed from login hero
  assert.equal(loginSrc.includes('TURBOFAN_CUTAWAY_IMG'), false);
});

test('Hangar Flyby Theatre, Full-Screen 360 Explorer, QuizCentre route, and AchievementUnlockModal are wired', () => {
  const hangarSrc = fs.readFileSync(
    path.resolve('src/components/aircraft/AircraftHangarView.tsx'),
    'utf8'
  );
  const explorerSrc = fs.readFileSync(
    path.resolve('src/components/aircraft/AircraftExplorerView.tsx'),
    'utf8'
  );
  const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');

  assert.ok(hangarSrc.includes('triggerFlybyEvent'));
  assert.ok(hangarSrc.includes('playFlybySequence'));

  assert.ok(explorerSrc.includes('requestFullscreen'));
  assert.ok(explorerSrc.includes('isFullscreen'));
  assert.ok(!explorerSrc.includes('backdrop-blur') || !explorerSrc.includes('<canvas className="w-full h-full backdrop-blur'));

  assert.ok(appSrc.includes('data-aero-section={activeSectionTheme}'));
  assert.ok(appSrc.includes('<QuizCentreView'));
  assert.ok(appSrc.includes('<AchievementUnlockModal'));
  assert.ok(appSrc.includes('aeroAudio.toggleMute()'));
});
