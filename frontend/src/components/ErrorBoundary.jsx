import { Component } from 'react';
import { translate } from '../i18n/I18nProvider.jsx';

/** Filet de sécurité : une erreur de rendu n'efface pas l'application. */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info);
  }
  render() {
    if (!this.state.error) return this.props.children;
    const lang = document.documentElement.lang === 'en' ? 'en' : 'fr';
    return (
      <div className="container page" role="alert" style={{ textAlign: 'center' }}>
        <h1>{translate(lang, 'errors.title')}</h1>
        <p className="muted">{translate(lang, 'errors.text')}</p>
        <button type="button" className="btn btn--primary btn--md" onClick={() => window.location.reload()}>
          {translate(lang, 'errors.reload')}
        </button>
      </div>
    );
  }
}
