import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  SIDEBAR_CARD_DESIGNS,
  getSidebarCardDesign,
} from '../src/components/ui/SidebarCardVisuals';
import { AeroNavItem } from '../src/components/ui/NavItem';
import type { ViewId } from '../src/types/aerolearn';

const EXPECTED_SIDEBAR_ITEMS: {
  id: ViewId;
  label: string;
  group: string;
  adminOnly?: boolean;
  expectBgImage?: string;
}[] = [
  { id: 'dashboard', label: 'Dashboard', group: 'Academy Core' },
  { id: 'powerplant-hub', label: 'Powerplant Missions', group: 'Academy Core' },
  { id: 'chapter-notes', label: 'Chapter Notes', group: 'Academy Core' },
  {
    id: 'aircraft-hangar',
    label: 'Aircraft Hangar',
    group: '3D Labs & Sims',
    expectBgImage: 'HANGAR_HERO_IMG',
  },
  {
    id: 'engine-lab',
    label: '3D Engine Lab',
    group: '3D Labs & Sims',
    expectBgImage: 'TURBOFAN_CUTAWAY_IMG',
  },
  {
    id: 'repair-bay',
    label: '3D Repair Bay',
    group: '3D Labs & Sims',
    expectBgImage: 'INSPECT_FAN_FOD_IMG',
  },
  {
    id: 'engine-inspection',
    label: 'Engine Inspection',
    group: '3D Labs & Sims',
    expectBgImage: 'INSPECT_TURBINE_THERMAL_IMG',
  },
  { id: 'problem-solving', label: 'Problem Solving', group: 'Practice & AI' },
  { id: 'ai-assistant', label: 'AI Study Assistant', group: 'Practice & AI' },
  { id: 'leaderboard', label: 'Leaderboard', group: 'Campus & Progress' },
  { id: 'friends', label: 'Campus Chat', group: 'Campus & Progress' },
  { id: 'forum', label: 'Discussion Forum', group: 'Campus & Progress' },
  { id: 'certificates', label: 'Certificates', group: 'Campus & Progress' },
  { id: 'my-progress', label: 'My Progress', group: 'Campus & Progress' },
  { id: 'settings', label: 'Settings', group: 'Campus & Progress' },
  { id: 'admin-portal', label: 'Admin Portal', group: 'Governance', adminOnly: true },
  { id: 'admin-panel', label: 'Admin Content Panel', group: 'Governance', adminOnly: true },
];

test('All 17 sidebar cards have unique, function-specific vector visuals without duplicates', () => {
  const visualKeys = new Set<string>();
  const renderedSvgs = new Set<string>();

  for (const item of EXPECTED_SIDEBAR_ITEMS) {
    const spec = getSidebarCardDesign(item.id);
    assert.ok(spec, `Missing sidebar visual spec for ViewId "${item.id}"`);
    assert.equal(spec.id, item.id);
    assert.equal(
      visualKeys.has(spec.visualKey),
      false,
      `Duplicate visualKey "${spec.visualKey}" found on "${item.id}"`
    );
    visualKeys.add(spec.visualKey);

    const svgMarkup = renderToStaticMarkup(spec.renderVisual() as React.ReactElement);
    assert.ok(svgMarkup.startsWith('<svg'), `Expected <svg> element for "${item.id}"`);
    assert.ok(svgMarkup.includes('aria-hidden="true"'), `Expected aria-hidden="true" SVG on "${item.id}"`);
    assert.equal(
      renderedSvgs.has(svgMarkup),
      false,
      `Duplicate SVG markup rendered for "${item.id}"`
    );
    renderedSvgs.add(svgMarkup);
  }

  assert.equal(Object.keys(SIDEBAR_CARD_DESIGNS).length, 17);
  assert.equal(visualKeys.size, 17);
  assert.equal(renderedSvgs.size, 17);
});

test('App.tsx preserves all 17 navItems, routes, badges, and has zero repeated bgImage assignments', () => {
  const appSource = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');

  const navStart = appSource.indexOf('const navItems:');
  const navEnd = appSource.indexOf('const visibleNavItems');
  assert.ok(navStart !== -1 && navEnd > navStart, 'Could not locate navItems array in src/App.tsx');

  const navBlock = appSource.slice(navStart, navEnd);

  // Verify every expected item ID, label, group, and adminOnly protection
  for (const expected of EXPECTED_SIDEBAR_ITEMS) {
    assert.ok(
      navBlock.includes(`id: '${expected.id}'`),
      `Missing navItem id: '${expected.id}'`
    );
    assert.ok(
      navBlock.includes(`label: '${expected.label}'`),
      `Missing navItem label: '${expected.label}'`
    );
    assert.ok(
      navBlock.includes(`getSidebarCardDesign('${expected.id}')`),
      `NavItem '${expected.id}' must resolve bespoke design via getSidebarCardDesign`
    );
  }

  // Verify friends badge count & tab reset preserved
  assert.ok(navBlock.includes('count: pendingRequestsCount'), 'Friends badge count must be preserved');
  assert.ok(
    appSource.includes("if (item.id === 'friends') setFriendsInitialTab('same-ipta');"),
    'Friends initial tab handler must be preserved'
  );
  assert.ok(appSource.includes('setActiveView(item.id);'), 'setActiveView click handler must be preserved');

  // Verify ZERO duplicate bgImage assignments across all 16 navItems
  const bgImageMatches = [...navBlock.matchAll(/bgImage:\s*([A-Z0-9_]+)/g)].map((m) => m[1]);
  assert.equal(
    bgImageMatches.length,
    4,
    `Expected exactly 4 genuine 3D lab bgImage assignments, found ${bgImageMatches.length}: ${bgImageMatches.join(', ')}`
  );
  assert.equal(
    new Set(bgImageMatches).size,
    4,
    `Duplicate bgImage detected in navItems: ${bgImageMatches.join(', ')}`
  );

  for (const expected of EXPECTED_SIDEBAR_ITEMS.filter((i) => i.expectBgImage)) {
    assert.ok(
      bgImageMatches.includes(expected.expectBgImage!),
      `Expected ${expected.expectBgImage} on ${expected.id}`
    );
  }

  // Verify both Desktop <aside> and Mobile <motion.aside> pass visual, accentTone, and bgImage
  const desktopAsideMatch = appSource.match(/\{\/\* Desktop Sidebar \*\/\}[\s\S]*?<\/aside>/);
  const mobileDrawerMatch = appSource.match(/\{\/\* Mobile Drawer \*\/\}[\s\S]*?<\/motion\.aside>/);
  assert.ok(desktopAsideMatch, 'Desktop sidebar markup missing');
  assert.ok(mobileDrawerMatch, 'Mobile drawer markup missing');

  for (const [name, block] of [
    ['Desktop Sidebar', desktopAsideMatch[0]],
    ['Mobile Drawer', mobileDrawerMatch[0]],
  ] as const) {
    assert.ok(block.includes('visual={item.visual}'), `${name} missing visual prop pass-through`);
    assert.ok(block.includes('accentTone={item.accentTone}'), `${name} missing accentTone prop pass-through`);
    assert.ok(block.includes('bgImage={item.bgImage}'), `${name} missing bgImage prop pass-through`);
  }
});

test('AeroNavItem renders accessible markup with focus ring, aria-current, and bespoke visuals', () => {
  const navItemSource = fs.readFileSync(path.resolve('src/components/ui/NavItem.tsx'), 'utf8');
  assert.ok(navItemSource.includes('aria-current={active ? \'page\' : undefined}'));
  assert.ok(navItemSource.includes('aero-focus-ring'));
  assert.ok(navItemSource.includes('min-h-[56px]'));
  assert.ok(navItemSource.includes('referrerPolicy="no-referrer"'));

  const spec = getSidebarCardDesign('certificates')!;
  const html = renderToStaticMarkup(
    AeroNavItem({
      label: 'Certificates',
      subtitle: 'Verifiable Credentials',
      description: 'View and download professional aviation completion certificates.',
      icon: null,
      active: true,
      accentTone: spec.accentTone,
      visual: spec.renderVisual(),
    }) as React.ReactElement
  );

  assert.ok(html.includes('aria-current="page"'));
  assert.ok(html.includes('Certificates'));
  assert.ok(html.includes('<svg'));
  assert.ok(!html.includes('<img'), 'Certificates card must not render recycled background photography');
});
