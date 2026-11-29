import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { launchBirthdayConfetti } from '@/scripts/confetti';
import Bedroom from './Bedroom';
import GiftIntro from './GiftIntro';
import useDafneAudio from './useDafneAudio';
import type { GiftOrigin, Room } from './types';
import './experience.css';

const HouseScene = lazy(() => import('./HouseScene'));
const CONFETTI_COLORS = ['#ffc0cb', '#ffe4e1', '#ffb6c1', '#ff69b4', '#db7093'];

interface DafneExperienceProps {
    // Astro supplies named slots at runtime rather than through checked JSX props.
    kitchen?: ReactNode;
}

interface HouseBoundaryProps {
    children: ReactNode;
    onOpenRoom: (room: Room) => void;
}

class HouseBoundary extends Component<HouseBoundaryProps, { failed: boolean }> {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        console.error('No se pudo cargar la casa en 3D.', error, info);
    }

    render() {
        if (this.state.failed) {
            return (
                <div className="dafne-house-fallback" role="status">
                    <h1>La casita no pudo cargarse</h1>
                    <p>Puedes elegir una habitación para seguir explorando.</p>
                    <div className="dafne-house-fallback__actions">
                        <button type="button" onClick={() => this.props.onOpenRoom('kitchen')}>
                            Entrar a la cocina
                        </button>
                        <button type="button" onClick={() => this.props.onOpenRoom('bedroom')}>
                            Visitar el cuarto
                        </button>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default function DafneExperience({ kitchen }: DafneExperienceProps) {
    if (kitchen == null) {
        throw new Error('DafneExperience requires the named kitchen slot.');
    }

    const [opened, setOpened] = useState(false);
    const [view, setView] = useState<Room | 'house'>('house');
    const [leaving, setLeaving] = useState(false);
    const openedRef = useRef(false);
    const timerRef = useRef<number | null>(null);
    const returnTimerRef = useRef<number | null>(null);
    const returningRef = useRef(false);
    const openGiftRef = useRef<(origin: GiftOrigin) => void>(() => {});
    const {
        musicStatus,
        voiceStatus,
        voiceRef,
        openGift: openAudio,
        playVoiceFromGesture,
        stopVoice,
        toggleMusicFromGesture,
    } = useDafneAudio();

    const openGift = useCallback((origin: GiftOrigin) => {
        if (openedRef.current) {
            return;
        }

        openedRef.current = true;
        if (timerRef.current !== null) {
            window.clearTimeout(timerRef.current);
            timerRef.current = null;
        }

        openAudio(origin);
        setOpened(true);

        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            launchBirthdayConfetti(CONFETTI_COLORS, 250);
        }
    }, [openAudio]);

    useEffect(() => {
        openGiftRef.current = openGift;
    }, [openGift]);

    useEffect(() => {
        const startedAt = performance.now();
        timerRef.current = window.setTimeout(() => openGiftRef.current('timeout'), 30_000);

        const openAfterBackgroundDelay = () => {
            if (!document.hidden && performance.now() - startedAt >= 30_000) {
                openGiftRef.current('timeout');
            }
        };

        document.addEventListener('visibilitychange', openAfterBackgroundDelay);
        return () => {
            if (timerRef.current !== null) {
                window.clearTimeout(timerRef.current);
            }
            document.removeEventListener('visibilitychange', openAfterBackgroundDelay);
        };
    }, []);

    useEffect(() => {
        const preloadTimer = window.setTimeout(() => {
            void import('./HouseScene').catch((error: unknown) => {
                console.warn('No se pudo preparar la casa en 3D.', error);
            });
        }, 1_000);
        return () => window.clearTimeout(preloadTimer);
    }, []);

    useEffect(() => () => {
        if (returnTimerRef.current !== null) window.clearTimeout(returnTimerRef.current);
    }, []);

    const openRoom = useCallback((room: Room) => {
        if (room === 'bedroom') {
            playVoiceFromGesture();
        }
        setView(room);
    }, [playVoiceFromGesture]);

    const returnToHouse = useCallback(() => {
        if (returningRef.current) return;
        returningRef.current = true;
        stopVoice();
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            returningRef.current = false;
            setView('house');
            return;
        }

        setLeaving(true);
        returnTimerRef.current = window.setTimeout(() => {
            returnTimerRef.current = null;
            returningRef.current = false;
            setView('house');
            setLeaving(false);
        }, 300);
    }, [stopVoice]);

    const soundLabel = musicStatus === 'playing'
        ? 'Silenciar música'
        : musicStatus === 'error'
            ? 'Reintentar música'
            : 'Activar música';

    return (
        <div className="dafne-experience" data-view={opened ? view : 'intro'}>
            <main className="dafne-stage">
                {opened && view === 'house' && (
                    <HouseBoundary onOpenRoom={openRoom}>
                        <Suspense fallback={<p className="dafne-house-loading">Preparando la casita…</p>}>
                            <HouseScene onOpenRoom={openRoom} />
                        </Suspense>
                    </HouseBoundary>
                )}

                <section
                    className="dafne-room"
                    hidden={!opened || view !== 'kitchen'}
                    aria-label="Cocina"
                    aria-hidden={leaving || undefined}
                    inert={leaving}
                    data-leaving={leaving || undefined}
                >
                    <button className="dafne-back" type="button" onClick={returnToHouse}>
                        <span aria-hidden="true">←</span> Volver
                    </button>
                    {kitchen}
                </section>

                {opened && view === 'bedroom' && (
                    <section
                        className="dafne-room"
                        aria-label="Cuarto"
                        aria-hidden={leaving || undefined}
                        inert={leaving}
                        data-leaving={leaving || undefined}
                    >
                        <Bedroom
                            voiceRef={voiceRef}
                            voiceStatus={voiceStatus}
                            onBack={returnToHouse}
                            onRetryVoice={playVoiceFromGesture}
                        />
                    </section>
                )}

                <GiftIntro opening={opened} onOpen={() => openGift('gesture')} />
            </main>

            <div className="dafne-sound-control" hidden={!opened}>
                <button
                    className="dafne-sound-button"
                    type="button"
                    onClick={toggleMusicFromGesture}
                    aria-pressed={musicStatus === 'playing'}
                    aria-label={soundLabel}
                >
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                        <path d="M4 10v4h4l5 4V6l-5 4H4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                        {musicStatus === 'playing' ? (
                            <path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                        ) : (
                            <path d="m16 10 4 4m0-4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                        )}
                    </svg>
                </button>
                {musicStatus === 'error' && (
                    <p className="dafne-sound-error" role="status">No se pudo reproducir la música.</p>
                )}
            </div>

        </div>
    );
}
