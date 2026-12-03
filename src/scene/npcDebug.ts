import { scorePlaces, type Npc, type World } from './npcSim';

/**
 * ?dev=1 text: the residents nearest the player, what each is doing, where it is bound and what it would
 * rather do if it chose again right now (the place it is at is left out, as in a real choice).
 */
export function npcDebugText(npcs: readonly Npc[], w: World, limit = 5): string {
  const from = w.player ?? { x: 0, z: 0 };
  const id = (k: number) => w.town.pois[k].id;
  const rows = npcs
    .filter((n) => n.state !== 'gone')
    .sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z))
    .slice(0, limit)
    .map((n) => {
      // a visitor done with its errands has no choice left: it goes back to the car
      const top =
        n.visitor && n.trips >= n.maxTrips
          ? ['back to the car']
          : scorePlaces(n, w)
              .sort((a, b) => b.score - a.score)
              .slice(0, 3)
              .map((s) => `${id(s.k)} ${s.score.toFixed(1)}`);
      return `#${n.id} ${n.waiting ? 'wait' : n.state} ${n.path.length ? '>' : '@'} ${id(n.path.length ? n.goal : n.at)}\n   ${top.join(' · ')}`;
    });
  return [`${w.hour.toFixed(1)}h ${w.rain ? 'rain' : 'dry'}`, ...rows].join('\n');
}
