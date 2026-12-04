import { describe, expect, it } from 'vitest';
import { CONCEPT_AUDIO_KEY } from '../../content/audioManifest';
import { CAMPSITE_AUDIO_LINES } from '../../content/speech/campsite';
import {
  bagInTent,
  CAMP_REWARD_ID,
  CAMP_STEPS,
  expectedTarget,
  fireLit,
  flashlightOn,
  hintDelayMs,
  INITIAL,
  isRepeatTap,
  promptKey,
  tap,
  type CampItem,
} from '../campsiteVisit';
import { INTERIOR_TASKS } from '../interiorCompletion';
import { INVENTORY_CATALOG } from '../inventoryAndQuests';

const DONE = { step: CAMP_STEPS.length };
const ITEMS: readonly CampItem[] = ['tent', 'sleeping_bag', 'flashlight', 'campfire', 'lake', 'canoe', 'lantern', 'backpack', 'sign'];
const STEPS = CAMP_STEPS.map((_, step) => ({ step }));
const MISSION = ['guide', 'tent', 'sleeping_bag', 'flashlight', 'campfire', 'lake', 'sleeping_bag'] as const;

describe('campsiteVisit', () => {
  it('sets up camp, lights the fire and answers the two questions about last night', () => {
    let state = INITIAL;
    const said = MISSION.map((target) => {
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      expect(result.state.step).toBe(state.step + 1);
      state = result.state;
      return result.say;
    });
    expect(said).toEqual([
      'camp_ask_tent',
      'camp_ask_bag',
      'camp_ask_flashlight',
      'camp_ask_fire',
      'camp_ask_lake',
      'camp_ask_warm',
      'campsite_done',
    ]);
    expect(state).toEqual(DONE);
    expect(expectedTarget(state)).toBeNull();
    expect(INVENTORY_CATALOG[CAMP_REWARD_ID]?.speechKey).toBe('camp_word_flashlight');
  });

  it('changes the scene only after the step that causes it', () => {
    expect(STEPS.map(bagInTent)).toEqual([false, false, false, true, true, true, true]);
    expect(STEPS.map(flashlightOn)).toEqual([false, false, false, false, true, true, true]);
    expect(STEPS.map(fireLit)).toEqual([false, false, false, false, false, true, true]);
    expect([bagInTent(DONE), flashlightOn(DONE), fireLit(DONE)]).toEqual([true, true, true]);
  });

  it('does not advance on a wrong tap, and only counts it during the visit', () => {
    for (const state of [...STEPS, DONE]) {
      for (const target of ITEMS) {
        if (CAMP_STEPS[state.step]?.target === target) continue;
        expect(tap(state, target), `${state.step} ${target}`).toEqual({
          state,
          say: `camp_that_${target}`,
          wrong: state.step < CAMP_STEPS.length,
        });
      }
    }
  });

  it('repeats the request, without a mistake, for the guide', () => {
    for (const state of [...STEPS.slice(1), DONE]) {
      expect(tap(state, 'guide')).toEqual({ state, say: promptKey(state), wrong: false });
    }
  });

  it('holds the hint of a story question until the story has been told', () => {
    expect(STEPS.map((s) => hintDelayMs(s, 5000, 4000))).toEqual([5000, 5000, 5000, 5000, 5000, 9000, 9000]);
    expect(hintDelayMs(DONE, 5000, 4000)).toBe(5000);
  });

  it('ignores a double tap, for longer once the visit is done', () => {
    const last = { target: 'tent' as const, at: 1000 };
    expect(isRepeatTap(last, 'tent', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'tent', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'tent', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'lake', false, 1100)).toBe(false);
  });

  it('tells last night in the past, with its own prefix and a cue list per line', () => {
    expect(CAMPSITE_AUDIO_LINES.camp_ask_lake.phrase).toMatch(/^Last night I sat .* saw stars on the lake\. Where did I see/);
    expect(CAMPSITE_AUDIO_LINES.camp_ask_warm.phrase).toMatch(/I was cold, so I slept .* What did I sleep in\?/);
    expect(CAMPSITE_AUDIO_LINES.campsite_done.phrase).toContain('slept');
    for (const [key, line] of Object.entries(CAMPSITE_AUDIO_LINES)) {
      expect(key.startsWith('camp_') || key === 'campsite_done', key).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.cues.at(-1)?.viseme, key).toBeNull();
    }
  });

  it('records the camp words, each with a line that says it', () => {
    const { concepts, heard = [] } = INTERIOR_TASKS.campsite_done!;
    expect(concepts).toEqual(['tent', 'sleeping_bag', 'flashlight', 'campfire', 'lake']);
    expect(heard).toEqual(['forest', 'star', 'last_night']);
    for (const id of ['tent', 'campfire', 'sleeping_bag', 'flashlight', 'forest', 'lake', 'last_night'] as const) {
      expect(CONCEPT_AUDIO_KEY[id]).toBe(`camp_word_${id}`);
    }
  });

  it('has a recorded mp3 for every camp line', () => {
    const recorded = Object.keys(import.meta.glob('/public/audio/lesson1/camp{_,site_}*.mp3'))
      .map((path) => path.split('/').pop()!.replace('.mp3', ''))
      .sort();
    expect(recorded).toEqual(Object.keys(CAMPSITE_AUDIO_LINES).sort());
  });
});
