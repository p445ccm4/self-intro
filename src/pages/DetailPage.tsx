import { useParams, Link, useLocation } from 'react-router-dom';
import { isStonePath, stoneHomeHash } from '../stone/uiPath';
import { portfolioData } from '../data/portfolio';
import { ArrowLeft, Calendar, Briefcase, Code, GraduationCap, Github, Youtube, ExternalLink } from 'lucide-react';
import { motion } from 'framer-motion';
import { useEffect } from 'react';
import { ThemeToggle } from '../components/ThemeToggle';

const getEmbedUrl = (url: string) => {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = new RegExp(regExp).exec(url);
  return (match?.[2].length === 11) ? `https://www.youtube.com/embed/${match[2]}` : null;
};

export const DetailPage = () => {
  const { id } = useParams();
  const { pathname, state } = useLocation();
  const stone = isStonePath(pathname);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const routePath = pathname.replace(/^\/stone(?=\/)/, '');
  const isProject = routePath.startsWith('/project/');
  const isExperience = routePath.startsWith('/experience/');
  const isEducation = routePath.startsWith('/education/');

  const project = isProject ? portfolioData.projects.find((p) => p.id === id) : null;
  const work = isExperience ? portfolioData.experience.find((e) => e.id === id) : null;
  const education = isEducation ? portfolioData.education.find((e) => e.id === id) : null;

  const item = project || work || education;

  if (!item) {
    return (
      <div className="min-h-screen text-bea-text-strong flex flex-col items-center justify-center">
        <h1 className="text-4xl font-bold mb-4">Item Not Found</h1>
        <Link to={stoneHomeHash(pathname)} className="link">Back to Home</Link>
      </div>
    );
  }

  // Normalize data for display
  const title = project ? project.title : work?.role || education?.degree || '';
  const subtitle = project ? project.company : work?.company || education?.school || '';
  const date = project ? project.period : work?.period || education?.period || '';
  const description = project ? project.description : work?.description || [];
  const details = project ? project.details : work?.details || [];
  const tech = project ? project.tech : [];
  const role = project ? project.role : work?.role || '';
  const githubLinks = project?.githubLinks || work?.githubLinks || [];
  const demoLinks = project?.demoLinks || [];
  const youtubeLinks = project?.youtubeLinks || work?.youtubeLinks || [];
  const accessNote = project?.accessNote;

  return (
    <div className="min-h-screen text-bea-text-primary p-8">
      <div className="mb-8 flex items-center justify-between gap-4">
        <Link
          to={stoneHomeHash(pathname, state?.scrollToId)}
          className="inline-flex items-center gap-2 link"
        >
          <ArrowLeft size={20} /> Back to Home
        </Link>
        {stone ? (
          <Link to="/" className="hero-corner-btn" aria-label="Back to glass UI" title="Glass UI">
            G
          </Link>
        ) : (
          <ThemeToggle />
        )}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-4xl mx-auto"
      >
        <h1 className="text-4xl md:text-5xl font-bold mb-4 text-bea-text-strong">{title}</h1>

        <div className="flex flex-wrap gap-6 text-bea-text-primary mb-8">
          <div className="flex items-center gap-2">
            {education ? <GraduationCap size={20} className="text-bea-teal" /> : <Briefcase size={20} className="text-bea-blue" />}
            <span className="text-xl text-bea-text-strong">{subtitle}</span>
          </div>
          {role && role !== title && (
             <div className="flex items-center gap-2">
             <Briefcase size={20} className="text-bea-blue" />
             <span className="text-xl">{role}</span>
           </div>
          )}
          <div className="flex items-center gap-2">
            <Calendar size={20} className="text-solar-red" />
            <span className="text-xl">{date}</span>
          </div>
        </div>

        {tech.length > 0 && (
          <div className="section-card">
            <h2 className="section-title">
              <Code className="text-solar-red" /> Tech Stack
            </h2>
            <div className="flex flex-wrap gap-3">
              {tech.map((t, i) => (
                <span key={i} className="tech-tag">
                  {t}
                </span>
              ))}
            </div>
          </div>
        )}

        {accessNote && (
          <div className="section-card">
            <p className="text-bea-text-primary text-base leading-relaxed">
              <span className="font-semibold text-bea-text-strong">Access: </span>
              {accessNote}
            </p>
          </div>
        )}

        {demoLinks.length > 0 && (
          <div className="section-card">
            <h2 className="section-title">
              <ExternalLink className="text-bea-text-strong" /> Live Links
            </h2>
            <div className="flex flex-col gap-3">
              {demoLinks.map((link: string, i: number) => (
                <a
                  key={i}
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link-item"
                >
                  <ExternalLink size={16} />
                  {link}
                </a>
              ))}
            </div>
            {accessNote && (
              <p className="hint-text mt-3">{accessNote}</p>
            )}
          </div>
        )}

        {githubLinks && githubLinks.length > 0 && (
          <div className="section-card">
            <h2 className="section-title">
              <Github className="text-bea-text-strong" /> GitHub Repositories
            </h2>
            <div className="flex flex-col gap-3">
              {githubLinks.map((link: string, i: number) => (
                <a
                  key={i}
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link-item"
                >
                  <Github size={16} />
                  {link}
                </a>
              ))}
            </div>
            {accessNote && (
              <p className="hint-text mt-3">{accessNote}</p>
            )}
          </div>
        )}

        {youtubeLinks && youtubeLinks.length > 0 && (
          <div className="section-card">
            <h2 className="section-title">
              <Youtube className="text-solar-red" /> YouTube Demos
            </h2>
            <div className="grid grid-cols-1 gap-6">
              {youtubeLinks.map((link: string, i: number) => {
                 const embedUrl = getEmbedUrl(link);
                 if (!embedUrl) return null;
                 return (
                  <div key={i} className="aspect-video rounded-[var(--radius-control)] overflow-hidden border border-bea-border bg-bea-text-strong">
                    <iframe
                      width="100%"
                      height="100%"
                      src={embedUrl}
                      title={`YouTube video player ${i}`}
                      frameBorder="0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    ></iframe>
                  </div>
                 );
              })}
            </div>
          </div>
        )}

        <div className="prose-bea max-w-none">
          <h2 className="text-3xl font-bold mb-6 text-bea-text-strong">Details</h2>

          {/* Description handling */}
          {Array.isArray(description) ? (
             <ul className="space-y-4 mb-8">
             {description.map((desc, i) => (
               <li key={i} className="bullet-list-item">
                 <span className="bullet-point" />
                 <span>{desc}</span>
               </li>
             ))}
           </ul>
          ) : (
            <p className="text-xl text-bea-text-primary mb-8 leading-relaxed">
              {description}
            </p>
          )}

          {/* Details (if any) */}
          {details && details.length > 0 && (
            <>
              <h3 className="text-2xl font-bold mb-4 text-bea-text-strong">Key Highlights</h3>
              <ul className="space-y-4">
                {details.map((detail, i) => (
                  <li key={i} className="bullet-list-item text-base">
                    <span className="bullet-point" style={{ background: 'var(--bea-vibrant-orange)' }} />
                    <span className="leading-relaxed">{detail}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
};
