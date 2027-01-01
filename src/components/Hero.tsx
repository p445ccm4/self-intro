import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowDown,
  BarChart3,
  ChevronDown,
  FileText,
  Github,
  Linkedin,
  Mail,
  MessageCircle,
  Sparkles,
  Zap,
} from 'lucide-react';
import { portfolioData } from '../data/portfolio';
import { trackEvent } from '../services/telemetry';
import { ThemeToggle } from './ThemeToggle';

const IMPACT_STRIP = [
  { metric: '1 Month', label: '4-App Closed Loop' },
  { metric: '3 Engineers', label: 'Daily AI Coding' },
  { metric: '2 Non-Tech Builders', label: 'Self-Shipped Internal Apps' },
  { metric: '100-Worker Eval', label: 'Pass@N & Pass^N Governance' },
] as const;

const scrollToSection = (sectionId: string) => {
  const el = document.getElementById(sectionId);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
};

export const Hero = () => {
  const { personal } = portfolioData;

  return (
    <section id="hero" className="min-h-screen flex flex-col relative overflow-hidden">
      <header className="relative z-[2] flex items-center justify-end gap-2 px-5 pt-6 md:px-8 md:pt-8">
        <Link
          to="/admin"
          className="hero-corner-btn"
          aria-label="Analytics Admin"
          title="Analytics Admin"
          onClick={() => trackEvent('interaction', 'hero_admin_click', { target: '/admin' })}
        >
          <BarChart3 size={14} strokeWidth={2.25} aria-hidden />
        </Link>
        <Link
          to="/mockup"
          className="hero-corner-btn"
          aria-label="Open mockup playground"
          title="Mockup"
          onClick={() => trackEvent('interaction', 'hero_mockup_click', { target: '/mockup' })}
        >
          <Sparkles size={14} strokeWidth={2.25} aria-hidden />
        </Link>
        <ThemeToggle />
      </header>

      <div className="relative z-[1] flex flex-1 flex-col justify-center items-center text-center px-4 pb-24 pt-6 md:pt-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="w-full max-w-4xl min-w-0 animate-view-fade-in glass-panel px-4 py-6 sm:px-6 sm:py-8 md:px-10 md:py-9"
        >
          <div className="mb-5 md:mb-6 flex flex-col items-center gap-2">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-bea-border bg-bea-surface-subtle/80 shadow-sm">
              <Zap size={14} className="text-solar-red shrink-0" aria-hidden />
              <span className="text-xs sm:text-sm font-bold tracking-tight text-bea-text-strong">
                I built this in 1 month
              </span>
            </div>
            <p className="text-xs sm:text-sm font-medium text-bea-text-secondary max-w-2xl">
              4 interconnected AI systems · 5 colleagues enabled · Governing enterprise-level AI agents
            </p>
          </div>

          <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold mb-3 md:mb-4 solar-on-white break-words">
            {personal.name}
          </h1>
          <h2 className="text-lg sm:text-xl md:text-2xl font-semibold text-bea-text-strong mb-4 md:mb-5">
            {personal.title}
          </h2>
          <p className="text-sm sm:text-base text-bea-text-primary max-w-2xl mx-auto mb-6 md:mb-7 leading-relaxed">
            {personal.summary}
          </p>

          <div
            className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 mb-6 md:mb-7 text-left"
            aria-label="1-month platform impact metrics"
          >
            {IMPACT_STRIP.map((item) => (
              <div
                key={item.metric}
                className="rounded-xl border border-bea-border bg-bea-card/70 px-3 py-2.5 sm:px-3.5 sm:py-3"
              >
                <div className="text-sm sm:text-base font-bold text-bea-text-strong leading-snug">
                  {item.metric}
                </div>
                <div className="text-xs text-bea-text-secondary leading-snug mt-0.5">
                  {item.label}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 mb-6">
            <button
              type="button"
              className="btn btn-solar"
              onClick={() => {
                trackEvent('interaction', 'hero_cta_ecosystem_loop', {
                  target: '#ecosystem-loop',
                });
                scrollToSection('ecosystem-loop');
              }}
            >
              <span>Explore the 4-App Loop</span>
              <ArrowDown size={15} aria-hidden />
            </button>
            <button
              type="button"
              className="btn btn-glass"
              onClick={() => {
                trackEvent('interaction', 'hero_cta_mockups_showcase', {
                  target: '#mockups-showcase',
                });
                scrollToSection('mockups-showcase');
              }}
            >
              <Sparkles size={15} aria-hidden />
              <span>Try Interactive Mockups</span>
            </button>
          </div>

          <div className="hero-actions">
            <a
              href={`mailto:${personal.email}`}
              className="btn btn-glass btn-icon"
              aria-label="Email"
              title="Email"
              onClick={() =>
                trackEvent('interaction', 'hero_email_click', { target: personal.email })
              }
            >
              <Mail size={16} aria-hidden />
            </a>
            <a
              href={personal.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-glass btn-icon"
              aria-label="LinkedIn"
              title="LinkedIn"
              onClick={() =>
                trackEvent('interaction', 'hero_linkedin_click', { target: personal.linkedin })
              }
            >
              <Linkedin size={16} aria-hidden />
            </a>
            <a
              href={personal.github}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-glass btn-icon"
              aria-label="GitHub"
              title="GitHub"
              onClick={() =>
                trackEvent('interaction', 'hero_github_click', { target: personal.github })
              }
            >
              <Github size={16} aria-hidden />
            </a>
            <a
              href={personal.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-glass btn-icon"
              aria-label="WhatsApp"
              title="WhatsApp"
              onClick={() =>
                trackEvent('interaction', 'hero_whatsapp_click', { target: personal.whatsapp })
              }
            >
              <MessageCircle size={16} aria-hidden />
            </a>
            <a
              href={personal.resume}
              target="_blank"
              rel="noopener noreferrer"
              download
              className="btn btn-solar btn-icon"
              aria-label="Download resume"
              title="Resume"
              onClick={() =>
                trackEvent('interaction', 'resume_download', { target: personal.resume })
              }
            >
              <FileText size={16} aria-hidden />
            </a>
          </div>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1, duration: 1 }}
        className="absolute bottom-4 md:bottom-8 left-1/2 -translate-x-1/2 animate-bounce flex flex-col items-center z-[1]"
      >
        <span className="text-bea-text-secondary text-sm sm:text-base">Scroll Down</span>
        <ChevronDown className="text-bea-text-secondary mt-1" size={20} />
      </motion.div>
    </section>
  );
};
