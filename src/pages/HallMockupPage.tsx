import { useEffect, useMemo, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FileText, Github, Linkedin, Mail, MessageCircle } from 'lucide-react';
import { portfolioData } from '../data/portfolio';
import './hall-mockup.css';

type HallStyle = 'marble' | 'jade' | 'plaques' | 'name' | 'monolith' | 'heaven' | 'relief';

const STYLES: { id: HallStyle; label: string; note: string }[] = [
  {
    id: 'marble',
    label: '1 白雲石',
    note: '冷白石牆，姓名與區塊標題凹刻填金。內文保持平面墨色。',
  },
  {
    id: 'jade',
    label: '2 白玉',
    note: '暖乳白玉，標題微微浮雕，金色只做細邊與分隔。',
  },
  {
    id: 'plaques',
    label: '3 石牌',
    note: '內容放在微凸石牌上，標題淺刻，內文最易讀。',
  },
  {
    id: 'name',
    label: '4 只刻姓名',
    note: '只有姓名做金色雕刻，其餘文字全部平面。',
  },
  {
    id: 'monolith',
    label: '5 整塊石',
    note: '整頁是同一塊白雲石，內容凹刻在石面上。捲動時石紋與內容一起移動。',
  },
  {
    id: 'heaven',
    label: '6 天堂石',
    note: '背景是白濛濛的天空，每個區塊都是獨立的一塊石。',
  },
  {
    id: 'relief',
    label: '7 立體石',
    note: '沿用原本版面，但石邊不規則，左上受光、右下陰影，立體感更強。',
  },
];

const isHallStyle = (value: string | null): value is HallStyle =>
  !!value && STYLES.some((style) => style.id === value);

const JOURNEY = [
  portfolioData.experience[0],
  portfolioData.experience[1],
  portfolioData.experience[2],
].filter(Boolean);

const SKILLS = [
  ...portfolioData.skills.genAI.slice(0, 3),
  ...portfolioData.skills.web.slice(0, 2),
  portfolioData.skills.mlOps[0],
];

export const HallMockupPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const param = searchParams.get('style');
  const style: HallStyle = isHallStyle(param) ? param : 'marble';
  const active = useMemo(() => STYLES.find((item) => item.id === style)!, [style]);
  const { personal } = portfolioData;
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isHallStyle(param)) {
      setSearchParams({ style }, { replace: true });
    }
  }, [param, setSearchParams, style]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const syncHeight = () => {
      root.style.setProperty('--hall-page-h', `${root.scrollHeight}px`);
    };
    syncHeight();
    const observer = new ResizeObserver(syncHeight);
    observer.observe(root);
    return () => observer.disconnect();
  }, [style]);

  useEffect(() => {
    const id = 'hall-mockup-fonts';
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700&family=Source+Sans+3:wght@400;600;700&display=swap';
    document.head.appendChild(link);
  }, []);

  return (
    <div className="hall-root" data-style={style} ref={rootRef}>
      <div className="hall-wall" aria-hidden />
      <svg className="hall-grain" aria-hidden>
        <filter id="hall-marble-noise">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="4" seed="7" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <filter id="hall-marble-vein">
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.045" numOctaves="3" seed="3" stitchTiles="stitch" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0.38
                    0 0 0 0 0.35
                    0 0 0 0 0.31
                    0 0 0 0.78 0"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#hall-marble-vein)" />
        <rect width="100%" height="100%" filter="url(#hall-marble-noise)" opacity="0.35" />
      </svg>
      {(style === 'marble' || style === 'name') && (
        <svg className="hall-crack hall-crack-a" viewBox="0 0 40 80" aria-hidden>
          <path d="M28 0 C30 14, 18 22, 24 36 C28 46, 16 54, 22 78" />
        </svg>
      )}
      {style === 'marble' && (
        <svg className="hall-crack hall-crack-b" viewBox="0 0 40 80" aria-hidden>
          <path d="M6 8 C16 18, 10 30, 20 40 C26 48, 14 58, 22 72" />
        </svg>
      )}
      {style === 'jade' && (
        <>
          <svg className="hall-crack hall-crack-c" viewBox="0 0 40 80" aria-hidden>
            <path d="M4 12 C14 16, 10 28, 20 34 C28 40, 18 50, 26 64" />
          </svg>
          <svg className="hall-crack hall-crack-d" viewBox="0 0 40 80" aria-hidden>
            <path d="M30 6 C22 18, 28 28, 18 40 C12 48, 24 58, 16 74" />
          </svg>
        </>
      )}
      {style === 'plaques' && (
        <svg className="hall-crack hall-crack-c" viewBox="0 0 40 80" aria-hidden>
          <path d="M8 4 C16 14, 10 24, 18 34" />
        </svg>
      )}
      {style === 'name' && (
        <svg className="hall-crack hall-crack-b" viewBox="0 0 40 80" aria-hidden>
          <path d="M10 20 C18 28, 12 38, 20 48" />
        </svg>
      )}
      {(style === 'monolith' || style === 'relief') && (
        <svg className="hall-crack hall-crack-a" viewBox="0 0 40 80" aria-hidden>
          <path d="M26 2 C28 16, 16 24, 22 40 C26 50, 14 58, 20 76" />
        </svg>
      )}
      {style === 'heaven' && (
        <svg className="hall-crack hall-crack-d" viewBox="0 0 40 80" aria-hidden>
          <path d="M28 8 C20 18, 26 30, 16 42" />
        </svg>
      )}

      <div className="hall-shell">
        <div className="hall-toolbar">
          <div className="hall-nav">
            <Link to="/" className="hall-link">
              正式站
            </Link>
            <Link to="/mockup" className="hall-link">
              玻璃實驗室
            </Link>
          </div>
          <div className="hall-nav" role="group" aria-label="石材方案">
            {STYLES.map((item) => (
              <button
                key={item.id}
                type="button"
                className="hall-chip"
                aria-pressed={style === item.id}
                onClick={() => setSearchParams({ style: item.id })}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <p className="hall-note">{active.note}</p>

        <section className="hall-plaque hall-hero">
          <h1 className="hall-name">{personal.name}</h1>
          <div className="hall-rule" aria-hidden />
          <p className="hall-role">{personal.title}</p>
          <p className="hall-summary">{personal.summary}</p>
          <div className="hall-actions">
            <a href={`mailto:${personal.email}`} className="hall-icon-btn" aria-label="Email" title="Email">
              <Mail size={16} />
            </a>
            <a
              href={personal.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="hall-icon-btn"
              aria-label="LinkedIn"
              title="LinkedIn"
            >
              <Linkedin size={16} />
            </a>
            <a
              href={personal.github}
              target="_blank"
              rel="noopener noreferrer"
              className="hall-icon-btn"
              aria-label="GitHub"
              title="GitHub"
            >
              <Github size={16} />
            </a>
            <a
              href={personal.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="hall-icon-btn"
              aria-label="WhatsApp"
              title="WhatsApp"
            >
              <MessageCircle size={16} />
            </a>
            <a
              href={personal.resume}
              target="_blank"
              rel="noopener noreferrer"
              download
              className="hall-icon-btn"
              aria-label="Resume"
              title="Resume"
            >
              <FileText size={16} />
            </a>
          </div>
        </section>

        <section className="hall-section">
          <h2 className="hall-section-title">My Journey</h2>
          <div className="hall-cards">
            {JOURNEY.map((item) => (
              <article key={item.id} className="hall-plaque hall-card">
                <p className="hall-card-kicker">{item.period}</p>
                <h3>{item.role}</h3>
                <p>{item.company}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="hall-section">
          <h2 className="hall-section-title">Skills</h2>
          <div className="hall-plaque hall-skills-wrap">
            <div className="hall-skills">
              {SKILLS.map((skill) => (
                <span key={skill} className="hall-skill">
                  {skill}
                </span>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
