/**
 * ModelViewer — rendu three.js d'un modèle .glb (chargé à la demande).
 * Gère : chargement GLTF, animations (AnimationMixer), redimensionnement,
 * pause quand l'onglet est caché, nettoyage mémoire, et le hook `onUpdate`
 * pour synchroniser le modèle avec la traversée.
 */
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const resolveUrl = (src) => new URL(src, document.baseURI).href;

export default function ModelViewer({ model, sceneState }) {
  const mountRef = useRef(null);
  const stateRef = useRef(sceneState);
  stateRef.current = sceneState;
  const [error, setError] = useState(null);
  if (error) throw error; // remonte à l'ErrorBoundary → repli CSS

  useEffect(() => {
    const mount = mountRef.current;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const cam = model.camera || {};
    const camera = new THREE.PerspectiveCamera(cam.fov || 45, 1, 0.1, 1000);
    camera.position.set(...(cam.position || [0, 2, 6]));
    camera.lookAt(new THREE.Vector3(...(cam.lookAt || [0, 0, 0])));
    scene.add(new THREE.HemisphereLight(0xffffff, 0x334455, 1.2));
    const sun = new THREE.DirectionalLight(0xffffff, 1.5);
    sun.position.set(5, 10, 7);
    scene.add(sun);

    let root = null;
    let mixer = null;
    let raf = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    new GLTFLoader().load(
      resolveUrl(model.src),
      (gltf) => {
        if (disposed) return;
        root = gltf.scene;
        root.scale.setScalar(model.scale || 1);
        root.position.set(...(model.position || [0, 0, 0]));
        scene.add(root);
        if (gltf.animations?.length) {
          mixer = new THREE.AnimationMixer(root);
          const clip = (model.animation && THREE.AnimationClip.findByName(gltf.animations, model.animation)) || gltf.animations[0];
          mixer.clipAction(clip).play();
        }
      },
      undefined,
      (err) => !disposed && setError(err instanceof Error ? err : new Error(String(err))),
    );

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = mount;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();

    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (document.hidden) return;
      const dt = clock.getDelta();
      const s = stateRef.current || {};
      if (mixer) mixer.timeScale = s.running === false ? 0 : 1;
      mixer?.update(dt);
      if (root) {
        if (model.autoRotate) root.rotation.y += dt * 0.3;
        if (s.turbulence) root.position.y = (model.position?.[1] || 0) + (Math.random() - 0.5) * 0.04;
        model.onUpdate?.(root, s, THREE);
      }
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      scene.traverse((o) => {
        o.geometry?.dispose?.();
        [].concat(o.material || []).forEach((m) => {
          Object.values(m).forEach((v) => v?.isTexture && v.dispose());
          m.dispose?.();
        });
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [model]);

  return <div ref={mountRef} className="model-viewer" />;
}
