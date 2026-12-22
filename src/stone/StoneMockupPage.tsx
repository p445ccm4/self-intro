import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { portfolioData } from '../data/portfolio';
import './stone-mockup.css';

const BACKGROUNDS = [
  { id: 'current', label: 'Current', note: 'Strong gold veins' },
  { id: 'soft', label: 'Soft marble', note: 'Veins stay quiet' },
  { id: 'washed', label: 'Washed stone', note: 'Pale veil over marble' },
  { id: 'quiet', label: 'Quiet stone', note: 'Almost plain, gold on frames' },
] as const;

const CARVES = [
  { id: 'current', label: 'Current', note: 'Light printed shadow' },
  { id: 'chisel', label: 'Chisel cut', note: 'Groove with a lit lip' },
  { id: 'deep', label: 'Deep recess', note: 'Darker cut into the slab' },
  { id: 'inlay', label: 'Gold inlay', note: 'Carved channel, muted gold' },
] as const;

type BackgroundId = (typeof BACKGROUNDS)[number]['id'];
type CarveId = (typeof CARVES)[number]['id'];

function isBackground(value: string | null): value is BackgroundId {
  return BACKGROUNDS.some((item) => item.id === value);
}

function isCarve(value: string | null): value is CarveId {
  return CARVES.some((item) => item.id === value);
}

export function StoneMockupPage() {
  const [params, setParams] = useSearchParams();
  const background = isBackground(params.get('bg')) ? params.get('bg')! : 'washed';
  const carve = isCarve(params.get('carve')) ? params.get('carve')! : 'chisel';
  const { personal } = portfolioData;

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-stone-bg', background);
    root.setAttribute('data-stone-carve', carve);
    return () => {
      root.removeAttribute('data-stone-bg');
      root.removeAttribute('data-stone-carve');
    };
  }, [background, carve]);

  const choose = (nextBg: BackgroundId, nextCarve: CarveId) => {
    setParams({ bg: nextBg, carve: nextCarve }, { replace: true });
  };

  return (
    <div className="stone-mock">
      <header className="stone-mock-bar glass-panel">
        <div className="stone-mock-bar-top">
          <div>
            <p className="stone-mock-kicker">Stone mockup</p>
            <h1>Background and carving</h1>
          </div>
          <Link to="/stone" className="btn btn-glass stone-mock-back">
            Back to stone
          </Link>
        </div>
        <p className="stone-mock-lead">
          Live /stone stays unchanged. Pick a plainer ground and a carved-letter treatment, then tell me the pair.
        </p>

        <fieldset>
          <legend>Background</legend>
          <div className="stone-mock-choices">
            {BACKGROUNDS.map((item) => (
              <button
                key={item.id}
                type="button"
                className="stone-mock-choice"
                aria-pressed={background === item.id}
                onClick={() => choose(item.id, carve)}
              >
                <strong>{item.label}</strong>
                <span>{item.note}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>Carving</legend>
          <div className="stone-mock-choices">
            {CARVES.map((item) => (
              <button
                key={item.id}
                type="button"
                className="stone-mock-choice"
                aria-pressed={carve === item.id}
                onClick={() => choose(background, item.id)}
              >
                <strong>{item.label}</strong>
                <span>{item.note}</span>
              </button>
            ))}
          </div>
        </fieldset>
      </header>

      <section className="stone-mock-preview glass-panel">
        <h1 className="solar-on-white">{personal.name}</h1>
        <h2>{personal.title}</h2>
        <p>{personal.summary}</p>
        <p className="stone-mock-meta">The Bank of East Asia Limited · September 2026</p>
      </section>

      <section className="stone-mock-card card">
        <p className="stone-mock-meta">Sep 2026 – Now</p>
        <h3>Manager</h3>
        <p>Research and development of Agentic AI Solutions within a strict compliance environment.</p>
      </section>

      <section className="stone-mock-compare">
        <h2>Carving samples</h2>
        <div className="stone-mock-specimens">
          {CARVES.map((item) => (
            <button
              key={item.id}
              type="button"
              className="glass-panel stone-mock-specimen"
              data-carve={item.id}
              aria-pressed={carve === item.id}
              onClick={() => choose(background, item.id)}
            >
              <span>{item.label}</span>
              <strong>CHAN CHUN MING</strong>
              <em>刻字 · {item.note}</em>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
