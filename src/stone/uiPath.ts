export const STONE_BASE = '/stone';

export function isStonePath(pathname: string) {
  return pathname === STONE_BASE || pathname.startsWith(`${STONE_BASE}/`);
}

export function withStoneBase(pathname: string, path: string) {
  if (!isStonePath(pathname)) return path;
  if (path === '/') return STONE_BASE;
  return `${STONE_BASE}${path}`;
}

export function stoneHomeHash(pathname: string, id?: string) {
  const home = isStonePath(pathname) ? STONE_BASE : '/';
  return id ? `${home}#${id}` : home;
}
