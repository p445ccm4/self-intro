import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  Bot,
  CheckCircle2,
  Cpu,
  Dices,
  Eye,
  LayoutGrid,
  Loader2,
  Layers,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { PRESET_SCENARIOS } from '../data/scenarios';
import { generateScenarioFromPrompt } from '../services/scenarioGenerator';
import { trackEvent } from '../services/telemetry';
import type { AppNodeId, ScenarioPack } from '../types/ecosystem';
import { WorkbenchMockup } from './mockups/WorkbenchMockup';
import { StudioMockup } from './mockups/StudioMockup';
import { CuaMockup } from './mockups/CuaMockup';
import { AskAskMockup } from './mockups/AskAskMockup';

interface MockupShowcaseProps {
  activeNode: AppNodeId;
  onSelectNode: (node: AppNodeId) => void;
}

const SURPRISE_PROMPTS: string[] = [
  'Client meeting prep tracker with automated compliance checklist',
  'Internal IT access request hub + self-service policy Q&A checks',
  'Expense receipt policy validator with multi-turn HR chatbot evals',
  'Vendor security questionnaire intake desk + compliance triage',
  'Branch audit evidence portal with one-click Excel summary export',
];

const STEP_TABS: {
  id: AppNodeId;
  stepNum: string;
  label: string;
  shortLabel: string;
  role: string;
  icon: typeof Terminal;
}[] = [
  {
    id: 'workbench',
    stepNum: '1',
    label: '1. Antigravity Workbench',
    shortLabel: '1. Workbench',
    role: 'Build & Guardrails',
    icon: Terminal,
  },
  {
    id: 'studio',
    stepNum: '2',
    label: '2. WebApp Studio',
    shortLabel: '2. Studio',
    role: 'Preview & Private IAM',
    icon: Layers,
  },
  {
    id: 'cua',
    stepNum: '3',
    label: '3. Computer-Use QA',
    shortLabel: '3. Visual QA',
    role: 'E2E & Teams Card',
    icon: Eye,
  },
  {
    id: 'askask',
    stepNum: '4',
    label: '4. AskAsk* Eval',
    shortLabel: '4. AskAsk* Eval',
    role: 'Pass@N & Regression',
    icon: Bot,
  },
];

const NEXT_NODE_MAP: Record<AppNodeId, AppNodeId> = {
  workbench: 'studio',
  studio: 'cua',
  cua: 'askask',
  askask: 'workbench',
};

export const MockupShowcase = ({ activeNode, onSelectNode }: MockupShowcaseProps) => {
  const [scenario, setScenario] = useState<ScenarioPack>(PRESET_SCENARIOS[0]);
  const [promptInput, setPromptInput] = useState<string>(PRESET_SCENARIOS[0].prompt);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [guardError, setGuardError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'step' | 'flow'>('step');
  const [surpriseIdx, setSurpriseIdx] = useState<number>(0);

  const handleSelectPreset = (preset: ScenarioPack) => {
    setScenario(preset);
    setPromptInput(preset.prompt);
    setGuardError(null);
    trackEvent('interaction', 'select_preset_scenario', { target: preset.id });
  };

  const handleSurpriseMe = () => {
    const nextIdx = (surpriseIdx + 1) % SURPRISE_PROMPTS.length;
    setSurpriseIdx(nextIdx);
    const idea = SURPRISE_PROMPTS[nextIdx];
    setPromptInput(idea);
    setGuardError(null);
    trackEvent('interaction', 'scenario_surprise_prompt', { target: idea.slice(0, 40) });
  };

  const handleGenerate = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isGenerating) return;
    setGuardError(null);
    setIsGenerating(true);

    const result = await generateScenarioFromPrompt(promptInput);
    setIsGenerating(false);

    if (!result.ok || !result.scenario) {
      setGuardError(
        result.error ?? 'Unable to generate scenario. Please refine your prompt.',
      );
      return;
    }

    setScenario(result.scenario);
  };

  const handleStepSelect = (node: AppNodeId) => {
    onSelectNode(node);
    trackEvent('interaction', 'mockup_select_step', { target: node });
  };

  const renderSourceBadge = () => {
    if (scenario.generatedBy === 'ai-live') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 border border-emerald-500/35 text-bea-text-strong">
          <Sparkles className="w-3.5 h-3.5 text-bea-emerald" />
          Mode: ai-live
        </span>
      );
    }
    if (scenario.generatedBy === 'ai-simulated') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 border border-amber-500/35 text-bea-text-strong">
          <Cpu className="w-3.5 h-3.5 text-solar-orange" />
          Mode: ai-simulated
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-bea-surface-subtle border border-bea-border text-bea-text-strong">
        <CheckCircle2 className="w-3.5 h-3.5 text-bea-emerald" />
        Mode: preset
      </span>
    );
  };

  return (
    <section
      id="mockups-showcase"
      className="py-12 sm:py-16 px-4 max-w-7xl mx-auto space-y-6"
      aria-labelledby="mockups-showcase-heading"
    >
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-3xl">
          <span className="tag tag-brand">Interactive Sanitized Mockups</span>
          <h2
            id="mockups-showcase-heading"
            className="text-2xl sm:text-3xl font-bold text-bea-text-strong tracking-tight"
          >
            Experience All 4 Apps Connected by One Scenario
          </h2>
          <p className="text-sm sm:text-base text-bea-text-secondary">
            Pick an enterprise preset or describe any internal workflow below. Watch how{' '}
            <strong className="text-bea-text-strong">Antigravity Workbench</strong>,{' '}
            <strong className="text-bea-text-strong">WebApp Studio</strong>,{' '}
            <strong className="text-bea-text-strong">Computer-Use QA</strong>, and{' '}
            <strong className="text-bea-text-strong">AskAsk* Eval</strong> synchronize around it.
          </p>
        </div>

        {/* Step-by-Step vs All-in-One Flow View Toggle */}
        <div
          className="inline-flex p-1 rounded-xl bg-bea-surface-subtle border border-bea-border self-start md:self-auto shrink-0"
          role="group"
          aria-label="Mockup layout mode"
        >
          <button
            type="button"
            onClick={() => setViewMode('step')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
              viewMode === 'step'
                ? 'bg-bea-card text-bea-text-strong border border-bea-border-strong shadow-xs'
                : 'text-bea-text-secondary hover:text-bea-text-strong border border-transparent'
            }`}
            aria-pressed={viewMode === 'step'}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Step-by-Step View</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setViewMode('flow');
              trackEvent('interaction', 'mockup_toggle_all_flow_view');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
              viewMode === 'flow'
                ? 'bg-bea-card text-bea-text-strong border border-bea-border-strong shadow-xs'
                : 'text-bea-text-secondary hover:text-bea-text-strong border border-transparent'
            }`}
            aria-pressed={viewMode === 'flow'}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Show All 4 Connected Steps</span>
          </button>
        </div>
      </div>

      {/* Live AI Scenario Generator Bar */}
      <div className="glass-panel p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-solar-orange shrink-0" />
            <h3 className="text-sm sm:text-base font-bold text-bea-text-strong">
              ✨ Live AI Scenario Generator
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-bea-surface-subtle border border-bea-border text-bea-text-secondary">
              <ShieldCheck className="w-3.5 h-3.5 text-bea-emerald shrink-0" />
              Isolated Sandbox · Structured JSON Schema · Zero Corporate Data
            </span>
            {renderSourceBadge()}
          </div>
        </div>

        {/* Preset Quick-Select Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-bea-text-secondary mr-1">
            Presets:
          </span>
          {PRESET_SCENARIOS.map((preset) => {
            const active = scenario.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                  active
                    ? 'btn-solar shadow-xs'
                    : 'bg-bea-surface-subtle border-bea-border text-bea-text-primary hover:border-bea-border-strong'
                }`}
                aria-pressed={active}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Custom Prompt Form */}
        <form onSubmit={handleGenerate} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <input
              type="text"
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              maxLength={140}
              placeholder='Describe an internal workflow (e.g. "Vendor NDA checker + compliance evals")'
              aria-label="Custom enterprise workflow scenario prompt"
              className="input pr-14"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[11px] text-bea-text-secondary pointer-events-none">
              {promptInput.length}/140
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSurpriseMe}
              className="btn btn-glass"
              title="Fill a random sanitized workflow idea"
            >
              <Dices className="w-4 h-4" />
              <span>Surprise Me</span>
            </button>

            <button
              type="submit"
              disabled={isGenerating}
              className="btn btn-solar"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generate with AI</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Guardrail Error Feedback */}
        {guardError && (
          <div
            role="alert"
            className="rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-bea-text-strong animate-pill-fade"
          >
            <AlertCircle className="w-4 h-4 text-solar-red shrink-0 mt-0.5" />
            <span>{guardError}</span>
          </div>
        )}

        {/* Active Scenario Summary Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-bea-border text-xs text-bea-text-secondary">
          <div>
            Active Scenario:{' '}
            <strong className="text-bea-text-strong">{scenario.label}</strong> ·{' '}
            <span>{scenario.domainTag}</span>
          </div>
          <span className="font-mono text-[11px]">
            Synced across Workbench &rarr; Studio &rarr; Visual QA &rarr; AskAsk* Eval
          </span>
        </div>
      </div>

      {/* Step-by-Step View OR All-in-One Flow View */}
      {viewMode === 'step' ? (
        <div className="space-y-4">
          {/* Step Navigation Tabs */}
          <div
            className="grid grid-cols-2 lg:grid-cols-4 gap-2.5"
            role="tablist"
            aria-label="4-App Ecosystem Steps"
          >
            {STEP_TABS.map((tab, idx) => {
              const Icon = tab.icon;
              const isActive = activeNode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleStepSelect(tab.id)}
                  className={`glass-panel p-3 text-left transition-all flex items-center justify-between gap-2 ${
                    isActive
                      ? 'ring-2 ring-amber-400/70 border-bea-border-strong bg-bea-card'
                      : 'opacity-80 hover:opacity-100 hover:border-bea-border-strong'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                        isActive
                          ? 'btn-solar'
                          : 'bg-bea-surface-subtle border-bea-border text-bea-text-strong'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-bea-text-strong truncate">
                        <span className="hidden sm:inline">{tab.label}</span>
                        <span className="sm:hidden">{tab.shortLabel}</span>
                      </div>
                      <div className="text-[11px] text-bea-text-secondary truncate">
                        {tab.role}
                      </div>
                    </div>
                  </div>
                  {idx < STEP_TABS.length - 1 && (
                    <ArrowRight className="w-3.5 h-3.5 text-bea-text-secondary hidden xl:block shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Active Step Mockup */}
          <div className="animate-view-fade-in">
            {activeNode === 'workbench' && (
              <WorkbenchMockup
                scenario={scenario}
                onNextStep={() => handleStepSelect(NEXT_NODE_MAP.workbench)}
              />
            )}
            {activeNode === 'studio' && (
              <StudioMockup
                scenario={scenario}
                onNextStep={() => handleStepSelect(NEXT_NODE_MAP.studio)}
              />
            )}
            {activeNode === 'cua' && (
              <CuaMockup
                scenario={scenario}
                onNextStep={() => handleStepSelect(NEXT_NODE_MAP.cua)}
              />
            )}
            {activeNode === 'askask' && (
              <AskAskMockup
                scenario={scenario}
                onNextStep={() => handleStepSelect(NEXT_NODE_MAP.askask)}
              />
            )}
          </div>
        </div>
      ) : (
        /* All-in-One Connected Flow View */
        <div className="space-y-4">
          <WorkbenchMockup scenario={scenario} />
          <div className="flex justify-center">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-bea-surface-subtle border border-bea-border text-bea-text-secondary">
              <ArrowDown className="w-3.5 h-3.5 text-solar-orange" />
              Approved code &amp; schema handoff to WebApp Studio
            </span>
          </div>

          <StudioMockup scenario={scenario} />
          <div className="flex justify-center">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-bea-surface-subtle border border-bea-border text-bea-text-secondary">
              <ArrowDown className="w-3.5 h-3.5 text-solar-orange" />
              Published private IAM Cloud Run revision verified by Computer-Use QA
            </span>
          </div>

          <CuaMockup scenario={scenario} />
          <div className="flex justify-center">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-bea-surface-subtle border border-bea-border text-bea-text-secondary">
              <ArrowDown className="w-3.5 h-3.5 text-solar-orange" />
              Continuous multi-turn chatbot regression &amp; Pass^5 gating via AskAsk* Eval
            </span>
          </div>

          <AskAskMockup scenario={scenario} />
        </div>
      )}
    </section>
  );
};
