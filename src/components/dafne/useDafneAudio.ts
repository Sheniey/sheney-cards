import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { GiftOrigin, MusicStatus, VoiceStatus } from './types';

const MUSIC_URL = '/music/say_so.mp3';
const VOICE_URL = '/sounds/dafne-congrats-hello-kitty.mp3';
const FIRST_MUSIC_POSITION = 5;
const GIFT_VOLUME = 0.12;
const ROOM_VOLUME = 0.26;
const VOICE_DUCKED_VOLUME = 0.065;

type MusicGraph = {
  context: AudioContext;
  source: MediaElementAudioSourceNode;
  filter: BiquadFilterNode;
  filtered: GainNode;
  clean: GainNode;
  output: GainNode;
};

type AudioController = {
  start: () => void;
  openGift: (origin: GiftOrigin) => void;
  playVoiceFromGesture: () => void;
  stopVoice: () => void;
  toggleMusicFromGesture: () => void;
  destroy: () => void;
};

function createMusicGraph(): { music: HTMLAudioElement; graph: MusicGraph | null } {
  let music = new Audio();
  const AudioContextConstructor =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

  if (!AudioContextConstructor) return { music, graph: null };

  let context: AudioContext | null = null;
  try {
    context = new AudioContextConstructor();
    const filter = context.createBiquadFilter();
    const filtered = context.createGain();
    const clean = context.createGain();
    const output = context.createGain();

    filter.type = 'lowpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.7;
    filtered.gain.value = 1;
    clean.gain.value = 0;
    output.gain.value = 0;

    const source = context.createMediaElementSource(music);
    source.connect(filter);
    filter.connect(filtered);
    filtered.connect(output);
    source.connect(clean);
    clean.connect(output);
    output.connect(context.destination);

    return { music, graph: { context, source, filter, filtered, clean, output } };
  } catch (error) {
    console.warn('[Dafne] Web Audio no está disponible; se usará el volumen del reproductor.', error);
    if (context && context.state !== 'closed') {
      void context.close().catch(() => undefined);
    }
    // A media element already connected to a failed context cannot be reused.
    music = new Audio();
    return { music, graph: null };
  }
}

function ramp(parameter: AudioParam, value: number, context: AudioContext, seconds: number) {
  const now = context.currentTime;
  if (typeof parameter.cancelAndHoldAtTime === 'function') {
    parameter.cancelAndHoldAtTime(now);
  } else {
    const current = parameter.value;
    parameter.cancelScheduledValues(now);
    parameter.setValueAtTime(current, now);
  }
  parameter.linearRampToValueAtTime(value, now + seconds);
}

function isBlocked(error: unknown) {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error.name === 'NotAllowedError' || error.name === 'AbortError')
  );
}

function createAudioController(
  voiceRef: RefObject<HTMLAudioElement | null>,
  reportMusic: (status: MusicStatus) => void,
  reportVoice: (status: VoiceStatus) => void,
): AudioController {
  const { music, graph } = createMusicGraph();
  const voice = new Audio();
  voiceRef.current = voice;

  let disposed = false;
  let giftOpened = false;
  let musicEnabled = true;
  let musicStatus: MusicStatus = 'loading';
  let voiceStatus: VoiceStatus = 'idle';
  let voicePlaying = false;
  let firstSeekPending = true;
  let seekRequested = false;
  let musicAttempted = false;
  let musicIsPlaying = false;
  let musicStarted = false;
  let musicAttempt = 0;
  let voiceAttempt = 0;
  let contextTimer: number | undefined;
  let volumeTimer: number | undefined;

  music.preload = 'auto';
  music.loop = true;
  music.volume = graph ? 1 : 0;
  music.muted = !graph;
  voice.preload = 'metadata';

  function setMusic(status: MusicStatus) {
    if (!disposed && musicStatus !== status) {
      musicStatus = status;
      reportMusic(status);
    }
  }

  function setVoice(status: VoiceStatus) {
    if (!disposed && voiceStatus !== status) {
      voiceStatus = status;
      reportVoice(status);
    }
  }

  function clearContextTimer() {
    if (contextTimer !== undefined) {
      window.clearTimeout(contextTimer);
      contextTimer = undefined;
    }
  }

  function rampElementVolume(target: number, seconds: number) {
    if (volumeTimer !== undefined) {
      window.clearInterval(volumeTimer);
      volumeTimer = undefined;
    }
    if (seconds === 0 || music.paused) {
      music.volume = target;
      return;
    }

    const initial = music.volume;
    const started = performance.now();
    volumeTimer = window.setInterval(() => {
      const progress = Math.min(1, (performance.now() - started) / (seconds * 1000));
      music.volume = initial + (target - initial) * progress;
      if (progress === 1 && volumeTimer !== undefined) {
        window.clearInterval(volumeTimer);
        volumeTimer = undefined;
      }
    }, 30);
  }

  function updateMix(seconds = 0.45) {
    const target = firstSeekPending
      ? 0
      : voicePlaying
        ? VOICE_DUCKED_VOLUME
        : giftOpened
          ? ROOM_VOLUME
          : GIFT_VOLUME;

    if (!graph) {
      rampElementVolume(target, seconds);
      return;
    }
    if (graph.context.state === 'closed') return;

    ramp(graph.output.gain, target, graph.context, seconds);
    ramp(graph.filtered.gain, giftOpened ? 0 : 1, graph.context, 0.8);
    ramp(graph.clean.gain, giftOpened ? 1 : 0, graph.context, 0.8);
    ramp(
      graph.filter.frequency,
      giftOpened ? Math.min(18000, graph.context.sampleRate / 2) : 900,
      graph.context,
      0.8,
    );
  }

  function failMusic(error: unknown) {
    if (disposed || musicStatus === 'error') return;
    musicAttempt += 1;
    clearContextTimer();
    setMusic('error');
    music.pause();
    console.error('[Dafne] No se pudo reproducir la música.', error);
  }

  function blockMusic(attempt: number) {
    if (disposed || attempt !== musicAttempt || !musicEnabled) return;
    musicAttempt += 1;
    clearContextTimer();
    setMusic('blocked');
    music.pause();
  }

  function syncMusicStatus() {
    if (disposed || musicStatus === 'error' || !musicEnabled) return;
    if (musicIsPlaying && !music.paused && (!graph || graph.context.state === 'running')) {
      if (firstSeekPending) {
        setMusic('loading');
      } else {
        musicStarted = true;
        setMusic('playing');
      }
    }
  }

  function attemptMusic() {
    if (disposed || !musicEnabled || musicStatus === 'error') return;
    if (music.error) {
      failMusic(music.error);
      return;
    }

    musicAttempted = true;
    const attempt = ++musicAttempt;
    clearContextTimer();
    setMusic('loading');

    let resumePromise: Promise<void> | undefined;
    let resumeError: unknown;
    if (graph && graph.context.state !== 'running') {
      try {
        resumePromise = graph.context.resume();
      } catch (error) {
        resumeError = error;
      }
    }

    let playPromise: Promise<void> | undefined;
    let playError: unknown;
    try {
      playPromise = music.play();
    } catch (error) {
      playError = error;
    }

    if (resumeError || playError) {
      if (resumePromise) void resumePromise.catch(() => undefined);
      if (playPromise) void playPromise.catch(() => undefined);
      const error = playError || resumeError;
      if (isBlocked(error)) blockMusic(attempt);
      else failMusic(error);
      return;
    }

    if (graph && graph.context.state !== 'running') {
      contextTimer = window.setTimeout(() => {
        if (graph.context.state !== 'running') blockMusic(attempt);
      }, 1500);
    }

    if (resumePromise) {
      void resumePromise.then(
        () => {
          if (disposed || attempt !== musicAttempt) return;
          clearContextTimer();
          syncMusicStatus();
        },
        (error: unknown) => {
          if (disposed || attempt !== musicAttempt) return;
          if (isBlocked(error)) blockMusic(attempt);
          else failMusic(error);
        },
      );
    }

    if (playPromise) {
      void playPromise.then(
        () => {
          if (disposed || attempt !== musicAttempt) return;
          musicIsPlaying = !music.paused;
          syncMusicStatus();
        },
        (error: unknown) => {
          if (disposed || attempt !== musicAttempt) return;
          if (isBlocked(error)) blockMusic(attempt);
          else failMusic(error);
        },
      );
    } else {
      syncMusicStatus();
    }
  }

  function finishInitialSeek() {
    if (!firstSeekPending || music.seeking) return;
    firstSeekPending = false;
    music.muted = false;
    if (!musicAttempted && musicEnabled) {
      updateMix(0);
      attemptMusic();
    } else {
      updateMix();
      syncMusicStatus();
    }
  }

  function prepareInitialSeek() {
    if (disposed || !firstSeekPending || music.readyState < 1 || music.seeking) return;
    if (Number.isFinite(music.duration) && music.duration <= FIRST_MUSIC_POSITION) {
      failMusic(new Error('La canción termina antes del segundo 5.'));
      return;
    }

    if (Math.abs(music.currentTime - FIRST_MUSIC_POSITION) < 0.05) {
      finishInitialSeek();
      return;
    }

    if (seekRequested) return;
    try {
      seekRequested = true;
      music.currentTime = FIRST_MUSIC_POSITION;
      if (!music.seeking) {
        seekRequested = false;
        if (Math.abs(music.currentTime - FIRST_MUSIC_POSITION) < 0.05) {
          finishInitialSeek();
        }
      }
    } catch (error) {
      seekRequested = false;
      if (music.readyState >= 2) failMusic(error);
    }
  }

  function onMusicSeeked() {
    seekRequested = false;
    prepareInitialSeek();
  }

  function onMusicPlaying() {
    musicIsPlaying = !music.paused;
    prepareInitialSeek();
    syncMusicStatus();
  }

  function onMusicWaiting() {
    if (disposed || music.paused || musicStatus === 'error') return;
    musicIsPlaying = false;
    setMusic('loading');
  }

  function onMusicPause() {
    if (disposed || !music.paused || musicStatus === 'error') return;
    musicIsPlaying = false;
    if (!musicEnabled) setMusic('paused');
    else if (musicAttempted && !music.ended) setMusic('blocked');
  }

  function onMusicError() {
    failMusic(music.error ?? new Error(`No se pudo cargar ${MUSIC_URL}.`));
  }

  function onContextStateChange() {
    if (disposed || !graph) return;
    if (graph.context.state === 'running') {
      clearContextTimer();
      syncMusicStatus();
    } else if (graph.context.state === 'closed') {
      failMusic(new Error('El contexto de audio se cerró inesperadamente.'));
    } else if (musicStatus === 'playing') {
      blockMusic(musicAttempt);
    }
  }

  function setVoicePlaying(playing: boolean) {
    if (voicePlaying !== playing) {
      voicePlaying = playing;
      updateMix();
    }
  }

  function failVoice(error: unknown) {
    if (disposed || voiceStatus === 'unavailable') return;
    voiceAttempt += 1;
    setVoice('unavailable');
    setVoicePlaying(false);
    voice.pause();
    console.error(`[Dafne] No se pudo cargar o reproducir la voz (${VOICE_URL}).`, error);
  }

  function onVoicePlaying() {
    if (disposed || voice.paused || (voiceStatus !== 'loading' && voiceStatus !== 'playing')) {
      return;
    }
    setVoicePlaying(true);
    setVoice('playing');
  }

  function onVoicePause() {
    if (disposed || !voice.paused) return;
    setVoicePlaying(false);
    if (voice.ended) setVoice('ended');
    else if (voiceStatus === 'loading' || voiceStatus === 'playing') setVoice('blocked');
  }

  function onVoiceEnded() {
    if (disposed || !voice.ended) return;
    voiceAttempt += 1;
    setVoicePlaying(false);
    setVoice('ended');
  }

  function onVoiceError() {
    failVoice(voice.error ?? new Error(`No se pudo cargar ${VOICE_URL}.`));
  }

  function playVoiceFromGesture() {
    if (
      disposed ||
      voiceStatus === 'unavailable' ||
      voiceStatus === 'loading' ||
      (!voice.paused && !voice.ended)
    ) {
      return;
    }
    if (voice.error) {
      failVoice(voice.error);
      return;
    }
    if (voice.ended || voiceStatus === 'ended') {
      try {
        voice.currentTime = 0;
      } catch {
        // The media may not be seekable yet; play() will report a real failure.
      }
    }

    const attempt = ++voiceAttempt;
    setVoice('loading');
    let result: Promise<void> | undefined;
    try {
      result = voice.play();
    } catch (error) {
      if (isBlocked(error)) setVoice('blocked');
      else failVoice(error);
      return;
    }
    if (result) {
      void result.then(
        () => {
          if (!disposed && attempt === voiceAttempt) onVoicePlaying();
        },
        (error: unknown) => {
          if (disposed || attempt !== voiceAttempt) return;
          if (isBlocked(error)) {
            setVoicePlaying(false);
            setVoice('blocked');
          } else {
            failVoice(error);
          }
        },
      );
    }
  }

  function stopVoice() {
    if (disposed) return;
    voiceAttempt += 1;
    if (voiceStatus !== 'unavailable') setVoice('idle');
    setVoicePlaying(false);
    voice.pause();
    try {
      voice.currentTime = 0;
    } catch {
      // Some browsers cannot seek an unavailable or not-yet-loaded resource.
    }
  }

  function openGift(origin: GiftOrigin) {
    if (disposed || giftOpened) return;
    giftOpened = true;
    updateMix(0.8);
    if (origin === 'gesture' && musicEnabled && musicStatus !== 'playing') {
      attemptMusic();
    }
  }

  function toggleMusicFromGesture() {
    if (disposed) return;
    if (musicStatus === 'playing') {
      musicEnabled = false;
      musicAttempt += 1;
      clearContextTimer();
      setMusic('paused');
      music.pause();
    } else {
      musicEnabled = true;
      if (musicStatus === 'error') {
        musicIsPlaying = false;
        setMusic('loading');
        music.load();
        if (!musicStarted) {
          firstSeekPending = true;
          seekRequested = false;
          music.muted = !graph;
          updateMix(0);
          try {
            music.currentTime = FIRST_MUSIC_POSITION;
          } catch {
            // Metadata will make the first seek possible.
          }
        }
      }
      attemptMusic();
    }
  }

  music.addEventListener('loadedmetadata', prepareInitialSeek);
  music.addEventListener('loadeddata', prepareInitialSeek);
  music.addEventListener('canplay', prepareInitialSeek);
  music.addEventListener('seeked', onMusicSeeked);
  music.addEventListener('playing', onMusicPlaying);
  music.addEventListener('waiting', onMusicWaiting);
  music.addEventListener('pause', onMusicPause);
  music.addEventListener('error', onMusicError);
  voice.addEventListener('playing', onVoicePlaying);
  voice.addEventListener('pause', onVoicePause);
  voice.addEventListener('ended', onVoiceEnded);
  voice.addEventListener('error', onVoiceError);
  graph?.context.addEventListener('statechange', onContextStateChange);

  function start() {
    music.src = MUSIC_URL;
    voice.src = VOICE_URL;
    music.load();
    voice.load();

    let startPositionAccepted = false;
    try {
      music.currentTime = FIRST_MUSIC_POSITION;
      startPositionAccepted = Math.abs(music.currentTime - FIRST_MUSIC_POSITION) < 0.05;
    } catch {
      // Wait for metadata before seeking if this browser cannot seek yet.
    }

    if (graph && startPositionAccepted && !musicAttempted) attemptMusic();
    else prepareInitialSeek();
  }

  function destroy() {
    disposed = true;
    musicAttempt += 1;
    voiceAttempt += 1;
    clearContextTimer();
    if (volumeTimer !== undefined) window.clearInterval(volumeTimer);

    music.removeEventListener('loadedmetadata', prepareInitialSeek);
    music.removeEventListener('loadeddata', prepareInitialSeek);
    music.removeEventListener('canplay', prepareInitialSeek);
    music.removeEventListener('seeked', onMusicSeeked);
    music.removeEventListener('playing', onMusicPlaying);
    music.removeEventListener('waiting', onMusicWaiting);
    music.removeEventListener('pause', onMusicPause);
    music.removeEventListener('error', onMusicError);
    voice.removeEventListener('playing', onVoicePlaying);
    voice.removeEventListener('pause', onVoicePause);
    voice.removeEventListener('ended', onVoiceEnded);
    voice.removeEventListener('error', onVoiceError);
    graph?.context.removeEventListener('statechange', onContextStateChange);

    music.pause();
    voice.pause();
    music.removeAttribute('src');
    voice.removeAttribute('src');
    music.load();
    voice.load();
    if (voiceRef.current === voice) voiceRef.current = null;

    if (graph) {
      graph.source.disconnect();
      graph.filter.disconnect();
      graph.filtered.disconnect();
      graph.clean.disconnect();
      graph.output.disconnect();
      if (graph.context.state !== 'closed') {
        void graph.context.close().catch(() => undefined);
      }
    }
  }

  return { start, openGift, playVoiceFromGesture, stopVoice, toggleMusicFromGesture, destroy };
}

export default function useDafneAudio() {
  const [musicStatus, setMusicStatus] = useState<MusicStatus>('loading');
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('idle');
  const voiceRef = useRef<HTMLAudioElement | null>(null);
  const controllerRef = useRef<AudioController | null>(null);
  const unmountedRef = useRef(false);

  const ensureController = useCallback(() => {
    if (unmountedRef.current) return null;
    if (controllerRef.current) return controllerRef.current;

    const controller = createAudioController(voiceRef, setMusicStatus, setVoiceStatus);
    controllerRef.current = controller;
    controller.start();
    return controller;
  }, []);

  useEffect(() => {
    unmountedRef.current = false;
    const controller = ensureController();
    return () => {
      unmountedRef.current = true;
      if (controllerRef.current === controller) controllerRef.current = null;
      controller?.destroy();
    };
  }, [ensureController]);

  const openGift = useCallback((origin: GiftOrigin) => {
    ensureController()?.openGift(origin);
  }, [ensureController]);

  const playVoiceFromGesture = useCallback(() => {
    ensureController()?.playVoiceFromGesture();
  }, [ensureController]);

  const stopVoice = useCallback(() => {
    controllerRef.current?.stopVoice();
  }, []);

  const toggleMusicFromGesture = useCallback(() => {
    ensureController()?.toggleMusicFromGesture();
  }, [ensureController]);

  return {
    musicStatus,
    voiceStatus,
    voiceRef,
    openGift,
    playVoiceFromGesture,
    stopVoice,
    toggleMusicFromGesture,
  };
}
