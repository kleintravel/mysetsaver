import { useState } from 'react';
import { ModalDialog } from './ModalDialog';
import type { SharePayload } from '../lib/share';

interface ImportShareModalProps {
  open: boolean;
  payload: SharePayload | null;
  onClose: () => void;
  onImport: (mode: 'merge' | 'replace' | 'crew', crewName?: string) => void;
}

export function ImportShareModal({
  open,
  payload,
  onClose,
  onImport,
}: ImportShareModalProps) {
  const [crewName, setCrewName] = useState('');

  if (!payload) return null;

  const overrideCount = payload.overrides ? Object.keys(payload.overrides).length : 0;
  const personalCount = payload.personal?.length ?? 0;

  return (
    <ModalDialog open={open} onClose={onClose} title="Import Shared Schedule">
      <div className="space-y-4">
        <p className="text-sm text-[var(--text-secondary)]">
          Someone shared their My Set Saver schedule with you. Choose how to use it:
        </p>

        <ul className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 space-y-2 text-xs text-white">
          <li>• Saved Bands &amp; Events: <strong>{payload.saved.length}</strong></li>
          <li>• Dining, Breaks &amp; Events: <strong>{personalCount}</strong></li>
          <li>• Local Time Edits: <strong>{overrideCount}</strong></li>
          {payload.cabin && <li>• Cabin Number: <strong>{payload.cabin}</strong></li>}
        </ul>

        <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-3.5 space-y-2">
          <label htmlFor="crew-name" className="block text-xs font-bold text-[var(--accent-mint)]">
            Compare as Crew Member (keeps your own schedule untouched)
          </label>
          <div className="flex gap-2">
            <input
              id="crew-name"
              type="text"
              value={crewName}
              onChange={(e) => setCrewName(e.target.value)}
              placeholder="Friend's name (e.g. Sarah)"
              className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-xs text-white"
            />
            <button
              type="button"
              disabled={!crewName.trim()}
              onClick={() => {
                onImport('crew', crewName.trim());
                setCrewName('');
              }}
              className="px-4 py-2 rounded-xl text-xs font-extrabold bg-[var(--accent-mint)] text-[var(--bg-void)] disabled:opacity-40"
            >
              Save Crew
            </button>
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onImport('replace')}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[#3d2015] border border-[var(--accent-coral)] text-white hover:bg-[#52291a]"
          >
            Replace Mine
          </button>
          <button
            type="button"
            onClick={() => onImport('merge')}
            className="px-5 py-2 rounded-xl text-xs font-extrabold bg-[var(--accent-pink)] text-white hover:bg-[var(--accent-pink-hover)]"
          >
            Merge with Mine
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
