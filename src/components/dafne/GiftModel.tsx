import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { WebGLRenderer } from 'three';
import { disposeScene } from './disposeScene';
import styles from './GiftIntro.module.css';

type Three = typeof import('three');
type RoundedBox = typeof import('three/examples/jsm/geometries/RoundedBoxGeometry.js').RoundedBoxGeometry;

interface GiftModelProps {
  children: ReactNode;
}

function initializeGift(
  THREE: Three,
  RoundedBoxGeometry: RoundedBox,
  container: HTMLElement,
  onFailure: (error: unknown) => void,
) {
  const cleanups: Array<() => void> = [];
  let active = true;

  const cleanup = () => {
    if (!active) return;
    active = false;
    for (const release of cleanups.reverse()) release();
  };

  try {
    const renderer: WebGLRenderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
    });
    const canvas = renderer.domElement;
    canvas.className = styles.giftCanvas;
    canvas.setAttribute('aria-hidden', 'true');
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(canvas);
    cleanups.push(() => {
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    });

    const scene = new THREE.Scene();
    const gift = new THREE.Group();
    scene.add(gift);
    cleanups.push(() => disposeScene(scene));

    const pink = new THREE.MeshStandardMaterial({ color: 0xe9709c, roughness: 0.72 });
    const lidPink = new THREE.MeshStandardMaterial({ color: 0xffc0cb, roughness: 0.65 });
    const ribbon = new THREE.MeshStandardMaterial({ color: 0xfff0eb, roughness: 0.58 });
    const bowPink = new THREE.MeshStandardMaterial({ color: 0xffb6c1, roughness: 0.56 });

    function box(
      width: number, height: number, depth: number,
      x: number, y: number, z: number,
      material: typeof pink,
      rounded = false,
    ) {
      const geometry = rounded
        ? new RoundedBoxGeometry(width, height, depth, 4, 0.07)
        : new THREE.BoxGeometry(width, height, depth);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      gift.add(mesh);
      return mesh;
    }

    box(1.62, 1.20, 1.34, 0, 0, 0, pink, true);
    box(1.78, 0.26, 1.50, 0, 0.70, 0, lidPink, true);
    for (const side of [-1, 1]) {
      box(0.31, 1.19, 0.016, 0, 0, side * 0.676, ribbon);
      box(0.016, 1.19, 0.31, side * 0.816, 0, 0, ribbon);
      box(0.33, 0.25, 0.016, 0, 0.70, side * 0.756, ribbon);
      box(0.016, 0.25, 0.33, side * 0.896, 0.70, 0, ribbon);
    }
    box(0.34, 0.018, 1.50, 0, 0.84, 0, ribbon);
    box(1.78, 0.019, 0.34, 0, 0.85, 0, ribbon);

    const loopGeometry = new THREE.TorusGeometry(0.28, 0.075, 12, 32);
    for (const side of [-1, 1]) {
      const loop = new THREE.Mesh(loopGeometry, bowPink);
      loop.position.set(side * 0.29, 1.07, 0);
      loop.rotation.set(-0.2, side * 0.2, side * 0.48);
      loop.scale.set(1.15, 0.72, 0.85);
      gift.add(loop);
    }
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14), ribbon);
    knot.position.set(0, 0.99, 0.07);
    knot.scale.set(1, 0.8, 0.8);
    gift.add(knot);

    scene.add(new THREE.AmbientLight(0xffffff, 1.5));
    const light = new THREE.DirectionalLight(0xffffff, 2.2);
    light.position.set(-3, 5, 6);
    scene.add(light);

    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 50);
    camera.position.set(3.4, 2.6, 5.5);
    camera.lookAt(0, 0.24, 0);

    let frame = 0;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const started = performance.now();

    function render(now: number) {
      if (!active) return;
      try {
        const progress = reducedMotion ? 1 : Math.min((now - started) / 1400, 1);
        const eased = 1 - (1 - progress) ** 3;
        gift.rotation.y = -0.35 + eased * 0.45;
        renderer.render(scene, camera);
        if (progress < 1) frame = window.requestAnimationFrame(render);
      } catch (error) {
        onFailure(error);
        cleanup();
      }
    }

    function resize() {
      const { clientWidth: width, clientHeight: height } = container;
      if (!active || !width || !height) return;
      const aspect = width / height;
      camera.left = -1.65 * aspect;
      camera.right = 1.65 * aspect;
      camera.top = 1.65;
      camera.bottom = -1.65;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(width, height, false);
      renderer.render(scene, camera);
    }

    function safeResize() {
      try {
        resize();
      } catch (error) {
        if (!active) return;
        onFailure(error);
        cleanup();
      }
    }

    function contextLost(event: Event) {
      event.preventDefault();
      onFailure(new Error('Se perdió el contexto WebGL del regalo.'));
      cleanup();
    }

    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(safeResize);
    observer?.observe(container);
    window.addEventListener('resize', safeResize);
    canvas.addEventListener('webglcontextlost', contextLost);
    cleanups.push(() => {
      observer?.disconnect();
      window.removeEventListener('resize', safeResize);
      canvas.removeEventListener('webglcontextlost', contextLost);
      window.cancelAnimationFrame(frame);
    });

    resize();
    frame = window.requestAnimationFrame(render);
    return cleanup;
  } catch (error) {
    cleanup();
    throw error;
  }
}

export default function GiftModel({ children }: GiftModelProps) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let release: (() => void) | undefined;

    async function prepareGift() {
      try {
        const [THREE, { RoundedBoxGeometry }] = await Promise.all([
          import('three'),
          import('three/examples/jsm/geometries/RoundedBoxGeometry.js'),
        ]);
        if (cancelled || !containerRef.current) return;
        release = initializeGift(THREE, RoundedBoxGeometry, containerRef.current, (error) => {
          if (cancelled) return;
          console.error('No se pudo mostrar el regalo en 3D.', error);
          setReady(false);
        });
        if (!cancelled) setReady(true);
      } catch (error) {
        if (!cancelled) console.error('No se pudo preparar el regalo en 3D.', error);
      }
    }

    void prepareGift();
    return () => {
      cancelled = true;
      release?.();
    };
  }, []);

  return (
    <span className={styles.gift} aria-hidden="true">
      <span className={styles.giftScene} ref={containerRef} />
      {!ready && children}
    </span>
  );
}
