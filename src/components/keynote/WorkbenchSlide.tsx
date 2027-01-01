import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Bot,
  Brain,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Coins,
  Cpu,
  ExternalLink,
  FileEdit,
  FilePenLine,
  FilePlus2,
  FileSearch,
  FileText,
  FolderOpen,
  Globe,
  ListChecks,
  ListTodo,
  Loader2,
  Search,
  Send,
  ShieldAlert,
  Terminal,
  Wrench,
} from 'lucide-react';
import { BrowserWindow } from './BrowserWindow';
import { ReplayIconButton } from './KeynotePrimitives';
import { useTypewriter } from './useTypewriter';
import { trackEvent } from '../../services/telemetry';

type Phase =
  | 'idle'
  | 'running_pre'
  | 'awaiting_approval'
  | 'running_post'
  | 'streaming_response'
  | 'done';
type StepAnim = 'enter' | 'done';
type StepStatus = 'running' | 'done';

interface DiffRow {
  kind: 'ctx' | 'del' | 'add';
  lineNumber: number;
  text: string;
}

interface CitationSnippet {
  title: string;
  url: string;
  snippet: string;
}

interface SubagentMiniStep {
  name: string;
  arg: string;
  statusText: string;
}

interface ToolSpec {
  id: string;
  name: string;
  arg: string;
  statusText: string;
  detail: string;
  citation?: CitationSnippet;
  subagentSteps?: SubagentMiniStep[];
  diffRows?: DiffRow[];
  isTestPass?: boolean;
  defaultOpen?: boolean;
}

interface ToolStepState extends ToolSpec {
  status: StepStatus;
  anim?: StepAnim;
}

const FLAGSHIP_PROMPT =
  'Add 30 req/min Redis rate limiting & pytest coverage to @src/api/claims.py';

const TARGET_FILE = 'src/api/claims.py';
const TEST_FILE = 'tests/test_claims_rate_limit.py';

const CLAIMS_DIFF_ROWS: DiffRow[] = [
  { kind: 'ctx', lineNumber: 24, text: '@router.post("/claims", response_model=ClaimOut)' },
  { kind: 'del', lineNumber: 25, text: 'async def submit_claim(payload: ClaimIn):' },
  { kind: 'del', lineNumber: 26, text: '    return await claims_service.create(payload)' },
  {
    kind: 'add',
    lineNumber: 25,
    text: '@rate_limit(max_requests=30, window="1m", key="user_id", backend="redis")',
  },
  {
    kind: 'add',
    lineNumber: 26,
    text: 'async def submit_claim(payload: ClaimIn, response: Response):',
  },
  {
    kind: 'add',
    lineNumber: 27,
    text: '    response.headers["X-RateLimit-Limit"] = "30"',
  },
  {
    kind: 'add',
    lineNumber: 28,
    text: '    return await claims_service.create(payload)',
  },
];

const OPENING_STEPS: ToolSpec[] = [
  {
    id: 'pre-checklist',
    name: 'manage_checklist',
    arg: 'create 4-step rate-limit plan',
    statusText: '4 tasks',
    detail:
      '1. Research RFC 6585 & Redis sliding-window headers\n2. Inspect @src/api/claims.py & middleware\n3. Run subagent audit on Redis key isolation\n4. Patch endpoint, add pytest suite & verify',
  },
  {
    id: 'pre-task-start',
    name: 'manage_task',
    arg: 'claim-rate-limit · in_progress',
    statusText: 'active',
    detail: 'Task tracked in Ask First mode · target: src/api/claims.py',
  },
];

const EXPLORATION_POOL: ToolSpec[] = [
  {
    id: 'exp-web',
    name: 'search_web',
    arg: 'FastAPI Redis sliding window rate limit RFC 6585',
    statusText: '3 sources',
    detail: 'Cross-checked IETF RFC 6585 HTTP 429 semantics & Retry-After headers.',
    citation: {
      title: 'MDN / RFC 6585 — 429 Too Many Requests & Retry-After',
      url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/429',
      snippet:
        'Return HTTP 429 with Retry-After and X-RateLimit-Limit headers when sliding-window quota exceeds 30 req/min per authenticated user.',
    },
  },
  {
    id: 'exp-list-dir',
    name: 'list_directory',
    arg: 'src/api/ & tests/',
    statusText: '14 files',
    detail: 'src/api/: claims.py, health.py, middleware/\ntests/: conftest.py, test_claims.py, test_auth.py',
  },
  {
    id: 'exp-find-file',
    name: 'find_file',
    arg: '**/*limiter*.py, **/claims*.py',
    statusText: '5 matches',
    detail: 'src/api/claims.py\nsrc/middleware/redis_limiter.py\ntests/test_claims.py',
  },
  {
    id: 'exp-grep',
    name: 'grep_search',
    arg: '@rate_limit|Retry-After|X-RateLimit',
    statusText: '6 hits',
    detail:
      'src/middleware/redis_limiter.py:14 · def rate_limit(max_requests, window, key, backend)\ntests/conftest.py:22 · async def client(redis_mock)',
  },
  {
    id: 'exp-view-claims',
    name: 'view_file',
    arg: 'src/api/claims.py (L1-L94)',
    statusText: '94 lines',
    detail:
      'L24-L27: submit_claim handler currently lacks @rate_limit decorator and X-RateLimit-Limit response header.',
  },
  {
    id: 'exp-view-limiter',
    name: 'view_file',
    arg: 'src/middleware/redis_limiter.py (L1-L68)',
    statusText: '68 lines',
    detail:
      'Atomic Lua sliding-window counter supports backend="redis", key="user_id", automatic 429 + Retry-After.',
  },
  {
    id: 'exp-view-conftest',
    name: 'view_file',
    arg: 'tests/conftest.py (L1-L48)',
    statusText: '48 lines',
    detail: 'AsyncClient + isolated fakeredis fixture ready for quota boundary assertions.',
  },
  {
    id: 'exp-subagent',
    name: 'invoke_subagent',
    arg: 'security-audit · Redis key isolation & fail-open policy',
    statusText: 'passed',
    detail:
      'Verified per-user key scoping (rl:claims:{user_id}) prevents cross-tenant quota collision and preserves Retry-After.',
    subagentSteps: [
      {
        name: 'grep_search',
        arg: 'rl:claims:|user_id key prefix',
        statusText: '3 hits',
      },
      {
        name: 'view_file',
        arg: 'src/middleware/redis_limiter.py (L41-L62)',
        statusText: '22 lines',
      },
    ],
  },
];

const POST_APPROVAL_STEPS: ToolSpec[] = [
  {
    id: 'post-edit',
    name: 'edit_file',
    arg: TARGET_FILE,
    statusText: '+14 / -2',
    detail: 'Applied Redis sliding-window @rate_limit(30/min) and X-RateLimit-Limit header.',
    diffRows: CLAIMS_DIFF_ROWS,
  },
  {
    id: 'post-write-test',
    name: 'write_to_file',
    arg: TEST_FILE,
    statusText: '+38 lines',
    detail:
      'Added 4 boundary tests: test_under_quota_200, test_exceed_30_rpm_429, test_retry_after_header, test_user_key_isolation.',
  },
  {
    id: 'post-pytest',
    name: 'run_command',
    arg: 'uv run pytest -q',
    statusText: '18 passed',
    detail: '$ uv run pytest -q\n18 passed in 0.74s',
    isTestPass: true,
    defaultOpen: true,
  },
  {
    id: 'post-task-done',
    name: 'manage_task',
    arg: 'claim-rate-limit · completed',
    statusText: 'verified',
    detail: 'Task status -> completed · 18/18 tests passing',
  },
];

const THINKING_SEGMENTS = [
  'Parsing @src/api/claims.py mention and Ask-First workspace constraints...',
  'Checking RFC 6585 429 Retry-After conventions and existing Redis limiter middleware...',
  'Delegating Redis key-isolation audit to subagent before preparing diff approval gate...',
];

const FINAL_RESPONSE_MD = [
  '### Rate Limiting Implemented',
  '',
  'Added Redis-backed sliding-window rate limiting to `src/api/claims.py` and verified all boundary cases:',
  '',
  '- **Endpoint Guard**: Applied `@rate_limit(30/min)` and `X-RateLimit-Limit` header in `src/api/claims.py`.',
  '- **Coverage**: Added 4 boundary tests (`200` under quota, `429` over 30 req/min, `Retry-After`, user key isolation) in `tests/test_claims_rate_limit.py`.',
  '',
  '> Verification: `uv run pytest -q` — **18 passed in 0.74s**',
].join('\n');

function shufflePool<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function renderToolIcon(name: string) {
  const cls = 'size-3.5 shrink-0 text-[var(--ag-teal)]';
  switch (name) {
    case 'manage_checklist':
      return <ListChecks className={cls} aria-hidden="true" />;
    case 'manage_task':
      return <ListTodo className={cls} aria-hidden="true" />;
    case 'search_web':
      return <Globe className={cls} aria-hidden="true" />;
    case 'list_directory':
      return <FolderOpen className={cls} aria-hidden="true" />;
    case 'find_file':
      return <FileSearch className={cls} aria-hidden="true" />;
    case 'grep_search':
      return <Search className={cls} aria-hidden="true" />;
    case 'view_file':
      return <FileText className={cls} aria-hidden="true" />;
    case 'invoke_subagent':
      return <Bot className={cls} aria-hidden="true" />;
    case 'edit_file':
      return <FilePenLine className={cls} aria-hidden="true" />;
    case 'write_to_file':
      return <FilePlus2 className={cls} aria-hidden="true" />;
    case 'run_command':
      return <Terminal className={cls} aria-hidden="true" />;
    default:
      return <Wrench className={cls} aria-hidden="true" />;
  }
}

function renderPromptWithChip(prompt: string) {
  const token = '@src/api/claims.py';
  const idx = prompt.indexOf(token);
  if (idx === -1) return prompt;
  return (
    <>
      {prompt.slice(0, idx)}
      <span className="ag-sent-chip">{token}</span>
      {prompt.slice(idx + token.length)}
    </>
  );
}

function renderInlineMarkdown(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIdx) {
      nodes.push(text.slice(lastIdx, match.index));
    }
    const token = match[0];
    if (token.startsWith('`')) {
      nodes.push(<code key={key++}>{token.slice(1, -1)}</code>);
    } else {
      nodes.push(<strong key={key++}>{token.slice(2, -2)}</strong>);
    }
    lastIdx = pattern.lastIndex;
  }

  if (lastIdx < text.length) {
    nodes.push(text.slice(lastIdx));
  }

  return nodes;
}

type MdBlock =
  | { kind: 'h3'; text: string }
  | { kind: 'ul'; items: string[] }
  | { kind: 'blockquote'; text: string }
  | { kind: 'p'; text: string };

const MarkdownResponseView = ({
  content,
  isStreaming,
}: {
  content: string;
  isStreaming: boolean;
}) => {
  const blocks = useMemo<MdBlock[]>(() => {
    const out: MdBlock[] = [];
    for (const line of content.split('\n')) {
      if (line.trim() === '') continue;
      if (line.startsWith('### ')) {
        out.push({ kind: 'h3', text: line.slice(4) });
      } else if (line.startsWith('- ')) {
        const last = out[out.length - 1];
        if (last && last.kind === 'ul') {
          last.items.push(line.slice(2));
        } else {
          out.push({ kind: 'ul', items: [line.slice(2)] });
        }
      } else if (line.startsWith('> ')) {
        out.push({ kind: 'blockquote', text: line.slice(2) });
      } else {
        out.push({ kind: 'p', text: line });
      }
    }
    return out;
  }, [content]);

  const caret = isStreaming ? <span className="typing-caret" aria-hidden="true" /> : null;

  return (
    <div className="prose-ag ag-animate-msg-enter">
      {blocks.length === 0 ? (
        <p>{caret}</p>
      ) : (
        blocks.map((block, idx) => {
          const isLastBlock = idx === blocks.length - 1;
          if (block.kind === 'h3') {
            return (
              <h3 key={idx}>
                {renderInlineMarkdown(block.text)}
                {isLastBlock ? caret : null}
              </h3>
            );
          }
          if (block.kind === 'ul') {
            return (
              <ul key={idx}>
                {block.items.map((item, itemIdx) => {
                  const isLastItem = isLastBlock && itemIdx === block.items.length - 1;
                  return (
                    <li key={itemIdx}>
                      {renderInlineMarkdown(item)}
                      {isLastItem ? caret : null}
                    </li>
                  );
                })}
              </ul>
            );
          }
          if (block.kind === 'blockquote') {
            return (
              <blockquote key={idx}>
                {renderInlineMarkdown(block.text)}
                {isLastBlock ? caret : null}
              </blockquote>
            );
          }
          return (
            <p key={idx}>
              {renderInlineMarkdown(block.text)}
              {isLastBlock ? caret : null}
            </p>
          );
        })
      )}
    </div>
  );
};

interface DiffTableViewProps {
  rows: DiffRow[];
}

const DiffTableView = ({ rows }: DiffTableViewProps) => (
  <div className="overflow-x-auto">
    <table className="diff-table">
      <tbody>
        {rows.map((row, idx) => {
          const rowCls =
            row.kind === 'add' ? 'diff-add' : row.kind === 'del' ? 'diff-del' : '';
          const prefix = row.kind === 'add' ? '+' : row.kind === 'del' ? '-' : ' ';
          return (
            <tr key={`${row.kind}-${row.lineNumber}-${idx}`} className={rowCls}>
              <td className="diff-ln">{row.lineNumber}</td>
              <td className="w-4 text-center select-none font-semibold">
                {prefix}
              </td>
              <td className="whitespace-pre">{row.text}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
);

interface ThinkingDrawerViewProps {
  thoughtText: string;
  isLive: boolean;
  isOpen: boolean;
  onToggle: () => void;
  thoughtDurationSec: string | null;
}

const ThinkingDrawerView = ({
  thoughtText,
  isLive,
  isOpen,
  onToggle,
  thoughtDurationSec,
}: ThinkingDrawerViewProps) => (
  <div className="ag-animate-step-enter rounded-lg border border-[var(--ag-border)] bg-[var(--ag-canvas)]/70 px-3 py-2">
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={isOpen}
      className="flex w-full items-center justify-between gap-2 text-left text-xs font-semibold text-[var(--ag-text)] hover:text-[var(--ag-text-strong)]"
    >
      <span className="flex min-w-0 items-center gap-1.5">
        <ChevronRight
          className={`size-4 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-90' : ''
          }`}
          aria-hidden="true"
        />
        <Brain
          className="size-4 shrink-0 text-[var(--ag-vibrant-orange)]"
          aria-hidden="true"
        />
        <span className="truncate">Antigravity Thinking</span>
        {isLive && (
          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium leading-none text-[var(--ag-vibrant-orange)]">
            <Loader2 className="size-3.5 shrink-0 animate-spin" aria-hidden="true" />
            <span>Live</span>
          </span>
        )}
        {!isLive && thoughtDurationSec && (
          <span className="shrink-0 text-[11px] font-normal text-[var(--ag-text-muted)]">
            · {thoughtDurationSec}s
          </span>
        )}
      </span>
      <span className="shrink-0 text-[11px] font-medium text-[var(--ag-text-muted)]">
        {isOpen ? 'Hide' : 'Show'}
      </span>
    </button>

    <div className={`ag-drawer-grid ${isOpen ? 'is-open' : ''}`} aria-hidden={!isOpen}>
      <div className="ag-drawer-inner">
        <div className="ag-thinking-box mt-2 leading-relaxed whitespace-pre-wrap">
          {thoughtText}
        </div>
      </div>
    </div>
  </div>
);

interface ToolTimelineViewProps {
  steps: ToolStepState[];
  isOpen: boolean;
  onToggle: () => void;
  timelineKind: 'pre' | 'post';
}

const ToolTimelineView = ({
  steps,
  isOpen,
  onToggle,
  timelineKind,
}: ToolTimelineViewProps) => {
  if (steps.length === 0) return null;

  const activeStep = [...steps].reverse().find((s) => s.status === 'running') ?? null;
  const uniqueNames = Array.from(new Set(steps.map((s) => s.name)));
  const breakdown = uniqueNames.slice(0, 5).join(', ') + (uniqueNames.length > 5 ? ', ...' : '');

  return (
    <div
      data-timeline={timelineKind}
      className="ag-animate-step-enter rounded-lg border border-[var(--ag-border)] bg-[var(--ag-canvas)]/60"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-medium text-[var(--ag-text-strong)] hover:bg-[var(--ag-canvas)] rounded-lg transition-colors"
      >
        <span className="flex min-w-0 items-center gap-1.5">
          <ChevronRight
            className={`size-4 shrink-0 text-[var(--ag-text-muted)] transition-transform duration-200 ${
              isOpen ? 'rotate-90' : ''
            }`}
            aria-hidden="true"
          />
          {activeStep ? (
            <Loader2
              className="size-3.5 shrink-0 animate-spin text-[var(--ag-vibrant-orange)]"
              aria-hidden="true"
            />
          ) : (
            <Wrench className="size-3.5 shrink-0 text-[var(--ag-teal)]" aria-hidden="true" />
          )}
          <span className="shrink-0 font-semibold">
            {activeStep
              ? `Running ${activeStep.name}...`
              : `Used ${steps.length} tool${steps.length === 1 ? '' : 's'}`}
          </span>
          <span className="hidden sm:inline min-w-0 truncate font-mono text-[11px] font-normal text-[var(--ag-text-muted)]">
            · {breakdown}
          </span>
        </span>
        <span className="shrink-0 text-[11px] font-medium text-[var(--ag-text-muted)]">
          {isOpen ? 'Hide' : 'Show'}
        </span>
      </button>

      <div
        className={`ag-drawer-grid ${isOpen ? 'is-open' : ''}`}
        aria-hidden={!isOpen}
        inert={!isOpen ? true : undefined}
      >
        <div className="ag-drawer-inner">
          <div className="space-y-1.5 border-t border-[var(--ag-border)] bg-[var(--ag-card)]/65 p-2">
            {steps.map((step) => {
              const animCls =
                step.anim === 'enter'
                  ? 'ag-animate-step-enter'
                  : step.anim === 'done'
                    ? 'ag-animate-step-done'
                    : '';

              return (
                <details
                  key={step.id}
                  open={step.defaultOpen}
                  className={`ag-step-row group/step ${animCls}`}
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-2">
                    <span className="flex min-w-0 flex-1 items-center gap-1.5">
                      <ChevronRight
                        className="size-3.5 shrink-0 text-[var(--ag-text-muted)] transition-transform group-open/step:rotate-90"
                        aria-hidden="true"
                      />
                      {step.status === 'running' ? (
                        <Loader2
                          className="size-3.5 shrink-0 animate-spin text-[var(--ag-vibrant-orange)]"
                          aria-hidden="true"
                        />
                      ) : (
                        <CheckCircle2
                          className="size-3.5 shrink-0 text-[var(--ag-emerald)]"
                          aria-hidden="true"
                        />
                      )}
                      {renderToolIcon(step.name)}
                      <code className="shrink-0 font-mono text-xs font-semibold text-[var(--ag-teal)]">
                        {step.name}
                      </code>
                      <span className="min-w-0 truncate font-mono text-[11px] text-[var(--ag-text-muted)]">
                        {step.arg}
                      </span>
                    </span>

                    {step.status === 'running' ? (
                      <span className="shrink-0 text-[11px] font-semibold text-[var(--ag-vibrant-orange)]">
                        Running...
                      </span>
                    ) : (
                      <span className="shrink-0 font-mono text-[11px] font-semibold text-[var(--ag-emerald)] tabular-nums">
                        {step.statusText}
                      </span>
                    )}
                  </summary>

                  <div className="mt-2 border-t border-[var(--ag-border)] pt-2 space-y-1.5">
                    {step.isTestPass ? (
                      <div className="rounded border border-[var(--ag-border)] bg-[var(--ag-canvas)] px-2.5 py-1.5 font-mono text-[11px] leading-relaxed">
                        <div className="text-[var(--ag-text)]">$ uv run pytest -q</div>
                        <div className="font-bold text-[var(--ag-emerald)]">
                          18 passed in 0.74s
                        </div>
                      </div>
                    ) : (
                      <div className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-[var(--ag-text)]">
                        {step.detail}
                      </div>
                    )}

                    {step.citation && (
                      <div className="rounded border border-[var(--ag-border)] bg-[var(--ag-canvas)] px-2.5 py-1.5 text-[11px] space-y-0.5">
                        <div className="inline-flex items-center gap-1 font-semibold text-[var(--ag-teal)]">
                          <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                          <span>{step.citation.title}</span>
                        </div>
                        <div className="text-[var(--ag-text-muted)]">
                          {step.citation.snippet}
                        </div>
                      </div>
                    )}

                    {step.subagentSteps && (
                      <div className="rounded border border-[var(--ag-border)] bg-[var(--ag-canvas)] px-2.5 py-1.5 space-y-1">
                        <div className="text-[11px] font-semibold text-[var(--ag-text-strong)]">
                          Subagent Explorer Trace
                        </div>
                        {step.subagentSteps.map((sub) => (
                          <div
                            key={`${sub.name}-${sub.arg}`}
                            className="flex items-center justify-between gap-2 font-mono text-[11px]"
                          >
                            <span className="flex min-w-0 items-center gap-1.5 truncate text-[var(--ag-text)]">
                              <CheckCircle2
                                className="size-3.5 shrink-0 text-[var(--ag-emerald)]"
                                aria-hidden="true"
                              />
                              <span className="font-semibold text-[var(--ag-teal)]">
                                {sub.name}
                              </span>
                              <span className="truncate text-[var(--ag-text-muted)]">
                                {sub.arg}
                              </span>
                            </span>
                            <span className="shrink-0 text-[var(--ag-emerald)]">
                              {sub.statusText}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {step.diffRows && <DiffTableView rows={step.diffRows} />}
                  </div>
                </details>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

interface ApprovalCardViewProps {
  approved: boolean;
  sweep: boolean;
  onApprove: () => void;
}

const ApprovalCardView = ({ approved, sweep, onApprove }: ApprovalCardViewProps) => (
  <div
    data-approval-card="true"
    className={`ag-approval-card ag-animate-msg-enter space-y-2 ${
      approved ? 'is-approved' : 'guide-focus'
    } ${sweep ? 'ag-animate-step-done' : ''}`}
  >
    <div className="flex items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-[var(--ag-text-strong)]">
        <FileEdit
          className={`size-4 shrink-0 ${
            approved ? 'text-[var(--ag-emerald)]' : 'text-[var(--ag-red-orange)]'
          }`}
          aria-hidden="true"
        />
        <span className="inline-flex min-w-0 flex-wrap items-center gap-1 leading-snug">
          <span>Approval Required:</span>
          <code className="font-mono text-xs font-semibold text-[var(--ag-teal)]">
            edit_file
          </code>
        </span>
      </div>
      <span
        className={`shrink-0 text-[11px] font-bold uppercase tracking-wide ${
          approved ? 'text-[var(--ag-emerald)]' : 'text-[var(--ag-vibrant-orange)]'
        }`}
      >
        {approved ? 'APPROVED' : 'PENDING'}
      </span>
    </div>

    <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-xs text-[var(--ag-text)]">
      <span className="text-[var(--ag-text-muted)]">Target:</span>
      <code className="min-w-0 break-all font-mono font-semibold text-[var(--ag-text-strong)]">
        {TARGET_FILE}
      </code>
    </div>

    {approved ? (
      <details className="pt-0.5">
        <summary className="cursor-pointer select-none text-[11px] font-medium text-[var(--ag-text-muted)] hover:text-[var(--ag-text-strong)]">
          Inspect approved diff (+4 / -2 lines)
        </summary>
        <div className="mt-1.5">
          <DiffTableView rows={CLAIMS_DIFF_ROWS} />
        </div>
      </details>
    ) : (
      <DiffTableView rows={CLAIMS_DIFF_ROWS} />
    )}

    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
      <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--ag-text)]">
        <ShieldAlert
          className={`size-3.5 shrink-0 ${
            approved ? 'text-[var(--ag-emerald)]' : 'text-[var(--ag-vibrant-orange)]'
          }`}
          aria-hidden="true"
        />
        <span>
          {approved
            ? 'Approved — applying diff and running pytest suite'
            : 'Workspace policy requires human confirmation before editing source files'}
        </span>
      </span>

      {!approved && (
        <div className="flex items-center gap-2 ml-auto">
          <div className="guide-pointer-tip">
            <span>Click Approve</span>
            <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
          </div>
          <button
            type="button"
            onClick={onApprove}
            aria-label="Approve & Continue"
            className="inline-flex min-h-[30px] items-center justify-center gap-1.5 rounded-lg border border-transparent bg-[var(--ag-emerald)] px-3 text-xs font-semibold leading-none text-white shadow-sm transition hover:opacity-90 target-ring"
          >
            <Check className="size-3.5 shrink-0" aria-hidden="true" />
            <span>Approve</span>
          </button>
        </div>
      )}
    </div>
  </div>
);

export const WorkbenchSlide = () => {
  const [phase, setPhase] = useState<Phase>('idle');
  const [typedText, setTypedText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [typedReady, setTypedReady] = useState(false);

  const [preSteps, setPreSteps] = useState<ToolStepState[]>([]);
  const [postSteps, setPostSteps] = useState<ToolStepState[]>([]);
  const [responseText, setResponseText] = useState('');

  const [thinkingOpen, setThinkingOpen] = useState(true);
  const [thoughtLines, setThoughtLines] = useState<string[]>([THINKING_SEGMENTS[0]]);
  const [thoughtDurationSec, setThoughtDurationSec] = useState<string | null>(null);
  const [turnDurationSec, setTurnDurationSec] = useState<string | null>(null);

  const [preTimelineOpen, setPreTimelineOpen] = useState(true);
  const [postTimelineOpen, setPostTimelineOpen] = useState(true);
  const [approvalDoneSweep, setApprovalDoneSweep] = useState(false);

  const timersRef = useRef<number[]>([]);
  const streamRef = useRef<HTMLDivElement | null>(null);
  const preStartMsRef = useRef<number>(0);
  const thinkingUserToggledRef = useRef(false);
  const postTimelineUserToggledRef = useRef(false);
  const { start: startPromptTypewriter, cancel: cancelPromptTypewriter } = useTypewriter();
  const { start: startResponseTypewriter, cancel: cancelResponseTypewriter } = useTypewriter();

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearAllTimers();
      cancelPromptTypewriter();
      cancelResponseTypewriter();
    };
  }, [clearAllTimers, cancelPromptTypewriter, cancelResponseTypewriter]);

  useEffect(() => {
    if (streamRef.current) {
      streamRef.current.scrollTop = streamRef.current.scrollHeight;
    }
  }, [preSteps, postSteps, phase, responseText]);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  const runStepsSequentially = useCallback(
    (target: 'pre' | 'post', specs: ToolSpec[], onComplete: () => void) => {
      const setTargetSteps = target === 'pre' ? setPreSteps : setPostSteps;
      let index = 0;

      const runNext = () => {
        if (index >= specs.length) {
          onComplete();
          return;
        }
        const spec = specs[index];
        index += 1;
        const stepId = spec.id;
        const jitterMs = 420 + Math.floor(Math.random() * 561);

        setTargetSteps((prev) => [...prev, { ...spec, status: 'running', anim: 'enter' }]);

        if (target === 'pre') {
          if (index === 3) {
            setThoughtLines(THINKING_SEGMENTS.slice(0, 2));
          } else if (index === 6) {
            setThoughtLines(THINKING_SEGMENTS.slice(0, 3));
          }
        }

        schedule(() => {
          setTargetSteps((prev) =>
            prev.map((s) => (s.id === stepId ? { ...s, status: 'done', anim: 'done' } : s)),
          );
          schedule(() => {
            setTargetSteps((prev) =>
              prev.map((s) => (s.id === stepId ? { ...s, anim: undefined } : s)),
            );
          }, 720);
          schedule(runNext, 70);
        }, jitterMs);
      };

      schedule(runNext, 90);
    },
    [schedule],
  );

  const handleReplay = useCallback(() => {
    clearAllTimers();
    cancelPromptTypewriter();
    cancelResponseTypewriter();
    setPhase('idle');
    setTypedText('');
    setIsTyping(false);
    setTypedReady(false);
    setPreSteps([]);
    setPostSteps([]);
    setResponseText('');
    setThinkingOpen(true);
    thinkingUserToggledRef.current = false;
    setThoughtLines([THINKING_SEGMENTS[0]]);
    setThoughtDurationSec(null);
    setTurnDurationSec(null);
    setPreTimelineOpen(true);
    setPostTimelineOpen(true);
    postTimelineUserToggledRef.current = false;
    setApprovalDoneSweep(false);
    trackEvent('interaction', 'workbench_replay', { target: 'claims-rate-limit' });
  }, [cancelPromptTypewriter, cancelResponseTypewriter, clearAllTimers]);

  const isBusy =
    phase === 'running_pre' ||
    phase === 'awaiting_approval' ||
    phase === 'running_post' ||
    phase === 'streaming_response';

  const handleComposerActivate = () => {
    if (isBusy || isTyping || typedReady || phase === 'done') return;
    setIsTyping(true);
    startPromptTypewriter(
      FLAGSHIP_PROMPT,
      (slice) => setTypedText(slice),
      () => {
        setIsTyping(false);
        setTypedReady(true);
      },
      14,
    );
  };

  const handleSend = () => {
    if (isBusy || !typedReady) return;
    clearAllTimers();
    cancelResponseTypewriter();
    setPhase('running_pre');
    setPreSteps([]);
    setPostSteps([]);
    setResponseText('');
    setThinkingOpen(true);
    thinkingUserToggledRef.current = false;
    setThoughtLines([THINKING_SEGMENTS[0]]);
    setThoughtDurationSec(null);
    setTurnDurationSec(null);
    setPreTimelineOpen(true);
    setPostTimelineOpen(true);
    postTimelineUserToggledRef.current = false;
    setApprovalDoneSweep(false);
    preStartMsRef.current = Date.now();

    trackEvent('interaction', 'workbench_send_prompt', { target: 'claims-rate-limit' });

    const preTrace = [...OPENING_STEPS, ...shufflePool(EXPLORATION_POOL)];
    runStepsSequentially('pre', preTrace, () => {
      const elapsedSec = Math.max(1.2, (Date.now() - preStartMsRef.current) / 1000).toFixed(1);
      setThoughtDurationSec(elapsedSec);
      setPhase('awaiting_approval');
      if (!thinkingUserToggledRef.current) {
        setThinkingOpen(false);
      }
    });
  };

  const handleApprove = () => {
    if (phase !== 'awaiting_approval') return;
    setPhase('running_post');
    setPreTimelineOpen(false);
    setPostTimelineOpen(true);
    postTimelineUserToggledRef.current = false;
    setApprovalDoneSweep(true);
    schedule(() => setApprovalDoneSweep(false), 740);
    trackEvent('interaction', 'workbench_approve_action', { target: 'claims-rate-limit' });

    runStepsSequentially('post', POST_APPROVAL_STEPS, () => {
      setPhase('streaming_response');
      if (!postTimelineUserToggledRef.current) {
        setPostTimelineOpen(false);
      }
      if (!thinkingUserToggledRef.current) {
        setThinkingOpen(false);
      }
      startResponseTypewriter(
        FINAL_RESPONSE_MD,
        (slice) => setResponseText(slice),
        () => {
          const totalSec = Math.max(
            1.8,
            (Date.now() - preStartMsRef.current) / 1000,
          ).toFixed(1);
          setTurnDurationSec(totalSec);
          setPhase('done');
          trackEvent('interaction', 'workbench_mission_complete', {
            target: 'claims-rate-limit',
          });
        },
        10,
      );
    });
  };

  const thoughtText = useMemo(() => thoughtLines.join('\n'), [thoughtLines]);
  const showApprovalCard =
    phase === 'awaiting_approval' ||
    phase === 'running_post' ||
    phase === 'streaming_response' ||
    phase === 'done';
  const approvalGranted =
    phase === 'running_post' || phase === 'streaming_response' || phase === 'done';
  const showPostTimeline = approvalGranted;
  const showResponse = phase === 'streaming_response' || phase === 'done';
  const displayDurationSec = turnDurationSec ?? thoughtDurationSec;

  const showComposerGuide = phase === 'idle' && !isTyping && !typedReady;
  const showSendGuide = phase === 'idle' && typedReady && !isTyping;
  const composerInactive = isBusy || isTyping || typedReady || phase === 'done';

  return (
    <BrowserWindow
      url="https://workbench.internal.app/workspaces/claims-api"
      usageNote="Used daily by 3 engineers"
      isGuiding={showComposerGuide || showSendGuide || phase === 'awaiting_approval'}
      headerActions={
        phase !== 'idle' ? (
          <ReplayIconButton
            onClick={handleReplay}
            ariaLabel="Replay Coding Agent workflow"
          />
        ) : undefined
      }
      blockId="app-workbench"
      blockName="Enterprise Coding Agent"
      filePath="src/components/keynote/WorkbenchSlide.tsx"
    >
      <div className="flex-1 min-h-0 flex flex-col bg-[var(--ag-canvas)]">
        <div
          ref={streamRef}
          className="flex-1 min-h-[250px] max-h-[50dvh] md:min-h-0 md:max-h-none overflow-y-auto px-3.5 py-3 flex flex-col gap-2.5"
        >
          {phase === 'idle' ? (
            <div className="ag-animate-msg-enter m-auto max-w-lg text-center space-y-2 px-2">
              <div className="inline-flex items-center gap-1.5 rounded-md border border-[var(--ag-border)] bg-[var(--ag-card)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ag-teal)]">
                <Cpu className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Workspace: claims-api · Agent (Ask First)</span>
              </div>
              <p className="m-0 text-xs sm:text-sm text-[var(--ag-text)] leading-relaxed">
                Click composer below to run 14 sandboxed tools, web search &amp; diff approval.
              </p>
            </div>
          ) : (
            <>
              <div className="ag-animate-msg-enter self-end max-w-[85%] rounded-[10px] rounded-br-[3px] border border-[var(--ag-border)] bg-[var(--ag-card)] px-3 py-2 text-xs sm:text-sm font-medium text-[var(--ag-text-strong)] shadow-xs">
                {renderPromptWithChip(FLAGSHIP_PROMPT)}
              </div>

              <div
                className={`ag-turn-card ag-animate-msg-enter space-y-2.5 ${
                  phase === 'running_pre' ||
                  phase === 'running_post' ||
                  phase === 'streaming_response'
                    ? 'ag-streaming-card'
                    : ''
                } ${phase === 'done' ? 'ag-animate-card-sweep' : ''}`}
              >
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-medium text-[var(--ag-text-muted)]">
                  <span className="inline-flex items-center gap-1 text-[var(--ag-text)]">
                    <Cpu className="size-3.5 shrink-0 text-[var(--ag-teal)]" aria-hidden="true" />
                    <span>gemini-2.5-pro</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <ShieldAlert
                      className="size-3.5 shrink-0 text-[var(--ag-vibrant-orange)]"
                      aria-hidden="true"
                    />
                    <span>Ask First</span>
                  </span>
                  {displayDurationSec && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="size-3.5 shrink-0" aria-hidden="true" />
                        <span>{displayDurationSec}s</span>
                      </span>
                    </>
                  )}
                  {phase === 'done' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Coins
                          className="size-3.5 shrink-0 text-[var(--ag-vibrant-orange)]"
                          aria-hidden="true"
                        />
                        <span>14.2k tokens</span>
                      </span>
                    </>
                  )}
                </div>

                <ThinkingDrawerView
                  thoughtText={thoughtText}
                  isLive={phase === 'running_pre'}
                  isOpen={thinkingOpen}
                  onToggle={() => {
                    thinkingUserToggledRef.current = true;
                    setThinkingOpen((prev) => !prev);
                  }}
                  thoughtDurationSec={thoughtDurationSec}
                />

                <ToolTimelineView
                  timelineKind="pre"
                  steps={preSteps}
                  isOpen={preTimelineOpen}
                  onToggle={() => setPreTimelineOpen((prev) => !prev)}
                />

                {showApprovalCard && (
                  <ApprovalCardView
                    approved={approvalGranted}
                    sweep={approvalDoneSweep}
                    onApprove={handleApprove}
                  />
                )}

                {showPostTimeline && (
                  <ToolTimelineView
                    timelineKind="post"
                    steps={postSteps}
                    isOpen={postTimelineOpen}
                    onToggle={() => {
                      postTimelineUserToggledRef.current = true;
                      setPostTimelineOpen((prev) => !prev);
                    }}
                  />
                )}

                {showResponse && (
                  <>
                    <MarkdownResponseView
                      content={responseText}
                      isStreaming={phase === 'streaming_response'}
                    />
                    {phase === 'streaming_response' && (
                      <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ag-text-muted)]">
                        <Loader2
                          className="size-3.5 shrink-0 animate-spin text-[var(--ag-primary-red)]"
                          aria-hidden="true"
                        />
                        <span>Streaming response...</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </>
          )}
        </div>

        <div className="wb-composer relative shrink-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-medium text-[var(--ag-text-muted)]">
            <span className="inline-flex items-center gap-1">
              <Cpu className="size-3.5 shrink-0 text-[var(--ag-teal)]" aria-hidden="true" />
              <span>gemini-2.5-pro</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <ShieldAlert
                className="size-3.5 shrink-0 text-[var(--ag-vibrant-orange)]"
                aria-hidden="true"
              />
              <span>Agent (Ask First)</span>
            </span>
            <span aria-hidden="true" className="hidden sm:inline">
              ·
            </span>
            <span className="hidden sm:inline-flex items-center gap-1">
              <Globe className="size-3.5 shrink-0 text-[var(--ag-emerald)]" aria-hidden="true" />
              <span>Web Search On</span>
            </span>

            {showComposerGuide && (
              <div className="guide-pointer-tip guide-focus ml-auto">
                <ArrowDown className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Click to type prompt</span>
              </div>
            )}
            {showSendGuide && (
              <div className="guide-pointer-tip guide-focus ml-auto">
                <ArrowDown className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Click Send to run agent</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className={`relative flex-1 min-w-0 ${showComposerGuide ? 'guide-focus' : ''}`}>
              <div
                role="button"
                tabIndex={0}
                aria-label="Workbench engineering prompt composer"
                aria-disabled={composerInactive}
                onClick={handleComposerActivate}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleComposerActivate();
                  }
                }}
                className={`min-h-[36px] rounded-lg border border-[var(--ag-border-strong)] bg-[var(--ag-canvas)] px-3 py-1.5 text-xs sm:text-sm flex items-center ${
                  composerInactive ? 'cursor-default' : 'cursor-pointer'
                } ${showComposerGuide ? 'target-ring' : ''}`}
              >
                <span
                  className={`truncate ${
                    typedText ? 'text-[var(--ag-text-strong)]' : 'text-[var(--ag-text-muted)]'
                  }`}
                >
                  {typedText || 'Click here to type your engineering prompt...'}
                </span>
                {isTyping && <span className="typing-caret shrink-0" aria-hidden="true" />}
              </div>
            </div>

            <div className={`relative shrink-0 ${showSendGuide ? 'guide-focus' : ''}`}>
              <button
                type="button"
                disabled={!typedReady || isBusy}
                onClick={handleSend}
                aria-label="Send"
                title="Send"
                className={`btn btn-sm btn-primary btn-icon-mobile ${showSendGuide ? 'target-ring' : ''}`}
              >
                <Send className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </BrowserWindow>
  );
};
