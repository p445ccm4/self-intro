import { useEffect, useLayoutEffect, type ReactNode } from 'react';
import './stone.css';

const SURFACE_SELECTOR = [
  '.glass-panel',
  '.card',
  '.section-card',
  '.btn',
  '.hero-corner-btn',
  '.journey-toggle',
].join(', ');

function depthOf(el: Element) {
  if (el.classList.contains('journey-toggle')) return -8;
  if (el.classList.contains('btn') || el.classList.contains('hero-corner-btn')) {
    return el.classList.contains('btn-solar') ? 10 : 6;
  }
  return 8;
}

function syncStone() {
  const root = document.documentElement;
  const tile = Math.max(window.innerWidth, 720);
  root.style.setProperty('--stone-tile', `${tile}px`);

  const viewDistance = window.innerHeight * 1.45;
  const scrollX = window.scrollX;
  const scrollY = window.scrollY;
  const pageHeight = `${document.documentElement.scrollHeight}px`;
  document.querySelectorAll<HTMLElement>('.stone-rough, .stone-veins').forEach((layer) => {
    layer.style.height = pageHeight;
  });

  document.querySelectorAll<HTMLElement>(SURFACE_SELECTOR).forEach((el) => {
    const rect = el.getBoundingClientRect();
    const docX = rect.left + scrollX;
    const docY = rect.top + scrollY;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const angleX = Math.atan((cx - window.innerWidth / 2) / viewDistance);
    const angleY = Math.atan((cy - window.innerHeight / 2) / viewDistance);
    const depth = depthOf(el);
    const shiftX = depth * 0.28 + depth * Math.tan(angleX) * 0.7;
    const shiftY = depth * 0.18 + depth * Math.tan(angleY) * 0.7;
    const viewY = (cy - window.innerHeight / 2) / window.innerHeight;
    const lx = -1 + Math.tan(angleX) * 0.28;
    const ly = -1.15 + Math.tan(angleY) * 0.42;
    const shine = 158 + viewY * 12;
    const stonePos = `${(-docX + shiftX).toFixed(2)}px ${(-docY + shiftY).toFixed(2)}px`;

    el.style.backgroundPosition = `0 0, ${stonePos}, ${stonePos}`;
    el.style.setProperty('--shine', `${shine.toFixed(2)}deg`);
    el.style.setProperty('--lx', lx.toFixed(3));
    el.style.setProperty('--ly', ly.toFixed(3));

    if (depth < 0) {
      el.style.boxShadow = [
        `inset ${(-lx * 3.2).toFixed(2)}px ${(-ly * 3.6).toFixed(2)}px 14px rgb(36 30 24 / 0.22)`,
        `inset ${(lx * 2).toFixed(2)}px ${(ly * 2.2).toFixed(2)}px 0 rgb(255 255 255 / 0.58)`,
      ].join(', ');
      return;
    }

    const thick = el.classList.contains('btn') || el.classList.contains('hero-corner-btn') ? 3 : 5;
    el.style.boxShadow = [
      `inset ${(lx * 1.4).toFixed(2)}px ${(ly * 1.4).toFixed(2)}px 0 rgb(255 255 255 / 0.86)`,
      `inset ${(-lx * 1.5).toFixed(2)}px ${(-ly * 1.5).toFixed(2)}px 0 rgb(64 56 46 / 0.18)`,
      `${(-lx * thick * 0.7).toFixed(2)}px ${(-ly * thick * 0.82).toFixed(2)}px 0 rgb(156 148 136 / 0.72)`,
      `${(-lx * (thick * 0.7 + 4)).toFixed(2)}px ${(-ly * (thick * 0.82 + 6)).toFixed(2)}px 14px rgb(36 30 24 / 0.16)`,
    ].join(', ');
  });
}

export function StoneShell({ children }: { children: ReactNode }) {
  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-ui', 'stone');
    if (!document.getElementById('stone-fonts')) {
      const link = document.createElement('link');
      link.id = 'stone-fonts';
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&display=swap';
      document.head.appendChild(link);
    }
    return () => {
      document.documentElement.removeAttribute('data-ui');
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    let ticking = false;

    const requestSync = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        syncStone();
        ticking = false;
      });
    };

    syncStone();
    const settle = window.setTimeout(syncStone, 450);
    window.addEventListener('scroll', requestSync, { passive: true });
    window.addEventListener('resize', requestSync);

    return () => {
      window.clearTimeout(settle);
      window.removeEventListener('scroll', requestSync);
      window.removeEventListener('resize', requestSync);
      root.style.removeProperty('--stone-tile');
    };
  }, []);

  return (
    <>
      <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
        <filter id="stone-grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="4" seed="4" stitchTiles="stitch" result="fine" />
          <feTurbulence type="fractalNoise" baseFrequency="0.28" numOctaves="3" seed="9" stitchTiles="stitch" result="coarse" />
          <feBlend in="fine" in2="coarse" mode="multiply" result="grain" />
          <feColorMatrix in="grain" type="saturate" values="0" />
        </filter>
      </svg>
      <div className="stone-veins" aria-hidden="true" />
      <div className="stone-rough" aria-hidden="true" />
      {children}
    </>
  );
}
