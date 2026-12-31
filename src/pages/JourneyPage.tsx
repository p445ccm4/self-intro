import { Link } from 'react-router-dom';
import { ArrowLeft, BarChart3, Download } from 'lucide-react';
import { Timeline } from '../components/Timeline';
import { Skills } from '../components/Skills';
import { Education } from '../components/Education';
import { ThemeToggle } from '../components/ThemeToggle';
import { usePageViewTelemetry } from '../hooks/useSectionTelemetry';
import { trackEvent } from '../services/telemetry';

export const JourneyPage = () => {
  usePageViewTelemetry('journey');

  return (
    <div
      className="min-h-screen flex flex-col"
      data-ai-block="true"
      data-block-id="journey-page"
      data-block-name="Career Timeline and Skills"
      data-file-path="src/pages/JourneyPage.tsx"
    >
      <header className="app-header sticky top-0 z-30 backdrop-blur-md">
        <div className="flex items-center gap-3 min-w-0">
          <Link to="/" className="btn btn-sm btn-ghost">
            <ArrowLeft className="size-3.5 shrink-0" aria-hidden="true" />
            <span>Back to Keynote</span>
          </Link>
          <span className="hidden sm:inline text-xs font-semibold text-bea-text-secondary truncate">
            Chan Chun Ming, Michael · Career Journey &amp; Credentials
          </span>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="/Resume%2010-2026.pdf"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent('interaction', 'resume_download', { target: 'journey_header' })}
            className="btn btn-sm btn-secondary"
          >
            <Download className="size-3.5 shrink-0" aria-hidden="true" />
            <span>Resume PDF</span>
          </a>
          <Link to="/admin" className="btn btn-sm btn-ghost">
            <BarChart3 className="size-3.5 shrink-0" aria-hidden="true" />
            <span>Analytics</span>
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1">
        <Timeline />
        <Skills />
        <Education />
      </main>

      <footer className="py-6 px-4 text-center text-bea-text-secondary text-xs border-t border-bea-border glass-panel mx-4 mb-6 md:mx-auto md:max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-3">
        <p>© {new Date().getFullYear()} Chan Chun Ming, Michael. All rights reserved.</p>
        <div className="flex items-center gap-4">
          <Link to="/" className="link text-xs">
            Interactive Keynote
          </Link>
          <Link to="/admin" className="link text-xs">
            Analytics Admin
          </Link>
        </div>
      </footer>
    </div>
  );
};

export default JourneyPage;
