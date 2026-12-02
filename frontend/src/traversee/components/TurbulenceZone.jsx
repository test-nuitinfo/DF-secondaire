/** Fait trembler son contenu pendant les remous (animation CSS, respecte prefers-reduced-motion). */
export default function TurbulenceZone({ turbulence, children, className = '' }) {
  const cls = turbulence ? (turbulence.intensity === 'strong' ? 'is-shaking-strong' : 'is-shaking') : '';
  return (
    <div className={`${className} ${cls}`.trim()} data-turbulence={turbulence ? turbulence.intensity : undefined}>
      {children}
    </div>
  );
}
