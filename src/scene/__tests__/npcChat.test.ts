import { describe, expect, it } from 'vitest';
import { AUDIO_MANIFEST } from '../../content/audioManifest';
import { NPC_CHAT_AUDIO_LINES, npcChatKey } from '../../content/speech/npcChat';
import { POIS } from '../npcTown';

const mp3 = import.meta.glob('../../../public/audio/lesson1/npc_*.mp3');

describe('what residents say', () => {
  it('names the real destination for every place in town', () => {
    for (const p of POIS) {
      const key = npcChatKey(p.id, 10);
      expect(AUDIO_MANIFEST[key].phrase, p.id).toMatch(/^I'm going/);
      // only the riverside stroll has no place name
      if (p.id !== 'promenade') expect(key, p.id).not.toBe('npc_go_walk');
    }
    expect(npcChatKey('bakery', 10)).toBe('npc_go_bakery');
    expect(npcChatKey('home-leo', 10)).toBe('npc_go_home');
  });

  it('greets by the hour when standing around', () => {
    expect([8, 13, 20].map((h) => npcChatKey(null, h))).toEqual(['npc_morning', 'npc_afternoon', 'npc_evening']);
  });

  it('has recorded audio for every line', () => {
    const files = Object.keys(mp3).map((p) => p.split('/').pop()!.replace('.mp3', ''));
    expect(files.sort()).toEqual(Object.keys(NPC_CHAT_AUDIO_LINES).sort());
  });
});
