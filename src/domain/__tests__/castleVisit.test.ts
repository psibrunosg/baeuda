import { describe, expect, it } from 'vitest';
import { CONCEPT_AUDIO_KEY } from '../../content/audioManifest';
import { CASTLE_AUDIO_LINES } from '../../content/speech/castle';
import { INVENTORY_CATALOG } from '../inventoryAndQuests';
import { INTERIOR_TASKS } from '../interiorCompletion';
import { CASTLE_STEPS, expectedTarget, INITIAL, isDone, isRepeatTap, progress, promptKey, tap, type CastleTarget } from '../castleVisit';
// The voice table of the recording script, read as text (no node:fs in tests).
import generateAudio from '../../../scripts/generate_audio.py?raw';

const ITEMS = ['tower', 'bridge', 'stone', 'king', 'queen', 'plaque', 'well'] as const;

describe('castleVisit', () => {
  it('goes through the visit in order, each right tap saying the next line', () => {
    let state = INITIAL;
    expect(promptKey(state)).toBe('castle_welcome');
    for (const { target } of CASTLE_STEPS) {
      expect(expectedTarget(state)).toBe(target);
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      expect(result.state.step).toBe(state.step + 1);
      expect(result.say).toBe(promptKey(result.state));
      state = result.state;
    }
    expect(isDone(state)).toBe(true);
    expect(promptKey(state)).toBe('castle_done');
    expect(CASTLE_STEPS.map((s) => s.target)).toEqual<CastleTarget[]>(['guide', 'tower', 'bridge', 'stone', 'king', 'queen', 'plaque', 'guide']);
  });

  it('names a wrong object without advancing, and only counts it before the end', () => {
    for (let step = 0; step <= CASTLE_STEPS.length; step++) {
      const state = { step };
      for (const target of ITEMS) {
        if (target === expectedTarget(state)) continue;
        const result = tap(state, target);
        expect(result.state, `${step} ${target}`).toBe(state);
        expect(result.wrong, `${step} ${target}`).toBe(step < CASTLE_STEPS.length);
        expect(result.say).toBe(target === 'queen' && expectedTarget(state) === 'king' ? 'castle_not_king' : `castle_that_${target}`);
      }
    }
  });

  it('has the guide repeat his question, or say goodbye once the visit is over', () => {
    for (let step = 0; step < CASTLE_STEPS.length; step++) {
      if (expectedTarget({ step }) === 'guide') continue;
      expect(tap({ step }, 'guide')).toEqual({ state: { step }, say: promptKey({ step }), wrong: false });
    }
    expect(tap({ step: CASTLE_STEPS.length }, 'guide').say).toBe('castle_guide_bye');
  });

  it('changes the scene only once each thing is done, so what the guide says is what the learner sees', () => {
    const at = (step: number) => progress({ step });
    // the tower is tapped at step 1: the banner is up when the bridge is asked for
    expect(at(1).flagUp).toBe(false);
    expect(at(2).flagUp).toBe(true);
    // the bridge is tapped at step 2: it is down when "the bridge is down" is said (step 3)
    expect(at(2).bridgeDown).toBe(false);
    expect(at(3).bridgeDown).toBe(true);
    // the plaque is read at step 6: it is lit when the century is said (step 7)
    expect(at(6).plaqueLit).toBe(false);
    expect(at(7).plaqueLit).toBe(true);
    expect(at(CASTLE_STEPS.length - 1).finished).toBe(false);
    expect(at(CASTLE_STEPS.length).finished).toBe(true);
    expect(CASTLE_AUDIO_LINES.castle_ask_stone.phrase).toMatch(/bridge is down/);
    expect(CASTLE_AUDIO_LINES.castle_ask_finish.phrase).toMatch(/twelfth century/);
  });

  it('ignores a double tap, for longer once the visit is done', () => {
    const last = { target: 'king' as const, at: 1000 };
    expect(isRepeatTap(null, 'king', false, 1000)).toBe(false);
    expect(isRepeatTap(last, 'king', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'king', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'king', true, 2499)).toBe(true);
    expect(isRepeatTap(last, 'queen', false, 1100)).toBe(false);
  });

  it('has a line for every key it can say, all with the castle_ prefix and a recorded mp3', () => {
    const keys = [...CASTLE_STEPS.map((s) => s.say), 'castle_done', 'castle_guide_bye', 'castle_not_king', ...ITEMS.map((t) => `castle_that_${t}`)];
    for (const key of keys) expect(CASTLE_AUDIO_LINES, key).toHaveProperty(key);
    for (const [key, line] of Object.entries(CASTLE_AUDIO_LINES)) {
      expect(key.startsWith('castle_')).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.cues.length).toBeGreaterThan(0);
    }
    const recorded = Object.keys(import.meta.glob('/public/audio/lesson1/castle_*.mp3'))
      .map((path) => path.split('/').pop()!.replace('.mp3', ''))
      .sort();
    expect(recorded).toEqual(Object.keys(CASTLE_AUDIO_LINES).sort());
  });

  it('speaks Edwin in his own voice and the words in the narrator voice', () => {
    const rule = /\(r"([^"]+)",\s*"([^"]+)"\)/g;
    const voices = [...generateAudio.matchAll(rule)].map(([, pattern, voice]) => [new RegExp(`^(?:${pattern})`), voice] as const);
    const voiceFor = (key: string) => voices.find(([pattern]) => pattern.test(key))?.[1] ?? 'narrator';
    for (const key of Object.keys(CASTLE_AUDIO_LINES)) {
      expect(voiceFor(key), key).toBe(key.startsWith('castle_word_') ? 'narrator' : 'bm_fable');
    }
  });

  it('says what the learner just did: the tower, the king and the queen, the plaque', () => {
    expect(CASTLE_AUDIO_LINES.castle_ask_bridge.phrase).toMatch(/that is the tower/);
    expect(CASTLE_AUDIO_LINES.castle_ask_queen.phrase).toMatch(/that is the king/);
    expect(CASTLE_AUDIO_LINES.castle_ask_king.phrase).toMatch(/beard and a sword/);
    expect(CASTLE_AUDIO_LINES.castle_not_king.phrase).toMatch(/That is the queen/);
    expect(CASTLE_AUDIO_LINES.castle_ask_tower.phrase).toMatch(/used to watch/);
  });

  it('speaks every concept the task records, each with a word line, and pays an old key', () => {
    const { concepts, heard = [] } = INTERIOR_TASKS.castle_done!;
    const story = [...CASTLE_STEPS.map((s) => s.say), 'castle_done' as const].map((key) => CASTLE_AUDIO_LINES[key].phrase).join(' ').toLowerCase();
    for (const concept of [...concepts, ...heard]) {
      expect(story, concept).toContain(concept.replace('_', ' '));
      const key = CONCEPT_AUDIO_KEY[concept];
      expect(key, concept).toBeTruthy();
      // stone, bridge and built were taught in other places and keep their own word line
      if (['stone', 'bridge', 'built'].includes(concept)) continue;
      expect(key, concept).toBe(`castle_word_${concept}`);
      expect(CASTLE_AUDIO_LINES[key as keyof typeof CASTLE_AUDIO_LINES].phrase.toLowerCase(), concept).toContain(concept.replace('_', ' '));
    }
    expect(INVENTORY_CATALOG.castle_key?.speechKey).toBe('castle_word_castle');
  });
});
