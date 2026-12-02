/**
 * Coupe du tunnel sous la Manche en SVG (PROVISOIRE) :
 * mer, fond marin, tracé du tunnel et position de la navette.
 */
import { BORDER_AT, UNDERSEA, depthAt } from '../../traversee/journey.js';
import '../three.css';

const W = 1000;
const SEA_Y = 70;
const yOfDepth = (d) => SEA_Y + d * 2.6;
const N = 60;
const pts = Array.from({ length: N + 1 }, (_, i) => i / N);
const tunnelPath = pts.map((p, i) => `${i ? 'L' : 'M'}${(p * W).toFixed(1)},${yOfDepth(depthAt(p)).toFixed(1)}`).join(' ');
const seabed = pts
  .filter((p) => p >= UNDERSEA.start && p <= UNDERSEA.end)
  .map((p) => `L${(p * W).toFixed(1)},${(SEA_Y + depthAt(p) * 1.15 + Math.sin(p * 40) * 3).toFixed(1)}`)
  .join(' ');
const xs = UNDERSEA.start * W;
const xe = UNDERSEA.end * W;

export default function CrossSection({ sceneState = {} }) {
  const p = Math.min(1, Math.max(0, sceneState.progress || 0));
  const tx = p * W;
  const ty = yOfDepth(depthAt(p));
  return (
    <svg className={`cross-section ${sceneState.turbulence ? 'is-turbulent' : ''}`} viewBox="0 0 1000 300" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <linearGradient id="cs-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--brand-sea)" stopOpacity="0.85" />
          <stop offset="1" stopColor="var(--brand-primary)" stopOpacity="0.9" />
        </linearGradient>
        <pattern id="cs-chalk" width="16" height="16" patternUnits="userSpaceOnUse">
          <rect width="16" height="16" fill="var(--cs-ground)" />
          <circle cx="4" cy="5" r="1.2" fill="var(--cs-ground-dot)" />
          <circle cx="12" cy="12" r="1" fill="var(--cs-ground-dot)" />
        </pattern>
      </defs>
      <rect x="0" y="0" width="1000" height="300" fill="url(#cs-chalk)" />
      <rect x="0" y="0" width="1000" height={SEA_Y - 12} fill="var(--cs-sky)" />
      <path d={`M0,${SEA_Y - 12} L${xs - 12},${SEA_Y - 12} L${xs},${SEA_Y} ${seabed} L${xe},${SEA_Y} L${xe + 12},${SEA_Y - 12} L1000,${SEA_Y - 12}`} fill="none" />
      <path d={`M${xs},${SEA_Y} ${seabed} L${xe},${SEA_Y} Z`} fill="url(#cs-sea)" />
      <path className="cs-waves" d={`M${xs},${SEA_Y} Q${xs + 20},${SEA_Y - 5} ${xs + 40},${SEA_Y} T${xs + 80},${SEA_Y} T${xs + 120},${SEA_Y}`} />
      <path d={tunnelPath} className="cs-tunnel" />
      <path d={tunnelPath} className="cs-tunnel-done" style={{ strokeDasharray: 1400, strokeDashoffset: 1400 - p * 1400 }} pathLength="1400" />
      <line x1={BORDER_AT * W} x2={BORDER_AT * W} y1="40" y2="290" className="cs-border" />
      <text x={BORDER_AT * W - 8} y="32" textAnchor="end" className="cs-label">UK</text>
      <text x={BORDER_AT * W + 8} y="32" className="cs-label">FR</text>
      <text x="12" y="30" className="cs-label cs-label--city">Folkestone</text>
      <text x="988" y="30" textAnchor="end" className="cs-label cs-label--city">Coquelles</text>
      <g transform={`translate(${tx},${ty})`} className="cs-train">
        <circle r="13" className="cs-train-halo" />
        <rect x="-11" y="-6" width="22" height="12" rx="4" />
      </g>
    </svg>
  );
}
