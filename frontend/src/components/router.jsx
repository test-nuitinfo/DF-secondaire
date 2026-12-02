/**
 * Mini-routeur basé sur le hash (#/traversee…) :
 * aucune réécriture serveur nécessaire → fonctionne hors ligne via le SW,
 * y compris en hébergement statique.
 */
import { useEffect, useState } from 'react';

export const ROUTES = {
  HOME: '/',
  CROSSING: '/traversee',
  QUIZ: '/quiz',
  PAUSE: '/pause',
  SETTINGS: '/reglages',
};

export function currentPath() {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  return raw.split('?')[0] || '/';
}

export function navigate(path) {
  if (currentPath() === path) return;
  window.location.hash = path;
}

export function useRoute() {
  const [path, setPath] = useState(currentPath);
  useEffect(() => {
    const onChange = () => {
      setPath(currentPath());
      window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return path;
}

export function Link({ to, children, ...props }) {
  return (
    <a href={`#${to}`} {...props}>
      {children}
    </a>
  );
}
