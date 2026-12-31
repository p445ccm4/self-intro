import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Hero } from '../components/Hero';
import { EcosystemLoop } from '../components/EcosystemLoop';
import { MockupShowcase } from '../components/MockupShowcase';
import { Timeline } from '../components/Timeline';
import { Skills } from '../components/Skills';
import { ContactForm } from '../components/ContactForm';
import {
  usePageViewTelemetry,
  useSectionImpression,
} from '../hooks/useSectionTelemetry';
import type { AppNodeId } from '../types/ecosystem';

export const Home = () => {
  const [activeNode, setActiveNode] = useState<AppNodeId>('workbench');

  usePageViewTelemetry('home');

  const heroWrapRef = useRef<HTMLDivElement | null>(null);
  const loopWrapRef = useRef<HTMLDivElement | null>(null);
  const mockupsWrapRef = useRef<HTMLDivElement | null>(null);
  const timelineWrapRef = useRef<HTMLDivElement | null>(null);

  useSectionImpression('hero', heroWrapRef);
  useSectionImpression('ecosystem-loop', loopWrapRef);
  useSectionImpression('mockups-showcase', mockupsWrapRef);
  useSectionImpression('timeline', timelineWrapRef);

  return (
    <>
      <div ref={heroWrapRef}>
        <Hero />
      </div>

      <div ref={loopWrapRef}>
        <EcosystemLoop activeNode={activeNode} onSelectNode={setActiveNode} />
      </div>

      <div ref={mockupsWrapRef}>
        <MockupShowcase activeNode={activeNode} onSelectNode={setActiveNode} />
      </div>

      <div ref={timelineWrapRef}>
        <Timeline />
      </div>

      <Skills />

      <ContactForm />

      <footer className="py-8 px-4 text-center text-bea-text-secondary text-sm border-t border-bea-border mt-16 glass-panel mx-4 mb-6 md:mx-auto md:max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-3">
        <p>© {new Date().getFullYear()} Chan Chun Ming, Michael. All rights reserved.</p>
        <div className="flex items-center gap-4">
          <Link to="/mockup" className="link text-xs">
            Theme Playground
          </Link>
          <Link to="/admin" className="link text-xs">
            Analytics Admin
          </Link>
        </div>
      </footer>
    </>
  );
};
