import { useEffect, useState } from 'react';
import { Download, ShieldAlert, Trash2 } from 'lucide-react';
import { ModalDialog } from './ModalDialog';
import { getStorageBreakdown, type StorageBreakdown } from '../lib/storage';
import type { UserLocalState } from '../types/schedule';

interface DataPrivacyModalProps {
  open: boolean;
  onClose: () => void;
  userState: UserLocalState;
  onRemoveCrewMember: (id: string) => void;
  onPurgeAll: () => Promise<void>;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function DataPrivacyModal({
  open,
  onClose,
  userState,
  onRemoveCrewMember,
  onPurgeAll,
}: DataPrivacyModalProps) {
  const [breakdown, setBreakdown] = useState<StorageBreakdown>({
    userBytes: 0,
    catalogBytes: 0,
    totalBytes: 0,
    keys: [],
  });
  const [showRawJson, setShowRawJson] = useState(false);
  const [confirmPurge, setConfirmPurge] = useState(false);

  useEffect(() => {
    if (open) {
      setBreakdown(getStorageBreakdown());
      setConfirmPurge(false);
      setShowRawJson(false);
    }
  }, [open, userState]);

  const handleDownloadBackup = () => {
    const blob = new Blob([JSON.stringify(userState, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mysetsaver-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="My Local Data & Privacy"
      maxWidthClass="w-full max-w-lg"
    >
      <div className="space-y-4">
        <p className="text-xs text-[var(--text-secondary)]">
          Everything you save (your cabin number, favorite sets, dining, breaks, and local time edits) is stored{' '}
          <strong>100% locally on your phone</strong>. Nothing is sent to a server unless you explicitly share a link.
        </p>

        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 space-y-2 text-xs">
          <div className="font-extrabold text-[var(--accent-mint)] uppercase tracking-wider text-[11px]">
            What is stored on this device
          </div>
          <div className="grid grid-cols-2 gap-2 text-[var(--text-secondary)]">
            <div>Cabin Number:</div>
            <div className="font-bold text-white text-right">
              {userState.cabinNumber.trim() || 'Not set'}
            </div>
            <div>Muster Station:</div>
            <div className="font-bold text-white text-right">
              {userState.musterStation?.trim() || 'Not set'}
            </div>
            <div>Saved Sets &amp; Events:</div>
            <div className="font-bold text-white text-right">{userState.savedEventIds.length}</div>
            <div>Dining, Breaks &amp; Events:</div>
            <div className="font-bold text-white text-right">{userState.personalItems.length}</div>
            <div>Local Time Edits:</div>
            <div className="font-bold text-white text-right">
              {Object.keys(userState.timeOverrides).length}
            </div>
            <div>Saved Crew Schedules:</div>
            <div className="font-bold text-white text-right">
              {userState.crewSchedules?.length ?? 0}
            </div>
            <div>User Data Size:</div>
            <div className="font-mono font-bold text-white text-right">
              {formatBytes(breakdown.userBytes)}
            </div>
            <div>Offline Lineup Cache:</div>
            <div className="font-mono font-bold text-white text-right">
              {formatBytes(breakdown.catalogBytes)}
            </div>
            <div>Airplane Mode / Offline App:</div>
            <div className="font-bold text-[var(--accent-mint)] text-right">
              {typeof navigator !== 'undefined' &&
              'serviceWorker' in navigator &&
              navigator.serviceWorker.controller &&
              breakdown.catalogBytes > 0
                ? 'Offline Ready ✓'
                : breakdown.catalogBytes > 0
                  ? 'Schedule Cached ✓'
                  : 'Caching…'}
            </div>
          </div>
        </div>

        {(userState.crewSchedules?.length ?? 0) > 0 && (
          <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-3 space-y-2 text-xs">
            <div className="font-bold text-[var(--accent-mint)]">Saved Crew</div>
            <ul className="space-y-1">
              {userState.crewSchedules!.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-2">
                  <span>
                    <strong>{c.name}</strong> ({c.savedEventIds.length} sets)
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveCrewMember(c.id)}
                    className="text-[11px] font-bold text-[var(--accent-coral)] hover:underline"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowRawJson((v) => !v)}
            className="text-xs font-bold text-[var(--accent-mint)] hover:underline"
          >
            {showRawJson ? 'Hide Raw Local JSON' : 'Inspect Raw Local JSON'}
          </button>

          <button
            type="button"
            onClick={handleDownloadBackup}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[var(--bg-card)] border border-[var(--border-subtle)] text-white hover:bg-[var(--bg-card-hover)]"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download My Backup</span>
          </button>
        </div>

        {showRawJson && (
          <pre className="max-h-48 overflow-auto rounded-xl bg-[var(--bg-void)] border border-[var(--border-subtle)] p-3 text-[11px] font-mono text-[var(--text-secondary)]">
            {JSON.stringify(userState, null, 2)}
          </pre>
        )}

        {!confirmPurge ? (
          <div className="pt-2 border-t border-[var(--border-subtle)] flex justify-between items-center gap-3">
            <span className="text-xs text-[var(--text-muted)]">
              Want a clean slate after the cruise?
            </span>
            <button
              type="button"
              onClick={() => setConfirmPurge(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-[#3d171c] border border-[var(--accent-coral)] text-[#ffb094] hover:bg-[#521e25]"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Purge All Local Data</span>
            </button>
          </div>
        ) : (
          <div
            role="alert"
            className="rounded-2xl bg-[#3b1518] border border-[var(--accent-coral)] p-4 space-y-3"
          >
            <div className="flex items-start gap-2.5 text-xs text-white">
              <ShieldAlert className="w-5 h-5 text-[var(--accent-coral)] shrink-0" aria-hidden="true" />
              <div>
                <p className="font-extrabold">Permanently erase all local data?</p>
                <p className="text-[#ffd2c2] mt-0.5">
                  This deletes your cabin number, saved sets, dining/breaks, local time edits, and offline cache from this phone.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                autoFocus
                onClick={() => setConfirmPurge(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[var(--bg-card)] border border-[var(--border-subtle)] text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onPurgeAll();
                  onClose();
                }}
                className="px-4 py-2 rounded-xl text-xs font-extrabold bg-[var(--accent-coral)] text-white hover:opacity-90"
              >
                Yes, Purge Everything
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalDialog>
  );
}
