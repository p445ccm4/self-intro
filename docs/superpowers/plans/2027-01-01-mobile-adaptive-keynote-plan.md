# Mobile Adaptive Keynote & UI Standard Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix mobile blocked sections, icon-collapse buttons and minimize screen text per `company-web-ui-standard`, fix mobile/desktop slide fade-in/out + horizontal slide/swipe transitions, and refactor Keynote simulators into clean adaptive components without breaking desktop (`>= 768px`).

**Architecture:** Extract shared responsive primitives (`KeynoteSlideHeader`, `DuoPaneLayout`, `StepTimelineRow`, `ReplayIconButton`) and `useMobileActivePane` into `src/components/keynote/`, fix `.fade-*` exit opacity + directional `is-before`/`is-active`/`is-after` transitions and live touch swipe in `KeynoteDeck.tsx` + `src/index.css`, and migrate all 4 simulator slides to non-overlapping guides, icon-only utilities, minimal copy, and upper-lower mobile auto-scrolling.

**Tech Stack:** React 19, TypeScript, Tailwind CSS v4 (`src/index.css`), `lucide-react`, Vitest + Testing Library (`jsdom`).

**Spec:** `docs/superpowers/specs/2027-01-01-mobile-adaptive-keynote-spec.md`

## Global Constraints

- Preserve desktop (`>= 768px`) layout, multi-column proportions (`md:grid-cols-[...]`), `.browser-frame` sizing (`min(64dvh, 575px)`), and all interactive flows intact.
- Zero Unicode emojis anywhere in UI; use `lucide-react` icons only (`size-4 shrink-0` standard, `size-3.5 shrink-0` for `.btn-sm`/`.chrome-btn`), wrapped beside `<span>...</span>` labels when text is shown.
- Every icon-only button MUST set both `aria-label` and `title`.
- Reserve `rounded-full` strictly for `.switch`, `.switch-thumb`, `.theme-toggle*`, `.skeleton-circle`, `.sim-cursor-halo`, `.click-ripple`, `.preview-chrome-dot`, and `size-1.5`/`size-2`/`size-2.5` dots.
- No overhanging `absolute -top-*` tooltips or fixed bottom bars covering sibling panes or blocks on mobile (`< 768px`).
- All existing test selectors and assertions in `src/components/__tests__/EcosystemShowcase.test.tsx` MUST continue to pass without weakening assertions.
- Author all git commits with `--author="Michael Chan <p445ccm4@yahoo.com.hk>"`.
- Install `node_modules` only via `NODE_OPTIONS="--max-old-space-size=1024" npm ci --include=dev` inside verification steps and remove `/workspaces/self-intro/node_modules` afterward; never run local `vite build`.

## Review Focus

- Outgoing slide content must NOT snap to `opacity: 0` when `.is-active` is removed; exiting slides fade out cleanly alongside `translateX`.
- `useMobileActivePane` must NOT scroll on initial component mount, must be a strict no-op on desktop (`window.matchMedia('(max-width: 767px)').matches === false`), and must cancel pending timers on unmount or replay.
- Collapsing toggle/send/replay buttons to icon-only on mobile `< 640px` (`<span className="hidden sm:inline">`) must preserve `aria-label` & `title` so accessibility and desktop labels remain intact.
- Horizontal swipe on mobile `.keynote-viewport` must ignore vertical scrolling gestures (`|dx| > |dy| * 1.15`) and cleanly reset `--kn-drag-x` on cancel/release.
- `StudioSlide` floating `Apply Edit` bar (`step === 2`) and `WorkbenchSlide`/`ComputerUseSlide` composer guide tips must remain completely visible and non-overlapping on 360px viewports.

---

### Task 1: Create Shared Keynote Primitives & Mobile Auto-Scroll Hook

**Files:**
- Create: `src/components/keynote/useMobileActivePane.ts`
- Create: `src/components/keynote/KeynotePrimitives.tsx`
- Create: `src/components/keynote/__tests__/KeynotePrimitives.test.tsx`

**Interfaces:**
- Produces (`useMobileActivePane.ts`):
  - `export type DuoPaneSide = 'upper' | 'lower';`
  - `export function useMobileActivePane<T extends string>(activePane: T, paneRefs: Record<T, RefObject<HTMLElement | null>>, options?: { enabled?: boolean; delayMs?: number }): void`
- Produces (`KeynotePrimitives.tsx`):
  - `export function KeynoteSlideHeader({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: string }): JSX.Element`
  - `export function DuoPaneLayout({ desktopGridClass, activePane, upper, lower, autoScrollEnabled = true, autoScrollDelayMs = 0 }: { desktopGridClass: string; activePane: DuoPaneSide; upper: ReactNode; lower: ReactNode; autoScrollEnabled?: boolean; autoScrollDelayMs?: number }): JSX.Element` (passes `upperRef` and `lowerRef` wrappers around `upper` and `lower` panes, or accepts render props `(ref)` — prefer wrapper `div`s OR render callbacks `{ upper: ReactNode, upperClassName?: string, lower: ReactNode, lowerClassName?: string }` so borders/backgrounds apply directly on the pane container: exact props `{ desktopGridClass: string; activePane: DuoPaneSide; upperClassName?: string; lowerClassName?: string; upper: ReactNode; lower: ReactNode; autoScrollEnabled?: boolean; autoScrollDelayMs?: number }`)
  - `export function StepTimelineRow({ status, anim, icon, label, statusText, monospaceLabel = false }: { status: 'running' | 'done'; anim?: 'enter' | 'done'; icon: ReactNode; label: string; statusText: string; monospaceLabel?: boolean }): JSX.Element`
  - `export function ReplayIconButton({ onClick, ariaLabel, title = 'Replay', disabled = false }: { onClick: () => void; ariaLabel: string; title?: string; disabled?: boolean }): JSX.Element`

- [ ] **Step 1: Write failing tests for `useMobileActivePane`, `DuoPaneLayout`, `StepTimelineRow`, `ReplayIconButton`, and `KeynoteSlideHeader`**

Create `src/components/keynote/__tests__/KeynotePrimitives.test.tsx` testing:
1. Initial render does NOT trigger `scrollTo` or `scrollIntoView`.
2. Changing `activePane` from `'upper'` to `'lower'` when `matchMedia('(max-width: 767px)')` returns `{ matches: true }` smoothly scrolls the lower pane (without scrolling on initial mount).
3. Changing `activePane` when `matchMedia('(max-width: 767px)')` returns `{ matches: false }` (desktop) does NOT trigger scroll.
4. `ReplayIconButton` renders an icon-only button with `aria-label`, `title`, and no visible text node.
5. `StepTimelineRow` renders running spinner vs done checkmark, label, and monospace status text.
6. `KeynoteSlideHeader` renders eyebrow, `h2`, and hides subtitle `<p>` with `hidden sm:block`.

- [ ] **Step 2: Run test to verify it fails**

Run (with `node_modules` installed in `/workspaces/self-intro`):
`NODE_ENV=test NODE_OPTIONS="--max-old-space-size=1024" npx vitest run src/components/keynote/__tests__/KeynotePrimitives.test.tsx`
Expected: FAIL (modules do not exist yet).

- [ ] **Step 3: Implement `useMobileActivePane.ts` and `KeynotePrimitives.tsx`**

Implement:
- `useMobileActivePane.ts`: tracks `prevPaneRef = useRef<T>(activePane)` so initial mount never scrolls; on subsequent changes, checks `options?.enabled !== false` and `window.matchMedia?.('(max-width: 767px)').matches`; schedules `delayMs` timeout (0ms uses `requestAnimationFrame` or `window.setTimeout(..., 0)`), checks enclosing `.keynote-slide` is active if present, and scrolls enclosing `.keynote-slide` smoothly (`slide.scrollTo({ top, behavior: 'smooth' })`) or calls `targetEl.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' })` if `slide.scrollTo` is unavailable.
- `KeynotePrimitives.tsx`: clean components adhering strictly to `company-web-ui-standard` (zero emojis, `size-3.5 shrink-0 aria-hidden="true"`, `.chrome-btn.chrome-btn-icon`, `hidden sm:block` on subtitle `<p>`).

- [ ] **Step 4: Run test to verify it passes**

Run: `NODE_ENV=test NODE_OPTIONS="--max-old-space-size=1024" npx vitest run src/components/keynote/__tests__/KeynotePrimitives.test.tsx`
Expected: PASS (all tests green).

- [ ] **Step 5: Commit**

```bash
rm -rf node_modules
git add AGENTS.md docs/ src/components/keynote/useMobileActivePane.ts src/components/keynote/KeynotePrimitives.tsx src/components/keynote/__tests__/KeynotePrimitives.test.tsx
git commit --author="Michael Chan <p445ccm4@yahoo.com.hk>" -m "feat(keynote): add shared KeynotePrimitives and useMobileActivePane hook"
```

---

### Task 2: Fix Fade-In/Out & Horizontal Slide/Swipe Transitions + Icon-Collapse Chrome & Deck Nav

**Files:**
- Modify: `src/index.css`
- Modify: `src/components/KeynoteDeck.tsx`
- Modify: `src/components/keynote/BrowserWindow.tsx`
- Test: `src/components/__tests__/EcosystemShowcase.test.tsx`

**Interfaces:**
- Consumes: `KeynoteSlideHeader` from `./keynote/KeynotePrimitives`
- Produces: Fixed `.keynote-slide.is-before/.is-active/.is-after` + non-snapping `.fade-*` CSS, live `--kn-drag-x` swipe gestures in `KeynoteDeck.tsx`, `.chrome-btn-icon` + `.btn-icon-mobile` CSS helpers, icon-only mobile top-bar links & mobile bottom `Prev`/`Next` buttons.

- [ ] **Step 1: Write failing tests in `EcosystemShowcase.test.tsx` for positional slide classes (`is-after` -> `is-active` -> `is-before`), horizontal touch swipe, and icon-only mobile buttons**

Add test cases verifying:
1. On initial Slide 0 (`Intro`), Slide 0 has `is-active` and Slide 1 has `is-after`; after clicking next to Slide 1, Slide 0 gets `is-before`, Slide 1 gets `is-active`, and Slide 2 has `is-after`.
2. Touch swipe left (`touchStart` x=260, `touchMove` x=160, `touchEnd` x=150) advances from Slide 0 to Slide 1, while predominantly vertical swipe (`dy=120, dx=30`) does NOT change slide.
3. Mobile prev/next buttons and `/journey` & `/admin` utility links carry both `aria-label` and `title` attributes, with no redundant `"Prev"` / `"Next"` text nodes inside mobile bar buttons.

- [ ] **Step 2: Run test to verify it fails**

Run: `NODE_ENV=test NODE_OPTIONS="--max-old-space-size=1024" npx vitest run src/components/__tests__/EcosystemShowcase.test.tsx`
Expected: FAIL on missing `is-before`/`is-after` and `"Prev"`/`"Next"` text assertions.

- [ ] **Step 3: Update `src/index.css`, `src/components/KeynoteDeck.tsx`, and `src/components/keynote/BrowserWindow.tsx`**

- In `src/index.css`:
  - Remove static `opacity: 0; transform: translateY(16px);` from `.keynote-slide .fade-1/.fade-2/.fade-3` so exiting slides fade out cleanly via `.keynote-slide` transition instead of disappearing in 0ms; keep `.keynote-slide.is-active .fade-1/.fade-2/.fade-3` `keynote-boot-enter` animations (`backwards`).
  - Add `.keynote-viewport { touch-action: pan-y; }`, `.keynote-slide.is-before` (`translateX(-32px) scale(0.985)`), `.keynote-slide.is-after` (`translateX(32px) scale(0.985)`), `.keynote-slide.is-active` (`translateX(var(--kn-drag-x, 0px)) scale(1)`), and `.keynote-slide.is-dragging { transition: none; }`.
  - Add `.chrome-btn.chrome-btn-icon { width: 1.625rem; padding: 0; }` and keep `< 640px` `.browser-chrome` single-row (`flex-nowrap`, `.browser-url-bar` `min-width: 0; flex: 1;`) when icon-collapsed.
  - Add `.keynote-top-util` mobile icon-only collapse (`@media (max-width: 639px) { .keynote-top-util { width: var(--control-height-sm); min-width: var(--control-height-sm); padding: 0; } }`).
- In `src/components/KeynoteDeck.tsx`:
  - Add helper `getSlidePositionClass(slideIndex, currentSlide)` returning `'is-active' | 'is-before' | 'is-after'`.
  - Track live touch swipe (`dragOffsetX`, `isDragging`) applying `--kn-drag-x` on `.keynote-viewport` + `is-dragging` class on active slide; reset `scrollTop = 0` on newly active slide refs.
  - Center `.keynote-top-nav` horizontally using `navEl.scrollTo({ left, behavior: 'smooth' })`.
  - Use `<KeynoteSlideHeader>` for Slides 1–4.
  - Collapse top-bar `/journey` and `/admin` buttons with `keynote-top-util`, `title`, and `aria-label`; shorten author display on mobile (`<span className="sm:hidden truncate">Michael Chan</span>`).
  - Collapse mobile bottom bar `Prev` / `Next` buttons to icon-only `.btn.btn-sm.btn-ghost.btn-icon` with `aria-label` + `title`.

- [ ] **Step 4: Run test to verify it passes**

Run: `NODE_ENV=test NODE_OPTIONS="--max-old-space-size=1024" npx vitest run src/components/__tests__/EcosystemShowcase.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
rm -rf node_modules
git add src/index.css src/components/KeynoteDeck.tsx src/components/keynote/BrowserWindow.tsx src/components/__tests__/EcosystemShowcase.test.tsx
git commit --author="Michael Chan <p445ccm4@yahoo.com.hk>" -m "fix(keynote): restore cross-fade + horizontal swipe transitions and compact chrome"
```

---

### Task 3: Clean Up `WorkbenchSlide` Icons, Text Density, and Non-Blocking Guide Tips

**Files:**
- Modify: `src/components/keynote/WorkbenchSlide.tsx`
- Test: `src/components/__tests__/EcosystemShowcase.test.tsx`

**Interfaces:**
- Consumes: `ReplayIconButton` from `./KeynotePrimitives`

- [ ] **Step 1: Write/update test assertion in `EcosystemShowcase.test.tsx` verifying `WorkbenchSlide` has zero overhanging `-top-7` guide badges and carries icon-only `Replay` with `title` & `aria-label`**

- [ ] **Step 2: Run test to verify it fails**

Run: `NODE_ENV=test NODE_OPTIONS="--max-old-space-size=1024" npx vitest run src/components/__tests__/EcosystemShowcase.test.tsx`
Expected: FAIL on overhanging `-top-7` / non-icon `Replay`.

- [ ] **Step 3: Refactor `WorkbenchSlide.tsx`**

- Swap header `Replay` button for `<ReplayIconButton onClick={handleReplay} ariaLabel="Replay Coding Agent workflow" />`.
- Move `showComposerGuide` / `showSendGuide` `.guide-pointer-tip` from `absolute -top-7 ...` into the in-flow composer meta row (pushed cleanly right with `ml-auto`) so it NEVER overlaps chat messages or clips.
- Shorten idle helper copy to 1 concise sentence (`Click composer below to run 14 sandboxed tools, web search & diff approval.`).
- Collapse `Send` label on narrow mobile (`<span className="hidden sm:inline">Send</span>`, `aria-label="Send"`, `title="Send"`) and hide verbose `"Web Search On"` item on `< 640px`.

- [ ] **Step 4: Run test to verify it passes**

Run: `NODE_ENV=test NODE_OPTIONS="--max-old-space-size=1024" npx vitest run src/components/__tests__/EcosystemShowcase.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
rm -rf node_modules
git add src/components/keynote/WorkbenchSlide.tsx src/components/__tests__/EcosystemShowcase.test.tsx
git commit --author="Michael Chan <p445ccm4@yahoo.com.hk>" -m "refactor(workbench): adopt ReplayIconButton, inline guide tip, and minimal mobile copy"
```

---

### Task 4: Refactor `StudioSlide` & `AskAskSlide` onto `DuoPaneLayout` with Upper-Lower Mobile Auto-Scroll

**Files:**
- Modify: `src/components/keynote/StudioSlide.tsx`
- Modify: `src/components/keynote/AskAskSlide.tsx`
- Test: `src/components/__tests__/EcosystemShowcase.test.tsx`

**Interfaces:**
- Consumes: `DuoPaneLayout`, `StepTimelineRow`, `ReplayIconButton` from `./KeynotePrimitives`

- [ ] **Step 1: Write failing tests in `EcosystemShowcase.test.tsx` verifying mobile upper-lower auto-scroll on `StudioSlide` (`Apply Edit` -> `Synced`) and `AskAskSlide` (`Save T005`), plus icon-only `Replay`/toggles and non-blocking `Apply Edit` bar on `< 768px`**

- [ ] **Step 2: Run test to verify it fails**

Run: `NODE_ENV=test NODE_OPTIONS="--max-old-space-size=1024" npx vitest run src/components/__tests__/EcosystemShowcase.test.tsx`
Expected: FAIL because `StudioSlide` / `AskAskSlide` don't call mobile auto-scroll or use non-absolute mobile `Apply Edit` bar yet.

- [ ] **Step 3: Refactor `StudioSlide.tsx` and `AskAskSlide.tsx`**

- **`StudioSlide.tsx`**:
  - Wrap split view in `<DuoPaneLayout desktopGridClass="md:grid-cols-[0.84fr_1.16fr]" activePane={step === 3 ? 'upper' : 'lower'} autoScrollEnabled={step > 0} ... />`.
  - Use `<ReplayIconButton>` and `<StepTimelineRow>`.
  - Make mission toggle chrome button icon-only on mobile (`aria-label={spec.toggleLabel}`, `title={spec.toggleLabel}`, `<span className="hidden sm:inline">{spec.toggleLabel}</span>`).
  - Shorten `Builder Agent` welcome card and completion banner copy.
  - Make `step === 2` `Apply Edit` bar in-flow on mobile (`shrink-0 mx-2.5 mb-2 md:mx-0 md:mb-0 md:absolute md:left-3 md:right-3 md:bottom-2.5`) so preview blocks are never blocked.
- **`AskAskSlide.tsx`**:
  - Wrap split view in `<DuoPaneLayout desktopGridClass="md:grid-cols-[0.96fr_1.04fr]" activePane={phase >= 4 ? 'lower' : 'upper'} ... />`.
  - Use `<ReplayIconButton>`.
  - Make `Send` button icon-only on mobile (`aria-label="Send"`, `title="Send"`, `<span className="hidden sm:inline">Send</span>`).
  - Tighten field labels/placeholders minimally while keeping `1. Tester Question` and `Expected Answer / Rubric` `aria-label`/label semantics intact for accessibility & existing tests!

- [ ] **Step 4: Run test to verify it passes**

Run: `NODE_ENV=test NODE_OPTIONS="--max-old-space-size=1024" npx vitest run src/components/__tests__/EcosystemShowcase.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
rm -rf node_modules
git add src/components/keynote/StudioSlide.tsx src/components/keynote/AskAskSlide.tsx src/components/__tests__/EcosystemShowcase.test.tsx
git commit --author="Michael Chan <p445ccm4@yahoo.com.hk>" -m "refactor(studio,askask): use DuoPaneLayout with mobile auto-scroll and compact UI"
```

---

### Task 5: Refactor `ComputerUseSlide` onto `DuoPaneLayout`, Verify Full Suite & Re-raise PR

**Files:**
- Modify: `src/components/keynote/ComputerUseSlide.tsx`
- Test: `src/components/__tests__/EcosystemShowcase.test.tsx`

**Interfaces:**
- Consumes: `DuoPaneLayout`, `StepTimelineRow`, `ReplayIconButton` from `./KeynotePrimitives`

- [ ] **Step 1: Write failing test in `EcosystemShowcase.test.tsx` verifying `ComputerUseSlide` auto-scrolls to lower `Virtual Browser Screen` on `Send` (mobile viewport), auto-scrolls back to `RunResponse` on completion, has zero `-top-7` overlapping badges, and has icon-only `Replay`/toggles**

- [ ] **Step 2: Run test to verify it fails**

Run: `NODE_ENV=test NODE_OPTIONS="--max-old-space-size=1024" npx vitest run src/components/__tests__/EcosystemShowcase.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Refactor `ComputerUseSlide.tsx`**

- Wrap split view in `<DuoPaneLayout desktopGridClass="md:grid-cols-[0.92fr_1.08fr]" activePane={cuaActivePane} ... />` where `cuaActivePane` is `'upper'` while idle, transitions to `'lower'` when `'running'`, and after `'done'` holds `'lower'` briefly (~750ms via scheduled timer cleaned on reset/unmount) before scrolling to `'upper'` (`RunResponse` summary).
- Replace `Replay` button with `<ReplayIconButton onClick={() => resetScenario(scenarioId)} ariaLabel="Replay CUA scenario" />`.
- Make scenario toggle (`Switch to Video Demo` / `Switch to Visual QA`) and `Send` collapse text on `< 640px` (`hidden sm:inline`) with explicit `aria-label` + `title`.
- Replace overhanging `absolute -top-7` `.guide-pointer-tip` with an inline prompt row inside `.wb-composer` so nothing overlaps or clips.
- Shorten idle helper text and responsive Virtual Screen title (`Virtual Screen` on mobile).

- [ ] **Step 4: Run full verification suite (`tsc -b`, `api/*.ts`, all `vitest` tests)**

Run:
```bash
NODE_OPTIONS="--max-old-space-size=1024" npx tsc -b
NODE_OPTIONS="--max-old-space-size=1024" npx tsc --noEmit --target ES2022 --module NodeNext --moduleResolution NodeNext --allowImportingTsExtensions api/*.ts
NODE_ENV=test NODE_OPTIONS="--max-old-space-size=1024" npx vitest run
```
Expected: Exit code 0; 0 TypeScript errors; 100% tests passing cleanly with no stray React warnings.

- [ ] **Step 5: Commit and clean up `node_modules`**

```bash
rm -rf /workspaces/self-intro/node_modules
git add src/components/keynote/ComputerUseSlide.tsx src/components/__tests__/EcosystemShowcase.test.tsx
git commit --author="Michael Chan <p445ccm4@yahoo.com.hk>" -m "refactor(cua): use DuoPaneLayout with mobile auto-scroll and clean inline guide"
```
