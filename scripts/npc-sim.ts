/**
 * Deterministic NPC simulation report: the old city life vs the autonomous NPCs.
 *   npm run sim:npc -- [days=3] [seed=77]
 */
import { autonomousMind, legacyMind, runSim } from '../src/scene/npcHarness';

const [days = 3, seed = 77] = process.argv.slice(2).map(Number);
const rows = [runSim(legacyMind(), { days, seed }), runSim(autonomousMind(), { days, seed })];
const fmt = (v: number | null | number[], d = 3) => (Array.isArray(v) ? v.join(' ') : v === null ? 'n/a' : Number.isInteger(v) ? String(v) : v.toFixed(d));
const keys = Object.keys(rows[0]).filter((k) => k !== 'name') as Array<keyof (typeof rows)[0]>;
console.log(`| metric | ${rows.map((r) => r.name).join(' | ')} |\n|---|---|---|`);
for (const k of keys) console.log(`| ${k} | ${rows.map((r) => fmt(r[k] as number | null | number[])).join(' | ')} |`);
