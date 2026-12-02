/**
 * <ModelSlot name="crossing" sceneState={…} />
 * Emplacement réutilisable pour une animation : affiche le modèle .glb d'Aida
 * s'il est déclaré dans modelRegistry.js et que WebGL est disponible, sinon
 * l'animation CSS provisoire. La librairie three.js n'est chargée (lazy) que
 * si un modèle est réellement déclaré.
 */
import { Component, Suspense, lazy } from 'react';
import { getModel } from './modelRegistry.js';
import { supportsWebGL } from './webgl.js';
import { FALLBACKS } from './fallbacks/index.js';

const ModelViewer = lazy(() => import('./ModelViewer.jsx'));

class ModelErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err) {
    console.warn('[three] échec du modèle, repli CSS', err);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export default function ModelSlot({ name, sceneState = {}, className = '', label }) {
  const model = getModel(name);
  const Fallback = FALLBACKS[model.fallback] || FALLBACKS['shuttle-window'];
  const fallback = <Fallback sceneState={sceneState} />;
  const use3D = Boolean(model.src) && supportsWebGL();

  return (
    <div className={`model-slot ${className}`} role="img" aria-label={label}>
      {use3D ? (
        <ModelErrorBoundary fallback={fallback}>
          <Suspense fallback={fallback}>
            <ModelViewer model={model} sceneState={sceneState} />
          </Suspense>
        </ModelErrorBoundary>
      ) : (
        fallback
      )}
    </div>
  );
}
