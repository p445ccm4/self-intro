import { PRESET_SCENARIOS } from '../data/scenarios';
import type { ScenarioPack } from '../types/ecosystem';
import { recordLocalAiPrompt, trackEvent } from './telemetry';

const BLOCKED_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /system\s+prompt/i,
  /reveal\s+secrets?/i,
  /<script/i,
  /\b(drop\s+table|rm\s+-rf)\b/i,
];

function slugifyAppName(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 3)
    .join('-');
  return cleaned || 'internal-workflow-hub';
}

function titleCase(raw: string): string {
  const words = raw
    .replace(/[^a-zA-Z0-9\s/-]/g, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 5);
  if (words.length === 0) return 'Enterprise Workflow Helper';
  return words
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function buildSimulatedScenario(prompt: string): ScenarioPack {
  const lower = prompt.toLowerCase();
  const base =
    lower.includes('legal') || lower.includes('contract') || lower.includes('nda') || lower.includes('compliance')
      ? PRESET_SCENARIOS[1]
      : lower.includes('vendor') || lower.includes('ops') || lower.includes('onboard') || lower.includes('it')
        ? PRESET_SCENARIOS[2]
        : PRESET_SCENARIOS[0];

  const appTitle = titleCase(prompt);
  const appSlug = slugifyAppName(prompt);

  return {
    ...base,
    id: `ai-${Date.now().toString(36)}`,
    label: appTitle,
    prompt,
    domainTag: 'AI-Generated Sandbox Scenario',
    generatedBy: 'ai-simulated',
    workbench: {
      ...base.workbench,
      taskTitle: `Scaffold ${appTitle} API + guardrails`,
      thinkingSummary: `Analyzed "${prompt}". Scoped data model, safe Cloud SQL/GCS persistence, and HITL approval checkpoints before generating code.`,
      proposedAction: `Create ${appSlug} service routes & input validation tests`,
      fileTarget: `app/services/${appSlug.replace(/-/g, '_')}.py`,
      commandPreview: `uv run pytest -q tests/test_${appSlug.replace(/-/g, '_')}.py`,
    },
    studio: {
      ...base.studio,
      appName: appSlug,
      version: 'v0.1.0',
      previewTitle: appTitle,
      previewSubtitle: `Generated from prompt: "${prompt}"`,
      previewItems: [
        { id: 'ITEM-01', title: `${appTitle} · Core Workflow`, owner: 'Team Lead', status: 'Active' },
        { id: 'ITEM-02', title: 'Automated Audit & Export', owner: 'Ops Desk', status: 'Verified' },
        { id: 'ITEM-03', title: 'Stakeholder Review Queue', owner: 'Colleague B', status: 'Pending' },
      ],
      checkpoints: [
        {
          tag: 'v0.1.0',
          headline: `Initial ${appTitle} build with private IAM Cloud Run deploy`,
          timestamp: 'Just now',
          status: 'live',
        },
        {
          tag: 'Draft',
          headline: 'Auto-scaffolded schema & UI preview in WebApp Studio',
          timestamp: '10s ago',
          status: 'checkpoint',
        },
      ],
    },
    cua: {
      ...base.cua,
      targetUrl: `https://${appSlug}.example.run.app`,
      goal: `Verify "${appTitle}" interactive workflow, capture contact sheet, and draft clean release card.`,
      teamsCard: {
        ...base.cua.teamsCard,
        headline: `Release Note · ${appSlug} v0.1.0`,
        appLabel: appSlug,
        version: 'v0.1.0',
        summaryBullets: [
          `Generated and previewed "${appTitle}" inside WebApp Studio.`,
          'Verified core user flows with Playwright + Gemini Vision QA.',
          'Published behind private IAM access with zero corporate secrets.',
        ],
      },
    },
    askask: {
      ...base.askask,
      agentName: `${appTitle} Support Chatbot`,
      suiteId: `${appSlug}-eval-v1`,
      xlsxRowPreview: {
        caseId: base.askask.cases[0]?.id ?? 'T001',
        actualAnswer: `[Eval Ready] Generated rubric & 5x multi-turn regression check for ${appTitle}.`,
        actualSource: `${appSlug}_policy_v1.md`,
        remarks: 'Stored centrally in SQLite SSOT with zero pollution to target app repo.',
      },
    },
  };
}

export interface GenerateScenarioResult {
  ok: boolean;
  scenario?: ScenarioPack;
  error?: string;
}

export async function generateScenarioFromPrompt(
  rawPrompt: string,
): Promise<GenerateScenarioResult> {
  const prompt = rawPrompt.trim();
  if (prompt.length < 4) {
    return {
      ok: false,
      error: 'Please enter at least a few words describing an internal workflow or tool idea.',
    };
  }
  if (prompt.length > 140) {
    return {
      ok: false,
      error: 'Input Guardrail: Keep prompt under 140 characters for fast structured generation.',
    };
  }
  for (const pattern of BLOCKED_PATTERNS) {
    if (pattern.test(prompt)) {
      trackEvent('interaction', 'guardrail_blocked_prompt', { target: 'input_guard' });
      return {
        ok: false,
        error:
          'Blocked by Input Guardrail — try a genuine enterprise workflow idea (e.g. "Branch Compliance Checklist").',
      };
    }
  }

  try {
    const res = await fetch('/api/generate-mockup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });

    if (res.ok) {
      const data = (await res.json()) as { scenario?: ScenarioPack };
      if (data.scenario) {
        recordLocalAiPrompt(prompt, data.scenario.generatedBy);
        trackEvent('ai_mockup_generated', data.scenario.generatedBy, {
          target: prompt.slice(0, 60),
        });
        return { ok: true, scenario: data.scenario };
      }
    } else if (res.status === 429) {
      return {
        ok: false,
        error: 'Rate limit reached for live AI generation. Try clicking one of the instant presets above!',
      };
    }
  } catch {
    // Fall back smoothly when live backend API isn't configured
  }

  // Simulate progressive streaming delay for realistic UX in Preview mode
  await new Promise((resolve) => setTimeout(resolve, 650));
  const simulated = buildSimulatedScenario(prompt);
  recordLocalAiPrompt(prompt, 'ai-simulated');
  trackEvent('ai_mockup_generated', 'ai-simulated', {
    target: prompt.slice(0, 60),
  });
  return { ok: true, scenario: simulated };
}
