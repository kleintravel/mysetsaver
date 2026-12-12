import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { CalendarDays, Clock, Compass, Heart, ListMusic, X } from 'lucide-react';
import { Header, type SyncStatus } from './components/Header';
import { InstallBanner } from './components/InstallBanner';
import { LineupView } from './components/LineupView';
import { ModalDialog } from './components/ModalDialog';
import { ReminderAlert } from './components/ReminderAlert';
import { RightNowBanner } from './components/RightNowBanner';
import { TimelineView } from './components/TimelineView';
import { useToast } from './components/ToastProvider';
import type { AccessibilityPrefKey } from './components/AccessibilityModal';
import { downloadIcsFile, generateIcsCalendar } from './lib/calendar';
import { checkForAppUpdate, setupAutoReloadOnUpdate } from './lib/pwaUpdate';
import { decodeShareParam, type SharePayload } from './lib/share';

const AccessibilityModal = lazy(() =>
  import('./components/AccessibilityModal').then((m) => ({ default: m.AccessibilityModal })),
);

const DataPrivacyModal = lazy(() =>
  import('./components/DataPrivacyModal').then((m) => ({ default: m.DataPrivacyModal })),
);
const EditTimeModal = lazy(() =>
  import('./components/EditTimeModal').then((m) => ({ default: m.EditTimeModal })),
);
const HelpModal = lazy(() =>
  import('./components/HelpModal').then((m) => ({ default: m.HelpModal })),
);
const ImportShareModal = lazy(() =>
  import('./components/ImportShareModal').then((m) => ({ default: m.ImportShareModal })),
);
const PersonalItemModal = lazy(() =>
  import('./components/PersonalItemModal').then((m) => ({ default: m.PersonalItemModal })),
);
const ShareModal = lazy(() =>
  import('./components/ShareModal').then((m) => ({ default: m.ShareModal })),
);
const ShipHoursView = lazy(() =>
  import('./components/ShipHoursView').then((m) => ({ default: m.ShipHoursView })),
);
const ShipMapView = lazy(() =>
  import('./components/ShipMapView').then((m) => ({ default: m.ShipMapView })),
);
const WallpaperModal = lazy(() =>
  import('./components/WallpaperModal').then((m) => ({ default: m.WallpaperModal })),
);
import {
  createDefaultUserState,
  loadCachedCatalog,
  loadUserState,
  purgeAllLocalData,
  saveCachedCatalog,
  saveUserState,
} from './lib/storage';
import {
  detectClashes,
  detectTightWalks,
  getConflictRankMap,
  getNowAndNextStatus,
  sortTimelineItems,
} from './lib/time';
import { useLiveClock } from './lib/useLiveClock';
import {
  FestivalCatalogSchema,
  type FestivalCatalog,
  type PersonalItem,
  type ScheduleEvent,
  type TimeOverride,
  type TimelineEntry,
  type UserLocalState,
} from './types/schedule';

export default function App() {
  const { showToast } = useToast();
  const [catalog, setCatalog] = useState<FestivalCatalog | null>(() => loadCachedCatalog());
  const [loading, setLoading] = useState(() => catalog === null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(
    typeof navigator !== 'undefined' && navigator.onLine ? 'synced' : 'offline-cache',
  );

  const [userState, setUserState] = useState<UserLocalState>(() => loadUserState());
  const [activeTab, setActiveTab] = useState<'lineup' | 'timeline' | 'hours' | 'map'>('lineup');
  const [mapVenue, setMapVenue] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<string>('2027-01-22');
  const [timelineDay, setTimelineDay] = useState<string>('all');
  const catalogRef = useRef<FestivalCatalog | null>(catalog);
  const lastSyncAttemptRef = useRef<number>(0);
  const tabScrollRef = useRef<Record<string, number>>({});
  const didAutoJumpLineupRef = useRef(false);
  const didAutoJumpTimelineRef = useRef(false);
  const [lineupJumpToken, setLineupJumpToken] = useState(0);
  const [timelineJumpToken, setTimelineJumpToken] = useState(0);

  useEffect(() => {
    catalogRef.current = catalog;
  }, [catalog]);

  // Modals
  const [cabinModalOpen, setCabinModalOpen] = useState(false);
  const [cabinDraft, setCabinDraft] = useState('');
  const [musterDraft, setMusterDraft] = useState('');
  const [cabinNotesDraft, setCabinNotesDraft] = useState('');
  const [personalModalOpen, setPersonalModalOpen] = useState(false);
  const [editingPersonal, setEditingPersonal] = useState<PersonalItem | null>(null);
  const [editingEvent, setEditingEvent] = useState<ScheduleEvent | null>(null);
  const [wallpaperModalOpen, setWallpaperModalOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [a11yModalOpen, setA11yModalOpen] = useState(false);
  const [pendingShare, setPendingShare] = useState<SharePayload | null>(null);

  // Sync Sunlight Mode & Accessibility attributes on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (userState.sunlightMode) root.dataset.theme = 'sunlight';
    else delete root.dataset.theme;

    if (userState.largeText) root.dataset.largeText = 'true';
    else delete root.dataset.largeText;

    if (userState.highContrast) root.dataset.highContrast = 'true';
    else delete root.dataset.highContrast;

    if (userState.reduceMotion) root.dataset.reduceMotion = 'true';
    else delete root.dataset.reduceMotion;

    if (userState.spaciousUi) root.dataset.spacious = 'true';
    else delete root.dataset.spacious;
  }, [
    userState.sunlightMode,
    userState.largeText,
    userState.highContrast,
    userState.reduceMotion,
    userState.spaciousUi,
  ]);

  // Persist user state locally on every change
  useEffect(() => {
    saveUserState(userState);
  }, [userState]);

  const syncSchedule = useCallback(
    async (manual: boolean) => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setSyncStatus('offline-cache');
        if (manual) {
          showToast("You're offline — using your saved schedule", 'info');
        }
        return;
      }

      lastSyncAttemptRef.current = Date.now();
      setSyncStatus('syncing');
      void checkForAppUpdate();

      const prevCatalog = catalogRef.current;

      try {
        let nextCatalog: FestivalCatalog | null = null;
        let fetchedLive = false;
        try {
          const endpoint = manual ? '/api/schedule?refresh=1' : '/api/schedule';
          const signal =
            typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal
              ? AbortSignal.timeout(manual ? 10_000 : 4_000)
              : undefined;
          const apiRes = await fetch(endpoint, { signal });
          const ct = apiRes.headers.get('content-type') ?? '';
          if (apiRes.ok && ct.includes('application/json')) {
            const parsed = FestivalCatalogSchema.safeParse(await apiRes.json());
            if (parsed.success) {
              nextCatalog = parsed.data;
              fetchedLive = true;
            }
          }
        } catch {
          // Fall through to direct Google Sheet or static fallback
        }

        if (!nextCatalog) {
          const { DEFAULT_GOOGLE_SHEET_ID, fetchCatalogFromPublicSheet } = await import(
            './lib/sheetSync'
          );
          const sheetResult = await fetchCatalogFromPublicSheet(
            DEFAULT_GOOGLE_SHEET_ID,
            prevCatalog?.version ?? 1,
          ).catch(() => ({ ok: false as const, error: 'Sheet fetch failed' }));
          if (sheetResult.ok) {
            nextCatalog = sheetResult.catalog;
            fetchedLive = true;
          }
        }

        if (!nextCatalog && !prevCatalog) {
          const staticRes = await fetch('/data/schedule.json');
          if (!staticRes.ok) throw new Error(`HTTP ${staticRes.status}`);
          const parsed = FestivalCatalogSchema.safeParse(await staticRes.json());
          if (!parsed.success) throw new Error('Invalid festival catalog schema');
          nextCatalog = parsed.data;
        }

        if (!nextCatalog) {
          throw new Error('Could not reach Google Sheet right now');
        }

        const hasScheduleChanged =
          Boolean(prevCatalog) &&
          (JSON.stringify(prevCatalog?.events) !== JSON.stringify(nextCatalog.events) ||
            JSON.stringify(prevCatalog?.dailyHours) !== JSON.stringify(nextCatalog.dailyHours));

        setCatalog(nextCatalog);
        saveCachedCatalog(nextCatalog);
        setSyncStatus(fetchedLive ? 'synced' : 'offline-cache');
        if (nextCatalog.days[0]) {
          setSelectedDay((prev) =>
            nextCatalog.days.some((d) => d.date === prev) ? prev : nextCatalog.days[0].date,
          );
        }
        setLoadError(null);
        if (manual) {
          showToast(`Schedule synced! (${nextCatalog.events.length} events)`, 'success');
        } else if (hasScheduleChanged) {
          showToast('Schedule updated with latest changes!', 'success');
        }
      } catch (err) {
        setSyncStatus('offline-cache');
        const msg = err instanceof Error ? err.message : 'Unable to load schedule';
        if (manual) {
          showToast(msg, 'error');
        } else if (!prevCatalog) {
          setLoadError(msg);
        }
      } finally {
        setLoading(false);
      }
    },
    [showToast],
  );

  // Auto-reload when a new Service Worker deployment activates
  useEffect(() => setupAutoReloadOnUpdate(), []);

  // Online/offline listeners + auto-sync when connected or returning after 5+ min
  useEffect(() => {
    const onOnline = () => {
      void syncSchedule(false);
    };
    const onOffline = () => setSyncStatus('offline-cache');
    const onVisibilityChange = () => {
      if (
        document.visibilityState === 'visible' &&
        navigator.onLine &&
        Date.now() - lastSyncAttemptRef.current > 5 * 60_000
      ) {
        void syncSchedule(false);
      }
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [syncSchedule]);

  // Auto-sync on mount if no cache yet or if device reports online
  useEffect(() => {
    if (!catalogRef.current || (typeof navigator !== 'undefined' && navigator.onLine)) {
      void syncSchedule(false);
    }
  }, [syncSchedule]);

  // Parse ?share=... query param safely on load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shareParam = params.get('share');
    if (!shareParam) return;

    const decoded = decodeShareParam(shareParam);
    if (decoded.ok) {
      setPendingShare(decoded.payload);
    } else {
      showToast(decoded.error, 'error');
    }

    const cleanUrl = window.location.pathname;
    window.history.replaceState({}, '', cleanUrl);
  }, [showToast]);

  // Build merged timeline entries (saved catalog events + personal dining/breaks)
  const allTimelineItems = useMemo<TimelineEntry[]>(() => {
    if (!catalog) return [];

    const savedSet = new Set(userState.savedEventIds);
    const catalogEntries: TimelineEntry[] = catalog.events
      .filter((ev) => savedSet.has(ev.id))
      .map((ev) => {
        const ov = userState.timeOverrides[ev.id];
        return {
          id: ev.id,
          source: 'catalog',
          kind: ev.kind,
          title: ev.title,
          subtitle: ev.subtitle,
          day: ov?.day ?? ev.day,
          startTime: ov?.startTime ?? ev.startTime,
          endTime: ov?.endTime ?? ev.endTime,
          venue: ov?.venue ?? ev.venue,
          venueLocation: ev.venueLocation,
          notes: ov?.note ?? ev.notes,
          isEditedLocally: Boolean(ov),
          originalDay: ev.day,
          originalStartTime: ev.startTime,
          originalEndTime: ev.endTime,
          originalVenue: ev.venue,
        };
      });

    const personalEntries: TimelineEntry[] = userState.personalItems.map((p) => ({
      id: p.id,
      source: 'personal',
      kind: p.kind,
      title: p.title,
      day: p.day,
      startTime: p.startTime,
      endTime: p.endTime,
      venue: p.location || (p.kind === 'dining' ? 'Specialty Restaurant' : 'Shipwide'),
      notes: p.notes,
      isEditedLocally: false,
    }));

    return [...catalogEntries, ...personalEntries];
  }, [catalog, userState.savedEventIds, userState.timeOverrides, userState.personalItems]);

  const allClashes = useMemo(() => detectClashes(allTimelineItems), [allTimelineItems]);
  const tightWalks = useMemo(
    () => detectTightWalks(allTimelineItems, Boolean(userState.stepFreeRouting)),
    [allTimelineItems, userState.stepFreeRouting],
  );
  const conflictRanks = useMemo(
    () => getConflictRankMap(allTimelineItems, allClashes, userState.priorityOrder),
    [allTimelineItems, allClashes, userState.priorityOrder],
  );
  const liveNow = useLiveClock();
  const liveStatus = useMemo(
    () => getNowAndNextStatus(allTimelineItems, userState.priorityOrder, liveNow, 0),
    [allTimelineItems, userState.priorityOrder, liveNow],
  );
  const isFestivalActive = useMemo(
    () => Boolean(catalog?.days.some((d) => d.date === liveStatus.clock.festivalDate)),
    [catalog, liveStatus.clock.festivalDate],
  );
  const autoJumpEnabled = userState.autoJumpToNow ?? true;

  // On initial load during active cruise days, jump Lineup tab to current day & time once
  useEffect(() => {
    if (didAutoJumpLineupRef.current || !catalog) return;
    didAutoJumpLineupRef.current = true;
    if (activeTab === 'lineup' && isFestivalActive && autoJumpEnabled) {
      setSelectedDay(liveStatus.clock.festivalDate);
      setLineupJumpToken((t) => t + 1);
    }
  }, [catalog, activeTab, isFestivalActive, autoJumpEnabled, liveStatus.clock.festivalDate]);

  const visibleTimelineItems = useMemo(() => {
    const filtered =
      timelineDay === 'all'
        ? allTimelineItems
        : allTimelineItems.filter((item) => item.day === timelineDay);
    return sortTimelineItems(filtered, 'time', userState.priorityOrder, allClashes);
  }, [allTimelineItems, timelineDay, userState.priorityOrder, allClashes]);

  const handleSelectTab = (tab: 'lineup' | 'timeline' | 'hours' | 'map') => {
    if (tab === activeTab) {
      if (tab === 'lineup' && isFestivalActive && autoJumpEnabled) {
        setSelectedDay(liveStatus.clock.festivalDate);
        setLineupJumpToken((t) => t + 1);
      } else if (tab === 'timeline' && isFestivalActive && autoJumpEnabled) {
        setTimelineDay(liveStatus.clock.festivalDate);
        setTimelineJumpToken((t) => t + 1);
      } else {
        window.scrollTo({ top: 0, behavior: userState.reduceMotion ? 'auto' : 'smooth' });
      }
      return;
    }
    tabScrollRef.current[activeTab] = window.scrollY;
    setActiveTab(tab);
    if (tab === 'lineup' && !didAutoJumpLineupRef.current && isFestivalActive && autoJumpEnabled) {
      didAutoJumpLineupRef.current = true;
      setSelectedDay(liveStatus.clock.festivalDate);
      setLineupJumpToken((t) => t + 1);
      return;
    }
    if (tab === 'timeline' && !didAutoJumpTimelineRef.current && isFestivalActive && autoJumpEnabled) {
      didAutoJumpTimelineRef.current = true;
      setTimelineDay(liveStatus.clock.festivalDate);
      setTimelineJumpToken((t) => t + 1);
      return;
    }
    const targetY = tabScrollRef.current[tab] ?? 0;
    requestAnimationFrame(() => {
      window.scrollTo({ top: targetY, behavior: 'auto' });
    });
  };

  const openVenueOnMap = (venue: string) => {
    tabScrollRef.current[activeTab] = window.scrollY;
    setMapVenue(venue);
    setActiveTab('map');
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: userState.reduceMotion ? 'auto' : 'smooth' });
    });
  };

  const toggleSaveEvent = (eventId: string) => {
    const wasSaved = userState.savedEventIds.includes(eventId);
    const evtTitle = catalog?.events.find((e) => e.id === eventId)?.title ?? 'Set';
    setUserState((prev) => {
      const exists = prev.savedEventIds.includes(eventId);
      const nextSaved = exists
        ? prev.savedEventIds.filter((id) => id !== eventId)
        : [...prev.savedEventIds, eventId];
      const nextPriority = exists
        ? prev.priorityOrder.filter((id) => id !== eventId)
        : prev.priorityOrder.includes(eventId)
          ? prev.priorityOrder
          : [...prev.priorityOrder, eventId];
      return {
        ...prev,
        savedEventIds: nextSaved,
        priorityOrder: nextPriority,
      };
    });
    if (wasSaved) {
      showToast(`Removed ${evtTitle}`, 'info', {
        label: 'Undo',
        onClick: () =>
          setUserState((prev) => ({
            ...prev,
            savedEventIds: prev.savedEventIds.includes(eventId)
              ? prev.savedEventIds
              : [...prev.savedEventIds, eventId],
          })),
      });
    }
  };

  const handleSaveOverride = (eventId: string, override: TimeOverride) => {
    setUserState((prev) => ({
      ...prev,
      timeOverrides: { ...prev.timeOverrides, [eventId]: override },
    }));
    showToast('Saved local time edit on your device', 'success');
  };

  const handleRevertOverride = (eventId: string) => {
    setUserState((prev) => {
      const next = { ...prev.timeOverrides };
      delete next[eventId];
      return { ...prev, timeOverrides: next };
    });
    showToast('Reverted to original schedule time', 'info');
  };

  const handleSavePersonal = (item: PersonalItem) => {
    setUserState((prev) => {
      const exists = prev.personalItems.some((p) => p.id === item.id);
      const nextPersonal = exists
        ? prev.personalItems.map((p) => (p.id === item.id ? item : p))
        : [...prev.personalItems, item];
      const nextPriority = prev.priorityOrder.includes(item.id)
        ? prev.priorityOrder
        : [...prev.priorityOrder, item.id];
      return {
        ...prev,
        personalItems: nextPersonal,
        priorityOrder: nextPriority,
      };
    });
    showToast(
      item.kind === 'dining'
        ? 'Specialty dining saved'
        : item.kind === 'custom'
          ? 'Custom event saved'
          : 'Break / lunch saved',
      'success',
    );
  };

  const handleDeletePersonal = (id: string) => {
    const removed = userState.personalItems.find((p) => p.id === id);
    setUserState((prev) => ({
      ...prev,
      personalItems: prev.personalItems.filter((p) => p.id !== id),
      priorityOrder: prev.priorityOrder.filter((pid) => pid !== id),
    }));
    showToast(
      removed ? `Deleted ${removed.title}` : 'Removed from timeline',
      'info',
      removed
        ? {
            label: 'Undo',
            onClick: () =>
              setUserState((prev) => ({
                ...prev,
                personalItems: prev.personalItems.some((p) => p.id === removed.id)
                  ? prev.personalItems
                  : [...prev.personalItems, removed],
              })),
          }
        : undefined,
    );
  };

  const handlePromoteConflictPick = (id: string, peerIds: string[]) => {
    setUserState((prev) => {
      const order = [...prev.priorityOrder];
      for (const cid of [id, ...peerIds]) {
        if (!order.includes(cid)) order.push(cid);
      }
      const peerIndices = peerIds.map((pid) => order.indexOf(pid)).filter((idx) => idx >= 0);
      const earliestPeerIdx = peerIndices.length > 0 ? Math.min(...peerIndices) : 0;
      const withoutId = order.filter((x) => x !== id);
      withoutId.splice(earliestPeerIdx, 0, id);
      return { ...prev, priorityOrder: withoutId };
    });
    showToast('Updated #1 conflict pick', 'success');
  };

  const handleImportShare = (mode: 'merge' | 'replace' | 'crew', crewName?: string) => {
    if (!pendingShare) return;
    if (mode === 'crew' && crewName) {
      setUserState((prev) => ({
        ...prev,
        crewSchedules: [
          ...(prev.crewSchedules ?? []),
          {
            id: `crew-${Date.now()}`,
            name: crewName,
            cabin: pendingShare.cabin,
            savedEventIds: [...new Set(pendingShare.saved)],
          },
        ],
      }));
      setPendingShare(null);
      showToast(`Saved ${crewName} to your Crew!`, 'success');
      return;
    }
    setUserState((prev) => {
      if (mode === 'replace') {
        return {
          ...prev,
          cabinNumber: pendingShare.cabin ?? prev.cabinNumber,
          savedEventIds: [...new Set(pendingShare.saved)],
          priorityOrder: pendingShare.priority ?? [...new Set(pendingShare.saved)],
          timeOverrides: pendingShare.overrides ?? {},
          personalItems: pendingShare.personal ?? [],
        };
      }
      const mergedSaved = [...new Set([...prev.savedEventIds, ...pendingShare.saved])];
      const existingPersonalIds = new Set(prev.personalItems.map((p) => p.id));
      const newPersonal = (pendingShare.personal ?? []).filter(
        (p) => !existingPersonalIds.has(p.id),
      );
      return {
        ...prev,
        cabinNumber: pendingShare.cabin ?? prev.cabinNumber,
        savedEventIds: mergedSaved,
        priorityOrder: [
          ...new Set([...prev.priorityOrder, ...(pendingShare.priority ?? pendingShare.saved)]),
        ],
        timeOverrides: { ...prev.timeOverrides, ...(pendingShare.overrides ?? {}) },
        personalItems: [...prev.personalItems, ...newPersonal],
      };
    });
    setPendingShare(null);
    setActiveTab('timeline');
    showToast('Shared schedule imported!', 'success');
  };

  const handleToggleSeen = (id: string) => {
    setUserState((prev) => {
      const current = prev.seenEventIds ?? [];
      const next = current.includes(id)
        ? current.filter((x) => x !== id)
        : [...current, id];
      return { ...prev, seenEventIds: next };
    });
  };

  const handleToggleAutographBand = (eventId: string, band: string) => {
    setUserState((prev) => {
      const picks = prev.autographPicks ?? {};
      const current = picks[eventId] ?? [];
      const nextBands = current.includes(band)
        ? current.filter((b) => b !== band)
        : [...current, band];
      const nextSaved = prev.savedEventIds.includes(eventId)
        ? prev.savedEventIds
        : [...prev.savedEventIds, eventId];
      const nextPriority = prev.priorityOrder.includes(eventId)
        ? prev.priorityOrder
        : [...prev.priorityOrder, eventId];
      return {
        ...prev,
        savedEventIds: nextSaved,
        priorityOrder: nextPriority,
        autographPicks: { ...picks, [eventId]: nextBands },
      };
    });
  };

  const handleExportCalendar = () => {
    if (!catalog) return;
    const ics = generateIcsCalendar(
      catalog,
      allTimelineItems,
      userState.reminderMinutes ?? 15,
    );
    downloadIcsFile(ics);
    showToast('Calendar (.ics) downloaded with 15-min alerts!', 'success');
  };

  const handlePurgeAll = async () => {
    await purgeAllLocalData();
    setUserState(createDefaultUserState());
    showToast('All local data purged from this device', 'info');
  };

  const handleSaveCabin = (e: FormEvent) => {
    e.preventDefault();
    setUserState((prev) => ({
      ...prev,
      cabinNumber: cabinDraft.trim(),
      musterStation: musterDraft.trim() || undefined,
      cabinNotes: cabinNotesDraft.trim() || undefined,
    }));
    setCabinModalOpen(false);
    showToast(cabinDraft.trim() ? `Cabin ${cabinDraft.trim()} saved` : 'Cabin details updated', 'success');
  };

  if (loading && !catalog) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-void)] text-[var(--text-secondary)]">
        <p className="text-sm font-bold animate-pulse">Loading My Set Saver…</p>
      </div>
    );
  }

  if (loadError && !catalog) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-[var(--bg-void)]">
        <h1 className="text-xl font-black text-white mb-2">Unable to load schedule</h1>
        <p className="text-sm text-[var(--text-secondary)] mb-4">{loadError}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="px-5 py-2.5 rounded-xl text-xs font-extrabold bg-[var(--accent-pink)] text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!catalog) return null;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-void)] text-white">
      <a href="#main-content" className="skip-link">
        Skip to schedule
      </a>

      <Header
        festivalName={catalog.festivalName}
        shipName={catalog.shipName}
        cabinNumber={userState.cabinNumber}
        syncStatus={syncStatus}
        lastSyncedAt={catalog.updatedAt}
        onOpenHelp={() => setHelpModalOpen(true)}
        onOpenCabin={() => {
          setCabinDraft(userState.cabinNumber);
          setMusterDraft(userState.musterStation ?? '');
          setCabinNotesDraft(userState.cabinNotes ?? '');
          setCabinModalOpen(true);
        }}
        onOpenShare={() => setShareModalOpen(true)}
        onOpenWallpaper={() => setWallpaperModalOpen(true)}
        onOpenPrivacy={() => setPrivacyModalOpen(true)}
        onOpenAccessibility={() => setA11yModalOpen(true)}
        onSyncSchedule={() => void syncSchedule(true)}
        onNavigateHome={() => handleSelectTab('lineup')}
      />

      <main id="main-content" tabIndex={-1} className="flex-1 max-w-4xl w-full mx-auto px-4 py-5 pb-24">
        <>
            {!userState.dismissedTipBanner && (
              <aside
                aria-label="Support the developer"
                className="mb-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] px-4 py-3 flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Heart className="w-4 h-4 text-[var(--accent-pink)] shrink-0" aria-hidden="true" />
                  <span className="text-[var(--text-secondary)]">
                    Free &amp; ad-free for E.N.D. cruisers — buy the dev a drink?
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href="https://venmo.com/u/cmhgeek"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      setUserState((prev) => ({ ...prev, dismissedTipBanner: true }))
                    }
                    className="px-3 py-1.5 rounded-xl text-[11px] font-extrabold bg-[var(--accent-pink)] text-white hover:bg-[var(--accent-pink-hover)]"
                  >
                    Tip @cmhgeek
                  </a>
                  <button
                    type="button"
                    aria-label="Dismiss tip banner"
                    onClick={() =>
                      setUserState((prev) => ({ ...prev, dismissedTipBanner: true }))
                    }
                    className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </aside>
            )}

            <InstallBanner
              dismissed={Boolean(userState.dismissedInstallPrompt)}
              onDismiss={() =>
                setUserState((prev) => ({ ...prev, dismissedInstallPrompt: true }))
              }
            />

            <ReminderAlert
              status={liveStatus}
              reminderMinutes={userState.reminderMinutes ?? 15}
              onExportCalendar={handleExportCalendar}
            />

            <RightNowBanner
              days={catalog.days}
              liveStatus={liveStatus}
              collapsed={Boolean(userState.collapsedRightNow)}
              onToggleCollapsed={() =>
                setUserState((prev) => ({
                  ...prev,
                  collapsedRightNow: !prev.collapsedRightNow,
                }))
              }
              onOpenVenueOnMap={openVenueOnMap}
            />

            {activeTab === 'lineup' && (
              <LineupView
                catalog={catalog}
                selectedDay={selectedDay}
                onSelectDay={(day) => {
                  didAutoJumpLineupRef.current = true;
                  setSelectedDay(day);
                }}
                savedEventIds={userState.savedEventIds}
                allTimelineItems={allTimelineItems}
                timeOverrides={userState.timeOverrides}
                crewSchedules={userState.crewSchedules ?? []}
                autographPicks={userState.autographPicks ?? {}}
                onToggleAutographBand={handleToggleAutographBand}
                onOpenVenueOnMap={openVenueOnMap}
                onToggleSave={toggleSaveEvent}
                onEditTime={(evt) => setEditingEvent(evt)}
                liveClock={liveStatus.clock}
                autoJumpToken={lineupJumpToken}
                reduceMotion={Boolean(userState.reduceMotion)}
              />
            )}

            {activeTab === 'timeline' && (
              <TimelineView
                catalog={catalog}
                selectedDay={timelineDay}
                onSelectDay={(day) => {
                  didAutoJumpTimelineRef.current = true;
                  setTimelineDay(day);
                }}
                items={visibleTimelineItems}
                clashes={allClashes}
                conflictRanks={conflictRanks}
                tightWalks={tightWalks}
                seenEventIds={userState.seenEventIds ?? []}
                crewSchedules={userState.crewSchedules ?? []}
                autographPicks={userState.autographPicks ?? {}}
                onToggleAutographBand={handleToggleAutographBand}
                onOpenVenueOnMap={openVenueOnMap}
                onToggleSeen={handleToggleSeen}
                onPromoteConflictPick={handlePromoteConflictPick}
                onOpenAddPersonal={() => {
                  setEditingPersonal(null);
                  setPersonalModalOpen(true);
                }}
                onExportCalendar={handleExportCalendar}
                onEditPersonal={(item) => {
                  setEditingPersonal(item);
                  setPersonalModalOpen(true);
                }}
                onDeletePersonal={handleDeletePersonal}
                onEditCatalogTime={(evt) => setEditingEvent(evt)}
                onRevertOverride={handleRevertOverride}
                onRemoveSavedEvent={toggleSaveEvent}
                personalItems={userState.personalItems}
                liveClock={liveStatus.clock}
                autoJumpToken={timelineJumpToken}
                reduceMotion={Boolean(userState.reduceMotion)}
              />
            )}

            {(activeTab === 'hours' || activeTab === 'map') && (
              <Suspense
                fallback={
                  <div className="py-10 text-center text-xs text-[var(--text-muted)]">
                    Loading…
                  </div>
                }
              >
                {activeTab === 'hours' && (
                  <ShipHoursView
                    catalog={catalog}
                    selectedDay={selectedDay}
                    onSelectDay={setSelectedDay}
                    shipTimeOffsetHours={0}
                    now={liveNow}
                  />
                )}

                {activeTab === 'map' && (
                  <ShipMapView
                    catalog={catalog}
                    cabinNumber={userState.cabinNumber}
                    initialVenue={mapVenue}
                    stepFreeRouting={Boolean(userState.stepFreeRouting)}
                    reduceMotion={Boolean(userState.reduceMotion)}
                  />
                )}
              </Suspense>
            )}
          </>
      </main>

      {/* Mobile-first Bottom Navigation */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-0 inset-x-0 z-40 border-t border-[var(--border-subtle)] bg-[var(--bg-page)]/95 backdrop-blur-md"
      >
          <div className="max-w-4xl mx-auto grid grid-cols-4">
            <button
              type="button"
              onClick={() => handleSelectTab('lineup')}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 text-xs font-bold transition-colors ${
                activeTab === 'lineup'
                  ? 'text-[var(--accent-pink-hover)]'
                  : 'text-[var(--text-muted)] hover:text-white'
              }`}
            >
              <ListMusic className="w-5 h-5" aria-hidden="true" />
              <span>Lineup</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectTab('timeline')}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 text-xs font-bold transition-colors relative ${
                activeTab === 'timeline'
                  ? 'text-[var(--accent-pink-hover)]'
                  : 'text-[var(--text-muted)] hover:text-white'
              }`}
            >
              <div className="relative">
                <CalendarDays className="w-5 h-5" aria-hidden="true" />
                {allTimelineItems.length > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 px-1.5 py-0.2 rounded-full text-[10px] font-black bg-[var(--accent-pink)] text-white">
                    {allTimelineItems.length}
                  </span>
                )}
              </div>
              <span>My Timeline</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectTab('hours')}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 text-xs font-bold transition-colors ${
                activeTab === 'hours'
                  ? 'text-[var(--accent-pink-hover)]'
                  : 'text-[var(--text-muted)] hover:text-white'
              }`}
            >
              <Clock className="w-5 h-5" aria-hidden="true" />
              <span>Ship Hours</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectTab('map')}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 text-xs font-bold transition-colors ${
                activeTab === 'map'
                  ? 'text-[var(--accent-pink-hover)]'
                  : 'text-[var(--text-muted)] hover:text-white'
              }`}
            >
              <Compass className="w-5 h-5" aria-hidden="true" />
              <span>Ship Map</span>
            </button>
          </div>
        </nav>

      {/* Cabin Modal */}
      <ModalDialog
        open={cabinModalOpen}
        onClose={() => setCabinModalOpen(false)}
        title="Set Your Cabin Number"
        maxWidthClass="w-full max-w-sm"
      >
        <form onSubmit={handleSaveCabin} className="space-y-4">
          <p className="text-xs text-[var(--text-secondary)]">
            Stored only on your device and printed on your Lock Screen wallpaper so you always know your room on {catalog.shipName}.
          </p>
          <div className="space-y-1.5">
            <label htmlFor="cabin-input" className="block text-xs font-bold text-[var(--text-secondary)]">
              Cabin Number
            </label>
            <input
              id="cabin-input"
              type="text"
              autoFocus
              maxLength={12}
              value={cabinDraft}
              onChange={(e) => setCabinDraft(e.target.value)}
              placeholder="e.g. 11204"
              className="w-full px-4 py-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-center text-2xl font-mono font-black tracking-widest text-white"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="muster-input" className="block text-xs font-bold text-[var(--text-secondary)]">
              Muster Station (optional)
            </label>
            <input
              id="muster-input"
              type="text"
              maxLength={16}
              value={musterDraft}
              onChange={(e) => setMusterDraft(e.target.value)}
              placeholder="e.g. B4 • Joy Theater"
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-sm text-white"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="cabin-notes-input" className="block text-xs font-bold text-[var(--text-secondary)]">
              Cabin Notes (optional)
            </label>
            <input
              id="cabin-notes-input"
              type="text"
              maxLength={80}
              value={cabinNotesDraft}
              onChange={(e) => setCabinNotesDraft(e.target.value)}
              placeholder="e.g. Friend's cabin 11208 • 50% off specialty cover"
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-sm text-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCabinModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-extrabold bg-[var(--accent-pink)] text-white hover:bg-[var(--accent-pink-hover)]"
            >
              Save Cabin
            </button>
          </div>
        </form>
      </ModalDialog>

      <Suspense fallback={null}>
        {personalModalOpen && (
          <PersonalItemModal
            open={personalModalOpen}
            onClose={() => setPersonalModalOpen(false)}
            days={catalog.days}
            specialtyDiningOptions={catalog.specialtyDiningOptions}
            defaultDay={timelineDay === 'all' ? selectedDay : timelineDay}
            editingItem={editingPersonal}
            onSave={handleSavePersonal}
          />
        )}

        {Boolean(editingEvent) && (
          <EditTimeModal
            open={Boolean(editingEvent)}
            onClose={() => setEditingEvent(null)}
            event={editingEvent}
            days={catalog.days}
            venues={catalog.venues}
            existingOverride={editingEvent ? userState.timeOverrides[editingEvent.id] : undefined}
            onSaveOverride={handleSaveOverride}
            onRevertOverride={handleRevertOverride}
          />
        )}

        {wallpaperModalOpen && (
          <WallpaperModal
            open={wallpaperModalOpen}
            onClose={() => setWallpaperModalOpen(false)}
            catalog={catalog}
            defaultDay={activeTab === 'timeline' && timelineDay !== 'all' ? timelineDay : selectedDay}
            allTimelineItems={allTimelineItems}
            clashes={allClashes}
            conflictRanks={conflictRanks}
            cabinNumber={userState.cabinNumber}
          />
        )}

        {shareModalOpen && (
          <ShareModal
            open={shareModalOpen}
            onClose={() => setShareModalOpen(false)}
            userState={userState}
            festivalName={catalog.festivalName}
            allTimelineItems={allTimelineItems}
            days={catalog.days}
          />
        )}

        {helpModalOpen && (
          <HelpModal open={helpModalOpen} onClose={() => setHelpModalOpen(false)} />
        )}

        {Boolean(pendingShare) && (
          <ImportShareModal
            open={Boolean(pendingShare)}
            payload={pendingShare}
            onClose={() => setPendingShare(null)}
            onImport={handleImportShare}
          />
        )}

        {privacyModalOpen && (
          <DataPrivacyModal
            open={privacyModalOpen}
            onClose={() => setPrivacyModalOpen(false)}
            userState={userState}
            onRemoveCrewMember={(id) =>
              setUserState((prev) => ({
                ...prev,
                crewSchedules: (prev.crewSchedules ?? []).filter((c) => c.id !== id),
              }))
            }
            onPurgeAll={handlePurgeAll}
          />
        )}

        {a11yModalOpen && (
          <AccessibilityModal
            open={a11yModalOpen}
            onClose={() => setA11yModalOpen(false)}
            userState={userState}
            onTogglePref={(key: AccessibilityPrefKey) =>
              setUserState((prev) => ({
                ...prev,
                [key]: key === 'autoJumpToNow' ? !(prev.autoJumpToNow ?? true) : !prev[key],
              }))
            }
          />
        )}
      </Suspense>
    </div>
  );
}
