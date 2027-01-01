export type AppNodeId = 'workbench' | 'studio' | 'cua' | 'askask';

export type ExecutionMode =
  | 'read_only'
  | 'ask_before_fix'
  | 'sandboxed_auto'
  | 'unsandboxed_auto';

export interface WorkbenchScenario {
  taskTitle: string;
  defaultMode: ExecutionMode;
  thinkingSummary: string;
  proposedAction: string;
  fileTarget: string;
  commandPreview: string;
  guardNote: string;
}

export interface StudioScenario {
  appName: string;
  version: string;
  persistence: string;
  accessMode: string;
  previewTitle: string;
  previewSubtitle: string;
  previewMetrics: { label: string; value: string }[];
  previewItems: { id: string; title: string; owner: string; status: string }[];
  checkpoints: {
    tag: string;
    headline: string;
    timestamp: string;
    status: 'live' | 'checkpoint';
  }[];
}

export interface CuaScenario {
  targetUrl: string;
  goal: string;
  steps: {
    step: number;
    action: string;
    target: string;
    status: 'passed' | 'captured';
  }[];
  contactSheetFrames: {
    id: string;
    label: string;
    caption: string;
  }[];
  teamsCard: {
    headline: string;
    appLabel: string;
    version: string;
    summaryBullets: string[];
    mp4Label: string;
  };
}

export interface AskAskEvalRun {
  runIndex: number;
  score: number;
  status: 'PASS' | 'PARTIAL' | 'FAIL';
  turns: {
    user: string;
    agent: string;
  }[];
  judgeReason: string;
}

export interface AskAskCase {
  id: string;
  question: string;
  expectedBehavior: string;
  runs: AskAskEvalRun[];
}

export interface AskAskScenario {
  agentName: string;
  suiteId: string;
  envFlow: string[];
  meanScore: string;
  stdDev: string;
  passAt5: string;
  passPow5: string;
  flakyCount: number;
  cases: AskAskCase[];
  xlsxRowPreview: {
    caseId: string;
    actualAnswer: string;
    actualSource: string;
    remarks: string;
  };
}

export interface ScenarioPack {
  id: string;
  label: string;
  prompt: string;
  domainTag: string;
  generatedBy: 'preset' | 'ai-live' | 'ai-simulated';
  colleaguePersona: string;
  workbench: WorkbenchScenario;
  studio: StudioScenario;
  cua: CuaScenario;
  askask: AskAskScenario;
}

export type AnalyticsEventType =
  | 'page_view'
  | 'section_view'
  | 'interaction'
  | 'ai_mockup_generated'
  | 'contact_submit';

export interface AnalyticsEvent {
  id: string;
  visitorId: string;
  sessionId: string;
  timestamp: string;
  type: AnalyticsEventType;
  name: string;
  target?: string;
  source?: string;
  meta?: Record<string, string | number | boolean>;
}

export type ContactIntent =
  | 'hiring'
  | 'architecture'
  | 'demo_access'
  | 'general';

export interface ContactSubmission {
  id: string;
  name: string;
  contact: string;
  company?: string;
  intent: ContactIntent;
  requestRepoAccess: boolean;
  message: string;
  source?: string;
  visitedSections: string[];
  createdAt: string;
  status: 'unread' | 'replied' | 'archived';
}

export interface AdminDailySeriesPoint {
  date: string;
  visitors: number;
  views: number;
  interactions: number;
}

export interface AdminVisitorJourney {
  visitorId: string;
  source: string;
  lastSeen: string;
  eventsCount: number;
  sections: string[];
  highlights: string[];
}

export interface AdminDashboardData {
  mode: 'cloud' | 'local-fallback';
  totalVisitors: number;
  totalPageViews: number;
  totalInteractions: number;
  aiGenerationsCount: number;
  resumeDownloads: number;
  dailySeries: AdminDailySeriesPoint[];
  sourceBreakdown: { source: string; count: number }[];
  sectionFunnel: {
    section: string;
    label: string;
    visitors: number;
    rate: number;
  }[];
  topInteractions: { name: string; count: number }[];
  recentJourneys: AdminVisitorJourney[];
  contacts: ContactSubmission[];
  recentAiPrompts: {
    prompt: string;
    mode: string;
    timestamp: string;
  }[];
}
