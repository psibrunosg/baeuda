import { describe, expect, it } from 'vitest';
import { AUDIO_MANIFEST, CONCEPT_AUDIO_KEY } from '../../content/audioManifest';
import { CONCEPT_VISUALS } from '../../content/lesson1Cafe';
import { getEffectiveCoins } from '../avatarShop';
import { ALL_CONCEPTS } from '../constellation';
import { INTERIOR_TASKS, recordInteriorCompletion } from '../interiorCompletion';
import { createInitialProfile } from '../learnerMemory';
import { buildSrsReviewPairs } from '../srsEngine';
import type { ConceptId, ConceptNode, LearnerProfile, SpeechKey } from '../types';

const now = '2026-11-27T12:00:00.000Z';

describe('interior task completion', () => {
  it.each(Object.entries(INTERIOR_TASKS))('records %s once: memory, coins and streak', (key, task) => {
    const start = createInitialProfile();
    const done = recordInteriorCompletion(start, key as SpeechKey, now);

    const heard = task!.heard ?? [];
    for (const id of [...task!.concepts, ...heard]) {
      expect(done.constellation[id]?.stage, id).toBe(heard.includes(id) ? 'seed' : 'root');
      expect(ALL_CONCEPTS, id).toContain(id);
      expect(CONCEPT_VISUALS[id], id).toBeDefined();
      expect(AUDIO_MANIFEST[CONCEPT_AUDIO_KEY[id]].phrase.toLowerCase(), id).toContain(id.replaceAll('_', ' '));
    }
    expect(done.completedLessonIds).toContain(task!.activityId);
    expect(getEffectiveCoins(done)).toBe(getEffectiveCoins(start) + 20);
    expect(done.dailyStreak?.lastDate).toBe('2026-11-27');
    // the done line repeats when the NPC is tapped again
    expect(recordInteriorCompletion(done, key as SpeechKey, now)).toBe(done);
  });

  it('ignores lines that end no task', () => {
    const profile = createInitialProfile();
    expect(recordInteriorCompletion(profile, 'bakery_welcome', now)).toBe(profile);
  });

  it('leaves a word the learner already knows untouched when it is only heard', () => {
    const start = createInitialProfile();
    const big = { ...recordInteriorCompletion(start, 'boutique_done', now).constellation.big!, stage: 'voice' as const, intervalHours: 168 };
    const done = recordInteriorCompletion({ ...start, constellation: { big } }, 'boutique_done', now);
    expect(done.constellation.big).toEqual(big);
  });

  it('brings the new words into spaced review', () => {
    const done = recordInteriorCompletion(createInitialProfile(), 'barber_done', now);
    expect(buildSrsReviewPairs(done).map((p) => p.label)).toEqual(
      expect.arrayContaining(['Comb', 'Scissors', 'Beard']),
    );
  });
});

describe('festival night milestone', () => {
  // Readiness of a2_festival_night: the five neighborhood interiors and 20 root / 8 voice / 3 fluent words.
  const ready = (): LearnerProfile => {
    const constellation: Partial<Record<ConceptId, ConceptNode>> = {};
    ALL_CONCEPTS.slice(0, 22).forEach((id, i) => {
      constellation[id] = { id, stage: i < 4 ? 'fluent' : i < 10 ? 'voice' : 'root', originLocation: 'cafe', neededHint: false, lastContactAt: now };
    });
    return { ...createInitialProfile(), completedInteriors: ['cafe', 'market', 'plaza', 'pizzeria', 'pharmacy'], constellation };
  };

  it('is not recorded when the learner is not ready', () => {
    const done = recordInteriorCompletion(createInitialProfile(), 'festival_done', now);
    expect(done.completedLessonIds).toContain('map_festival');
    expect(done.completedMilestoneIds ?? []).not.toContain('a2_festival_night');
  });

  it('is recorded when the learner is ready, once', () => {
    const done = recordInteriorCompletion(ready(), 'festival_done', now);
    expect(done.completedMilestoneIds).toContain('a2_festival_night');
    expect(recordInteriorCompletion(done, 'festival_done', now)).toBe(done);
  });

  it('is recorded on a replay once the learner has become ready', () => {
    const early = recordInteriorCompletion({ ...ready(), constellation: {} }, 'festival_done', now);
    expect(early.completedMilestoneIds ?? []).not.toContain('a2_festival_night');
    const later = recordInteriorCompletion({ ...early, constellation: ready().constellation }, 'festival_done', now);
    expect(later.completedMilestoneIds).toContain('a2_festival_night');
    expect(getEffectiveCoins(later)).toBe(getEffectiveCoins(early) + 20);
  });

  it('is only given by the festival', () => {
    for (const [key, task] of Object.entries(INTERIOR_TASKS)) {
      if (key !== 'festival_done') expect(task!.milestone, key).toBeUndefined();
    }
    expect(recordInteriorCompletion(ready(), 'lake_done', now).completedMilestoneIds ?? []).not.toContain('a2_festival_night');
  });
});
