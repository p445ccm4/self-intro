# Mobile Transition Polish, Click-Only Simulators, Spotlight & Workbench Fidelity Spec

**Goal**: Fix 5 real-device mobile UX & fidelity defects reported on PR #10 while keeping Desktop (`>= 768px`) showcase aesthetics crisp and adhering to `company-web-ui-standard`.

## Global Constraints

1. **Zoom Lock App-Wide**: Prevent two-finger pinch zoom and double-tap zoom across the entire app via viewport meta + CSS `touch-action` + multi-touch/iOS gesture guards.
2. **Simultaneous Cross-Fade & Non-Snapping Horizontal Swipe**:
   - Remove the `0.08s` transition delay on `.keynote-slide.is-active` so outgoing and incoming slides cross-fade simultaneously.
   - Ensure swipe exit offset on mobile (`< 768px`) is `-85%` / `+85%` (not `-32px`), track both the active slide and the peeking adjacent slide (`.is-peeking`) across the viewport without `140px` cap, and preserve transition continuity (`transition: opacity 40ms linear, transform 40ms linear` on `.is-dragging`) so releasing past threshold smoothly continues to completion without snapping backward or flashing.
3. **Zero Spotlight Dimming on Any Instruction or Active CTA**:
   - `.guide-pointer-tip` defaults to `position: relative; z-index: 20` in CSS so no guide tip can fall behind `.guide-spotlight-backdrop` (`z-index: 15`).
   - Mobile `Apply Edit` bar in `StudioSlide.tsx` (`step === 2`) carries `relative guide-focus` so neither the bar nor `Click Apply` / `Apply Edit` is dimmed on `< 768px`.
4. **Unified Click-Only Interactive Simulators (No Virtual Keyboard in Slides 1–4)**:
   - Convert `AskAskSlide.tsx` Question and Expected Rubric inputs from `<input>` / `<textarea>` to click-to-type `role="button"` surfaces using `useTypewriter` + `.typing-caret` matching `WorkbenchSlide` and `ComputerUseSlide`.
5. **Authentic `antigravity-workbench` Chronological Flow & Markdown Response (`WorkbenchSlide.tsx`)**:
   - Order blocks chronologically inside `.ag-turn-card`: turn metadata header (`gemini-2.5-pro`, `Ask First`, duration/tokens) -> `ThinkingDrawerView` -> pre-approval `ToolTimelineView` (10 tools, auto-collapses when approval starts/resolves) -> `ApprovalCardView` (matches `ApprovalCard.tsx`, collapses diff table after approval) -> post-approval `ToolTimelineView` (4 tools rendered **below** the approval card) -> final `.prose-ag` Markdown response streamed character-by-character via `useTypewriter` with `"Streaming response..."` indicator.
6. **Code Standards & Hygiene**: `lucide-react` icons only, zero emojis, `rounded-full` strictly for dots/switches/skeleton-circle/cursor-halo/ripple, Git author `Michael Chan <p445ccm4@yahoo.com.hk>`, clean up `node_modules` after verification.
