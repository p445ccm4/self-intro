# Mobile Polish, Click-Only Simulators, Spotlight & Workbench Fidelity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task.

**Goal:** Resolve mobile cross-fade & swipe snap/chop, lock pinch-zoom, unify AskAskSlide onto click-to-type (no virtual keyboard), eliminate dimmed guide indicators, and align `WorkbenchSlide` approval order & typewriter Markdown response with `antigravity-workbench`.

**Architecture:** 4 self-contained tasks covering (1) viewport/gesture zoom lock + `KeynoteDeck` simultaneous cross-fade & dual-slide peeking drag, (2) spotlight z-layering & `StudioSlide` mobile bar highlight, (3) `AskAskSlide` click-to-type parity, and (4) `WorkbenchSlide` chronological tool/approval order + streamed `.prose-ag` response.

**Spec:** `docs/superpowers/specs/2027-01-01-mobile-polish-and-fidelity-spec.md`

**Git Author Constraint:** Every commit MUST use `--author="Michael Chan <p445ccm4@yahoo.com.hk>"` (already configured locally, verify on commit).

---

### Global Constraints
- **Zoom Lock**: `<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />` in `index.html`, `touch-action: manipulation;` / `touch-action: pan-x pan-y;` in CSS, plus gesture/multi-touch pinch guard helper installed from `src/main.tsx`.
- **Keynote Cross-Fade & Smooth Swipe**:
  - `.keynote-slide.is-active` has `transition-delay: 0s` for `opacity` and `transform`.
  - Mobile `< 768px` uses `.is-before` `translateX(-85%)` and `.is-after` `translateX(85%)` (Desktop `>= 768px` keeps `translateX(-48px)` / `translateX(48px)`).
  - Preserve test contracts: `viewport.style.getPropertyValue('--kn-drag-x')` updates during `touchMove` and resets to `0px` on `touchEnd`, `.is-dragging` applies during drag and clears on `touchEnd`, vertical swipes (`Math.abs(dx) <= Math.abs(dy) * 1.15`) do NOT switch slides.
- **Spotlight Layering**: `.guide-spotlight-backdrop` is `z-index: 15`; `.guide-focus` AND `.guide-pointer-tip` both carry `position: relative; z-index: 20`.
- **UI Standard**: `lucide-react` icons only, zero Unicode emojis, `rounded-full` strictly for indicator dots / switches / skeleton-circle / cursor-halo / ripple.
- **Verification**: Run `npx tsc -b`, `api/*.ts` check, and `NODE_ENV=test npx vitest run`. Never run `vite build` locally.

---

### Task 1: App-Wide Zoom Lock, Simultaneous Cross-Fade & Non-Snapping Horizontal Swipe

**Files:**
- Modify: `index.html`
- Create: `src/utils/zoomLock.ts`
- Modify: `src/main.tsx`
- Modify: `src/index.css`
- Modify: `src/components/KeynoteDeck.tsx`
- Modify: `src/components/__tests__/EcosystemShowcase.test.tsx`

**Steps:**
1. Update `index.html` viewport meta tag to `width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover`.
2. Create `src/utils/zoomLock.ts` exporting `installZoomLock(target: Document = document): () => void` that attaches non-passive listeners preventing `gesturestart`, `gesturechange`, and multi-touch `touchmove` (`event.touches.length > 1`), returning an unsubscribe cleanup function. Call `installZoomLock()` in `src/main.tsx`.
3. Update `src/index.css`:
   - In `@layer base` (`html, body`): set `touch-action: manipulation; overscroll-behavior: none;` so double-tap zoom and elastic page bounce are disabled cleanly.
   - Update `.keynote-slide`, `.keynote-slide.is-before`, `.keynote-slide.is-after`, `.keynote-slide.is-active`, `.keynote-slide.is-peeking`, and `.keynote-slide.is-dragging`:
     - Set `will-change: transform, opacity;` and `-webkit-backface-visibility: hidden;` on `.keynote-slide`.
     - Use simultaneous transitions with **0s delay** (`opacity 0.42s cubic-bezier(0.22, 1, 0.36, 1)`, `transform 0.46s cubic-bezier(0.22, 1, 0.36, 1)`, `visibility 0s linear 0.42s` on inactive; `visibility 0s linear 0s` on active) so outgoing and incoming slides cross-fade simultaneously.
     - Under `@media (max-width: 767px)`: override `.keynote-slide.is-before` to `transform: translateX(-85%) scale(0.985)` and `.keynote-slide.is-after` to `transform: translateX(85%) scale(0.985)` (desktop `>= 768px` keeps `-48px` / `48px` Keynote dissolve).
     - Add `.keynote-slide.is-peeking` rule (`visibility: visible; pointer-events: none; z-index: 2; opacity: var(--kn-peek-opacity, 0); transform: translateX(var(--kn-peek-x, 85%)) scale(calc(0.985 + 0.015 * var(--kn-peek-opacity, 0)));`) and `.keynote-slide.is-active.is-dragging` (`opacity: var(--kn-active-opacity, 1); transform: translateX(var(--kn-drag-x, 0px)) scale(1);`), both with `.keynote-slide.is-dragging { transition: opacity 40ms linear, transform 40ms linear; }` so iOS Safari / Android Chrome always have an active `transition` before release (zero snap-back!).
     - Tighten `.keynote-slide.is-active .fade-1/.fade-2/.fade-3` delays (`0.04s`, `0.14s`, `0.24s`) so staggered Keynote reveals remain visible within the mobile slide entrance.
4. Update `src/components/KeynoteDeck.tsx`:
   - Add `viewportRef` on `.keynote-viewport` and track `peekSlideIndex`, `activeOpacity`, `peekOffsetX`, `peekOpacity` alongside `dragOffsetX` & `isDragging`.
   - On `handleTouchMove` (horizontal): use viewport width (`viewportRef.current?.clientWidth || 390`) without clamping `dragOffsetX` at `140px` (allow full drag within `[-vw, vw]`, edge-damping `0.25x` only at slide 0 right-drag or last slide left-drag).
   - Compute `peekIndex` (`dx < 0 ? currentSlide + 1 : currentSlide - 1` if in range) and set `--kn-drag-x`, `--kn-active-opacity`, `--kn-peek-x`, `--kn-peek-opacity` on `.keynote-viewport`.
   - Apply `.is-peeking.is-dragging` to the incoming neighbor slide when `isDragging && peekIndex === index`.
5. Add unit/integration assertions in `src/components/__tests__/EcosystemShowcase.test.tsx` verifying:
   - Live horizontal swipe sets `.is-peeking` + `--kn-drag-x` > `140px` (e.g. `-180px`) and resets cleanly on `touchEnd` while advancing slide.
   - `installZoomLock()` prevents multi-touch `touchmove` (`touches.length === 2`) and `gesturestart` default actions without blocking single-finger swipe.
6. Run `NODE_OPTIONS="--max-old-space-size=1024" npx tsc -b && NODE_ENV=test NODE_OPTIONS="--max-old-space-size=1024" npx vitest run` and commit cleanly.

---

### Task 2: Fix Spotlight Dimming on All Guides & Mobile `Apply Edit` Bar

**Files:**
- Modify: `src/index.css`
- Modify: `src/components/keynote/StudioSlide.tsx`
- Modify: `src/components/__tests__/EcosystemShowcase.test.tsx`

**Steps:**
1. In `src/index.css`, update `.guide-pointer-tip` to include `position: relative; z-index: 20;` so every guide pointer tip always paints above `.guide-spotlight-backdrop` (`z-index: 15`) regardless of parent class omissions.
2. In `src/components/keynote/StudioSlide.tsx`:
   - On the `step === 2` (`Apply Edit`) bar (`div.ag-animate-msg-enter...`), add `relative guide-focus` so on `< 768px` (where `md:absolute` is inactive) it establishes positioning and `z-index: 20` above `.guide-spotlight-backdrop`.
   - Add `guide-focus` directly to both its `.guide-pointer-tip` (`Click Apply`) and the `Apply Edit` button.
   - Verify `step === 0` (`Visual Edit` + `Click Visual Edit`) and `step === 1` (`#studioKpiBlock` / `#studioTableBlock` + tips) also render above the backdrop without dimmed labels.
3. Add a test in `src/components/__tests__/EcosystemShowcase.test.tsx` verifying that on `StudioSlide` `step === 2`, the `Apply Edit` bar has `relative` and `guide-focus`, and both `Click Apply` tip and `Apply Edit` button have `guide-focus` (not dimmed by `.guide-spotlight-backdrop`).
4. Run targeted + full Vitest & `tsc -b`, commit cleanly.

---

### Task 3: Unify `AskAskSlide` onto Click-to-Type Simulators (No Mobile Virtual Keyboard)

**Files:**
- Modify: `src/components/keynote/AskAskSlide.tsx`
- Modify: `src/components/__tests__/EcosystemShowcase.test.tsx`

**Steps:**
1. Refactor `src/components/keynote/AskAskSlide.tsx`:
   - Replace `<input id="askPromptInput" ...>` and `<textarea id="askExpectedInput" ...>` with accessible `role="button"` click-to-type containers (`tabIndex={0}`, `aria-labelledby`, `aria-disabled`) styled cleanly like `WorkbenchSlide` and `ComputerUseSlide`:
     - Show placeholder muted text when empty (`Click here to enter tester question...` / `Click here to add expected criteria...`) and animated `.typing-caret` while typing.
   - Track `isTypingQuestion`, `questionReady`, `isTypingExpected` alongside `phase`:
     - Clicking Question (`phase === 0 && !isTypingQuestion && !questionReady`) triggers `useTypewriter(DEFAULT_QUESTION, ...)` -> sets `questionReady = true`. Clicking label or box works identically.
     - Spotlight `isGuiding`: active during `(phase === 0 && !isTypingQuestion)` or `(phase === 1 && !isTypingExpected)` or `(phase === 2 && !isReviewing)` or `phase === 3` or `phase === 4` — pausing cleanly while typewriter text is mid-animation just like `WorkbenchSlide` & `ComputerUseSlide`.
     - Clicking Expected Rubric (`phase === 1 && !isTypingExpected`) triggers `useTypewriter(DEFAULT_EXPECTED, ...)` -> transitions `phase` from `1` to `2` on completion.
   - Update guide tips copy to reflect click-to-type consistently (`Click to auto-fill question` / `Click Send`, `Click to auto-fill rubric`).
2. Update `src/components/__tests__/EcosystemShowcase.test.tsx`:
   - Update the 2 `AskAskSlide` flow tests from `fireEvent.change(...)` to click-to-type (`fireEvent.click(...)` + `vi.advanceTimersByTime(...)`).
   - Assert explicitly that ALL 4 app frames (`[data-block-id="app-workbench"]`, `app-studio`, `app-askask`, `app-cua`) contain **0** native `<input>` or `<textarea>` elements (guaranteeing no virtual keyboard popup on mobile across the 4 app demos).
3. Run `npx tsc -b` & `NODE_ENV=test npx vitest run` and commit cleanly.

---

### Task 4: `WorkbenchSlide` Chronological Approval Gate & Streamed `antigravity-workbench` Markdown Response

**Files:**
- Modify: `src/index.css`
- Modify: `src/components/keynote/WorkbenchSlide.tsx`
- Modify: `src/components/__tests__/EcosystemShowcase.test.tsx`

**Steps:**
1. Extend `.ag-turn-card` / add `.prose-ag` styles in `src/index.css` mirroring `antigravity-workbench`'s `MarkdownContent.tsx` (`h3` bold section header, compact paragraphs, `ul`/`list-disc`, crisp inline `code` tokens, clean verification callout without heavy full-card alert styling).
2. Refactor `src/components/keynote/WorkbenchSlide.tsx`:
   - Update `Phase`: `'idle' | 'running_pre' | 'awaiting_approval' | 'running_post' | 'streaming_response' | 'done'`.
   - Split steps state into `preSteps` (the 10 opening + exploration steps) and `postSteps` (the 4 edit/create/pytest/complete steps), plus `preTimelineOpen` / `postTimelineOpen` and `responseText`.
   - Add assistant turn header row at top of `.ag-turn-card` (matching `MessageList.tsx`: `Cpu` `gemini-2.5-pro` · `ShieldAlert` `Ask First` · `Clock` duration · `Coins` `14.2k tokens`).
   - Chronological render order inside `.ag-turn-card`:
     1. `ThinkingDrawerView` (auto-collapses once approval or response starts).
     2. `ToolTimelineView` for `preSteps` (title `Used 10 tools`; auto-collapses when `handleApprove` runs so the user sees the approved gate & new tools clearly, while remaining expandable via `<button>` toggle!).
     3. `ApprovalCardView` (styled closely after `ApprovalCard.tsx`: `Approval Required: edit_file` · `PENDING` / `APPROVED`, `Target: src/api/claims.py`; unified diff table open while `PENDING`, collapsed into clean `<details>` preview once `APPROVED` so it no longer dominates the bottom).
     4. `ToolTimelineView` for `postSteps` (rendered **BELOW** `ApprovalCardView` once `phase` reaches `'running_post'`, `'streaming_response'`, or `'done'`).
     5. Final assistant Markdown response (rendered when `phase === 'streaming_response' || phase === 'done'` directly in `.prose-ag` styling — NOT a green alert box — streamed via `useTypewriter` with `.typing-caret` and `"Streaming response..."` footer while streaming, transitioning cleanly to `'done'` when typing completes!).
   - Ensure `streamRef` auto-scrolls smoothly as `preSteps`, `ApprovalCardView`, `postSteps`, and `responseText` stream, and `handleReplay` cancels any active typewriter/timers cleanly.
3. Update `src/components/__tests__/EcosystemShowcase.test.tsx`:
   - Verify chronological DOM order (`preSteps` timeline precedes `ApprovalCard`, `postSteps` timeline follows `ApprovalCard`), pre-approval timeline auto-collapses after `Approve`, `"Streaming response..."` + typewriter caret appear while streaming, structured Markdown summary (`Rate Limiting Implemented` & `18 passed in 0.74s`) completes into `phase === 'done'` with `ReplayIconButton`, and `Replay` resets cleanly mid-stream.
4. Run full verification (`tsc -b`, `api/*.ts`, `NODE_ENV=test npx vitest run`) and commit cleanly.
