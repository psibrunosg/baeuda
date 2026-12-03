import { useEffect, useRef, useState } from 'react';
import {
  canDeliverQuest,
  INVENTORY_CATALOG,
  type NpcQuest,
} from '../domain/inventoryAndQuests';
import type { SpeechKey } from '../domain/types';

interface InventoryQuestBarProps {
  inventoryIds: readonly string[];
  activeQuest: NpcQuest | null;
  onPlayAudio: (key: SpeechKey) => void;
  onDeliverQuest: (quest: NpcQuest) => void;
  onInspectEmptyBag?: () => void;
}

export function InventoryQuestBar({
  inventoryIds,
  activeQuest,
  onPlayAudio,
  onDeliverQuest,
  onInspectEmptyBag,
}: InventoryQuestBarProps) {
  const readyToDeliver = canDeliverQuest(activeQuest, inventoryIds);
  const [open, setOpen] = useState(false);
  const expanded = open && inventoryIds.length > 0;
  const barRef = useRef<HTMLDivElement>(null);

  // An emptied bag must not stay "open" and pop up again with the next item.
  if (open && inventoryIds.length === 0) setOpen(false);

  useEffect(() => {
    if (!expanded) return;
    const onPointer = (e: PointerEvent) => {
      if (!barRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onPointer, true);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onPointer, true);
      window.removeEventListener('keydown', onKey);
    };
  }, [expanded]);

  return (
    <>
      {activeQuest && (
        <div className={`quest-pill ${readyToDeliver ? 'ready' : ''}`}>
          <button
            type="button"
            className="quest-main"
            onClick={() => onPlayAudio(activeQuest.askSpeechKey)}
          >
            <span className="quest-npc" aria-hidden="true">
              {activeQuest.npcIcon}
            </span>
            <span className="quest-text">
              <strong>{activeQuest.npcName}:</strong> {activeQuest.prompt}
            </span>
          </button>
          {readyToDeliver && (
            <button
              type="button"
              className="quest-deliver-btn"
              onClick={() => onDeliverQuest(activeQuest)}
            >
              Give {activeQuest.targetIcon}
            </button>
          )}
        </div>
      )}

      <div ref={barRef} className={`inventory-bar ${expanded ? 'open' : ''}`} aria-label="Inventory">
        <button
          type="button"
          className="inventory-bag-btn"
          aria-label="Backpack"
          aria-expanded={expanded}
          onClick={() => {
            if (inventoryIds.length === 0) onInspectEmptyBag?.();
            else setOpen((prev) => !prev);
          }}
        >
          🎒
        </button>
        {inventoryIds.length === 0 ? (
          <span className="inventory-empty">Empty</span>
        ) : (
          inventoryIds.map((id) => {
            const item = INVENTORY_CATALOG[id];
            if (!item) return null;
            return (
              <button
                key={id}
                type="button"
                className="inventory-slot"
                aria-label={item.label}
                title={item.label}
                onClick={() => onPlayAudio(item.speechKey)}
              >
                <span aria-hidden="true">{item.icon}</span>
                {expanded && <span className="inventory-name">{item.label}</span>}
              </button>
            );
          })
        )}
      </div>
    </>
  );
}
