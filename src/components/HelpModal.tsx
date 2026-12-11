import { CalendarPlus, Compass, ExternalLink, Heart, ImageDown, ShieldCheck, Sun, WifiOff } from 'lucide-react';
import { ModalDialog } from './ModalDialog';

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
}

export function HelpModal({ open, onClose }: HelpModalProps) {
  return (
    <ModalDialog open={open} onClose={onClose} title="Quick Cruise Guide">
      <div className="space-y-4 text-xs text-[var(--text-secondary)]">
        <div className="flex items-start gap-3">
          <WifiOff className="w-4 h-4 text-[var(--accent-mint)] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="font-extrabold text-white">100% Offline in Airplane Mode</div>
            <p className="mt-0.5">
              Open My Set Saver once before sail away (or tap <strong>Add to Home Screen</strong>). Your lineup, timeline, and Ship Map stay cached on your phone with zero ship Wi-Fi.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <CalendarPlus className="w-4 h-4 text-[var(--accent-gold)] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="font-extrabold text-white">Lock-Screen Alerts at Sea</div>
            <p className="mt-0.5">
              On <strong>My Timeline</strong>, tap <strong>Calendar (.ics)</strong> to add your saved sets and Last Tender alerts to Apple/Google Calendar — reminders fire offline even when the browser is closed.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <Compass className="w-4 h-4 text-[var(--accent-pink)] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="font-extrabold text-white">Ship Map &amp; Free NCL App</div>
            <p className="mt-0.5">
              Tap any venue on a card or open <strong>Ship Map</strong> for elevator directions from your cabin or current deck. For full stateroom maps, the official <strong>NCL app</strong> works free on ship Wi-Fi without a paid package.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <ImageDown className="w-4 h-4 text-[var(--accent-mint)] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="font-extrabold text-white">Lock Screen Wallpaper</div>
            <p className="mt-0.5">
              Set your <strong>Cabin #</strong> at the top, then tap <strong>Wallpaper</strong> to save a PNG of each day&apos;s schedule with your room number printed on it.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <Sun className="w-4 h-4 text-[var(--accent-gold)] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="font-extrabold text-white">Pool Deck Sunlight Mode</div>
            <p className="mt-0.5">
              Hard to read outside in bright sun? Tap the <strong>Sun / Moon</strong> icon in the top bar for high-contrast daylight mode.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <ShieldCheck className="w-4 h-4 text-[var(--accent-mint)] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="font-extrabold text-white">100% Private &amp; Local</div>
            <p className="mt-0.5">
              No accounts or tracking. Everything lives on your phone and can be inspected or purged anytime via the database icon.
            </p>
          </div>
        </div>

        <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Heart className="w-4 h-4 text-[var(--accent-pink)] shrink-0" aria-hidden="true" />
            <span>
              Enjoying My Set Saver? Support the dev (optional one-time tip):
            </span>
          </div>
          <a
            href="https://venmo.com/u/cmhgeek"
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-extrabold bg-[var(--accent-pink)] text-white hover:bg-[var(--accent-pink-hover)]"
          >
            <span>Venmo @cmhgeek</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        </div>
      </div>
    </ModalDialog>
  );
}
