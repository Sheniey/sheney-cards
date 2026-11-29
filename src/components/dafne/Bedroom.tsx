import { useEffect, useRef, useState, type RefObject } from 'react';
import type { VoiceStatus } from './types';
import './Bedroom.css';

const GREETING = '¡Hola, Dafne! Soy Hello Kitty y hoy tengo una sorpresa para ti: ¡felices dieciséis años! Deseo que este nuevo año esté lleno de música, bailes, fotos bonitas y muchísimas risas con Evelyn y Kareli. Nunca dejes de ser tan alegre, auténtica y kawaii. ¡Y que no falte un delicioso pozole verde! Te mando un abrazo enorme. ¡Disfruta muchísimo tu día!';
const CHARACTERS = Array.from(GREETING);
const FALLBACK_CHARACTERS_PER_SECOND = 30;
const VOICE_REVEAL_SPEED = 1.5;

interface BedroomProps {
    voiceRef: RefObject<HTMLAudioElement | null>;
    voiceStatus: VoiceStatus;
    onBack: () => void;
    onRetryVoice: () => void;
}

export default function Bedroom({
    voiceRef,
    voiceStatus,
    onBack,
    onRetryVoice,
}: BedroomProps) {
    const [visibleCharacters, setVisibleCharacters] = useState(0);
    const [reducedMotion, setReducedMotion] = useState(false);
    const visibleCharactersRef = useRef(0);
    const shownForReducedMotion = useRef(false);

    useEffect(() => {
        if (typeof window.matchMedia !== 'function') return;

        const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
        const updatePreference = () => setReducedMotion(preference.matches);

        updatePreference();
        preference.addEventListener('change', updatePreference);
        return () => preference.removeEventListener('change', updatePreference);
    }, []);

    useEffect(() => {
        if (reducedMotion) {
            shownForReducedMotion.current = true;
            visibleCharactersRef.current = CHARACTERS.length;
            setVisibleCharacters(CHARACTERS.length);
            return;
        }

        if (shownForReducedMotion.current) return;

        let fallbackStart = performance.now();
        let fallbackCharacters = visibleCharactersRef.current;

        const updateText = () => {
            let nextCharacters: number;
            const audio = voiceRef.current;

            if (voiceStatus === 'ended') {
                nextCharacters = CHARACTERS.length;
            } else if (
                voiceStatus === 'playing' &&
                audio &&
                Number.isFinite(audio.duration) &&
                audio.duration > 0 &&
                Number.isFinite(audio.currentTime)
            ) {
                const lead = Math.min(0.65, audio.duration * 0.04);
                const progress = (Math.max(0, audio.currentTime) + lead) / audio.duration * VOICE_REVEAL_SPEED;
                nextCharacters = Math.max(
                    visibleCharactersRef.current,
                    Math.min(CHARACTERS.length, Math.floor(progress * CHARACTERS.length)),
                );
                fallbackStart = performance.now();
                fallbackCharacters = nextCharacters;
            } else {
                const elapsedSeconds = (performance.now() - fallbackStart) / 1000;
                nextCharacters = Math.min(
                    CHARACTERS.length,
                    fallbackCharacters + Math.floor(elapsedSeconds * FALLBACK_CHARACTERS_PER_SECOND),
                );
            }

            if (nextCharacters !== visibleCharactersRef.current) {
                visibleCharactersRef.current = nextCharacters;
                setVisibleCharacters(nextCharacters);
            }

            if (nextCharacters === CHARACTERS.length && voiceStatus !== 'playing') {
                window.clearInterval(timer);
            }
        };

        const timer = window.setInterval(updateText, 50);
        updateText();
        return () => window.clearInterval(timer);
    }, [reducedMotion, voiceRef, voiceStatus]);

    return (
        <section className="dafne-bedroom" aria-labelledby="dafne-bedroom-title">
            <img
                className="dafne-bedroom__scene"
                src="/photos/dafne/hello-kitty-house-bedroom.png"
                alt=""
                width="588"
                height="330"
                decoding="async"
            />

            <div className="dafne-bedroom__bubble">
                <div className="dafne-bedroom__bubble-inner">
                    <h2 className="dafne-bedroom__title" id="dafne-bedroom-title">
                        Mensaje de Hello Kitty:
                    </h2>
                    <div className="dafne-bedroom__message">
                        <p className="dafne-bedroom__measure" aria-hidden="true">{GREETING}</p>
                        <p className="dafne-bedroom__typed" aria-hidden="true">
                            {CHARACTERS.slice(0, visibleCharacters).join('')}
                            {visibleCharacters < CHARACTERS.length && (
                                <span className="dafne-bedroom__cursor" />
                            )}
                        </p>
                        <p className="dafne-bedroom__sr-only">{GREETING}</p>
                    </div>
                    {voiceStatus === 'blocked' && (
                        <button
                            className="dafne-bedroom__retry"
                            type="button"
                            onClick={onRetryVoice}
                        >
                            Reintentar voz
                        </button>
                    )}
                </div>
            </div>

            <button className="dafne-bedroom__back" type="button" onClick={onBack}>
                <span aria-hidden="true">←</span> Volver
            </button>
            <div className="dafne-flower-bed" aria-hidden="true" />
        </section>
    );
}
