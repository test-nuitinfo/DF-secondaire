/**
 * Vue « par la fenêtre de la navette » en CSS pur (PROVISOIRE).
 * Dehors : ciel + collines qui défilent. Dans le tunnel : obscurité + néons.
 * La vitesse de défilement suit la vitesse du train ; arrêt = animation figée.
 */
import '../three.css';

export default function ShuttleWindow({ sceneState = {} }) {
  const { inTunnel, speedKmh = 0, running, turbulence } = sceneState;
  const moving = running && speedKmh > 0;
  const dur = moving ? Math.max(0.35, 140 / speedKmh) : 1;
  return (
    <div
      className={`shuttle-window ${inTunnel ? 'is-tunnel' : 'is-outside'} ${moving ? '' : 'is-stopped'} ${turbulence ? 'is-turbulent' : ''}`}
      style={{ '--scroll-dur': `${dur}s` }}
      aria-hidden="true"
    >
      <div className="sw-layer sw-sky" />
      <div className="sw-layer sw-hills" />
      <div className="sw-layer sw-tunnel-wall" />
      <div className="sw-layer sw-lights" />
      <div className="sw-layer sw-rails" />
      <div className="sw-frame">
        <span className="sw-pane" />
        <span className="sw-pane" />
      </div>
      <span className="sw-badge">CSS · 3D bientôt</span>
    </div>
  );
}
