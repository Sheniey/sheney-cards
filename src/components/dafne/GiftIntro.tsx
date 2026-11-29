import { useEffect, useState } from 'react';
import GiftModel from './GiftModel';
import styles from './GiftIntro.module.css';

type GiftIntroProps = {
  opening: boolean;
  onOpen: () => void;
};

export default function GiftIntro({ opening, onOpen }: GiftIntroProps) {
  const [showGift, setShowGift] = useState(true);

  useEffect(() => {
    if (!opening) return;
    const timer = window.setTimeout(() => setShowGift(false), 850);
    return () => window.clearTimeout(timer);
  }, [opening]);

  return (
    <section
      className={`${styles.curtain} ${opening ? styles.opening : ''}`}
      aria-hidden={opening || undefined}
      inert={opening}
    >
      <svg
        className={styles.strokes}
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        focusable="false"
      >
        <g fill="none" strokeLinecap="round">
          <path
            d="M-100 225C65 105 165 136 208 261s-73 177-131 115C5 299 172 196 330 228"
            stroke="#ef7ca7"
            strokeWidth="2"
            opacity=".42"
          />
          <path
            d="M-76 242C82 120 153 157 185 260s-54 147-100 111C18 319 177 222 318 244"
            stroke="#ffb6c1"
            strokeWidth="1"
            opacity=".3"
          />
          <path
            d="M1500 104C1336 51 1261 110 1286 207s-63 156-149 115c-80-39-45-123 10-103 61 23 10 126-108 164"
            stroke="#ef7ca7"
            strokeWidth="2"
            opacity=".42"
          />
          <path
            d="M1515 122c-146-50-227 1-210 81s-55 140-127 113"
            stroke="#ffb6c1"
            strokeWidth="1"
            opacity=".3"
          />
          <path
            d="M-62 739c167-92 293-30 344 40s138 87 229 32M1528 694c-144-82-257-64-335 24s-165 93-237 58"
            stroke="#f59aba"
            strokeWidth="1.5"
            opacity=".3"
          />
          <path
            d="M285 132v20m-10-10h20M1170 520v24m-12-12h24M227 580v14m-7-7h14M1300 420v14m-7-7h14"
            stroke="#ffc0cb"
            strokeWidth="2"
            opacity=".58"
          />
          <g className={styles.mobileStrokes} stroke="#ef7ca7" strokeWidth="2" opacity=".55">
            <path d="M438 290c65-33 110-5 91 40-12 28-63 25-68 58-3 22 17 38 51 39" />
            <path d="M1002 276c-74-27-110 8-86 48 15 26 59 19 65 52 4 22-18 40-52 40" />
            <path d="M512 483v16m-8-8h16M928 506v16m-8-8h16" />
          </g>
        </g>
      </svg>

      <div className={styles.content}>
        <div className={styles.heading}>
          <p className={styles.eyebrow}>Feliz cumpleaños</p>
          <h1 className={styles.title}>
            Hay una sorpresa
            <br />
            <span>para ti, Dafne.</span>
          </h1>
          <p className={styles.note}>Hecha con mucho cariño por Sheñey</p>
        </div>

        <button
          className={styles.giftButton}
          type="button"
          onClick={onOpen}
          disabled={opening}
        >
          {showGift && <GiftModel>
            <svg viewBox="0 0 240 226" focusable="false">
              <ellipse cx="120" cy="214" rx="91" ry="9" fill="#060307" opacity=".36" />
              <path
                d="M43 99h154v93c0 8-6 14-14 14H57c-8 0-14-6-14-14V99Z"
                fill="#e9709c"
              />
              <path d="M43 116h154v15H43z" fill="#bc4c78" opacity=".48" />
              <path d="M104 98h32v108h-32z" fill="#ffe4e1" />
              <path d="M104 116h32v15h-32z" fill="#dfb1b8" opacity=".65" />
              <rect x="34" y="77" width="172" height="43" rx="9" fill="#ffc0cb" />
              <path d="M102 77h36v43h-36z" fill="#fff1ed" />
              <path
                d="M115 80C91 78 71 68 75 54c5-18 29-8 45 21"
                fill="#ffb6c1"
                stroke="#ffdde0"
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <path
                d="M125 80c24-2 44-12 40-26-5-18-29-8-45 21"
                fill="#ffb6c1"
                stroke="#ffdde0"
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <path d="M120 77C105 58 97 55 90 55m30 22c15-19 23-22 30-22" fill="none" stroke="#dc7095" strokeWidth="2" strokeLinecap="round" />
              <rect x="109" y="69" width="22" height="18" rx="8" fill="#ffe4e1" />
              <path d="M53 142v43m0 8v1" fill="none" stroke="#ffe4e1" strokeWidth="3" strokeLinecap="round" opacity=".65" />
              <path d="M182 136v48" fill="none" stroke="#b84270" strokeWidth="3" strokeLinecap="round" opacity=".36" />
              <path
                d="M43 99v93c0 8 6 14 14 14h126c8 0 14-6 14-14V99M42 77h156c4 0 8 4 8 8v27c0 4-4 8-8 8H42c-4 0-8-4-8-8V85c0-4 4-8 8-8Z"
                fill="none"
                stroke="#ffe4e1"
                strokeWidth="2"
                opacity=".75"
              />
            </svg>
          </GiftModel>}
          <span className={styles.buttonLabel}>Abrir</span>
        </button>
      </div>
    </section>
  );
}
