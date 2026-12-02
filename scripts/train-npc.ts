/**
 * Offline neuroevolution for the NPC brains (steering + destination planner).
 *   npm run train:npc -- [gens=60] [pop=60] [seed=0]
 * Continues from src/scene/npcBrains.json when the shape matches, and only overwrites a brain if it improves.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { evolve } from '../src/scene/brain';
import { NPC_BRAIN_SPECS, type NpcBrains } from '../src/scene/npcBrains';

const [gens = 60, pop = 60, seedOff = 0] = process.argv.slice(2).map(Number);
const file = 'src/scene/npcBrains.json';
const saved = JSON.parse(readFileSync(file, 'utf8')) as Record<string, { sizes: number[]; w: number[]; score: number }>;

for (const k of Object.keys(NPC_BRAIN_SPECS) as Array<keyof NpcBrains>) {
  const spec = NPC_BRAIN_SPECS[k];
  const prev = saved[k]?.sizes.join() === spec.sizes.join() ? saved[k] : undefined;
  const start = prev ? { sizes: spec.sizes, w: Float32Array.from(prev.w) } : undefined;
  const t0 = Date.now();
  const { net, score } = evolve(spec.sizes, spec.fitness, spec.seed + seedOff, {
    pop,
    gens,
    start,
    onGen: (g, best) => g % 10 === 0 && console.log(`${k} gen ${g} best ${best.toFixed(2)}`),
  });
  const before = prev ? spec.fitness(start!) : -Infinity;
  console.log(`${k}: ${score.toFixed(2)} (before ${before.toFixed(2)}) in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  if (score > before) saved[k] = { sizes: [...spec.sizes], w: Array.from(net.w, (x) => Math.round(x * 1e5) / 1e5), score: Math.round(score * 100) / 100 };
}
writeFileSync(file, JSON.stringify(saved) + '\n');
