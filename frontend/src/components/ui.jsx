/**
 * Composants UI réutilisables et personnalisables (via tokens CSS).
 */
import Icon from './Icon.jsx';
import './ui.css';

export function Button({ variant = 'primary', size = 'md', icon, iconRight, block, className = '', children, as: As = 'button', ...props }) {
  const cls = `btn btn--${variant} btn--${size} ${block ? 'btn--block' : ''} ${className}`.trim();
  return (
    <As className={cls} {...(As === 'button' ? { type: 'button' } : {})} {...props}>
      {icon && <span className="btn__icon"><Icon name={icon} /></span>}
      {children && <span>{children}</span>}
      {iconRight && <span className="btn__icon"><Icon name={iconRight} /></span>}
    </As>
  );
}

export function Card({ title, icon, actions, className = '', children, ...props }) {
  return (
    <section className={`card ${className}`} {...props}>
      {(title || actions) && (
        <header className="card__header">
          {icon && <span className="card__icon"><Icon name={icon} /></span>}
          {title && <h2 className="card__title">{title}</h2>}
          {actions && <div className="card__actions">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

export function Stat({ icon, label, value, unit, hint }) {
  return (
    <div className="stat">
      {icon && <span className="stat__icon"><Icon name={icon} /></span>}
      <div>
        <div className="stat__value">
          {value}
          {unit && <small> {unit}</small>}
        </div>
        <div className="stat__label">{label}</div>
        {hint && <div className="stat__hint">{hint}</div>}
      </div>
    </div>
  );
}

/** Groupe de boutons radio stylés (choix exclusif) */
export function Segmented({ label, value, options, onChange, name }) {
  return (
    <fieldset className="segmented">
      {label && <legend className="segmented__legend">{label}</legend>}
      <div className="segmented__options">
        {options.map((o) => (
          <label key={o.value} className={`segmented__option ${value === o.value ? 'is-active' : ''}`}>
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            {o.icon && <Icon name={o.icon} size={18} />}
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Badge({ tone = 'neutral', children }) {
  return <span className={`badge badge--${tone}`}>{children}</span>;
}
