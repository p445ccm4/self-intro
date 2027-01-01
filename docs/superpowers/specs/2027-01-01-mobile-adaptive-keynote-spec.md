# Mobile Adaptive Keynote & UI Standard Refactor Spec

**Date:** 2027-01-01  
**Branch:** `feat/apple-keynote-v2`  
**Standards:** `/workspaces/webapp-studio/skills/company-web-ui-standard/SKILL.md`, `/workspaces/self-intro/AGENTS.md`

## 1. Problem Statement

Current mobile view (`< 768px`) suffers from four concrete UX and visual regressions while desktop (`>= 768px`) should remain visually stable:

1. **Blocked Sections & Uncoordinated Two-Pane Scrolling:**
   - Overhanging `absolute -top-7` `.guide-pointer-tip` badges in `WorkbenchSlide` and `ComputerUseSlide` overlap or clip against `.browser-body`.
   - Floating `step === 2` `Apply Edit` bar (`position: absolute`) in `StudioSlide` covers preview blocks on narrow viewports.
   - Duo-section simulators (`StudioSlide`, `AskAskSlide`, `ComputerUseSlide`) stack upper-lower on `< 768px`, so when user actions trigger state changes in the sibling pane (e.g., `Save T005` -> `Developer Regression Suite`, `Send` -> `Virtual Browser Screen`, `Apply Edit` -> `Builder Agent` -> `Synced` preview), the target pane sits out of the viewport unless manually scrolled.
2. **Button Clutter & Verbose Screen Copy (`company-web-ui-standard`):**
   - Universal utility buttons (`Replay`, mobile `Prev`/`Next`, mobile top-bar links) render redundant text labels, crowding `.browser-chrome` and `.keynote-mobile-bar` onto wrapped rows.
   - Domain toggle/send buttons and secondary subtitles take unnecessary vertical and horizontal space on mobile phones.
3. **Broken Mobile Fade-In/Out & Horizontal Slide Animations:**
   - Inactive `.keynote-slide .fade-1/.fade-2/.fade-3` set `opacity: 0; transform: translateY(16px);` unconditionally, so removing `.is-active` snaps the outgoing slide content to `opacity: 0` in 0ms instead of fading out smoothly.
   - `.keynote-slide` lacks directional `is-before` / `is-active` / `is-after` horizontal offset (`translateX`) and live mobile swipe drag tracking (`--kn-drag-x`), so switching slides on mobile feels static rather than sliding horizontally with cross-fade.
   - Switching slides on mobile preserves previous `.keynote-slide` `scrollTop` instead of resetting to top, and `scrollIntoView` on `.keynote-top-nav` can interfere with vertical scroll.
4. **Monolithic Slide Markup:**
   - Repeated slide header blocks in `KeynoteDeck.tsx`, duplicated tool/patch step rows across slides, and per-slide layout wrappers can be cleanly factored into shared primitives (`KeynotePrimitives.tsx` + `useMobileActivePane.ts`).

## 2. Requirements & Exact Contracts

### 2.1 Shared Primitives & Mobile Auto-Scroll Hook
- **`src/components/keynote/useMobileActivePane.ts`**:
  - Export `useMobileActivePane<T extends string>(activePane: T, paneRefs: Record<T, RefObject<HTMLElement | null>>, options?: { enabled?: boolean; delayMs?: number }): void`.
  - Must skip initial mount (only scroll on subsequent `activePane` transitions) so opening a slide always starts cleanly at its header.
  - Must run only when `options?.enabled !== false` AND `window.matchMedia?.('(max-width: 767px)').matches` is `true` (strictly no-op on desktop `>= 768px` and safe when `matchMedia` is absent).
  - Locates target element `el = paneRefs[activePane]?.current`; if inside an `.keynote-slide`, checks if slide is active (`!slide.classList.contains('keynote-slide') || slide.classList.contains('is-active')`) and smoothly scrolls either the enclosing `.keynote-slide` (`slide.scrollTo?.(...)` calculating offset relative to `slide`) or falls back cleanly without mutating desktop scroll. Must clean up any pending timer on unmount/re-trigger.
- **`src/components/keynote/KeynotePrimitives.tsx`**:
  - `KeynoteSlideHeader`: renders `.fade-1` header (`eyebrow`, `title` in `<h2>`, optional `subtitle` in `<p className="hidden sm:block ...">`), eliminating repeated header JSX across Slides 1–4.
  - `DuoPaneLayout`: renders upper-lower (`grid-cols-1`) on `< 768px` and preserves exact desktop column proportions via `desktopGridClass` (e.g., `'md:grid-cols-[0.84fr_1.16fr]'`), wiring `upperRef`, `lowerRef`, `activePane`, and `useMobileActivePane`.
  - `StepTimelineRow`: shared row component (`.ag-step-row`) rendering running (`Loader2`) or done (`CheckCircle2`) status, leading tool icon, `truncate` label, and monospace status (`Running...` / `statusText`) with `.ag-animate-step-enter` / `.ag-animate-step-done`.
  - `ReplayIconButton`: renders icon-only `.chrome-btn.chrome-btn-icon` with `RotateCcw` (`size-3.5 shrink-0 aria-hidden="true"`), required `ariaLabel`, and `title="Replay"`.

### 2.2 Keynote Slide Animations, Swipe & Navigation (`src/index.css` & `src/components/KeynoteDeck.tsx`)
- **CSS Animation Fix (`src/index.css`)**:
  - Replace non-active opacity lock: `.fade-1`, `.fade-2`, `.fade-3` do NOT set static `opacity: 0` outside `.is-active`; instead only `.keynote-slide.is-active .fade-1/.fade-2/.fade-3` play `keynote-boot-enter` (`animation-fill-mode: backwards`) so exiting slides fade out cleanly via `.keynote-slide`'s `opacity` + `transform` transition!
  - Directional slide states on `.keynote-slide`:
    - `.keynote-slide.is-before`: `opacity: 0; transform: translateX(-32px) scale(0.985); visibility: hidden; pointer-events: none; z-index: 1;`
    - `.keynote-slide.is-after`: `opacity: 0; transform: translateX(32px) scale(0.985); visibility: hidden; pointer-events: none; z-index: 1;`
    - `.keynote-slide.is-active`: `opacity: 1; transform: translateX(var(--kn-drag-x, 0px)) scale(1); visibility: visible; pointer-events: auto; z-index: 2;`
    - During active touch drag (`.keynote-slide.is-dragging`), disable `transform` transition so finger tracking is 1:1 responsive, then snap smoothly on release.
  - `.keynote-viewport` uses `touch-action: pan-y`.
  - Preserve `@media (prefers-reduced-motion: reduce)` disabling transitions/animations cleanly.
- **Navigation & Mobile Minimalism (`KeynoteDeck.tsx`)**:
  - Top bar: `<span className="sm:hidden truncate">Michael Chan</span>` and `<span className="hidden sm:inline truncate">Chan Chun Ming, Michael · AI Platforms</span>`; `/journey` and `/admin` links become icon-only on `< 640px` (`btn-icon-mobile` / `max-sm:px-0 max-sm:w-[var(--control-height-sm)]` + `aria-label` + `title`).
  - Top nav centering: horizontal `nav.scrollTo({ left: btnOffsetLeft - (nav.clientWidth - btn.clientWidth) / 2, behavior: 'smooth' })` instead of `scrollIntoView`.
  - Slide refs reset `slide.scrollTop = 0` when navigating to a new `currentSlide` on mobile.
  - Mobile bottom bar (`.keynote-mobile-bar`): `Prev` and `Next` collapse to icon-only `.btn.btn-sm.btn-ghost.btn-icon` (`aria-label="Mobile previous slide"` / `title="Previous slide"`, `aria-label="Mobile next slide"` / `title="Next slide"`), keeping `{currentSlide + 1} / {SLIDES.length} · {SLIDES[currentSlide].navLabel}` crisp between them.
  - Horizontal swipe tracking (`onTouchStart`, `onTouchMove`, `onTouchEnd`): updates `--kn-drag-x` clamped safely when horizontal intent exceeds vertical movement, advancing/retreating when `|dx| > 42` and `|dx| > |dy| * 1.15`.

### 2.3 BrowserWindow & 4 Simulator Slides
- **`BrowserWindow.tsx`**:
  - `.chrome-btn.chrome-btn-icon` square icon-only button class in `src/index.css` (`width: 1.625rem; padding: 0;`).
  - `.browser-chrome` stays single-row cleanly on mobile (`flex-nowrap` on `.browser-chrome` at `< 640px` once actions collapse to icon-only!). Remove 2-row wrapping clutter unless genuinely needed — actually let's verify width: traffic dots (~36px) + URL (`flex: 1 min-w-0 truncate`) + 1–2 icon-only buttons (`26px` each) fit effortlessly in 320px! Keeping `.browser-url-bar` `min-width: 0; flex: 1;` lets `.browser-chrome` stay a sleek single-row 38px bar on phones!
- **`WorkbenchSlide.tsx`**:
  - Uses `ReplayIconButton`.
  - No `absolute -top-7` overhanging guide tip: render `.guide-pointer-tip` cleanly inside the composer header bar right beside/below metadata (only when `showComposerGuide || showSendGuide`), never covering `.streamRef` or clipped.
  - Idle helper text shortened to 1 crisp sentence.
  - `Send` button text wraps `<span className="hidden sm:inline">Send</span>` with `aria-label="Send"` and `title="Send"` + `.max-sm:btn-icon-inline` so mobile shows crisp Send icon while `getByRole('button', { name: /^Send$/i })` keeps matching!
- **`StudioSlide.tsx`**:
  - Uses `DuoPaneLayout` (`desktopGridClass="md:grid-cols-[0.84fr_1.16fr]"`), `StepTimelineRow`, and `ReplayIconButton`.
  - Mode toggle button uses `aria-label={spec.toggleLabel}`, `title={spec.toggleLabel}`, and `<span className="hidden sm:inline">{spec.toggleLabel}</span>` so mobile renders icon-only while tests matching `Try Drag-Crop Demo` / `Switch to Block Click` pass cleanly.
  - Left `Builder Agent` intro card shortened for minimal screen text (`Toggle Visual Edit to click KPI Metrics or drag-crop Submissions Table.`).
  - `step === 2` Apply Edit bar: normal flow on mobile (`shrink-0 mx-2.5 mb-2 md:mx-0 md:mb-0 md:absolute md:left-3 md:right-3 md:bottom-2.5`) so it NEVER blocks preview cards on mobile.
  - Auto-scroll active pane rule: `step === 1 || step === 2 || step === 4` -> `'lower'` (Preview), `step === 3` -> `'upper'` (Builder Agent). When `resetMission` returns to `step === 0`, `'upper'`.
- **`AskAskSlide.tsx`**:
  - Uses `DuoPaneLayout` (`desktopGridClass="md:grid-cols-[0.96fr_1.04fr]"`).
  - Uses `ReplayIconButton`.
  - `Send` uses `aria-label="Send"` + `title="Send"` + `<span className="hidden sm:inline">Send</span>`.
  - Auto-scroll active pane rule: `phase <= 3` -> `'upper'` (Tester Playground); `phase >= 4` (`Save T005`, `Run 5x Suite`, `Completed 5x`) -> `'lower'` (Developer Regression Suite).
  - Concise labels (`1. Question` / `Expected Rubric` subtle tightening, no overlapping guide tips).
- **`ComputerUseSlide.tsx`**:
  - Uses `DuoPaneLayout` (`desktopGridClass="md:grid-cols-[0.92fr_1.08fr]"`), `StepTimelineRow`, and `ReplayIconButton`.
  - Mode toggle button uses `aria-label={sc.toggleLabel}`, `title={sc.toggleLabel}`, `<span className="hidden sm:inline">{sc.toggleLabel}</span>`.
  - `Send` button uses `aria-label="Send"`, `title="Send"`, `<span className="hidden sm:inline">Send</span>`.
  - No `absolute -top-7` overhanging guide tip: render guide tip inline in a compact non-overlapping prompt bar inside `.wb-composer`!
  - Virtual screen header uses responsive compact title (`<span className="sm:hidden">Virtual Screen</span><span className="hidden sm:inline">Virtual Browser Screen (1280x800)</span>`).
  - Auto-scroll active pane rule: `'idle'` -> `'upper'`; `'running'` -> `'lower'` (watch blue cursor live); `'done'` -> brief delay (`750ms`) on `'lower'` to show banner, then scroll `'upper'` to `RunResponse` card & 6-frame strip (if still `'done'`). Wait — in `useMobileActivePane`, handling a delayed scroll on `done` (or switching `activePane` state from `'lower'` to `'upper'` via scheduled timer on completion) keeps `DuoPaneLayout` completely declarative!

## 3. Non-Negotiable Constraints (Global Constraints for Plan)
- Preserve desktop (`>= 768px`) layout, `md:grid-cols-[...]` ratios, `.browser-frame` height (`min(64dvh, 575px)`), and all desktop interactions cleanly.
- Zero Unicode emojis; `lucide-react` icons only (`size-4` standard, `size-3.5` small).
- `rounded-full` strictly reserved for dots, switches, `.theme-toggle*`, `.skeleton-circle`, `.sim-cursor-halo`, `.click-ripple`, `.preview-chrome-dot`.
- Icon-only buttons MUST have both `aria-label` and `title`.
- Keep all existing selectors/test assertions in `src/components/__tests__/EcosystemShowcase.test.tsx` passing (`1. Enterprise Coding Agent`, `2. No-Code App Studio`, `3. Use Agent to Improve Agent`, `4. Computer-Use Agent`, `Replay ...`, `Try Drag-Crop Demo`, `Switch to Block Click`, `Switch to Video Demo`, `Switch to Visual QA`, `Send`, `Mobile previous slide`, `Mobile next slide`, `1 / 6 · Intro`, cursor `left`/`top`, `#cuaRipple`, etc.).
- Commit author: `Michael Chan <p445ccm4@yahoo.com.hk>`.
- Verify with `npx tsc -b`, `api/*.ts` `tsc --noEmit`, and `NODE_ENV=test npx vitest run`; remove `node_modules` after verification; do NOT run `vite build` locally.
