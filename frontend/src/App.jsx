/**
 * App — composition des fournisseurs et routage.
 * Ordre : I18n → Notifications → Réglages → Connexion → Traversée → UI
 */
import { useEffect, useState } from 'react';
import { I18nProvider, useI18n } from './i18n/I18nProvider.jsx';
import { NotificationsProvider, useNotifications } from './components/NotificationsProvider.jsx';
import { SettingsProvider, useSettings } from './components/SettingsProvider.jsx';
import { ConnectionProvider } from './offline/ConnectionProvider.jsx';
import { TraverseeProvider, useTraversee } from './traversee/TraverseeProvider.jsx';
import { registerServiceWorker, applyUpdate } from './offline/registerSW.js';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import Header, { BottomNav } from './components/Header.jsx';
import { Link, ROUTES, useRoute } from './components/router.jsx';
import HomePage from './components/HomePage.jsx';
import SettingsPage from './components/SettingsPage.jsx';
import TraverseePage from './traversee/TraverseePage.jsx';
import PausePage from './traversee/PausePage.jsx';
import QuizPage from './game/QuizPage.jsx';
import './components/layout.css';

const PAGES = {
  [ROUTES.HOME]: HomePage,
  [ROUTES.CROSSING]: TraverseePage,
  [ROUTES.QUIZ]: QuizPage,
  [ROUTES.PAUSE]: PausePage,
  [ROUTES.SETTINGS]: SettingsPage,
};

/** Thème : sombre automatique pendant le passage dans le tunnel. */
function ThemeController() {
  const { themeMode } = useSettings();
  const { inTunnel } = useTraversee();
  const theme = themeMode === 'auto' ? (inTunnel ? 'dark' : 'light') : themeMode;
  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.theme === theme) return undefined;
    root.classList.add('theme-transition');
    root.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0a1018' : '#0b3a6f');
    const id = setTimeout(() => root.classList.remove('theme-transition'), 700);
    return () => clearTimeout(id);
  }, [theme]);
  return null;
}

/** Notifications liées au Service Worker (prêt hors ligne / mise à jour). */
function ServiceWorkerNotifier() {
  const { notify } = useNotifications();
  const { t } = useI18n();
  useEffect(() => {
    registerServiceWorker({
      onReady: () => notify({ title: t('events.offline_ready.title'), body: t('events.offline_ready.body'), level: 'success', icon: 'download' }),
      onUpdate: (reg) => notify({
        title: t('events.update_ready.title'), body: t('events.update_ready.body'), level: 'info', icon: 'sync', timeout: 0,
        action: { label: t('events.reload'), onClick: () => applyUpdate(reg) },
      }),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

function NotFound() {
  const { t } = useI18n();
  return (
    <div className="page container" style={{ textAlign: 'center' }}>
      <h1>{t('errors.notFound')}</h1>
      <Link to={ROUTES.HOME}>{t('errors.goHome')}</Link>
    </div>
  );
}

function Shell() {
  const path = useRoute();
  const { t } = useI18n();
  const Page = PAGES[path] || NotFound;
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (
    <div className="app-shell" data-ready={mounted || undefined}>
      <a href="#main" className="skip-link" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>{t('app.skip')}</a>
      <ThemeController />
      <ServiceWorkerNotifier />
      <Header path={path} />
      <main id="main" className="app-main" tabIndex={-1}>
        <ErrorBoundary key={path}>
          <Page />
        </ErrorBoundary>
      </main>
      <footer className="app-footer">
        <div className="container">Nuit de l’Info · Défi Getlink Eurotunnel — {t('app.tagline')}</div>
      </footer>
      <BottomNav path={path} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <I18nProvider>
        <NotificationsProvider>
          <SettingsProvider>
            <ConnectionProvider>
              <TraverseeProvider>
                <Shell />
              </TraverseeProvider>
            </ConnectionProvider>
          </SettingsProvider>
        </NotificationsProvider>
      </I18nProvider>
    </ErrorBoundary>
  );
}
