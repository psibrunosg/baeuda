import { afterEach, describe, expect, it, vi } from 'vitest';
import { AUDIO_MANIFEST } from '../../content/audioManifest';
import { createAudioPlayer, resolveActiveViseme, type AudioStatus } from '../audioPlayer';

describe('resolveActiveViseme', () => {
  it('returns the active viseme for a given playback timestamp', () => {
    const cues = AUDIO_MANIFEST.ask_cup.cues;
    expect(resolveActiveViseme(cues, 0.0)).toBe('viseme_aa');
    expect(resolveActiveViseme(cues, 0.3)).toBe('viseme_mbp');
    expect(resolveActiveViseme(cues, 0.7)).toBe('viseme_ee');
    expect(resolveActiveViseme(cues, 1.2)).toBeNull();
  });
});

describe('createAudioPlayer', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('falls back to a timed virtual clock when Audio fails to load/play and fires onEnded', () => {
    vi.useFakeTimers();
    const statuses: AudioStatus[] = [];
    const onEnded = vi.fn();

    const player = createAudioPlayer({
      createAudioElement: () => null,
      onStatusChange: (status) => statuses.push(status),
    });

    player.play('demo_cup', { playbackRate: 1, onEnded });

    expect(player.speechRef.isPlaying()).toBe(true);
    expect(statuses[statuses.length - 1]).toMatchObject({
      mode: 'fallback',
      key: 'demo_cup',
      src: '/audio/lesson1/demo_cup.mp3',
      phrase: 'Cup.',
      isPlaying: true,
    });

    vi.advanceTimersByTime(AUDIO_MANIFEST.demo_cup.fallbackDurationMs + 50);
    expect(onEnded).toHaveBeenCalledTimes(1);
    expect(player.speechRef.isPlaying()).toBe(false);
    player.dispose();
  });

  it('loads clips under the site base path and stretches the cues to the clip length', () => {
    vi.stubEnv('BASE_URL', '/baeuda/');
    const clip = {
      duration: (AUDIO_MANIFEST.ask_cup.fallbackDurationMs * 2) / 1000,
      play: () => Promise.resolve(),
      pause: () => {},
    } as unknown as HTMLAudioElement;
    const createAudioElement = vi.fn(() => clip);
    const player = createAudioPlayer({ createAudioElement });

    player.play('ask_cup');
    expect(createAudioElement).toHaveBeenCalledWith('/baeuda/audio/lesson1/ask_cup.mp3');

    clip.onloadedmetadata?.(new Event('loadedmetadata'));
    expect(player.speechRef.cues.map((c) => c.at)).toEqual(
      AUDIO_MANIFEST.ask_cup.cues.map((c) => c.at * 2),
    );
    player.dispose();
    vi.unstubAllEnvs();
  });

  it('clears pending fallback timers on dispose without firing onEnded', () => {
    vi.useFakeTimers();
    const onEnded = vi.fn();
    const player = createAudioPlayer({
      createAudioElement: () => null,
    });

    player.play('demo_coffee', { playbackRate: 1, onEnded });
    player.dispose();
    vi.advanceTimersByTime(5000);

    expect(onEnded).not.toHaveBeenCalled();
  });

  it('chains followUpKey after the primary clip finishes and fires onEnded once at the end', () => {
    vi.useFakeTimers();
    const statuses: AudioStatus[] = [];
    const onEnded = vi.fn();

    const player = createAudioPlayer({
      createAudioElement: () => null,
      onStatusChange: (status) => statuses.push(status),
    });

    player.play('demo_cup', {
      playbackRate: 1,
      followUpKey: 'demo_coffee',
      onEnded,
    });

    vi.advanceTimersByTime(AUDIO_MANIFEST.demo_cup.fallbackDurationMs + 10);
    expect(onEnded).not.toHaveBeenCalled();
    expect(player.speechRef.isPlaying()).toBe(true);
    expect(statuses[statuses.length - 1]).toMatchObject({
      key: 'demo_coffee',
      isPlaying: true,
    });

    vi.advanceTimersByTime(AUDIO_MANIFEST.demo_coffee.fallbackDurationMs + 10);
    expect(onEnded).toHaveBeenCalledTimes(1);
    expect(player.speechRef.isPlaying()).toBe(false);
    player.dispose();
  });
});
