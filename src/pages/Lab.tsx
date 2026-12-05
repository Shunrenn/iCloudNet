import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Terminal,
  CheckCircle2,
  XCircle,
  CheckSquare,
  Square,
  Layers,
  ListChecks,
  Lock,
  ExternalLink,
  WifiOff,
  KeyRound,
  ShieldCheck,
  ShieldAlert,
  ClipboardList,
  Lightbulb,
  MessageSquareQuote,
  Eye,
  Search,
  AlertTriangle,
  FileCheck2,
  FileText,
} from 'lucide-react';
import labData from '../content/lab.json';
import lessonContent from '../content/lesson.json';
import { getProgress } from '../utils/progress';
import { updateProgress } from '../utils/storage';
import { STORAGE_EVENTS } from '../utils/storageKeys';
import {
  isQuizUnlocked,
  isLabUnlocked,
  LAB_UNLOCK_SCORE,
  TOTAL_LESSONS,
  TOTAL_QUIZ_QUESTIONS,
} from '../utils/constants';
import { APP_NAME } from '../config/brand';
import { LabContent, LabStepItem, LabPrepItem, LabTarget } from '../types';
import { CodeBlock } from '../components/CodeBlock';

const labContent = labData as LabContent;

type LabTabId = 'walkthrough' | 'ethics' | 'activity';

const LAB_TABS: { id: LabTabId; label: string }[] = [
  { id: 'walkthrough', label: 'Walkthrough' },
  { id: 'ethics', label: 'Rules & Ethics' },
  { id: 'activity', label: 'Your Activity' },
];

interface TargetButtonBlockProps {
  target: LabTarget;
  isOnline: boolean;
  locked?: boolean;
}

const TargetButtonBlock: React.FC<TargetButtonBlockProps> = ({
  target,
  isOnline,
  locked = false,
}) => {
  const isDisabled = !isOnline || locked;

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-midnight/80 border border-deepIndigo space-y-3 min-w-0">
      <div className="flex flex-wrap items-center gap-3">
        {!isDisabled ? (
          <a
            href={target.loginUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-royalBlue hover:bg-blue-600 text-white font-bold text-xs sm:text-sm border border-cyberBlue/40 shadow-glow hover:shadow-glow-lg transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue max-w-full"
          >
            <ExternalLink className="w-4 h-4 text-cyberBlue shrink-0" aria-hidden="true" />
            <span className="truncate">{target.buttonLabel}</span>
          </a>
        ) : (
          <button
            type="button"
            disabled
            aria-disabled="true"
            tabIndex={locked ? -1 : 0}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-midnight text-techGray font-bold text-xs sm:text-sm border border-deepIndigo/60 opacity-60 cursor-not-allowed max-w-full"
          >
            {!isOnline ? (
              <WifiOff className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
            ) : (
              <Lock className="w-4 h-4 text-techGray shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">{target.buttonLabel}</span>
            {!isOnline && (
              <span className="text-[11px] font-bold text-amber-400 shrink-0">
                · Needs internet
              </span>
            )}
          </button>
        )}

        {/* Dummy Test Credentials Chip */}
        <div className="inline-flex flex-wrap items-center gap-2 px-3 py-2 rounded-xl bg-surfaceRaised/80 border border-deepIndigo text-xs">
          <KeyRound className="w-3.5 h-3.5 text-cyberBlue shrink-0" aria-hidden="true" />
          <span className="text-techGray font-semibold">Test credentials (dummy):</span>
          <code className="font-mono font-bold text-emerald-300 bg-midnight/90 px-2 py-0.5 rounded-md border border-deepIndigo/80">
            {target.testCredentials.username} / {target.testCredentials.password}
          </code>
        </div>
      </div>

      {/* Warning text directly under button */}
      <p className="text-xs text-amber-200/90 leading-relaxed flex items-start gap-2">
        <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
        <span>{target.warning}</span>
      </p>
    </div>
  );
};

export const Lab: React.FC = () => {
  const [progress, setProgress] = useState(getProgress());
  const [prepChecked, setPrepChecked] = useState<number[]>([]);
  const [activeTab, setActiveTab] = useState<LabTabId>('walkthrough');
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [ariaAnnouncement, setAriaAnnouncement] = useState<string>('');

  const stepCardRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const tabButtonRefs = useRef<Record<LabTabId, HTMLButtonElement | null>>({
    walkthrough: null,
    ethics: null,
    activity: null,
  });

  useEffect(() => {
    document.title = `${labContent.title} — ${APP_NAME}`;
    const refresh = () => setProgress(getProgress());
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    refresh();
    window.addEventListener(STORAGE_EVENTS.PROGRESS_CHANGED, refresh);
    window.addEventListener('storage', refresh);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener(STORAGE_EVENTS.PROGRESS_CHANGED, refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const totalSteps = labContent.steps.length;
  const labDone = progress.labDone;
  const completedStepsCount = labDone.length;
  const progressPercent = totalSteps > 0 ? Math.round((completedStepsCount / totalSteps) * 100) : 0;

  const lessonsCompleted = isQuizUnlocked(progress);
  const quizPassedForLab = progress.quizBest !== null && progress.quizBest >= LAB_UNLOCK_SCORE;
  const labUnlocked = isLabUnlocked(progress);

  if (!labUnlocked) {
    const firstIncompleteSection =
      lessonContent.sections.find((s) => !progress.lessonDone.includes(s.id))?.id ??
      progress.lastSection ??
      1;

    return (
      <div className="w-full max-w-3xl mx-auto py-6 sm:py-10 space-y-6">
        <div className="p-6 sm:p-10 rounded-3xl bg-surface border border-deepIndigo shadow-card space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-midnight/80 border border-deepIndigo flex items-center justify-center text-techGray shrink-0 shadow-inner">
              <Lock className="w-7 h-7 text-techGray" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-techGray block">
                Lab Activity Locked
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Pass the Quiz Challenge First
              </h1>
            </div>
          </div>

          <p className="text-techGray text-sm sm:text-base leading-relaxed">
            Complete the Course Syllabus and score at least {LAB_UNLOCK_SCORE}/{TOTAL_QUIZ_QUESTIONS} on the Quiz Challenge to unlock the Lab Guide.
          </p>

          <div className="pt-5 border-t border-deepIndigo/80 space-y-3.5">
            <span className="text-xs font-bold uppercase tracking-wider text-techGray block">
              Required Prerequisites
            </span>

            {/* 1. Course Syllabus */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-5 rounded-2xl bg-midnight/70 border border-deepIndigo gap-3">
              <div className="flex items-start gap-3.5">
                {lessonsCompleted ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">Course Syllabus</span>
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded-md border ${
                        lessonsCompleted
                          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                          : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                      }`}
                    >
                      {lessonsCompleted ? 'Done' : 'Not done'}
                    </span>
                  </div>
                  <span className="text-xs text-techGray mt-0.5 block">
                    Completed {progress.lessonCount} of {TOTAL_LESSONS} sections
                  </span>
                </div>
              </div>
              <Link
                to={`/lesson/${firstIncompleteSection}`}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-cyberBlue bg-surfaceRaised hover:bg-surfaceRaised/80 border border-deepIndigo hover:border-cyberBlue/40 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue self-start sm:self-auto"
              >
                <span>Go to Lesson</span>
                <span>→</span>
              </Link>
            </div>

            {/* 2. Quiz Challenge >= 7/10 */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-5 rounded-2xl bg-midnight/70 border border-deepIndigo gap-3">
              <div className="flex items-start gap-3.5">
                {quizPassedForLab ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">Quiz Challenge</span>
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded-md border ${
                        quizPassedForLab
                          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                          : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                      }`}
                    >
                      {quizPassedForLab ? 'Done' : 'Not done'}
                    </span>
                  </div>
                  <span className="text-xs text-techGray mt-0.5 block">
                    Best score:{' '}
                    {progress.quizBest !== null
                      ? `${progress.quizBest}/${TOTAL_QUIZ_QUESTIONS}`
                      : 'not attempted'}
                    , need at least {LAB_UNLOCK_SCORE}/{TOTAL_QUIZ_QUESTIONS}
                  </span>
                </div>
              </div>
              {lessonsCompleted ? (
                <Link
                  to="/quiz"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-cyberBlue bg-surfaceRaised hover:bg-surfaceRaised/80 border border-deepIndigo hover:border-cyberBlue/40 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue self-start sm:self-auto"
                >
                  <span>Go to Quiz</span>
                  <span>→</span>
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-techGray bg-midnight border border-deepIndigo/50 opacity-60 self-start sm:self-auto">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Locked</span>
                </span>
              )}
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs text-techGray hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue rounded"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Dashboard</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const highestCompletedStep = labDone.length > 0 ? Math.max(...labDone) : 0;
  const upNextStepId = labContent.steps.map((s) => s.id).find((id) => !labDone.includes(id)) ?? null;

  const handleToggleStep = (stepId: number) => {
    if (labDone.includes(stepId)) {
      if (stepId === highestCompletedStep) {
        const nextDone = labDone.slice(0, stepId - 1);
        updateProgress({ labDone: nextDone });
        setProgress(getProgress());
        setAriaAnnouncement(`Step ${stepId} un-marked.`);
      }
    } else {
      if (stepId === 1 || labDone.includes(stepId - 1)) {
        const nextDone = Array.from(new Set([...labDone, stepId])).sort((a, b) => a - b);
        updateProgress({ labDone: nextDone });
        setProgress(getProgress());

        if (stepId < totalSteps) {
          setAriaAnnouncement(`Step ${stepId} complete. Step ${stepId + 1} unlocked.`);
          if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setTimeout(() => {
              stepCardRefs.current[stepId + 1]?.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest',
              });
            }, 100);
          }
        } else {
          setAriaAnnouncement(`Step ${stepId} complete. Lab finished!`);
        }
      }
    }
  };

  const togglePrepChecked = (prepId: number) => {
    setPrepChecked((prev) =>
      prev.includes(prepId) ? prev.filter((id) => id !== prepId) : [...prev, prepId]
    );
  };

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') {
      nextIdx = (idx + 1) % LAB_TABS.length;
    } else if (e.key === 'ArrowLeft') {
      nextIdx = (idx - 1 + LAB_TABS.length) % LAB_TABS.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = LAB_TABS.length - 1;
    }

    if (nextIdx !== null) {
      e.preventDefault();
      const nextTab = LAB_TABS[nextIdx].id;
      setActiveTab(nextTab);
      tabButtonRefs.current[nextTab]?.focus();
    }
  };

  return (
    <div className="w-full min-w-0 flex flex-col justify-between space-y-8">
      {/* Screen Reader Announcement */}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {ariaAnnouncement}
      </div>

      {/* Top Navigation & Progress Bar */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-techGray hover:text-cyberBlue transition-colors font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue rounded"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Dashboard</span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="font-bold text-white text-xs sm:text-sm">
              {completedStepsCount} of {totalSteps} steps completed
            </span>
            <span className="text-techGray text-xs">({progressPercent}%)</span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2 rounded-full bg-surfaceRaised overflow-hidden border border-deepIndigo/60">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-cyberBlue transition-all duration-300 rounded-full shadow-glow"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Header Card: Title, Course + Topic, Objectives, and Target Button */}
        <div className="p-5 sm:p-8 lg:p-10 rounded-3xl bg-surface border border-deepIndigo shadow-card space-y-6 min-w-0">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0 shadow-glow mt-0.5">
              <Terminal className="w-6 h-6" />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold uppercase tracking-wider">
                <span className="text-emerald-400">{labContent.course}</span>
                <span className="text-techGray" aria-hidden="true">·</span>
                <span className="text-cyberBlue">{labContent.topic}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight leading-tight break-words">
                {labContent.title}
              </h1>
            </div>
          </div>

          {/* Objectives */}
          <div className="pt-4 border-t border-deepIndigo/80 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-techGray block">
              Lab Objectives
            </span>
            <ul className="space-y-2.5">
              {labContent.objectives.map((obj, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 text-sm sm:text-base text-slate-200 leading-relaxed"
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-400 mt-2 shrink-0 shadow-sm" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Target Website Action Block */}
          <div className="pt-2">
            <TargetButtonBlock target={labContent.target} isOnline={isOnline} />
          </div>
        </div>
      </div>

      {/* Accessible Tab Bar: Walkthrough | Rules & Ethics | Your Activity */}
      <div className="space-y-6 min-w-0">
        <div
          role="tablist"
          aria-label="Lab manual sections"
          className="flex flex-wrap sm:inline-flex items-center gap-1.5 p-1.5 rounded-2xl bg-surface border border-deepIndigo shadow-inner w-full sm:w-auto"
        >
          {LAB_TABS.map((tab, idx) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabButtonRefs.current[tab.id] = el;
                }}
                type="button"
                role="tab"
                id={`lab-tab-${tab.id}`}
                aria-selected={isSelected}
                aria-controls={`lab-panel-${tab.id}`}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={`flex-1 sm:flex-none px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue ${
                  isSelected
                    ? 'bg-royalBlue text-white shadow-glow border border-cyberBlue/40'
                    : 'text-techGray hover:text-white hover:bg-surfaceRaised/60 border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: WALKTHROUGH */}
        {activeTab === 'walkthrough' && (
          <div
            role="tabpanel"
            id="lab-panel-walkthrough"
            aria-labelledby="lab-tab-walkthrough"
            className="space-y-8 min-w-0"
          >
            {/* Prep Checklist (UI-only, text only, no commands, not counted in progress) */}
            <div className="p-5 sm:p-8 rounded-3xl bg-surface border border-deepIndigo shadow-card space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-deepIndigo/80">
                <div className="flex items-center gap-2.5">
                  <ListChecks className="w-5 h-5 text-cyberBlue" />
                  <h2 className="text-lg sm:text-xl font-bold text-white">
                    Before You Start
                  </h2>
                </div>
                <span className="text-xs text-techGray font-medium">
                  Preparation checklist
                </span>
              </div>

              <div className="space-y-3">
                {labContent.prep.map((prepItem: LabPrepItem) => {
                  const isChecked = prepChecked.includes(prepItem.id);
                  return (
                    <div
                      key={prepItem.id}
                      onClick={() => togglePrepChecked(prepItem.id)}
                      className={`p-4 rounded-2xl border transition-all flex items-start gap-3.5 cursor-pointer select-none group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue ${
                        isChecked
                          ? 'bg-midnight/70 border-deepIndigo/60'
                          : 'bg-surfaceRaised/40 border-deepIndigo hover:border-cyberBlue/40'
                      }`}
                      tabIndex={0}
                      role="checkbox"
                      aria-checked={isChecked}
                      onKeyDown={(e) => {
                        if (e.key === ' ' || e.key === 'Enter') {
                          e.preventDefault();
                          togglePrepChecked(prepItem.id);
                        }
                      }}
                    >
                      <div className="mt-0.5 shrink-0 text-cyberBlue group-hover:scale-105 transition-transform">
                        {isChecked ? (
                          <CheckSquare className="w-5 h-5 text-emerald-400" />
                        ) : (
                          <Square className="w-5 h-5 text-techGray" />
                        )}
                      </div>
                      <span
                        className={`text-sm sm:text-base font-medium leading-relaxed ${
                          isChecked ? 'line-through text-techGray' : 'text-slate-100'
                        }`}
                      >
                        {prepItem.text}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Sequential Lab Step Cards */}
            <div className="space-y-6 min-w-0">
              <div className="flex items-center gap-2.5">
                <Layers className="w-5 h-5 text-emerald-400" />
                <h2 className="text-xl sm:text-2xl font-bold text-white">
                  Walkthrough Modules ({completedStepsCount}/{totalSteps})
                </h2>
              </div>

              {labContent.steps.map((step: LabStepItem) => {
                const isStepDone = labDone.includes(step.id);
                const isUnlocked = step.id === 1 || labDone.includes(step.id - 1);
                const isUpNext = !isStepDone && isUnlocked && upNextStepId === step.id;
                const isHighestCompleted = isStepDone && step.id === highestCompletedStep;
                const undoDisabledHint =
                  isStepDone && !isHighestCompleted ? `Undo Step ${step.id + 1} first` : null;

                let cardStyle = 'bg-surface border-deepIndigo hover:border-cyberBlue/40';
                if (!isUnlocked) {
                  cardStyle = 'bg-surface/50 border-deepIndigo/40 opacity-60 saturate-50 shadow-none';
                } else if (isStepDone) {
                  cardStyle = 'bg-surface border-emerald-500/50 shadow-glow';
                } else if (isUpNext) {
                  cardStyle = 'bg-surface border-cyberBlue shadow-glow ring-1 ring-cyberBlue/40';
                }

                return (
                  <div
                    key={step.id}
                    ref={(el) => {
                      stepCardRefs.current[step.id] = el;
                    }}
                    className={`p-5 sm:p-8 lg:p-10 rounded-3xl border transition-all duration-200 shadow-card min-w-0 ${cardStyle}`}
                  >
                    {/* Step Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-deepIndigo/80">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                            Step {step.id} of {totalSteps}
                          </span>

                          {!isUnlocked && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-techGray bg-midnight/80 border border-deepIndigo/60 px-2 py-0.5 rounded-md">
                              <Lock className="w-3.5 h-3.5" />
                              Locked
                            </span>
                          )}

                          {isUpNext && (
                            <span className="inline-flex items-center gap-1 text-xs font-black uppercase tracking-wider text-midnight bg-cyberBlue px-2.5 py-0.5 rounded-full shadow-glow">
                              Up next
                            </span>
                          )}

                          {isStepDone && (
                            <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-md">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Done
                            </span>
                          )}
                        </div>

                        <h3 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight break-words">
                          {step.title}
                        </h3>
                      </div>

                      {/* Step Action / Status Button */}
                      <div className="shrink-0 flex flex-col sm:items-end gap-1.5">
                        {!isUnlocked ? (
                          <div className="flex flex-col sm:items-end gap-1">
                            <button
                              type="button"
                              disabled
                              aria-disabled="true"
                              tabIndex={-1}
                              aria-describedby={`locked-reason-${step.id}`}
                              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm border opacity-40 cursor-not-allowed bg-midnight text-techGray border-deepIndigo/40"
                            >
                              <Lock className="w-4 h-4 text-techGray" />
                              <span>Locked</span>
                            </button>
                            <span
                              id={`locked-reason-${step.id}`}
                              className="text-xs text-techGray font-medium flex items-center gap-1"
                            >
                              <Lock className="w-3 h-3 text-techGray" />
                              Complete Step {step.id - 1} first
                            </span>
                          </div>
                        ) : isStepDone ? (
                          isHighestCompleted ? (
                            <button
                              type="button"
                              onClick={() => handleToggleStep(step.id)}
                              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all border shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue bg-emerald-500/20 border-emerald-500/50 text-emerald-300 shadow-glow hover:bg-rose-500/20 hover:border-rose-500/50 hover:text-rose-300 active:scale-95 group/btn"
                              title="Click to un-mark this step"
                            >
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 group-hover/btn:hidden" />
                              <span className="group-hover/btn:hidden">Step Completed</span>
                              <span className="hidden group-hover/btn:inline">Undo Step</span>
                            </button>
                          ) : (
                            <div className="flex flex-col sm:items-end gap-1">
                              <button
                                type="button"
                                disabled
                                aria-disabled="true"
                                tabIndex={-1}
                                aria-describedby={`undo-hint-${step.id}`}
                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm border opacity-70 cursor-not-allowed bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                              >
                                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                <span>Step Completed</span>
                              </button>
                              <span
                                id={`undo-hint-${step.id}`}
                                className="text-xs text-techGray font-medium"
                              >
                                {undoDisabledHint}
                              </span>
                            </div>
                          )
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleStep(step.id)}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all border shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue bg-midnight/90 border-deepIndigo hover:border-cyberBlue/50 text-techGray hover:text-white active:scale-95 shadow-sm"
                          >
                            <CheckCircle2 className="w-4 h-4 text-techGray" />
                            <span>Mark Step as Done</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Step Description */}
                    <p className="mt-5 text-base sm:text-lg text-slate-100 leading-relaxed font-normal max-w-[75ch]">
                      {step.description}
                    </p>

                    {/* Step 2 (Module 2) repeats the TARGET button */}
                    {step.id === 2 && (
                      <div className="mt-5">
                        <TargetButtonBlock
                          target={labContent.target}
                          isOnline={isOnline}
                          locked={!isUnlocked}
                        />
                      </div>
                    )}

                    {/* Substeps */}
                    <div className="mt-6 space-y-6">
                      {step.substeps.map((substep, sIdx) => (
                        <div
                          key={sIdx}
                          className="p-4 sm:p-6 rounded-2xl bg-midnight/60 border border-deepIndigo/80 space-y-4 min-w-0"
                        >
                          {/* Substep Title */}
                          <h4 className="text-base sm:text-lg font-bold text-cyberBlue leading-snug">
                            {substep.title}
                          </h4>

                          {/* Actions (Numbered List) */}
                          {substep.actions && substep.actions.length > 0 && (
                            <ol className="space-y-2 list-decimal list-inside text-sm sm:text-base text-slate-100 leading-relaxed">
                              {substep.actions.map((action, aIdx) => (
                                <li key={aIdx} className="pl-1">
                                  <span>{action}</span>
                                </li>
                              ))}
                            </ol>
                          )}

                          {/* Commands (Code blocks with Copy button; disabled while locked) */}
                          {substep.commands && substep.commands.length > 0 && (
                            <div className="space-y-2">
                              {substep.commands.map((cmd, cIdx) => (
                                <CodeBlock key={cIdx} command={cmd} disabled={!isUnlocked} />
                              ))}
                            </div>
                          )}

                          {/* Look For (Display-only code chips, no Copy button) */}
                          {substep.lookFor && substep.lookFor.length > 0 && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-techGray">
                                <Search className="w-3.5 h-3.5 text-cyberBlue" aria-hidden="true" />
                                <span>Look for</span>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {substep.lookFor.map((snippet, lIdx) => (
                                  <div
                                    key={lIdx}
                                    className="max-w-full overflow-x-auto rounded-xl bg-[#050414] border border-cyberBlue/40 px-3.5 py-2"
                                  >
                                    <code className="font-mono text-xs sm:text-sm text-sky-300 whitespace-pre">
                                      {snippet}
                                    </code>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Observation ("What you should see") */}
                          {substep.observation && substep.observation.length > 0 && (
                            <div className="p-4 rounded-xl bg-surfaceRaised/40 border border-deepIndigo/80 space-y-2">
                              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400">
                                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>What you should see</span>
                              </div>
                              <ul className="space-y-1.5">
                                {substep.observation.map((obs, oIdx) => (
                                  <li
                                    key={oIdx}
                                    className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-200 leading-relaxed"
                                  >
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-2 shrink-0" />
                                    <span>{obs}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* Notes (Tip-style callouts) */}
                          {substep.notes && substep.notes.length > 0 && (
                            <div className="space-y-2.5">
                              {substep.notes.map((note, nIdx) => (
                                <div
                                  key={nIdx}
                                  className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 border-l-4 border-l-amber-400 text-xs sm:text-sm text-slate-100 flex items-start gap-3 leading-relaxed"
                                >
                                  <Lightbulb
                                    className="w-4 h-4 text-amber-400 shrink-0 mt-0.5"
                                    aria-hidden="true"
                                  />
                                  <span>{note}</span>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Prompt (Quote-style block labelled "Reader prompt") */}
                          {substep.prompt && (
                            <blockquote className="p-4 rounded-xl bg-surface/80 border border-deepIndigo/70 border-l-4 border-l-cyberBlue space-y-1.5">
                              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-cyberBlue">
                                <MessageSquareQuote className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Reader prompt</span>
                              </div>
                              <p className="text-xs sm:text-sm text-slate-200 italic leading-relaxed">
                                {substep.prompt}
                              </p>
                            </blockquote>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Conclusion Card: Summary of Findings */}
            <div className="p-5 sm:p-8 rounded-3xl bg-surface border border-cyberBlue/40 shadow-card space-y-5">
              <div className="flex items-center gap-2.5 pb-3 border-b border-deepIndigo/80">
                <FileCheck2 className="w-5 h-5 text-cyberBlue" />
                <h2 className="text-lg sm:text-xl font-extrabold text-white">
                  {labContent.conclusion.title}
                </h2>
              </div>

              <dl className="space-y-4">
                {labContent.conclusion.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl bg-midnight/75 border border-deepIndigo space-y-1"
                  >
                    <dt className="text-xs font-bold uppercase tracking-wider text-cyberBlue">
                      {item.label}
                    </dt>
                    <dd className="text-sm sm:text-base text-slate-100 leading-relaxed">
                      {item.text}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        )}

        {/* TAB 2: RULES & ETHICS */}
        {activeTab === 'ethics' && (
          <div
            role="tabpanel"
            id="lab-panel-ethics"
            aria-labelledby="lab-tab-ethics"
            className="grid grid-cols-1 md:grid-cols-2 gap-6 min-w-0"
          >
            {/* Do's Column */}
            <div className="p-5 sm:p-7 rounded-3xl bg-surface border border-emerald-500/40 shadow-card space-y-5 min-w-0">
              <div className="flex items-center gap-2.5 pb-3 border-b border-deepIndigo/80">
                <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
                <h2 className="text-lg sm:text-xl font-extrabold text-white">Do&apos;s</h2>
              </div>

              <ul className="space-y-4">
                {labContent.ethics.dos.map((item, idx) => (
                  <li
                    key={idx}
                    className="p-4 rounded-2xl bg-midnight/75 border border-deepIndigo/80 flex items-start gap-3"
                  >
                    <CheckCircle2
                      className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="space-y-1 min-w-0">
                      <h3 className="text-sm sm:text-base font-bold text-white leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                        {item.text}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Don'ts Column */}
            <div className="p-5 sm:p-7 rounded-3xl bg-surface border border-rose-500/40 shadow-card space-y-5 min-w-0">
              <div className="flex items-center gap-2.5 pb-3 border-b border-deepIndigo/80">
                <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" aria-hidden="true" />
                <h2 className="text-lg sm:text-xl font-extrabold text-white">Don&apos;ts</h2>
              </div>

              <ul className="space-y-4">
                {labContent.ethics.donts.map((item, idx) => (
                  <li
                    key={idx}
                    className="p-4 rounded-2xl bg-midnight/75 border border-deepIndigo/80 flex items-start gap-3"
                  >
                    <XCircle
                      className="w-5 h-5 text-rose-400 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="space-y-1 min-w-0">
                      <h3 className="text-sm sm:text-base font-bold text-white leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                        {item.text}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* TAB 3: YOUR ACTIVITY */}
        {activeTab === 'activity' && (
          <div
            role="tabpanel"
            id="lab-panel-activity"
            aria-labelledby="lab-tab-activity"
            className="space-y-8 min-w-0"
          >
            {/* Activity Overview Card */}
            <div className="p-5 sm:p-8 rounded-3xl bg-surface border border-deepIndigo shadow-card space-y-4">
              <div className="flex items-start gap-3">
                <ClipboardList className="w-6 h-6 text-cyberBlue shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-2 min-w-0">
                  <h2 className="text-xl sm:text-2xl font-extrabold text-white leading-tight">
                    {labContent.activity.title}
                  </h2>
                  <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-[75ch]">
                    {labContent.activity.overview}
                  </p>
                </div>
              </div>
            </div>

            {/* Approved Targets */}
            <div className="space-y-4 min-w-0">
              <h3 className="text-lg sm:text-xl font-bold text-white">
                Approved Practice Targets
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {labContent.activity.approvedTargets.map((target, idx) => (
                  <div
                    key={idx}
                    className="p-5 rounded-2xl bg-surface border border-deepIndigo shadow-card flex flex-col justify-between gap-3 min-w-0"
                  >
                    <div className="space-y-2 min-w-0">
                      <h4 className="text-base font-bold text-white leading-snug">
                        {target.name}
                      </h4>
                      <p className="text-xs sm:text-sm text-techGray leading-relaxed">
                        {target.bestFor}
                      </p>
                    </div>

                    {target.urls.length > 0 && (
                      <div className="pt-2 border-t border-deepIndigo/70 flex flex-col gap-1.5 min-w-0">
                        {target.urls.map((url, uIdx) => (
                          <a
                            key={uIdx}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-mono font-semibold text-cyberBlue hover:text-blue-300 hover:underline break-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue rounded"
                          >
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>{url}</span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Prohibited Targets and Actions */}
            <div className="p-5 sm:p-8 rounded-3xl bg-surface border border-rose-500/40 shadow-card space-y-5">
              <div className="flex items-center gap-2.5 pb-3 border-b border-deepIndigo/80">
                <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" aria-hidden="true" />
                <h3 className="text-lg sm:text-xl font-extrabold text-white">
                  Prohibited targets and actions
                </h3>
              </div>

              <ul className="space-y-3.5">
                {labContent.activity.prohibited.map((item, idx) => (
                  <li
                    key={idx}
                    className="p-4 rounded-2xl bg-midnight/75 border border-deepIndigo/80 flex items-start gap-3"
                  >
                    <XCircle
                      className="w-5 h-5 text-rose-400 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="space-y-1 min-w-0">
                      <h4 className="text-sm sm:text-base font-bold text-white leading-snug">
                        {item.title}
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                        {item.text}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Compliance Notice Warning Callout */}
            <div className="p-5 sm:p-6 rounded-2xl bg-amber-500/10 border border-amber-500/35 border-l-4 border-l-amber-400 flex items-start gap-3.5 shadow-glow">
              <AlertTriangle
                className="w-5 h-5 text-amber-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1 min-w-0">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-400 block">
                  Compliance Notice
                </span>
                <p className="text-xs sm:text-sm text-slate-100 leading-relaxed font-medium">
                  {labContent.activity.complianceNotice}
                </p>
              </div>
            </div>

            {/* Report Components (3 numbered cards) */}
            <div className="space-y-4 min-w-0">
              <div className="space-y-1">
                <h3 className="text-lg sm:text-xl font-bold text-white">
                  Required Report Structure
                </h3>
                <p className="text-xs sm:text-sm text-techGray leading-relaxed">
                  {labContent.activity.reportIntro}
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {labContent.activity.reportComponents.map((comp, idx) => (
                  <div
                    key={idx}
                    className="p-5 sm:p-6 rounded-3xl bg-surface border border-deepIndigo shadow-card space-y-3 min-w-0"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-lg bg-cyberBlue/15 border border-cyberBlue/40 text-cyberBlue text-xs font-black flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <h4 className="text-base font-bold text-white leading-snug">
                        {comp.title}
                      </h4>
                    </div>

                    {comp.intro && (
                      <p className="text-xs sm:text-sm text-techGray leading-relaxed">
                        {comp.intro}
                      </p>
                    )}

                    <ul className="space-y-2 pt-1">
                      {comp.items.map((item, iIdx) => (
                        <li
                          key={iIdx}
                          className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-200 leading-relaxed"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-cyberBlue mt-2 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {/* Deliverables (visual-only checklist) */}
            <div className="p-5 sm:p-7 rounded-3xl bg-surface border border-deepIndigo shadow-card space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-deepIndigo/80">
                <FileText className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
                <h3 className="text-lg sm:text-xl font-bold text-white">Deliverables</h3>
              </div>

              <ul className="space-y-3">
                {labContent.activity.deliverables.map((deliv, idx) => (
                  <li
                    key={idx}
                    className="p-3.5 rounded-2xl bg-midnight/70 border border-deepIndigo/80 flex items-start gap-3 text-sm sm:text-base text-slate-100 leading-relaxed"
                  >
                    <CheckSquare
                      className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{deliv}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* Footer Navigation */}
      <footer className="pt-8 border-t border-deepIndigo/60 flex flex-wrap items-center justify-between gap-3 text-xs text-techGray">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-techGray hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue rounded"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>
        <span>{labContent.title}</span>
      </footer>
    </div>
  );
};
