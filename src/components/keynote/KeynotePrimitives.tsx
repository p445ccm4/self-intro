import { useMemo, useRef, type ReactNode } from 'react';
import { CheckCircle2, Loader2, RotateCcw } from 'lucide-react';
import { useMobileActivePane, type DuoPaneSide } from './useMobileActivePane';

export interface KeynoteSlideHeaderProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
}

export function KeynoteSlideHeader({ eyebrow, title, subtitle }: KeynoteSlideHeaderProps) {
  return (
    <div className="text-center mb-2.5 max-w-4xl fade-1">
      <div className="app-name-row inline-flex items-center justify-center gap-2 text-xs font-semibold tracking-[0.12em] uppercase text-[var(--kn-accent)] mb-1">
        <span>{eyebrow}</span>
      </div>
      <h2 className="m-0 text-base sm:text-xl font-bold tracking-tight text-[var(--kn-text-strong)] leading-snug">
        {title}
      </h2>
      {subtitle && (
        <p className="hidden sm:block m-0 mt-0.5 text-xs sm:text-sm text-[var(--kn-text-muted)] leading-snug">
          {subtitle}
        </p>
      )}
    </div>
  );
}

export interface DuoPaneLayoutProps {
  desktopGridClass: string;
  activePane: DuoPaneSide;
  upperClassName?: string;
  lowerClassName?: string;
  upper: ReactNode;
  lower: ReactNode;
  autoScrollEnabled?: boolean;
  autoScrollDelayMs?: number;
}

export function DuoPaneLayout({
  desktopGridClass,
  activePane,
  upperClassName = '',
  lowerClassName = '',
  upper,
  lower,
  autoScrollEnabled = true,
  autoScrollDelayMs = 0,
}: DuoPaneLayoutProps) {
  const upperRef = useRef<HTMLDivElement | null>(null);
  const lowerRef = useRef<HTMLDivElement | null>(null);
  const paneRefs = useMemo(() => ({ upper: upperRef, lower: lowerRef }), []);

  useMobileActivePane(activePane, paneRefs, {
    enabled: autoScrollEnabled,
    delayMs: autoScrollDelayMs,
  });

  return (
    <div className={`flex-1 min-h-0 grid grid-cols-1 ${desktopGridClass}`}>
      <div ref={upperRef} data-pane="upper" className={upperClassName}>
        {upper}
      </div>
      <div ref={lowerRef} data-pane="lower" className={lowerClassName}>
        {lower}
      </div>
    </div>
  );
}

export interface StepTimelineRowProps {
  status: 'running' | 'done';
  anim?: 'enter' | 'done';
  icon: ReactNode;
  label: string;
  statusText: string;
  monospaceLabel?: boolean;
}

export function StepTimelineRow({
  status,
  anim,
  icon,
  label,
  statusText,
  monospaceLabel = false,
}: StepTimelineRowProps) {
  const animCls =
    anim === 'enter'
      ? 'ag-animate-step-enter'
      : anim === 'done'
        ? 'ag-animate-step-done'
        : '';

  return (
    <div className={`ag-step-row flex items-center justify-between gap-2 ${animCls}`.trim()}>
      <span className="flex min-w-0 items-center gap-1.5">
        {status === 'running' ? (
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
        {icon}
        <span
          className={`truncate ${
            monospaceLabel ? 'font-mono text-[11px] ' : ''
          }text-[var(--ag-text-strong)]`}
        >
          {label}
        </span>
      </span>
      <span
        className={`shrink-0 font-mono text-[11px] font-semibold tabular-nums ${
          status === 'running'
            ? 'text-[var(--ag-vibrant-orange)]'
            : 'text-[var(--ag-emerald)]'
        }`}
      >
        {status === 'running' ? 'Running...' : statusText}
      </span>
    </div>
  );
}

export interface ReplayIconButtonProps {
  onClick: () => void;
  ariaLabel: string;
  title?: string;
  disabled?: boolean;
}

export function ReplayIconButton({
  onClick,
  ariaLabel,
  title = 'Replay',
  disabled = false,
}: ReplayIconButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="chrome-btn chrome-btn-icon"
      aria-label={ariaLabel}
      title={title}
    >
      <RotateCcw className="size-3.5 shrink-0" aria-hidden="true" />
    </button>
  );
}
