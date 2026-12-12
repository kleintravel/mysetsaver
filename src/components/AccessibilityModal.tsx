import {
  Accessibility,
  Clock,
  Contrast,
  Eye,
  Footprints,
  Maximize2,
  PauseCircle,
  Sun,
} from 'lucide-react';
import { ModalDialog } from './ModalDialog';
import type { UserLocalState } from '../types/schedule';

export type AccessibilityPrefKey =
  | 'sunlightMode'
  | 'largeText'
  | 'highContrast'
  | 'reduceMotion'
  | 'stepFreeRouting'
  | 'spaciousUi'
  | 'autoJumpToNow';

interface AccessibilityModalProps {
  open: boolean;
  onClose: () => void;
  userState: UserLocalState;
  onTogglePref: (key: AccessibilityPrefKey) => void;
}

interface ToggleOption {
  key: AccessibilityPrefKey;
  label: string;
  description: string;
  Icon: typeof Sun;
}

const OPTIONS: ToggleOption[] = [
  {
    key: 'sunlightMode',
    label: 'Pool Deck Sunlight Mode',
    description: 'High-contrast light theme for bright outdoor decks.',
    Icon: Sun,
  },
  {
    key: 'largeText',
    label: 'Larger Text',
    description: 'Scales up font sizes and relaxes label truncation.',
    Icon: Eye,
  },
  {
    key: 'highContrast',
    label: 'High Contrast & Strong Borders',
    description: 'Adds stronger borders, focus rings, and non-color active indicators.',
    Icon: Contrast,
  },
  {
    key: 'reduceMotion',
    label: 'Reduce Motion',
    description: 'Disables pulsing icons, animations, and smooth-scroll motion.',
    Icon: PauseCircle,
  },
  {
    key: 'stepFreeRouting',
    label: 'Step-Free / Elevator Wayfinding',
    description:
      'Prefers elevator banks on Ship Map and flags any deck change under 20 min on My Timeline.',
    Icon: Footprints,
  },
  {
    key: 'spaciousUi',
    label: 'Spacious Touch Targets',
    description: 'Enforces 44px+ tap targets and extra reading spacing.',
    Icon: Maximize2,
  },
  {
    key: 'autoJumpToNow',
    label: 'Auto-Jump to Live Day & Time (Lineup)',
    description:
      'Once the cruise starts, opening the Lineup tab jumps to today and the current set.',
    Icon: Clock,
  },
];

export function AccessibilityModal({
  open,
  onClose,
  userState,
  onTogglePref,
}: AccessibilityModalProps) {
  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Display & Accessibility"
      maxWidthClass="w-full max-w-lg"
    >
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          <Accessibility className="w-4 h-4 text-[var(--accent-mint)] shrink-0" aria-hidden="true" />
          <span>
            Saved locally on your phone for offline use across dark venues, bright pool decks, and assistive navigation.
          </span>
        </div>

        <div className="space-y-2" role="group" aria-label="Display and accessibility settings">
          {OPTIONS.map(({ key, label, description, Icon }) => {
            const enabled = key === 'autoJumpToNow' ? (userState.autoJumpToNow ?? true) : Boolean(userState[key]);
            return (
              <button
                key={key}
                type="button"
                role="switch"
                aria-checked={enabled}
                onClick={() => onTogglePref(key)}
                className={`w-full text-left rounded-2xl border p-3.5 flex items-center justify-between gap-3 transition-colors ${
                  enabled
                    ? 'bg-[#154b44] border-[var(--accent-mint)]'
                    : 'bg-[var(--bg-card)] border-[var(--border-subtle)] hover:bg-[var(--bg-card-hover)]'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className={`mt-0.5 inline-flex items-center justify-center w-8 h-8 rounded-xl shrink-0 ${
                      enabled
                        ? 'bg-[var(--accent-mint)] text-[var(--bg-void)]'
                        : 'bg-[var(--bg-page)] text-[var(--accent-mint)]'
                    }`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-white">{label}</div>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">{description}</p>
                  </div>
                </div>

                <span
                  aria-hidden="true"
                  className={`shrink-0 w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
                    enabled ? 'bg-[var(--accent-mint)] justify-end' : 'bg-[var(--bg-page)] border border-[var(--border-subtle)] justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </ModalDialog>
  );
}
