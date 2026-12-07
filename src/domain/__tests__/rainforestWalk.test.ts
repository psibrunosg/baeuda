import { describe, expect, it } from 'vitest';
import { CONCEPT_AUDIO_KEY } from '../../content/audioManifest';
import { CONCEPT_VISUALS } from '../../content/lesson1Cafe';
import { RAINFOREST_AUDIO_LINES } from '../../content/speech/rainforest';
import { INTERIOR_TASKS } from '../interiorCompletion';
import { INVENTORY_CATALOG } from '../inventoryAndQuests';
import { PLACES } from '../neighborhoodGraph';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  promptKey,
  RAINFOREST_REWARD_ID,
  RAINFOREST_STEPS,
  tap,
  walkDone,
  type RainforestItem,
} from '../rainforestWalk';

const DONE = { step: RAINFOREST_STEPS.length };
const ITEMS: readonly RainforestItem[] = ['binoculars', 'toucan', 'tree', 'climate', 'monkey', 'stump'];
const STEPS = RAINFOREST_STEPS.map((_, step) => ({ step }));
const MISSION = ['guide', 'binoculars', 'toucan', 'tree', 'climate', 'monkey', 'stump'] as const;
const NEW_WORDS = ['rainforest', 'species', 'oxygen', 'climate', 'endangered', 'because_of'] as const;

describe('rainforestWalk', () => {
  it('looks for species, finds oxygen and the climate, then an endangered animal and why', () => {
    let state = INITIAL;
    const said = MISSION.map((target) => {
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      expect(result.state.step).toBe(state.step + 1);
      state = result.state;
      return result.say;
    });
    expect(said).toEqual([
      'rainforest_ask_binoculars',
      'rainforest_ask_species',
      'rainforest_ask_oxygen',
      'rainforest_ask_climate',
      'rainforest_ask_endangered',
      'rainforest_ask_because',
      'rainforest_done',
    ]);
    expect(state).toEqual(DONE);
    expect(expectedTarget(state)).toBeNull();
    expect(STEPS.some(walkDone)).toBe(false);
    expect(walkDone(DONE)).toBe(true);
  });

  it('gives field binoculars, found only in the rainforest', () => {
    expect(INVENTORY_CATALOG[RAINFOREST_REWARD_ID]?.speechKey).toBe('rainforest_that_binoculars');
    expect(PLACES.rainforest_canopy?.grants).toEqual([RAINFOREST_REWARD_ID]);
  });

  it('does not advance on a wrong tap, and only counts it during the walk', () => {
    for (const state of [...STEPS, DONE]) {
      for (const target of ITEMS) {
        if (RAINFOREST_STEPS[state.step]?.target === target) continue;
        expect(tap(state, target), `${state.step} ${target}`).toEqual({
          state,
          say: `rainforest_that_${target}`,
          wrong: state.step < RAINFOREST_STEPS.length,
        });
      }
    }
  });

  it('repeats the request, without a mistake, for the researcher', () => {
    for (const state of [...STEPS.slice(1), DONE]) {
      expect(tap(state, 'guide')).toEqual({ state, say: promptKey(state), wrong: false });
    }
  });

  it('ignores a double tap, for longer once the walk is done', () => {
    const last = { target: 'toucan' as const, at: 1000 };
    expect(isRepeatTap(last, 'toucan', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'toucan', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'toucan', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'monkey', false, 1100)).toBe(false);
  });

  it('speaks with its own prefix and a cue list per line, and shows cause and effect with "because of"', () => {
    for (const [key, line] of Object.entries(RAINFOREST_AUDIO_LINES)) {
      expect(key.startsWith('rainforest_'), key).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.cues.at(-1)?.viseme, key).toBeNull();
      expect(line.phrase, key).not.toMatch(/[ãõçáéíóúâêô]/i);
    }
    expect(RAINFOREST_AUDIO_LINES.rainforest_done.phrase).toMatch(/because of the cut trees/);
  });

  it('asks for climate and endangered by ear, and only lets the other new words be heard', () => {
    const { concepts, heard = [] } = INTERIOR_TASKS.rainforest_done!;
    expect(concepts).toEqual(['climate', 'endangered']);
    expect(heard).toEqual(['rainforest', 'species', 'oxygen', 'because_of', 'protect']);
    const ask = (target: RainforestItem) => RAINFOREST_AUDIO_LINES[RAINFOREST_STEPS.find((s) => s.target === target)!.say].phrase;
    // the request names the word and nothing else that points at the target
    expect(ask('climate').split('. ').at(-1)).toBe('Now show me the climate here.');
    expect(ask('monkey').split('. ').at(-1)).toBe('Now find an endangered animal.');
    const mission = [...RAINFOREST_STEPS.map((s) => s.say), 'rainforest_done' as const];
    const spoken = mission.map((key) => RAINFOREST_AUDIO_LINES[key].phrase).join(' ').toLowerCase();
    for (const id of [...concepts, ...heard]) expect(spoken).toContain(id.replace('_', ' '));
    for (const id of NEW_WORDS) {
      expect(CONCEPT_AUDIO_KEY[id]).toBe(`rainforest_word_${id}`);
      expect(CONCEPT_VISUALS[id].position3D[1], id).toBe(-11.65);
    }
    // protect is the wildlife park's word, reused here
    expect(CONCEPT_AUDIO_KEY.protect).toBe('wild_word_protect');
  });

  it('has a recorded mp3 for every rainforest line', () => {
    const recorded = Object.keys(import.meta.glob('/public/audio/lesson1/rainforest_*.mp3'))
      .map((path) => path.split('/').pop()!.replace('.mp3', ''))
      .sort();
    expect(recorded).toEqual(Object.keys(RAINFOREST_AUDIO_LINES).sort());
  });
});
