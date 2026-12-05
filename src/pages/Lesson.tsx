import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Award, Info, ChevronLeft, ChevronRight, Check, Lock } from 'lucide-react';
import lessonContent from '../content/lesson.json';
import { updateProgress } from '../utils/storage';
import { STORAGE_EVENTS } from '../utils/storageKeys';
import { getProgress } from '../utils/progress';
import { isQuizUnlocked } from '../utils/constants';
import { Block } from '../types';
import { getWidgetRegistration } from '../components/widgets/registry';
import { APP_NAME } from '../config/brand';

const DWELL_SECONDS = 10;

interface VisitState {
  sectionId: number;
  reachedEnd: boolean;
  dwellSeconds: number;
  dwellComplete: boolean;
  widgetDone: number;
  widgetTotal: number;
  widgetComplete: boolean;
}

export const Lesson: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [prog, setProg] = useState(getProgress());
  const [readingProgress, setReadingProgress] = useState<number>(0);
  const [ariaMessage, setAriaMessage] = useState<string>('');

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const contentCardRef = useRef<HTMLDivElement | null>(null);

  const totalSections = lessonContent.sections.length;

  // Clamp section ID to 1..totalSections
  const rawId = parseInt(id || '1', 10);
  const currentSectionId = isNaN(rawId) || rawId < 1 ? 1 : rawId > totalSections ? totalSections : rawId;

  const section =
    lessonContent.sections.find(s => s.id === currentSectionId) || lessonContent.sections[0];

  // Check if this section has an implemented widget with requiredInteraction
  const requiredWidgetEntry = useMemo(() => {
    for (const block of section.blocks as Block[]) {
      if (block.type === 'widget' && block.requiredInteraction) {
        const registration = getWidgetRegistration(block.name);
        if (registration) {
          return { block, registration };
        }
      }
    }
    return null;
  }, [section]);

  const initialWidgetTotal = requiredWidgetEntry?.block.requiredInteraction?.count ?? 0;

  // Per-visit completion state (resets whenever section changes)
  const [visitState, setVisitState] = useState<VisitState>(() => ({
    sectionId: currentSectionId,
    reachedEnd: false,
    dwellSeconds: 0,
    dwellComplete: false,
    widgetDone: 0,
    widgetTotal: initialWidgetTotal,
    widgetComplete: false,
  }));

  // Reset per-visit state when section changes
  useEffect(() => {
    setVisitState({
      sectionId: currentSectionId,
      reachedEnd: false,
      dwellSeconds: 0,
      dwellComplete: false,
      widgetDone: 0,
      widgetTotal: initialWidgetTotal,
      widgetComplete: false,
    });
  }, [currentSectionId, initialWidgetTotal]);

  // Set document.title per section
  useEffect(() => {
    document.title = `Section ${currentSectionId}: ${section.title} — ${lessonContent.meta.title} · ${APP_NAME}`;
  }, [currentSectionId, section.title]);

  // If URL param is out of bounds, replace with clamped ID
  useEffect(() => {
    if (String(currentSectionId) !== id) {
      navigate(`/lesson/${currentSectionId}`, { replace: true });
    }
  }, [currentSectionId, id, navigate]);

  // Whenever a section is viewed, update lastSection in storage
  useEffect(() => {
    updateProgress({ lastSection: currentSectionId });
    setProg(getProgress());
  }, [currentSectionId]);

  // Listen to storage events
  useEffect(() => {
    const refresh = () => setProg(getProgress());
    window.addEventListener(STORAGE_EVENTS.PROGRESS_CHANGED, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(STORAGE_EVENTS.PROGRESS_CHANGED, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const isDone = prog.lessonDone.includes(currentSectionId);

  // Observe end-of-section sentinel and latch reachedEnd for this visit
  useEffect(() => {
    if (isDone) return;

    const sentinelEl = sentinelRef.current;
    if (!sentinelEl) return;

    const getScrollParent = (node: HTMLElement | null): HTMLElement | null => {
      if (!node) return null;
      let parent = node.parentElement;
      while (parent) {
        const style = window.getComputedStyle(parent);
        if (style.overflowY === 'auto' || style.overflowY === 'scroll') {
          return parent;
        }
        parent = parent.parentElement;
      }
      return null;
    };

    const markReachedEnd = () => {
      setVisitState(prev => {
        if (prev.sectionId !== currentSectionId) {
          return {
            sectionId: currentSectionId,
            reachedEnd: true,
            dwellSeconds: 0,
            dwellComplete: false,
            widgetDone: 0,
            widgetTotal: initialWidgetTotal,
            widgetComplete: false,
          };
        }
        if (prev.reachedEnd) return prev;
        return { ...prev, reachedEnd: true };
      });
    };

    const scrollParent = getScrollParent(sentinelEl);

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          markReachedEnd();
        }
      },
      {
        root: scrollParent,
        threshold: 0.1,
      }
    );

    observer.observe(sentinelEl);

    const handleResize = () => {
      if (sentinelRef.current) {
        const rect = sentinelRef.current.getBoundingClientRect();
        if (rect.top >= 0 && rect.top <= window.innerHeight) {
          markReachedEnd();
        }
      }
    };

    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, [currentSectionId, isDone, initialWidgetTotal]);

  const isCurrentVisit = visitState.sectionId === currentSectionId;
  const reachedEnd = isCurrentVisit && visitState.reachedEnd;
  const dwellComplete = isCurrentVisit && visitState.dwellComplete;
  const widgetDone = isCurrentVisit ? visitState.widgetDone : 0;
  const widgetTotal = isCurrentVisit ? visitState.widgetTotal : initialWidgetTotal;
  const widgetComplete = isCurrentVisit && visitState.widgetComplete;

  // 10-second visible dwell timer that starts once the learner reaches the end of the page
  // (for sections without an implemented requiredInteraction widget)
  useEffect(() => {
    if (isDone || requiredWidgetEntry || !reachedEnd || dwellComplete) return;

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setVisitState(prev => {
          if (prev.sectionId !== currentSectionId || prev.dwellComplete) return prev;
          const nextSeconds = prev.dwellSeconds + 1;
          if (nextSeconds >= DWELL_SECONDS) {
            return { ...prev, dwellSeconds: DWELL_SECONDS, dwellComplete: true };
          }
          return { ...prev, dwellSeconds: nextSeconds };
        });
      }
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [currentSectionId, isDone, requiredWidgetEntry, reachedEnd, dwellComplete]);

  // Widget progress callback (latched per visit)
  const handleWidgetProgress = useCallback(
    (done: number, total: number) => {
      setVisitState(prev => {
        const base =
          prev.sectionId === currentSectionId
            ? prev
            : {
                sectionId: currentSectionId,
                reachedEnd: false,
                dwellSeconds: 0,
                dwellComplete: false,
                widgetDone: 0,
                widgetTotal: total,
                widgetComplete: false,
              };

        const nextDone = Math.max(base.widgetDone, done);
        const nextTotal = total;
        const nextComplete = base.widgetComplete || (nextTotal > 0 && nextDone >= nextTotal);

        if (
          base.widgetDone === nextDone &&
          base.widgetTotal === nextTotal &&
          base.widgetComplete === nextComplete &&
          prev.sectionId === currentSectionId
        ) {
          return prev;
        }

        return {
          ...base,
          widgetDone: nextDone,
          widgetTotal: nextTotal,
          widgetComplete: nextComplete,
        };
      });
    },
    [currentSectionId]
  );

  // Generic section completion rule:
  // - (reachedEnd AND widgetComplete) if section has an implemented widget with requiredInteraction
  // - otherwise (reachedEnd, then 10s visible dwell)

  useEffect(() => {
    if (isDone || !isCurrentVisit) return;

    const canComplete = requiredWidgetEntry
      ? reachedEnd && widgetComplete
      : reachedEnd && dwellComplete;

    if (canComplete) {
      const current = getProgress();
      if (!current.lessonDone.includes(currentSectionId)) {
        const nextDone = Array.from(new Set([...current.lessonDone, currentSectionId]))
          .filter(n => n >= 1 && n <= totalSections)
          .sort((a, b) => a - b);
        updateProgress({ lessonDone: nextDone });
        setProg(getProgress());
        setAriaMessage('Section completed');
      }
    }
  }, [
    isDone,
    isCurrentVisit,
    requiredWidgetEntry,
    reachedEnd,
    widgetComplete,
    dwellComplete,
    currentSectionId,
    totalSections,
  ]);

  // Track reading progress of the content card
  useEffect(() => {
    const updateReadingProgress = () => {
      if (!contentCardRef.current) return;
      const rect = contentCardRef.current.getBoundingClientRect();
      const windowHeight = window.innerHeight;
      const cardHeight = rect.height;

      if (rect.bottom <= windowHeight) {
        setReadingProgress(100);
      } else {
        const headerOffset = 100;
        const scrolled = Math.max(0, headerOffset - rect.top);
        const totalToScroll = Math.max(1, cardHeight - (windowHeight - headerOffset));
        const pct = Math.min(100, Math.max(0, Math.round((scrolled / totalToScroll) * 100)));
        setReadingProgress(pct);
      }
    };

    updateReadingProgress();
    window.addEventListener('scroll', updateReadingProgress, { passive: true });
    window.addEventListener('resize', updateReadingProgress, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateReadingProgress);
      window.removeEventListener('resize', updateReadingProgress);
    };
  }, [currentSectionId]);

  const handlePrev = useCallback(() => {
    if (currentSectionId > 1) {
      navigate(`/lesson/${currentSectionId - 1}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [currentSectionId, navigate]);

  const quizUnlocked = isQuizUnlocked(prog);

  const handleNext = useCallback(() => {
    if (currentSectionId < totalSections) {
      navigate(`/lesson/${currentSectionId + 1}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (quizUnlocked) {
      navigate('/quiz');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [currentSectionId, totalSections, quizUnlocked, navigate]);

  // Keyboard navigation: Left/Right arrow keys (ignore in input/textarea/select)
  // Arrow keys strictly navigate, never mark as completed
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handlePrev, handleNext]);

  // Lesson progress bar = lessonDone / totalSections
  const lessonDoneCount = prog.lessonDone.length;
  const lessonBarPercent = Math.round((lessonDoneCount / totalSections) * 100);

  // Header status badge label
  const statusBadgeLabel = isDone
    ? 'Completed'
    : requiredWidgetEntry
    ? widgetComplete
      ? 'In progress - scroll to the end'
      : `In progress - ${widgetDone}/${widgetTotal} ${requiredWidgetEntry.registration.progressUnit}`
    : 'In progress';

  // Render individual content block
  const renderBlock = (block: Block, index: number) => {
    switch (block.type) {
      case 'text':
        return (
          <p key={index} className="text-slate-100 text-[17px] sm:text-[18px] leading-[1.7] max-w-[75ch] my-4 font-normal">
            {block.body}
          </p>
        );

      case 'list': {
        const items = block.items || [];
        const isLongList = items.length >= 4;

        if (isLongList) {
          return (
            <div key={index} className="my-5 w-full grid grid-cols-1 xl:grid-cols-2 gap-3.5">
              {items.map((item, itemIdx) => (
                <div
                  key={itemIdx}
                  className="flex items-start gap-3 p-4 rounded-2xl bg-midnight/60 border border-deepIndigo/80 text-[16px] sm:text-[17px] leading-[1.6] text-slate-100 shadow-sm"
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-cyberBlue mt-2 shrink-0 shadow-glow" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          );
        }

        return (
          <ul key={index} className="space-y-3 my-5 max-w-[75ch] pl-1">
            {items.map((item, itemIdx) => (
              <li key={itemIdx} className="flex items-start gap-3.5 text-[17px] sm:text-[18px] leading-[1.7] text-slate-100">
                <span className="w-2.5 h-2.5 rounded-full bg-cyberBlue mt-2.5 shrink-0 shadow-glow" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        );
      }

      case 'table': {
        const headers = block.headers || [];
        const rows = block.rows || [];
        const hasEmptyFirstHeader = headers.length > 0 && headers[0].trim() === '';

        return (
          <div
            key={index}
            className="my-6 w-full max-w-full overflow-x-auto rounded-2xl border border-deepIndigo bg-midnight/80 shadow-inner"
            tabIndex={0}
            role="region"
            aria-label="Lesson table"
          >
            <table className="w-full text-left border-collapse text-sm sm:text-base min-w-[32rem]">
              <thead>
                <tr className="bg-surfaceRaised border-b border-deepIndigo">
                  {headers.map((header, hIdx) => (
                    <th
                      key={hIdx}
                      scope="col"
                      className={`p-3.5 sm:p-4 font-bold text-cyberBlue tracking-wide text-sm sm:text-base align-bottom ${
                        hIdx === 0 ? 'w-[28%] min-w-[9rem]' : ''
                      }`}
                    >
                      {header.trim() === '' ? <span className="sr-only">Category</span> : header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-deepIndigo/60">
                {rows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-surfaceRaised/40 transition-colors">
                    {row.map((cell, cIdx) =>
                      cIdx === 0 && hasEmptyFirstHeader ? (
                        <th
                          key={cIdx}
                          scope="row"
                          className="p-3.5 sm:p-4 text-white font-semibold align-top leading-relaxed text-sm sm:text-base whitespace-normal break-words"
                        >
                          {cell}
                        </th>
                      ) : (
                        <td
                          key={cIdx}
                          className={`p-3.5 sm:p-4 align-top leading-relaxed text-sm sm:text-base whitespace-normal break-words ${
                            cIdx === 0 ? 'text-white font-semibold' : 'text-slate-200'
                          }`}
                        >
                          {cell}
                        </td>
                      )
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }

      case 'callout':
        return (
          <div
            key={index}
            className="my-6 p-5 sm:p-6 rounded-2xl bg-surfaceRaised/60 border-l-4 border-cyberBlue shadow-glow flex items-start gap-4 max-w-[75ch]"
          >
            <div className="w-9 h-9 rounded-xl bg-cyberBlue/20 border border-cyberBlue/40 flex items-center justify-center shrink-0 text-cyberBlue mt-0.5 shadow-sm">
              <Info className="w-5 h-5" />
            </div>
            <div className="text-[16px] sm:text-[17px] text-slate-100 font-medium leading-[1.7]">
              {block.body}
            </div>
          </div>
        );

      case 'widget': {
        const registration = getWidgetRegistration(block.name);
        if (!registration) {
          return null;
        }
        const WidgetComponent = registration.component;
        const hasRequiredInteraction = Boolean(block.requiredInteraction);
        return (
          <WidgetComponent
            key={`${currentSectionId}-${block.name}-${index}`}
            data={block.data}
            onProgress={hasRequiredInteraction ? handleWidgetProgress : undefined}
          />
        );
      }

      default:
        return null;
    }
  };

  return (
    <div className="w-full flex flex-col justify-between space-y-6 pb-36 lg:pb-32">
      {/* Screen-reader announcement on section completion */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {ariaMessage}
      </div>

      {/* Top Header / Progress Indicator Bar */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs sm:text-sm">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-techGray hover:text-cyberBlue transition-colors font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue rounded"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Dashboard</span>
          </Link>

          {/* Separate Text: "Section N of 8" and "X of 8 completed", never as a percentage */}
          <div className="flex items-center gap-3">
            <span className="font-bold text-white">
              Section {currentSectionId} of {totalSections}
            </span>
            <span className="text-techGray font-medium">•</span>
            <span className="text-cyberBlue font-bold">
              {lessonDoneCount} of {totalSections} completed
            </span>
          </div>
        </div>

        {/* Progress Bar reflecting lessonDone / totalSections */}
        <div className="w-full h-2 rounded-full bg-surfaceRaised overflow-hidden border border-deepIndigo/60">
          <div
            className="h-full bg-gradient-to-r from-royalBlue to-cyberBlue transition-all duration-300 rounded-full shadow-glow"
            style={{ width: `${lessonBarPercent}%` }}
          />
        </div>

        {/* Mobile Horizontal Section Pills (< 1024px) */}
        <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 no-scrollbar">
          {lessonContent.sections.map(s => {
            const isCurrent = s.id === currentSectionId;
            const isSectionDone = prog.lessonDone.includes(s.id);
            return (
              <button
                key={s.id}
                onClick={() => {
                  navigate(`/lesson/${s.id}`);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue ${
                  isCurrent
                    ? 'bg-cyberBlue text-midnight shadow-glow'
                    : isSectionDone
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : 'bg-surfaceRaised text-techGray hover:text-white'
                }`}
                title={s.title}
              >
                <span>Sec {s.id}</span>
                {isSectionDone && !isCurrent && <CheckCircle2 className="w-3.5 h-3.5" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Lesson Body: Syllabus Column + Content Column filling available width */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start w-full">
        {/* Desktop Left Column: Section List */}
        <div className="hidden lg:block lg:col-span-4 xl:col-span-3 sticky top-6 space-y-3">
          <div className="p-5 rounded-3xl bg-surface border border-deepIndigo shadow-card space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-deepIndigo/80">
              <span className="text-xs font-bold uppercase tracking-wider text-techGray">
                Course Syllabus
              </span>
              <span className="text-xs font-semibold text-cyberBlue">
                {prog.lessonDone.length}/{totalSections} Done
              </span>
            </div>

            <nav className="space-y-1.5" aria-label="Sections">
              {lessonContent.sections.map((s) => {
                const isCurrent = s.id === currentSectionId;
                const isSectionDone = prog.lessonDone.includes(s.id);

                return (
                  <button
                    key={s.id}
                    onClick={() => {
                      navigate(`/lesson/${s.id}`);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`w-full text-left p-3 rounded-2xl transition-all duration-150 flex items-start gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue ${
                      isCurrent
                        ? 'bg-surfaceRaised border border-cyberBlue/60 text-white shadow-glow'
                        : isSectionDone
                        ? 'bg-surface/60 border border-deepIndigo/60 text-slate-200 hover:bg-surfaceRaised/50'
                        : 'border border-transparent text-techGray hover:text-white hover:bg-surfaceRaised/40'
                    }`}
                  >
                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 border ${
                        isCurrent
                          ? 'bg-cyberBlue text-midnight border-cyberBlue shadow-glow'
                          : isSectionDone
                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                          : 'bg-midnight text-techGray border-deepIndigo'
                      }`}
                    >
                      {isSectionDone ? <Check className="w-3.5 h-3.5" /> : s.id}
                    </div>

                    <span className="text-xs font-semibold leading-snug line-clamp-2">
                      {s.title}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Right Main Column: Section Header & Content Blocks */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-6 w-full min-w-0">
          {/* Section Header Card */}
          <div className="p-6 sm:p-8 rounded-3xl bg-surface border border-deepIndigo backdrop-blur shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 w-full">
            <div className="space-y-1 min-w-0">
              <span className="text-xs font-bold uppercase tracking-wider text-cyberBlue">
                Section {section.id} of {totalSections}
              </span>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white leading-tight">
                {section.title}
              </h1>
            </div>

            {/* Read-Only Status Badge (Not Clickable) */}
            <div
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm border shrink-0 select-none ${
                isDone
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 shadow-glow'
                  : 'bg-midnight/90 border-deepIndigo text-techGray'
              }`}
              aria-label={`Status: ${statusBadgeLabel}`}
            >
              {isDone ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{statusBadgeLabel}</span>
                </>
              ) : (
                <>
                  <span className="w-2.5 h-2.5 rounded-full bg-cyberBlue animate-pulse shrink-0" />
                  <span>{statusBadgeLabel}</span>
                </>
              )}
            </div>
          </div>

          {/* Section Blocks Content Card with Reading Progress Bar & Invisible Sentinel */}
          <div
            ref={contentCardRef}
            className="relative bg-surface/70 border border-deepIndigo rounded-3xl overflow-hidden shadow-card w-full min-w-0"
          >
            {/* Thin Reading-Progress Bar at the top of the content card */}
            <div
              className="w-full h-1 bg-surfaceRaised/80 overflow-hidden"
              role="progressbar"
              aria-valuenow={isDone ? 100 : readingProgress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Reading progress"
            >
              <div
                className="h-full bg-gradient-to-r from-royalBlue via-cyberBlue to-emerald-400 transition-all duration-150"
                style={{ width: `${isDone ? 100 : readingProgress}%` }}
              />
            </div>

            <div className="p-6 sm:p-8 lg:p-10 space-y-4 min-w-0">
              {section.blocks.map((block, idx) => renderBlock(block as Block, idx))}

              {/* Invisible sentinel at the very end of section content */}
              <div
                ref={sentinelRef}
                className="h-1 w-full pointer-events-none opacity-0 my-2"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Bottom Action Bar pinned to viewport bottom (sits above mobile bottom nav) */}
      <div className="fixed bottom-14 lg:bottom-0 inset-x-0 lg:left-[16rem] z-30 bg-surface/95 backdrop-blur-md border-t border-deepIndigo px-4 sm:px-8 py-3.5 shadow-2xl">
        <div className="max-w-[110rem] mx-auto w-full flex items-center justify-between gap-4">
          {/* Left: Previous Section (disabled on section 1) */}
          <button
            onClick={handlePrev}
            disabled={currentSectionId === 1}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue ${
              currentSectionId === 1
                ? 'opacity-40 cursor-not-allowed bg-surfaceRaised text-techGray border border-transparent'
                : 'bg-surfaceRaised hover:bg-surfaceRaised/80 text-white border border-deepIndigo hover:border-cyberBlue/40 active:scale-95'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Previous Section</span>
            <span className="sm:hidden">Previous</span>
          </button>

          {/* Right: ONE button, "Next Section". On last section: "Take the Quiz" (locked until all sections done) */}
          {currentSectionId === totalSections ? (
            <button
              onClick={handleNext}
              disabled={!quizUnlocked}
              aria-disabled={!quizUnlocked}
              title={
                quizUnlocked
                  ? 'Start the Quiz Challenge'
                  : `Complete all ${totalSections} sections to unlock the Quiz Challenge`
              }
              className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue ${
                quizUnlocked
                  ? 'bg-gradient-to-r from-purple-600 to-cyberBlue hover:opacity-95 text-white border border-cyberBlue/50 shadow-glow-lg active:scale-95'
                  : 'opacity-50 cursor-not-allowed bg-surfaceRaised text-techGray border border-deepIndigo'
              }`}
            >
              {quizUnlocked ? (
                <>
                  <Award className="w-4 h-4" />
                  <span>Take the Quiz</span>
                  <ArrowRight className="w-4 h-4 ml-0.5" />
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span className="hidden sm:inline">
                    Complete all {totalSections} sections for Quiz
                  </span>
                  <span className="sm:hidden">Quiz Locked</span>
                </>
              )}
            </button>
          ) : (
            <button
              onClick={handleNext}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-royalBlue hover:bg-blue-600 text-white border border-cyberBlue/40 shadow-glow hover:shadow-glow-lg transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue"
            >
              <span className="hidden sm:inline">Next Section</span>
              <span className="sm:hidden">Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
