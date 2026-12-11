import { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface InstallBannerProps {
  dismissed: boolean;
  onDismiss: () => void;
}

export function InstallBanner({ dismissed, onDismiss }: InstallBannerProps) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      // @ts-expect-error navigator.standalone is iOS Safari specific
      Boolean(window.navigator.standalone);
    setIsStandalone(standalone);
    setIsIos(/iPhone|iPad|iPod/i.test(navigator.userAgent));

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (dismissed || isStandalone) return null;

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      onDismiss();
    }
    setDeferredPrompt(null);
  };

  return (
    <div
      role="region"
      aria-label="Offline install tip"
      className="mb-4 rounded-2xl border border-[var(--accent-mint)]/50 bg-[#0d3c36] px-4 py-3 flex items-start justify-between gap-3"
    >
      <div className="space-y-1 text-xs">
        <div className="font-extrabold text-[var(--accent-mint)] flex items-center gap-1.5">
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Save to Home Screen before sail away</span>
        </div>
        <p className="text-[var(--text-secondary)]">
          {isIos ? (
            <>
              Tap <Share className="w-3.5 h-3.5 inline mx-0.5 text-white" aria-hidden="true" />{' '}
              <strong>Share → Add to Home Screen</strong> so My Set Saver stays cached 100% offline at sea.
            </>
          ) : deferredPrompt ? (
            'Install My Set Saver as an offline app so your schedule works with zero ship Wi-Fi.'
          ) : (
            'Add this page to your phone Home Screen while in port so it works 100% offline in Airplane Mode.'
          )}
        </p>
        {deferredPrompt && (
          <button
            type="button"
            onClick={handleInstall}
            className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold bg-[var(--accent-mint)] text-[var(--bg-void)]"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Install Offline App</span>
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss install tip"
        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-white hover:bg-[var(--bg-card)] shrink-0"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
}
