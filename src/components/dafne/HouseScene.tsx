import { useEffect, useId, useRef, useState } from 'react';
import type { WebGLRenderer } from 'three';
import { disposeScene } from './disposeScene';
import type { HouseTarget, Room } from './types';
import styles from './HouseScene.module.css';

type Three = typeof import('three');
type OrbitControlsConstructor =
  typeof import('three/examples/jsm/controls/OrbitControls.js').OrbitControls;
type HouseFactory = typeof import('./HouseModel').createHouse;
type HouseTargetResolver = typeof import('./HouseModel').resolveHouseTarget;
type SceneStatus = 'loading' | 'ready' | 'error';
type DialogView = 'menu' | 'rabbit' | 'cat';
type LabeledTarget = 'cat' | 'rabbit' | 'bin';

const INSTAGRAM_URL = 'https://www.instagram.com/sheneyby2010_/';

function isOutsideDialog(dialog: HTMLDialogElement, x: number, y: number) {
  const { left, right, top, bottom } = dialog.getBoundingClientRect();
  return x < left || x > right || y < top || y > bottom;
}

interface HouseSceneProps {
  onOpenRoom: (room: Room) => void;
}

function initializeScene(
  THREE: Three,
  OrbitControls: OrbitControlsConstructor,
  createHouse: HouseFactory,
  resolveHouseTarget: HouseTargetResolver,
  container: HTMLElement,
  markers: Record<LabeledTarget, HTMLElement>,
  onTarget: (target: HouseTarget) => void,
  onHover: (target: HouseTarget | null) => void,
  onFailure: (error: unknown) => void,
) {
  const cleanups: Array<() => void> = [];
  let active = true;

  const cleanup = () => {
    if (!active) return;
    active = false;
    for (const release of cleanups.reverse()) {
      try {
        release();
      } catch (error) {
        console.warn('No se pudo liberar un recurso de la casita.', error);
      }
    }
  };

  try {
    const renderer: WebGLRenderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
    });
    const canvas = renderer.domElement;
    canvas.className = styles.canvas;
    canvas.setAttribute('aria-hidden', 'true');
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    cleanups.push(() => {
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    });
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const house = new THREE.Group();
    scene.add(house);
    cleanups.push(() => disposeScene(scene));
    const { doors, cat, rabbit, bin } = createHouse(THREE, house);
    const actorMarkers = [
      { target: 'cat', object: cat, element: markers.cat, pointY: 0.68, pointZ: 0.02, anchorY: 1.08 },
      { target: 'rabbit', object: rabbit, element: markers.rabbit, pointY: 0.61, pointZ: 0.02, anchorY: 1.38 },
      { target: 'bin', object: bin, element: markers.bin, pointY: 0.4, pointZ: 0, anchorY: 0.9 },
    ] as const;
    cleanups.push(() => {
      actorMarkers.forEach(({ element }) => {
        element.style.visibility = 'hidden';
      });
    });

    scene.add(new THREE.AmbientLight(0xffffff, 1.4));
    const sunlight = new THREE.DirectionalLight(0xffffff, 1.6);
    sunlight.position.set(-5, 9, 8);
    sunlight.target.position.set(0, 2, 0);
    sunlight.castShadow = true;
    sunlight.shadow.mapSize.set(1024, 1024);
    sunlight.shadow.camera.left = -7;
    sunlight.shadow.camera.right = 7;
    sunlight.shadow.camera.top = 8;
    sunlight.shadow.camera.bottom = -6;
    sunlight.shadow.camera.near = 0.5;
    sunlight.shadow.camera.far = 24;
    sunlight.shadow.normalBias = 0.025;
    scene.add(sunlight, sunlight.target);
    cleanups.push(() => sunlight.shadow.dispose());
    renderer.shadowMap.needsUpdate = true;

    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    const controls = new OrbitControls(camera, canvas);
    cleanups.push(() => controls.dispose());
    controls.target.set(0, 1.85, 0);
    controls.cursor.copy(controls.target);
    controls.maxTargetRadius = 0.85;
    controls.minPolarAngle = Math.PI * 0.13;
    controls.maxPolarAngle = Math.PI * 0.53;
    controls.enableDamping = false;
    controls.enablePan = true;
    controls.panSpeed = 0.45;
    controls.zoomSpeed = 0.7;
    controls.rotateSpeed = 0.75;
    camera.position
      .set(0.35, 0.28, 1)
      .normalize()
      .multiplyScalar(12)
      .add(controls.target);
    controls.update();

    let renderFrame = 0;
    let hoverFrame = 0;
    let doorFrame = 0;
    let lastFitDistance = 0;
    let hovered: HouseTarget | null = null;
    let hoverPosition: { x: number; y: number } | null = null;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const actorPoint = new THREE.Vector3();
    const actorAnchor = new THREE.Vector3();
    const pointerIds = new Set<number>();
    let gesture: { id: number; x: number; y: number; dragged: boolean } | null = null;

    function fail(error: unknown) {
      if (!active) return;
      onFailure(error);
      cleanup();
    }

    function requestRender() {
      if (!active || renderFrame) return;
      renderFrame = window.requestAnimationFrame(() => {
        renderFrame = 0;
        if (!active) return;
        try {
          renderer.render(scene, camera);
          updateActorMarkers();
        } catch (error) {
          fail(error);
        }
      });
    }

    function updateActorMarkers() {
      for (const { target, object, element, pointY, pointZ, anchorY } of actorMarkers) {
        actorPoint.set(0, pointY, pointZ);
        object.localToWorld(actorPoint);
        actorPoint.project(camera);

        if (
          Math.abs(actorPoint.x) > 1 || Math.abs(actorPoint.y) > 1 ||
          actorPoint.z < -1 || actorPoint.z > 1
        ) {
          element.style.visibility = 'hidden';
          continue;
        }

        pointer.set(actorPoint.x, actorPoint.y);
        raycaster.setFromCamera(pointer, camera);
        const hit = raycaster.intersectObject(house, true)[0]?.object ?? null;
        if (resolveHouseTarget(hit, house) !== target) {
          element.style.visibility = 'hidden';
          continue;
        }

        actorAnchor.set(0, anchorY, 0);
        object.localToWorld(actorAnchor);
        actorAnchor.project(camera);
        const x = (actorAnchor.x + 1) * container.clientWidth / 2;
        const y = (1 - actorAnchor.y) * container.clientHeight / 2;
        element.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -100%)`;
        element.style.visibility = 'visible';
      }
    }

    function resize() {
      if (!active) return;
      const { clientWidth: width, clientHeight: height } = container;
      if (!width || !height) return;

      const aspect = width / height;
      const visibleHeight = Math.max(8.8, 8.6 / aspect);
      const fitDistance = visibleHeight / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
      const offset = camera.position.clone().sub(controls.target);
      offset.setLength(lastFitDistance ? offset.length() * fitDistance / lastFitDistance : fitDistance);
      camera.position.copy(controls.target).add(offset);
      lastFitDistance = fitDistance;
      controls.minDistance = fitDistance * 0.68;
      controls.maxDistance = fitDistance * 1.65;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(width, height, false);
      controls.update();
      requestRender();
    }

    function safeResize() {
      try {
        resize();
      } catch (error) {
        fail(error);
      }
    }

    function targetAt(x: number, y: number): HouseTarget | null {
      const bounds = canvas.getBoundingClientRect();
      if (
        !bounds.width || !bounds.height ||
        x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom
      ) {
        return null;
      }

      pointer.set(
        ((x - bounds.left) / bounds.width) * 2 - 1,
        -((y - bounds.top) / bounds.height) * 2 + 1,
      );
      scene.updateMatrixWorld(true);
      camera.updateMatrixWorld();
      raycaster.setFromCamera(pointer, camera);
      const firstHit = raycaster.intersectObject(house, true)[0]?.object ?? null;
      return resolveHouseTarget(firstHit, house);
    }

    function updateHover(target: HouseTarget | null) {
      canvas.style.cursor = target ? 'pointer' : 'grab';
      if (hovered !== target) {
        hovered = target;
        onHover(target);
      }
    }

    function pointerDown(event: PointerEvent) {
      pointerIds.add(event.pointerId);
      if (pointerIds.size === 1 && (event.pointerType === 'touch' || event.button === 0)) {
        gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, dragged: false };
      } else if (gesture) {
        gesture.dragged = true;
      }
    }

    function pointerMove(event: PointerEvent) {
      if (gesture && gesture.id === event.pointerId) {
        if (Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) > 9) {
          gesture.dragged = true;
        }
        return;
      }
      if (pointerIds.size || event.pointerType !== 'mouse') return;
      hoverPosition = { x: event.clientX, y: event.clientY };
      if (hoverFrame) return;
      hoverFrame = window.requestAnimationFrame(() => {
        hoverFrame = 0;
        if (active && hoverPosition) updateHover(targetAt(hoverPosition.x, hoverPosition.y));
      });
    }

    function pointerUp(event: PointerEvent) {
      pointerIds.delete(event.pointerId);
      if (!gesture || gesture.id !== event.pointerId) return;
      const completed = gesture;
      gesture = null;
      const distance = Math.hypot(event.clientX - completed.x, event.clientY - completed.y);
      if (completed.dragged || distance > 9 || pointerIds.size) return;

      const target = targetAt(event.clientX, event.clientY);
      if (target) onTarget(target);
    }

    function pointerCancel(event: PointerEvent) {
      pointerIds.delete(event.pointerId);
      if (gesture) gesture.dragged = true;
      if (gesture?.id === event.pointerId) gesture = null;
    }

    function pointerLeave() {
      hoverPosition = null;
      window.cancelAnimationFrame(hoverFrame);
      hoverFrame = 0;
      if (!pointerIds.size) updateHover(null);
    }

    function contextLost(event: Event) {
      event.preventDefault();
      fail(new Error('Se perdió el contexto WebGL de la casita.'));
    }

    let observer: ResizeObserver | null = null;
    cleanups.push(() => {
      controls.removeEventListener('change', requestRender);
      canvas.removeEventListener('pointerdown', pointerDown);
      canvas.removeEventListener('pointermove', pointerMove);
      canvas.removeEventListener('pointerup', pointerUp);
      canvas.removeEventListener('pointercancel', pointerCancel);
      canvas.removeEventListener('lostpointercapture', pointerCancel);
      canvas.removeEventListener('pointerleave', pointerLeave);
      canvas.removeEventListener('webglcontextlost', contextLost);
      window.removeEventListener('resize', safeResize);
      observer?.disconnect();
      window.cancelAnimationFrame(renderFrame);
      window.cancelAnimationFrame(hoverFrame);
      window.cancelAnimationFrame(doorFrame);
    });
    controls.addEventListener('change', requestRender);
    canvas.addEventListener('pointerdown', pointerDown);
    canvas.addEventListener('pointermove', pointerMove);
    canvas.addEventListener('pointerup', pointerUp);
    canvas.addEventListener('pointercancel', pointerCancel);
    canvas.addEventListener('lostpointercapture', pointerCancel);
    canvas.addEventListener('pointerleave', pointerLeave);
    canvas.addEventListener('webglcontextlost', contextLost);
    window.addEventListener('resize', safeResize);
    observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(safeResize);
    observer?.observe(container);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reducedMotion) {
      doors.forEach((door) => door.scale.setScalar(0.88));
    }
    resize();
    if (!reducedMotion) {
      const started = performance.now();
      const revealDoors = (now: number) => {
        if (!active) return;
        const progress = Math.min((now - started) / 500, 1);
        const eased = 1 - (1 - progress) ** 3;
        doors.forEach((door) => door.scale.setScalar(0.88 + eased * 0.12));
        if (progress === 1) renderer.shadowMap.needsUpdate = true;
        requestRender();
        if (progress < 1) doorFrame = window.requestAnimationFrame(revealDoors);
      };
      doorFrame = window.requestAnimationFrame(revealDoors);
    }
    return cleanup;
  } catch (error) {
    cleanup();
    throw error;
  }
}

export default function HouseScene({ onOpenRoom }: HouseSceneProps) {
  const headingId = useId();
  const guideId = useId();
  const dialogTitleId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const catMarkerRef = useRef<HTMLButtonElement>(null);
  const rabbitMarkerRef = useRef<HTMLButtonElement>(null);
  const binMarkerRef = useRef<HTMLAnchorElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogHeadingRef = useRef<HTMLHeadingElement>(null);
  const backdropPressedRef = useRef(false);
  const onOpenRoomRef = useRef(onOpenRoom);
  const [status, setStatus] = useState<SceneStatus>('loading');
  const [hoveredTarget, setHoveredTarget] = useState<HouseTarget | null>(null);
  const [dialogView, setDialogView] = useState<DialogView | null>(null);
  const [openedFromMenu, setOpenedFromMenu] = useState(false);
  const [meowing, setMeowing] = useState(false);

  useEffect(() => {
    onOpenRoomRef.current = onOpenRoom;
  }, [onOpenRoom]);

  useEffect(() => {
    if (!dialogView || !dialogRef.current) return;
    if (!dialogRef.current.open) dialogRef.current.showModal();
    dialogHeadingRef.current?.focus();
  }, [dialogView]);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let timer = 0;

    function schedule(nextVisible: boolean) {
      const delay = nextVisible
        ? 1_800 + Math.random() * 2_200
        : 1_500 + Math.random() * 1_500;
      timer = window.setTimeout(() => {
        setMeowing(nextVisible);
        schedule(!nextVisible);
      }, delay);
    }

    function updatePreference() {
      window.clearTimeout(timer);
      if (preference.matches) {
        setMeowing(true);
      } else {
        setMeowing(false);
        schedule(true);
      }
    }

    updatePreference();
    preference.addEventListener('change', updatePreference);
    return () => {
      window.clearTimeout(timer);
      preference.removeEventListener('change', updatePreference);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    let releaseScene: (() => void) | undefined;

    async function prepareScene() {
      try {
        const [THREE, { OrbitControls }, { createHouse, resolveHouseTarget }] = await Promise.all([
          import('three'),
          import('three/examples/jsm/controls/OrbitControls.js'),
          import('./HouseModel'),
        ]);
        if (
          cancelled || !containerRef.current || !catMarkerRef.current ||
          !rabbitMarkerRef.current || !binMarkerRef.current
        ) return;

        releaseScene = initializeScene(
          THREE,
          OrbitControls,
          createHouse,
          resolveHouseTarget,
          containerRef.current,
          {
            cat: catMarkerRef.current,
            rabbit: rabbitMarkerRef.current,
            bin: binMarkerRef.current,
          },
          (target) => {
            if (target === 'rabbit' || target === 'cat') {
              setOpenedFromMenu(false);
              setDialogView(target);
            } else if (target === 'bin') {
              window.location.assign(INSTAGRAM_URL);
            } else {
              onOpenRoomRef.current(target);
            }
          },
          setHoveredTarget,
          (error) => {
            if (cancelled) return;
            console.error('No se pudo mostrar la casita en 3D.', error);
            setHoveredTarget(null);
            setStatus('error');
          },
        );
        if (!cancelled) setStatus('ready');
      } catch (error) {
        if (!cancelled) {
          console.error('No se pudo preparar la casita en 3D.', error);
          setStatus('error');
        }
      }
    }

    void prepareScene();
    return () => {
      cancelled = true;
      releaseScene?.();
    };
  }, []);

  return (
    <section className={styles.scene} aria-labelledby={headingId} aria-describedby={guideId}>
      <header className={styles.heading}>
        <div className={styles.headingCopy}>
          <h2 id={headingId}>La casita de Dafne<span aria-hidden="true">.</span></h2>
          <p className={styles.guide} id={guideId}>
            ¡Deprisa! Hello Kitty ha preparado una sorpresa para ti, está en su cuarto.
          </p>
        </div>
      </header>

      <div className={styles.stage}>
        <div className={styles.canvasContainer} ref={containerRef} aria-hidden="true" />
        <button
          type="button"
          ref={catMarkerRef}
          className={styles.actorMarker}
          data-meow-visible={meowing}
          aria-label="Abrir el mensaje del gato Sheñey"
          onClick={() => {
            setOpenedFromMenu(false);
            setDialogView('cat');
          }}
        >
          <span className={styles.catMeow} aria-hidden="true">¡Meow!</span>
          <span className={styles.actorName} aria-hidden="true">Sheñey</span>
        </button>
        <button
          type="button"
          ref={rabbitMarkerRef}
          className={styles.actorMarker}
          aria-label="Abrir el mensaje de Coco"
          onClick={() => {
            setOpenedFromMenu(false);
            setDialogView('rabbit');
          }}
        >
          <span className={styles.actorName} aria-hidden="true">Coco</span>
        </button>
        <a
          ref={binMarkerRef}
          className={styles.actorMarker}
          href={INSTAGRAM_URL}
          aria-label="Abrir el Instagram de Creador"
        >
          <span className={styles.actorName} aria-hidden="true">Creador</span>
        </a>
        <button
          type="button"
          className={styles.easterShortcut}
          aria-label="Abrir Easter Eggs"
          aria-haspopup="dialog"
          onClick={() => setDialogView('menu')}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <circle cx="5" cy="12" r="1.8" />
            <circle cx="12" cy="12" r="1.8" />
            <circle cx="19" cy="12" r="1.8" />
          </svg>
        </button>
        {status !== 'ready' ? (
          <p className={styles.status} role="status">
            {status === 'loading'
              ? 'Preparando la casita…'
              : 'No pudimos mostrar la casita en 3D. Puedes entrar con los botones.'}
          </p>
        ) : null}
      </div>

      <div className={styles.choices}>
        <div className={styles.doorList} role="group" aria-label="Elegir habitación">
          <button
            type="button"
            className={styles.doorButton}
            data-highlighted={hoveredTarget === 'kitchen'}
            onClick={() => onOpenRoom('kitchen')}
          >
            <span className={`${styles.doorIcon} ${styles.lowerDoorIcon}`} aria-hidden="true" />
            <span className={styles.doorText}>
              <span>Puerta de abajo</span>
              <strong>La cocina</strong>
            </span>
          </button>
          <button
            type="button"
            className={styles.doorButton}
            data-highlighted={hoveredTarget === 'bedroom'}
            onClick={() => onOpenRoom('bedroom')}
          >
            <span className={`${styles.doorIcon} ${styles.upperDoorIcon}`} aria-hidden="true" />
            <span className={styles.doorText}>
              <span>Puerta del balcón</span>
              <strong>El cuarto</strong>
            </span>
          </button>
        </div>
      </div>
      <div className={styles.flowers} aria-hidden="true" />

      {dialogView && (
        <dialog
          className={styles.easterDialog}
          ref={dialogRef}
          aria-labelledby={dialogTitleId}
          onClose={() => setDialogView(null)}
          onPointerDown={(event) => {
            backdropPressedRef.current = event.target === event.currentTarget &&
              isOutsideDialog(event.currentTarget, event.clientX, event.clientY);
          }}
          onClick={(event) => {
            if (
              backdropPressedRef.current &&
              event.target === event.currentTarget &&
              isOutsideDialog(event.currentTarget, event.clientX, event.clientY)
            ) {
              event.currentTarget.close();
            }
            backdropPressedRef.current = false;
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault();
              event.currentTarget.close();
            }
          }}
        >
          <div className={styles.dialogHeading}>
            <span className={styles.dialogPortrait} aria-hidden="true">
              {dialogView === 'menu' ? '✦' : dialogView === 'rabbit' ? '🐰' : '🐱'}
            </span>
            <h3 id={dialogTitleId} ref={dialogHeadingRef} tabIndex={-1}>
              {dialogView === 'menu'
                ? 'Easter Eggs'
                : dialogView === 'rabbit'
                  ? 'Un mensaje del conejo'
                  : 'Un mensaje de Sheñey'}
            </h3>
          </div>
          {dialogView === 'menu' ? (
            <div className={styles.easterList}>
              <button
                type="button"
                className={styles.easterCard}
                onClick={() => {
                  setOpenedFromMenu(true);
                  setDialogView('rabbit');
                }}
              >
                <span className={styles.easterIcon} aria-hidden="true">🐰</span>
                <span>Evelyn y Kareli tienen un mensaje para tí, Dafne.</span>
              </button>
              <button
                type="button"
                className={styles.easterCard}
                onClick={() => {
                  setOpenedFromMenu(true);
                  setDialogView('cat');
                }}
              >
                <span className={styles.easterIcon} aria-hidden="true">🐱</span>
                <span>El michito JD tiene un importantisimo mensaje que decirte.</span>
              </button>
              <a className={styles.easterCard} href={INSTAGRAM_URL} aria-label="Abrir el Instagram de Sheñey">
                <span className={styles.easterIcon} aria-hidden="true">🗑️</span>
                <span>*basura*</span>
              </a>
            </div>
          ) : dialogView === 'rabbit' ? (
            <p className={styles.dialogMessage}>
              ¡Hola Dafne! Tus amigas me han pedido que te dijera lo valiosa que eres.
              Para ellas tú eres una chica superrr peculiar a la que le gusta bailar y
              escuchar creepypastas. Quiero que sepas que ellas están súper agradecidas
              de tenerte: contigo, la vida real es mucho más divertida y especial.
            </p>
          ) : (
            <p className={styles.dialogMessage}>¡Deha de miaucastrarme humano! &gt;:3</p>
          )}
          <div className={styles.dialogActions}>
            {dialogView !== 'menu' && openedFromMenu && (
              <button type="button" onClick={() => setDialogView('menu')}>Volver</button>
            )}
            <button type="button" onClick={() => dialogRef.current?.close()}>Cerrar</button>
          </div>
        </dialog>
      )}
    </section>
  );
}
