/**
 * Logo — LOGO TEMPORAIRE.
 * Quand Fatu livre son logo : importer son fichier et le passer à LOGO_SRC,
 *   ex. import logo from '../../design/logo.svg'; export const LOGO_SRC = logo;
 * Le composant affichera alors <img src={LOGO_SRC}> automatiquement.
 */
export const LOGO_SRC = null;

export default function Logo({ size = 36, withText = true, title }) {
  return (
    <span className="logo" style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      {LOGO_SRC ? (
        <img src={LOGO_SRC} alt="" width={size} height={size} />
      ) : (
        <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
          <rect width="64" height="64" rx="16" fill="var(--brand-primary)" />
          <path d="M0 24 Q8 21 16 24 T32 24 T48 24 T64 24 V29 H0Z" fill="var(--brand-sea)" opacity=".6" />
          <path d="M12 52 V42 a20 20 0 0 1 40 0 V52" fill="none" stroke="var(--brand-accent)" strokeWidth="4.5" strokeLinecap="round" />
          <rect x="20" y="41" width="24" height="9" rx="3" fill="#fff" />
        </svg>
      )}
      {withText && <span className="logo__text">{title}</span>}
    </span>
  );
}
