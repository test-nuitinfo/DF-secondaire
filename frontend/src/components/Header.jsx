import Logo from './Logo.jsx';
import Icon from './Icon.jsx';
import ConnectionIndicator from './ConnectionIndicator.jsx';
import { Link, ROUTES } from './router.jsx';
import { useI18n } from '../i18n/I18nProvider.jsx';

export const NAV_ITEMS = [
  { to: ROUTES.HOME, key: 'home', icon: 'home' },
  { to: ROUTES.CROSSING, key: 'crossing', icon: 'train' },
  { to: ROUTES.QUIZ, key: 'quiz', icon: 'quiz' },
  { to: ROUTES.PAUSE, key: 'pause', icon: 'heart' },
  { to: ROUTES.SETTINGS, key: 'settings', icon: 'settings' },
];

export default function Header({ path }) {
  const { t, lang, setMode } = useI18n();
  return (
    <header className="app-header">
      <div className="container app-header__inner">
        <Link to={ROUTES.HOME} className="app-header__brand" aria-label={t('app.title')}>
          <Logo size={36} title={t('app.title')} />
        </Link>
        <nav className="app-nav" aria-label={t('nav.menu')}>
          {NAV_ITEMS.map((n) => (
            <Link key={n.to} to={n.to} className={`app-nav__link ${path === n.to ? 'is-active' : ''}`} aria-current={path === n.to ? 'page' : undefined}>
              <Icon name={n.icon} size={18} /> {t(`nav.${n.key}`)}
            </Link>
          ))}
        </nav>
        <div className="app-header__tools">
          <ConnectionIndicator />
          <button
            type="button"
            className="lang-switch"
            onClick={() => setMode(lang === 'fr' ? 'en' : 'fr')}
            aria-label={lang === 'fr' ? 'Switch to English' : 'Passer en français'}
            title={lang === 'fr' ? 'English' : 'Français'}
          >
            {lang === 'fr' ? 'EN' : 'FR'}
          </button>
        </div>
      </div>
    </header>
  );
}

export function BottomNav({ path }) {
  const { t } = useI18n();
  return (
    <nav className="bottom-nav" aria-label={t('nav.menu')}>
      {NAV_ITEMS.map((n) => (
        <Link key={n.to} to={n.to} className={`bottom-nav__link ${path === n.to ? 'is-active' : ''}`} aria-current={path === n.to ? 'page' : undefined}>
          <Icon name={n.icon} size={22} />
          <span>{t(`nav.${n.key}`)}</span>
        </Link>
      ))}
    </nav>
  );
}
