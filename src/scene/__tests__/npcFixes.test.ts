import { describe, expect, it } from 'vitest';
import { cityBrains } from '../cityBrains';
import { mulberry32 } from '../cityLifeLogic';
import { npcBrains } from '../npcBrains';
import { FREE, ZEBRA, kindAt } from '../npcNav';
import { makeNpc, stepNpc, type Npc, type World } from '../npcSim';
import { NPC_SPECS, buildTown } from '../npcTown';

const town = buildTown();
const DT = 1 / 30;

function world(): World {
  const b = cityBrains();
  return { town, brains: npcBrains(), crosser: b.crosser, critter: b.critter, cars: [], player: null, t: 0, hour: 10, rain: false, rand: mulberry32(1) };
}

function run(n: Npc, w: World, secs: number) {
  for (let i = 0; i < secs / DT; i++) {
    w.t += DT;
    stepNpc(n, [n], w, DT);
  }
}

/** A resident that has just set off somewhere. */
function walker(w: World, speed?: number): Npc {
  const n = makeNpc(0, town, speed === undefined ? NPC_SPECS[0] : { ...NPC_SPECS[0], speed });
  n.chatCd = 1e9;
  run(n, w, 0.2);
  expect(n.state).toBe('walk');
  return n;
}

describe('npc fixes', () => {
  it('a clock jump while frozen does not skip waypoints', () => {
    const w = world();
    const n = walker(w);
    const pi = n.pi;
    w.t += 60;
    run(n, w, DT);
    expect(n.pi).toBe(pi);
    expect(n.stats.unstuck).toBe(0);
  });

  it('a stuck walker walks itself free instead of teleporting', () => {
    const w = world();
    const n = walker(w, 0); // cannot move: the stuck watchdog fires
    const start = { x: n.x, z: n.z };
    run(n, w, 4.5);
    expect(Math.hypot(n.x - start.x, n.z - start.z)).toBeLessThan(0.01);
    expect(n.direct).toBeGreaterThan(0);
  });

  it('chats start on the pavement, never on a zebra', () => {
    const at = (x: number, z: number, kind: number) => {
      expect(kindAt(town.grid, x, z)).toBe(kind);
      const w = world();
      w.rand = () => 0; // always willing to chat
      const n = makeNpc(0, town);
      n.x = x;
      n.z = z;
      w.player = { x: x + 1, z };
      stepNpc(n, [n], w, DT);
      return n.state;
    };
    expect(at(0, -0.5, ZEBRA)).not.toBe('chat');
    expect(at(town.pois[0].sx, town.pois[0].sz, FREE)).toBe('chat');
  });
});
