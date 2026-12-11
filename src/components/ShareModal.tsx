import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, FileText, Mail, MessageCircle, Share2, Smartphone } from 'lucide-react';
import { ModalDialog } from './ModalDialog';
import { buildSocialShareLinks, encodeShareUrl, formatPlainTextSchedule } from '../lib/share';
import type { FestivalDay, TimelineEntry, UserLocalState } from '../types/schedule';

interface ShareModalProps {
  open: boolean;
  onClose: () => void;
  userState: UserLocalState;
  festivalName: string;
  allTimelineItems: TimelineEntry[];
  days: FestivalDay[];
}

export function ShareModal({
  open,
  onClose,
  userState,
  festivalName,
  allTimelineItems,
  days,
}: ShareModalProps) {
  const [includePersonal, setIncludePersonal] = useState(true);
  const [includeOverrides, setIncludeOverrides] = useState(true);
  const [includeCabin, setIncludeCabin] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  const shareUrl = useMemo(
    () =>
      encodeShareUrl(userState, {
        includePersonal,
        includeOverrides,
        includeCabin,
      }),
    [userState, includePersonal, includeOverrides, includeCabin],
  );

  const socialLinks = useMemo(
    () => buildSocialShareLinks(shareUrl, festivalName),
    [shareUrl, festivalName],
  );

  useEffect(() => {
    if (!open) return;
    let active = true;
    QRCode.toDataURL(shareUrl, {
      width: 240,
      margin: 2,
      color: {
        dark: '#061a18',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [open, shareUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleCopyText = async () => {
    try {
      const text = formatPlainTextSchedule(allTimelineItems, days, festivalName);
      await navigator.clipboard.writeText(text);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleWebShare = async () => {
    if (!navigator.share) {
      await handleCopy();
      return;
    }
    try {
      await navigator.share({
        title: `My ${festivalName} Schedule`,
        text: `Check out my saved sets on My Set Saver!`,
        url: shareUrl,
      });
    } catch {
      // User cancelled
    }
  };

  return (
    <ModalDialog open={open} onClose={onClose} title="Share Your Schedule">
      <div className="space-y-4">
        <p className="text-xs text-[var(--text-secondary)]">
          Friends can scan this QR code or open your link to import your saved sets — works offline too.
        </p>

        <div className="flex justify-center">
          <div className="w-48 h-48 p-2 bg-white rounded-2xl shadow-lg flex items-center justify-center">
            {qrDataUrl && (
              <img
                src={qrDataUrl}
                alt="QR code for your My Set Saver schedule"
                className="w-[220px] h-[220px] max-w-full max-h-full block"
              />
            )}
          </div>
        </div>

        <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-3 space-y-2 text-xs text-[var(--text-secondary)]">
          <div className="font-bold text-white">Include in share link:</div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includePersonal}
              onChange={(e) => setIncludePersonal(e.target.checked)}
              className="accent-[var(--accent-mint)] w-4 h-4"
            />
            <span>Dining, Breaks &amp; Custom Events ({userState.personalItems.length})</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeOverrides}
              onChange={(e) => setIncludeOverrides(e.target.checked)}
              className="accent-[var(--accent-mint)] w-4 h-4"
            />
            <span>Local Time Edits ({Object.keys(userState.timeOverrides).length})</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeCabin}
              onChange={(e) => setIncludeCabin(e.target.checked)}
              className="accent-[var(--accent-pink)] w-4 h-4"
            />
            <span>
              Cabin Number {userState.cabinNumber ? `(${userState.cabinNumber})` : '(not set)'}
            </span>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-extrabold bg-[var(--accent-mint)] text-[var(--bg-void)] hover:opacity-95"
          >
            {copied ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
            <span>{copied ? 'Copied!' : 'Copy Link'}</span>
          </button>

          <button
            type="button"
            onClick={handleWebShare}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-extrabold bg-[var(--accent-pink)] text-white hover:bg-[var(--accent-pink-hover)]"
          >
            <Share2 className="w-4 h-4" aria-hidden="true" />
            <span>Share Sheet</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleCopyText}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white hover:bg-[var(--bg-card-hover)]"
        >
          {copiedText ? <Check className="w-4 h-4 text-[var(--accent-mint)]" aria-hidden="true" /> : <FileText className="w-4 h-4 text-[var(--accent-gold)]" aria-hidden="true" />}
          <span>{copiedText ? 'Copied Plain-Text Schedule!' : 'Copy Schedule as Plain Text (for Group Chats)'}</span>
        </button>

        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 pt-1">
          <a
            href={socialLinks.sms}
            className="flex flex-col items-center gap-1 p-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[11px] font-bold text-[var(--text-secondary)] hover:text-white hover:bg-[var(--bg-card-hover)]"
          >
            <Smartphone className="w-4 h-4 text-[var(--accent-mint)]" aria-hidden="true" />
            <span>Text/SMS</span>
          </a>
          <a
            href={socialLinks.email}
            className="flex flex-col items-center gap-1 p-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[11px] font-bold text-[var(--text-secondary)] hover:text-white hover:bg-[var(--bg-card-hover)]"
          >
            <Mail className="w-4 h-4 text-[var(--accent-gold)]" aria-hidden="true" />
            <span>Email</span>
          </a>
          <a
            href={socialLinks.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center gap-1 p-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[11px] font-bold text-[var(--text-secondary)] hover:text-white hover:bg-[var(--bg-card-hover)]"
          >
            <MessageCircle className="w-4 h-4 text-[#4ade80]" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>
          <a
            href={socialLinks.messenger}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center gap-1 p-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[11px] font-bold text-[var(--text-secondary)] hover:text-white hover:bg-[var(--bg-card-hover)]"
          >
            <Share2 className="w-4 h-4 text-[#60a5fa]" aria-hidden="true" />
            <span>Messenger</span>
          </a>
          <a
            href={socialLinks.twitter}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center gap-1 p-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[11px] font-bold text-[var(--text-secondary)] hover:text-white hover:bg-[var(--bg-card-hover)]"
          >
            <Share2 className="w-4 h-4 text-[var(--accent-pink)]" aria-hidden="true" />
            <span>X / Social</span>
          </a>
        </div>
      </div>
    </ModalDialog>
  );
}
