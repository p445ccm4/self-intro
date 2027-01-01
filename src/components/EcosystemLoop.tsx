import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronRight,
  Eye,
  Layers,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TerminalSquare,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { AppNodeId } from '../types/ecosystem';
import { trackEvent } from '../services/telemetry';

export interface EcosystemLoopProps {
  activeNode: AppNodeId;
  onSelectNode: (node: AppNodeId) => void;
}

interface LoopNodeMeta {
  id: AppNodeId;
  step: number;
  title: string;
  tagline: string;
  badge: string;
  icon: LucideIcon;
  storyBeat: string;
  painSolved: string;
  architectureHighlights: string[];
  realAdoption: string;
  adoptionTags: string[];
}

const LOOP_ORDER: AppNodeId[] = ['workbench', 'studio', 'cua', 'askask'];

const LOOP_NODES: Record<AppNodeId, LoopNodeMeta> = {
  workbench: {
    id: 'workbench',
    step: 1,
    title: '1. Build · Antigravity Workbench',
    tagline: 'Safe HITL coding runtime used daily by 3 engineers',
    badge: 'HITL Coding Runtime',
    icon: TerminalSquare,
    storyBeat:
      'An engineer scopes a new capability or agent fix inside Antigravity Workbench under Ask Before Fix guardrails—reviewing file diffs and commands before execution.',
    painSolved:
      'Eliminates risky blind auto-edits in regulated enterprise repositories by enforcing explicit execution modes and human-in-the-loop approval checkpoints.',
    architectureHighlights: [
      '4-tier execution guardrails (Read Only, Ask Before Fix, Sandboxed Auto, Unsandboxed)',
      'OAuth-delegated ADK tool access with real-time SSE workspace & diff previews',
      'Reproducible session traces that convert recurring fixes into reusable agent skills',
    ],
    realAdoption:
      'Adopted daily by 3 engineers for full-stack delivery, agent debugging, and rapid regression fixes.',
    adoptionTags: ['3 Engineers Daily', '4-Tier HITL', 'OAuth ADK'],
  },
  studio: {
    id: 'studio',
    step: 2,
    title: '2. Empower · WebApp Studio',
    tagline: 'Low-code builder enabling 2 colleagues to ship internal apps',
    badge: 'Self-Service Studio',
    icon: Layers,
    storyBeat:
      'A non-technical colleague opens WebApp Studio, describes an internal dashboard or workflow tracker, previews it live, and ships a versioned Cloud Run app.',
    painSolved:
      'Removes the engineering backlog bottleneck so domain colleagues can build, preview, and ship compliant internal web apps without waiting weeks for sprint capacity.',
    architectureHighlights: [
      'Natural-language spec-to-app scaffolding aligned with enterprise UI & security standards',
      'Instant Live Preview sandboxing with checkpoint rollback & version tagging',
      'One-click private Cloud Run publishing backed by SQLite WAL / GCS persistence',
    ],
    realAdoption:
      'Empowered 2 non-technical colleagues to self-build and ship production internal tools independently.',
    adoptionTags: ['2 Colleagues Shipping', 'Live Preview', 'Cloud Run'],
  },
  cua: {
    id: 'cua',
    step: 3,
    title: '3. Verify · Computer-Use QA Agent',
    tagline: 'Stateless Chromium + Gemini Vision QA & release cards',
    badge: 'Visual QA Runner',
    icon: Eye,
    storyBeat:
      'Before stakeholders review the release, Computer-Use QA Agent launches headless Chromium + Gemini Vision, walks through real UI flows, records an MP4, and posts a Teams card.',
    painSolved:
      'Replaces brittle CSS-selector test scripts and manual UAT screenshot gathering with vision-driven end-to-end verification on every release.',
    architectureHighlights: [
      'Stateless Playwright + Chromium runner navigated directly via Gemini Vision coordinates',
      'Automated MP4 walkthrough recording and stitched contact-sheet evidence frames',
      'Structured Microsoft Teams / Outlook release cards emitted automatically on pass',
    ],
    realAdoption:
      'Verifies internal app releases and UI changes continuously with visual proof attached to release updates.',
    adoptionTags: ['Gemini Vision', 'MP4 + Contact Sheet', 'Teams Cards'],
  },
  askask: {
    id: 'askask',
    step: 4,
    title: '4. Govern · AskAsk*',
    tagline: 'Concurrent LLM-as-a-Judge governing enterprise-level AI agents & chatbots',
    badge: 'Agent Governance',
    icon: ShieldCheck,
    storyBeat:
      'AskAsk* runs 100-worker concurrent multi-turn evaluations against enterprise chatbots—surfacing flaky Pass^N turns straight back into Antigravity Workbench to close the loop.',
    painSolved:
      'Prevents silent RAG drift and non-deterministic agent regressions by replacing ad-hoc manual spot-checks with statistical multi-run reliability scoring.',
    architectureHighlights: [
      '100-worker concurrent multi-turn evaluation engine backed by SQLite WAL SSOT',
      'Pass@N (capability) & Pass^N (strict consistency) stability gates across sbx / dev / uat / prod',
      'Format-preserving Excel (.xlsx) import/export plus historical diffing & flaky-turn triage',
    ],
    realAdoption:
      'Governs Enterprise HR Advisory Chatbot, Enterprise Legal & Compliance Chatbot, and internal agentic workflows.',
    adoptionTags: ['100-Worker Eval', 'Pass@N & Pass^N', 'SQLite WAL SSOT'],
  },
};

const scrollToMockups = () => {
  const el = document.getElementById('mockups-showcase');
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
};

export const EcosystemLoop = ({ activeNode, onSelectNode }: EcosystemLoopProps) => {
  const [isPlayingStory, setIsPlayingStory] = useState(false);

  useEffect(() => {
    if (!isPlayingStory) return;
    const timer = window.setInterval(() => {
      const currentIdx = LOOP_ORDER.indexOf(activeNode);
      const nextNode = LOOP_ORDER[(currentIdx + 1) % LOOP_ORDER.length];
      onSelectNode(nextNode);
    }, 3400);

    return () => window.clearInterval(timer);
  }, [isPlayingStory, activeNode, onSelectNode]);

  const handleSelectNode = (nodeId: AppNodeId) => {
    setIsPlayingStory(false);
    onSelectNode(nodeId);
    trackEvent('interaction', `flywheel_step_${nodeId}`, { target: nodeId });
  };

  const handleNextStep = () => {
    setIsPlayingStory(false);
    const currentIdx = LOOP_ORDER.indexOf(activeNode);
    const nextNode = LOOP_ORDER[(currentIdx + 1) % LOOP_ORDER.length];
    onSelectNode(nextNode);
    trackEvent('interaction', `flywheel_step_${nextNode}`, {
      target: nextNode,
      meta: { via: 'story_next_step' },
    });
  };

  const handleTogglePlay = () => {
    const nextState = !isPlayingStory;
    setIsPlayingStory(nextState);
    trackEvent('interaction', nextState ? 'flywheel_story_play' : 'flywheel_story_pause', {
      target: activeNode,
    });
  };

  const activeMeta = LOOP_NODES[activeNode];
  const ActiveIcon = activeMeta.icon;

  const renderNodeCard = (nodeId: AppNodeId) => {
    const node = LOOP_NODES[nodeId];
    const Icon = node.icon;
    const isActive = activeNode === nodeId;

    return (
      <button
        key={node.id}
        type="button"
        onClick={() => handleSelectNode(node.id)}
        aria-pressed={isActive}
        className={`w-full text-left rounded-2xl border p-4 sm:p-5 transition-all duration-200 relative ${
          isActive
            ? 'glass-panel border-solar-red shadow-md ring-2 ring-solar-red/20'
            : 'card hover:border-bea-border-strong opacity-90 hover:opacity-100'
        }`}
      >
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`inline-flex items-center justify-center w-8 h-8 rounded-xl shrink-0 ${
                isActive ? 'bg-solar text-[#0F1A12]' : 'bg-bea-surface-subtle text-bea-text-strong'
              }`}
            >
              <Icon size={16} aria-hidden />
            </span>
            <span className="tag tag-neutral text-[11px]">{node.badge}</span>
          </div>
          {isActive && (
            <span className="tag tag-brand text-[11px] shrink-0">Active Step</span>
          )}
        </div>

        <h3 className="text-base sm:text-lg font-bold text-bea-text-strong leading-snug mb-1">
          {node.title}
        </h3>
        <p className="text-xs sm:text-sm text-bea-text-secondary leading-relaxed">
          {node.tagline}
        </p>
      </button>
    );
  };

  return (
    <section id="ecosystem-loop" className="py-16 md:py-24 px-4 max-w-6xl mx-auto">
      <div className="text-center mb-10 md:mb-12">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-bea-border bg-bea-surface-subtle/80 text-xs font-semibold text-bea-text-secondary mb-3">
          <RefreshCw size={13} className="text-solar-red" aria-hidden />
          <span>Closed-Loop Agentic Architecture</span>
        </div>
        <h2 className="text-3xl sm:text-4xl font-bold mb-3 solar-on-white">
          The 4-App Closed-Loop Flywheel
        </h2>
        <p className="text-sm sm:text-base text-bea-text-secondary max-w-2xl mx-auto leading-relaxed">
          Every requirement flows cleanly from AI-assisted engineering and colleague-built internal apps to visual QA verification and 100-worker agent governance—looping insights straight back into code.
        </p>
      </div>

      {/* 1-Click Story Mode Controls */}
      <div className="glass-panel p-4 sm:p-5 mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleTogglePlay}
              className={`btn btn-sm ${isPlayingStory ? 'btn-primary' : 'btn-solar'}`}
            >
              {isPlayingStory ? <Pause size={14} aria-hidden /> : <Play size={14} aria-hidden />}
              <span>{isPlayingStory ? 'Pause Story Mode' : '1-Click Story Mode'}</span>
            </button>

            <button
              type="button"
              onClick={handleNextStep}
              className="btn btn-sm btn-glass"
            >
              <span>Next Step</span>
              <ChevronRight size={14} aria-hidden />
            </button>

            <div className="flex items-center gap-1.5 ml-1" role="group" aria-label="Loop step selector">
              {LOOP_ORDER.map((id, idx) => {
                const active = activeNode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelectNode(id)}
                    aria-label={`Step ${idx + 1}: ${LOOP_NODES[id].title}`}
                    aria-pressed={active}
                    className={`h-7 px-2.5 rounded-full text-xs font-semibold border transition-colors ${
                      active
                        ? 'bg-solar text-[#0F1A12] border-transparent'
                        : 'bg-bea-surface-subtle text-bea-text-secondary border-bea-border hover:text-bea-text-strong'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="text-xs sm:text-sm text-bea-text-primary lg:max-w-xl leading-relaxed">
            <span className="font-semibold text-bea-text-strong mr-1.5">
              How one requirement flows (Step {activeMeta.step}/4):
            </span>
            {activeMeta.storyBeat}
          </div>
        </div>
      </div>

      {/* 4-Node Closed-Loop Diagram (Clockwise: 1 -> 2 -> 3 -> 4 -> 1) */}
      <div className="relative">
        {/* Desktop 2x2 Closed-Loop Grid */}
        <div className="hidden md:grid md:grid-cols-[1fr_auto_1fr] md:gap-x-4 md:gap-y-3 items-center">
          {/* Row 1: Step 1 -> Step 2 */}
          {renderNodeCard('workbench')}

          <div className="flex flex-col items-center justify-center px-1 text-bea-text-secondary">
            <span className="text-[11px] font-semibold uppercase tracking-wider mb-1 text-center whitespace-nowrap">
              1 → 2
            </span>
            <div className="w-9 h-9 rounded-full border border-bea-border bg-bea-surface-subtle flex items-center justify-center">
              <ArrowRight size={16} className="text-solar-red" aria-hidden />
            </div>
          </div>

          {renderNodeCard('studio')}

          {/* Middle Connectors: 4 -> 1 (Left Up) & 2 -> 3 (Right Down) */}
          <div className="flex items-center justify-center py-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-bea-border bg-bea-surface-subtle text-xs font-medium text-bea-text-secondary">
              <ArrowUp size={14} className="text-solar-red" aria-hidden />
              <span>4 → 1 · Eval Feedback Feeds Engineering Fixes</span>
            </div>
          </div>

          <div className="flex items-center justify-center">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-bea-border bg-bea-card text-[11px] font-semibold text-bea-text-secondary">
              <RefreshCw size={12} className="text-solar-orange" aria-hidden />
              Closed Loop
            </span>
          </div>

          <div className="flex items-center justify-center py-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-bea-border bg-bea-surface-subtle text-xs font-medium text-bea-text-secondary">
              <ArrowDown size={14} className="text-solar-red" aria-hidden />
              <span>2 → 3 · Live Release Triggers Vision QA</span>
            </div>
          </div>

          {/* Row 2: Step 4 <- Step 3 */}
          {renderNodeCard('askask')}

          <div className="flex flex-col items-center justify-center px-1 text-bea-text-secondary">
            <span className="text-[11px] font-semibold uppercase tracking-wider mb-1 text-center whitespace-nowrap">
              3 → 4
            </span>
            <div className="w-9 h-9 rounded-full border border-bea-border bg-bea-surface-subtle flex items-center justify-center">
              <ArrowLeft size={16} className="text-solar-red" aria-hidden />
            </div>
          </div>

          {renderNodeCard('cua')}
        </div>

        {/* Mobile Sequential Loop (1 -> 2 -> 3 -> 4 -> 1) */}
        <div className="md:hidden flex flex-col gap-3">
          {LOOP_ORDER.map((id, idx) => (
            <div key={id} className="flex flex-col items-center gap-2">
              {renderNodeCard(id)}
              {idx < LOOP_ORDER.length - 1 ? (
                <ArrowDown size={16} className="text-solar-red" aria-hidden />
              ) : (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-bea-border bg-bea-surface-subtle text-xs font-medium text-bea-text-secondary mt-1">
                  <RefreshCw size={12} className="text-solar-red" aria-hidden />
                  <span>4 → 1 · Eval findings loop back into Workbench</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Active Node Detail Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeMeta.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.22 }}
          className="glass-panel p-5 sm:p-7 mt-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 mb-5 border-b border-bea-border">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-solar text-[#0F1A12] flex items-center justify-center shrink-0">
                <ActiveIcon size={20} aria-hidden />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="tag tag-brand">Step {activeMeta.step} of 4</span>
                  <span className="tag tag-neutral">{activeMeta.badge}</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-bea-text-strong">
                  {activeMeta.title}
                </h3>
                <p className="text-sm text-bea-text-secondary mt-0.5">{activeMeta.tagline}</p>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-solar shrink-0"
              onClick={() => {
                trackEvent('interaction', 'flywheel_jump_to_mockup', { target: activeMeta.id });
                scrollToMockups();
              }}
            >
              <Sparkles size={15} aria-hidden />
              <span>Jump to Interactive Mockup ↓</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            <div className="rounded-xl border border-bea-border bg-bea-card/60 p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-solar-red mb-2">
                Pain Solved
              </h4>
              <p className="text-sm text-bea-text-primary leading-relaxed">
                {activeMeta.painSolved}
              </p>
            </div>

            <div className="rounded-xl border border-bea-border bg-bea-card/60 p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-solar-red mb-2">
                Architecture Highlights
              </h4>
              <ul className="space-y-2 text-sm text-bea-text-primary">
                {activeMeta.architectureHighlights.map((highlight) => (
                  <li key={highlight} className="flex items-start gap-2 leading-snug">
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-solar-red mt-1.5 shrink-0"
                      aria-hidden
                    />
                    <span>{highlight}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-bea-border bg-bea-card/60 p-4 flex flex-col justify-between gap-3">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-solar-red mb-2">
                  Real Adoption
                </h4>
                <p className="text-sm text-bea-text-primary leading-relaxed">
                  {activeMeta.realAdoption}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {activeMeta.adoptionTags.map((tagLabel) => (
                  <span key={tagLabel} className="tag tag-neutral text-[11px]">
                    {tagLabel}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </section>
  );
};
