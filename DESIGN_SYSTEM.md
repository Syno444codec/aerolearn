# AEROLEARN — Master Design System

> **Phase 2 Foundation Document**
> Applies to the upcoming AeroLearn – Aircraft Engineering Academy Student App transformation.

---

## 1. Core Design Vision & Identity

AeroLearn combines five domain pillars into one unified visual language:

- **Premium Aviation Academy**: Authoritative deep navy framing, structured typographic hierarchy, and clean academic clarity.
- **Modern Aircraft Engineering Laboratory**: Crisp hairline panels, technical blueprint grids (`aero-blueprint-grid`), and tabular instrumentation readouts.
- **Professional Aerospace Technology**: Precision spacing, single-elevation depth, and controlled electric cyan / amber accents.
- **Interactive Digital Learning Platform**: Zero clutter, clear focus rings, and readable learning prose.
- **Advanced Engineering Simulation Environment**: High-contrast 3D viewport framing (`EngineLabView`, `RepairBayView`) with dedicated mobile landscape rail support.

---

## 2. Official Colour System (60-30-10 Allocation)

Defined in `src/index.css` (`:root` light default + `.dark` cockpit foundation) and mirrored in `src/design-system/tokens.ts` (`AERO_PALETTE`).

- **60% Neutral Canvas**: `--aero-bg` (`#F8FAFC` light / `#07111F` dark)
- **30% Structural Surfaces & Borders**:
  - `--aero-surface` (`#FFFFFF` / `#0B192C`)
  - `--aero-surface-subtle` (`#F1F5F9` / `#0F2138`)
  - `--aero-surface-navy` (`#0B192C` Deep Aviation Navy)
  - `--aero-surface-midnight` (`#0F2138` Midnight Blue)
  - `--aero-border` (`#E2E8F0` / `#1E3352`)
- **10% Accent & Semantic Highlights**:
  - Primary Navy: `#0B192C` (`--aero-navy-900`)
  - Aerospace Blue: `#0284C7` / `#0EA5E9` (`--aero-secondary` / `--aero-accent`)
  - Electric Cyan: `#06B6D4` / `#22D3EE` (`--aero-accent-cyan`)
  - Controlled Amber Highlight: `#D97706` / `#F59E0B` (`--aero-highlight`)
  - Semantic Status (`--aero-success`, `--aero-warning`, `--aero-error`, `--aero-info`) — **always paired with an explicit icon and text label (never hue-only)**.

### Dual-Theme Support
- `@custom-variant dark (&:where(.dark, .dark *));` is declared in `src/index.css` directly below `@import "tailwindcss";`.
- All new primitives consume semantic CSS custom properties (`var(--aero-*)`) rather than hardcoded hex colours, allowing gradual adoption across views in Phase 3+ without forcing an immediate theme migration or brittle CSS overrides.

---

## 3. Typography System (2+1 Rule)

Preserves and standardises AeroLearn's existing webfont pairing (`index.html`):

| Role | Font Family | CSS Class / Token | Usage |
| :--- | :--- | :--- | :--- |
| **Display Headings** | `Outfit` | `.aero-display` (`clamp(2rem, 3.2vw, 3rem)`) | Hero headlines & academy banners (`text-wrap: balance`) |
| **Page Headings** | `Outfit` | `.aero-page-title` (`clamp(1.5rem, 2.2vw, 2rem)`) | Top-level view titles |
| **Section Headings** | `Outfit` | `.aero-section-title` (`1.125rem`) | Card & module section headers |
| **Body Prose** | `Plus Jakarta Sans` | `.aero-body` (`0.9375rem`, `1.6` line-height) | Notes, explanations, problem statements |
| **Supporting Text** | `Plus Jakarta Sans` | `.aero-support` (`0.8125rem`) | Helper descriptions & captions |
| **UI Labels** | `Plus Jakarta Sans` | `.aero-label` (`0.75rem`, weight `600`) | Form labels, nav items, tabs |
| **Engineering & Numeric Data** | `IBM Plex Mono` | `.aero-data` / `.font-mono-num` (`tabular-nums`) | XP, ranks, tolerances, formulas, timestamps, Certificate IDs |

---

## 4. Spacing, Shape, Elevation & Responsive Foundations

### Spacing Scale
- Tokens: `--aero-space-1` (`4px`) through `--aero-space-12` (`48px`).
- Responsive page padding tokens:
  - Mobile (`< 640px`): `--aero-page-px: 1rem`, `--aero-page-py: 1rem`
  - Tablet (`>= 640px`): `--aero-page-px: 1.5rem`, `--aero-page-py: 1.5rem`, `--aero-card-p: 1.5rem`
  - Desktop (`>= 1024px`): `--aero-page-px: 2rem`, `--aero-page-py: 2rem`, `--aero-section-gap: 2rem`
- Container helper: `.aero-page-container` (`max-width: 1440px`) and `.aero-section-stack`.

### Shape & Elevation
- Radius scale: `--aero-radius-sm` (`6px`), `--aero-radius-md` (`10px`), `--aero-radius-lg` (`14px`), `--aero-radius-xl` (`18px`), `--aero-radius-2xl` (`24px`), `--aero-radius-full`.
- Single-elevation discipline: `.aero-surface-card` uses hairline `1px` border + `--aero-shadow-sm`; elevated overlays use `--aero-shadow-md` / `--aero-shadow-lg`. Avoid nested cards-within-cards or thick left accent stripes.
- Focus ring: `.aero-focus-ring` applies high-contrast dual-ring offset (`--aero-focus-ring`) on `:focus-visible`.

### Preserved Responsive & Mobile PWA Foundations
All existing responsive rules in `src/index.css` remain intact:
- `.safe-top`, `.safe-bottom` for notched iOS/Android PWAs
- `.repair-stage-box` and `.engine-stage-box` for 3D Three.js viewports
- `@media (max-width: 1023px) and (orientation: landscape) and (max-height: 540px)` left-rail mobile landscape layout
- `@media print` cleanup rules

---

## 5. Motion & Accessibility Foundations

- **Durations**: `--aero-duration-fast` (`120ms`), `--aero-duration-normal` (`180ms`), `--aero-duration-slow` (`280ms`).
- **Easing**: `--aero-ease-settle` (`cubic-bezier(0.16, 1, 0.3, 1)`), `--aero-ease-standard` (`cubic-bezier(0.4, 0, 0.2, 1)`).
- **Compositor-Only**: `.aero-transition` restricts transitions to `transform, opacity, background-color, border-color, color, box-shadow`.
- **Reduced Motion**: `@media (prefers-reduced-motion: reduce)` collapses transition and animation durations to `0.01ms`.
- **Touch Targets**: Interactive primitives enforce `min-h-9` / `min-h-10` / `min-h-11` (`36px`–`44px+`).

---

## 6. Reusable Component Primitives (`src/components/ui/`)

| Component | Export(s) | Purpose |
| :--- | :--- | :--- |
| `Button.tsx` | `AeroButton`, `AeroIconButton` | Primary, secondary, accent, navy, ghost & danger actions with loading state & touch targets |
| `Panel.tsx` | `AeroPanel`, `AeroCard`, `AeroDivider` | Surface containers (`default`, `subtle`, `elevated`, `navy`, `glass`) & hairline dividers |
| `SectionHeader.tsx` | `AeroSectionHeader`, `AeroPageHeader` | Balanced page/section titles with optional editorial step number & right actions |
| `NavItem.tsx` | `AeroNavItem` | Sidebar & mobile navigation links with `aria-current="page"` and single-line truncation |
| `StatusBadge.tsx` | `AeroStatusBadge`, `AeroMetadataLine` | Icon+label semantic status indicators and unboxed `·`-separated metadata lines |
| `ProgressIndicator.tsx` | `AeroProgressBar`, `AeroXpMeter` | Accessible `progressbar` indicators & aviation XP level progression meters |
| `Tabs.tsx` | `AeroTabs` | Segmented and underline `tablist` controls with single-line items |
| `FormField.tsx` | `AeroFieldLabel`, `AeroInput`, `AeroSelect`, `AeroTextarea` | Accessible inputs with unit suffix support, error messaging & focus rings |
| `Modal.tsx` | `AeroModal` | Accessible dialog (`role="dialog"`, Escape close, responsive bottom-sheet on mobile) |
| `Toast.tsx` | `AeroToast`, `AeroToastStack` | Non-intrusive `aria-live="polite"` toast notifications |
| `StateDisplay.tsx` | `AeroSkeleton`, `AeroLoadingState`, `AeroEmptyState` | Consistent skeleton loaders, spinners & actionable empty states |
| `Tooltip.tsx` | `AeroTooltip` | Keyboard-focusable and hoverable tooltip for icons and engineering terms |
| `AchievementTile.tsx` | `AeroAchievementTile` | Educational achievement & tier card (`bronze` through `diamond`) |

Import from `src/components/ui` (`src/components/ui/index.ts`).

---

## 7. Governance & Preservation Notes

1. **Educational Certificates Policy**: Achievement and certificate visuals strictly represent **AeroLearn educational milestones** and must **never** represent CAAM licences or regulatory aviation approvals.
2. **Preserved Systems**: Firebase configuration, Firestore security rules, Google Sign-In, Demo Mode, Campus Onboarding, XP/Career Rank calculations, `AdminPortalView`, and 3D Lab/Repair Bay engines are untouched by Phase 2.
3. **Out-of-Scope Modules**: `Lecturer Portal`, `Study Planner`, `Flashcards`, `Glossary`, and `Weakness Analysis` are outside the Student App transformation scope and must not be reintroduced.
