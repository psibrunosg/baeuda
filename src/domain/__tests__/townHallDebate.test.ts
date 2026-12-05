import { describe, expect, it } from 'vitest';
import { CONCEPT_AUDIO_KEY } from '../../content/audioManifest';
import { HALL_AUDIO_LINES } from '../../content/speech/townHall';
import { INTERIOR_TASKS } from '../interiorCompletion';
import { INVENTORY_CATALOG } from '../inventoryAndQuests';
import {
  HALL_IDEAS,
  hintTargets,
  HALL_RESIDENTS,
  HALL_REWARD_ID,
  INITIAL,
  isRepeatTap,
  pairKey,
  promptKey,
  tap,
  validTargets,
  type HallIdea,
  type HallState,
  type HallTarget,
} from '../townHallDebate';

const TARGETS: readonly HallTarget[] = ['mayor', ...HALL_RESIDENTS, ...HALL_IDEAS, 'urn', 'polite', 'blunt'];
const WORDS = ['vote', 'agree', 'could', 'opinion', 'however', 'actually', 'would', 'council'] as const;

const LISTEN_ORDERS = HALL_RESIDENTS.flatMap((a) =>
  HALL_RESIDENTS.filter((b) => b !== a).map((b) => [a, b, HALL_RESIDENTS.find((c) => c !== a && c !== b)!] as const),
);

/** Taps in order, each of which must be accepted without a mistake. */
function play(targets: readonly HallTarget[], from: HallState = INITIAL) {
  let state = from;
  const said = targets.map((target) => {
    const result = tap(state, target);
    expect(result.wrong, `${state.phase} ${target}`).toBe(false);
    state = result.state;
    return result.say;
  });
  return { state, said };
}

const OPENING: readonly HallTarget[] = ['mayor', 'sam', 'nina', 'omar', 'mayor'];
const mission = (first: HallIdea, second: HallIdea): HallTarget[] => [...OPENING, first, 'urn', second, 'polite'];

/** One state per phase, plus a half-heard one. */
const STATES: HallState[] = [
  INITIAL,
  play(['mayor']).state,
  play(['mayor', 'nina']).state,
  play(['mayor', 'sam', 'nina', 'omar']).state,
  play(OPENING).state,
  play([...OPENING, 'trees']).state,
  play([...OPENING, 'trees', 'urn']).state,
  play([...OPENING, 'trees', 'urn', 'stage']).state,
  play(mission('trees', 'stage')).state,
];

describe('townHallDebate', () => {
  it('welcomes, listens, votes, finds a second idea and proposes politely', () => {
    const { state, said } = play(mission('market', 'trees'));
    expect(said).toEqual([
      'hall_ask_listen',
      'hall_sam',
      'hall_nina',
      'hall_omar',
      'hall_ask_vote',
      'hall_vote_market',
      'hall_ask_second',
      'hall_pair_trees_market',
      'hall_done',
    ]);
    expect(state).toEqual({ phase: 'done', heard: ['sam', 'nina', 'omar'], ideas: ['market', 'trees'] });
    expect(validTargets(state)).toEqual([]);
    expect(INVENTORY_CATALOG[HALL_REWARD_ID]?.speechKey).toBe('hall_word_vote');
  });

  it('accepts the three neighbours in any order', () => {
    expect(LISTEN_ORDERS).toHaveLength(6);
    for (const order of LISTEN_ORDERS) {
      const { state, said } = play(['mayor', ...order]);
      expect(said.slice(1)).toEqual(order.map((r) => `hall_${r}`));
      expect(state.phase, `${order}`).toBe('report');
      expect(state.heard).toEqual(order);
    }
  });

  it('takes any vote and any different second idea, with one line for each of the three pairs', () => {
    const pairs = new Set<string>();
    for (const first of HALL_IDEAS) {
      for (const second of HALL_IDEAS.filter((i) => i !== first)) {
        const { state, said } = play(mission(first, second));
        expect(state.ideas).toEqual([first, second]);
        expect(said[5]).toBe(`hall_vote_${first}`);
        expect(said[7]).toBe(pairKey([second, first]));
        expect(HALL_AUDIO_LINES[said[7]!]).toBeDefined();
        pairs.add(said[7]!);
      }
    }
    expect([...pairs].sort()).toEqual(['hall_pair_market_stage', 'hall_pair_trees_market', 'hall_pair_trees_stage']);
  });

  it('lets the vote change until the ballot box is used, without a mistake', () => {
    for (const first of HALL_IDEAS) {
      const state = play([...OPENING, first]).state;
      expect(tap(state, first)).toEqual({ state, say: `hall_vote_${first}`, wrong: false });
      for (const other of HALL_IDEAS.filter((i) => i !== first)) {
        const changed = tap(state, other);
        expect(changed).toEqual({ state: { ...state, ideas: [other] }, say: `hall_vote_${other}`, wrong: false });
        expect(play(['urn'], changed.state).state).toMatchObject({ phase: 'compromise', ideas: [other] });
      }
    }
  });

  it('hints every idea while the choice is free, and one target otherwise', () => {
    for (const state of STATES) {
      const free = state.phase === 'vote' || state.phase === 'compromise';
      expect(hintTargets(state), state.phase).toEqual(free ? validTargets(state) : validTargets(state).slice(0, 1));
    }
    expect(hintTargets(play(OPENING).state)).toEqual(['trees', 'market', 'stage']);
    expect(hintTargets(play([...OPENING, 'market', 'urn']).state)).toEqual(['trees', 'stage']);
  });

  it('gently refuses the same idea twice, without a mistake', () => {
    for (const first of HALL_IDEAS) {
      const state = play([...OPENING, first, 'urn']).state;
      expect(tap(state, first)).toEqual({ state, say: 'hall_same_idea', wrong: false });
      expect(validTargets(state)).not.toContain(first);
    }
  });

  it('recasts the blunt card as a mistake and still waits for the polite one', () => {
    const state = play([...OPENING, 'stage', 'urn', 'market']).state;
    expect(tap(state, 'blunt')).toEqual({ state, say: 'hall_recast', wrong: true });
    expect(HALL_AUDIO_LINES.hall_recast.phrase).toBe('In a council, we say: Could we try both, please?');
    expect(validTargets(state)).toEqual(['polite']);
    expect(tap(state, 'polite').state.phase).toBe('done');
  });

  it('never counts a mistake for the mayor, who repeats the request', () => {
    for (const state of STATES) {
      if (validTargets(state).includes('mayor')) continue;
      expect(tap(state, 'mayor'), state.phase).toEqual({ state, say: promptKey(state), wrong: false });
    }
  });

  it('lets the neighbours say their opinion at any time, counting it only while listening', () => {
    for (const state of STATES) {
      for (const resident of HALL_RESIDENTS) {
        const result = tap(state, resident);
        expect(result.say).toBe(`hall_${resident}`);
        expect(result.wrong).toBe(false);
        if (!validTargets(state).includes(resident)) expect(result.state).toBe(state);
      }
    }
  });

  it('keeps the same state on anything off the path, and marks it only during the mission', () => {
    for (const state of STATES) {
      for (const target of [...HALL_IDEAS, 'urn', 'polite', 'blunt'] as const) {
        if (validTargets(state).includes(target)) continue;
        // the ideas change or confirm the vote until it is in the box: covered above
        if (state.phase === 'ballot' && (HALL_IDEAS as readonly string[]).includes(target)) continue;
        const result = tap(state, target);
        expect(result.state, `${state.phase} ${target}`).toBe(state);
        const gentle = state.phase === 'compromise' && result.say === 'hall_same_idea';
        expect(result.wrong, `${state.phase} ${target}`).toBe(!gentle && state.phase !== 'done');
      }
    }
  });

  it('only changes on the valid targets, or on another idea before the ballot box', () => {
    for (const state of STATES) {
      for (const target of TARGETS) {
        const switched = state.phase === 'ballot' && (HALL_IDEAS as readonly string[]).includes(target) && target !== state.ideas[0];
        expect(tap(state, target).state !== state, `${state.phase} ${target}`).toBe(switched || validTargets(state).includes(target));
      }
    }
  });

  it('ignores a double tap, for longer once the debate is done', () => {
    const last = { target: 'urn' as const, at: 1000 };
    expect(isRepeatTap(last, 'urn', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'urn', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'urn', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'mayor', false, 1100)).toBe(false);
    expect(isRepeatTap(null, 'mayor', false, 0)).toBe(false);
  });

  it('speaks with its own prefix, a cue list per line and no Portuguese', () => {
    for (const [key, line] of Object.entries(HALL_AUDIO_LINES)) {
      expect(key.startsWith('hall_'), key).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.cues.at(-1)?.viseme, key).toBeNull();
      expect(line.phrase, key).not.toMatch(/[ãõçáéíóúâêô]/i);
    }
  });

  it('records what the learner did and what was only heard, each with a line that says it', () => {
    const { concepts, heard = [] } = INTERIOR_TASKS.hall_done!;
    expect(concepts).toEqual(['vote', 'could']);
    expect(heard).toEqual(['agree', 'opinion', 'however', 'actually', 'would', 'council']);
    const spoken = play(mission('trees', 'market')).said.concat('hall_welcome');
    const text = spoken.map((key) => HALL_AUDIO_LINES[key as keyof typeof HALL_AUDIO_LINES].phrase).join(' ').toLowerCase();
    for (const id of [...concepts, ...heard]) expect(text, id).toContain(id);
    for (const id of WORDS) expect(CONCEPT_AUDIO_KEY[id]).toBe(`hall_word_${id}`);
  });
});
