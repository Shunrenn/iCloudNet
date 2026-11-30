import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Terminal, CheckCircle2, Info, CheckSquare, Square, Layers, ListChecks, Lock } from 'lucide-react';
import labContent from '../content/lab.json';
import { getProgress } from '../utils/progress';
import { updateProgress } from '../utils/storage';
import { LabStepItem, LabPrepItem } from '../types';
import { CodeBlock } from '../components/CodeBlock';
import { LayerChain } from '../components/LayerChain';

export const Lab: React.FC = () => {
  const [progress, setProgress] = useState(getProgress());
  const [prepChecked, setPrepChecked] = useState<number[]>([]);
  const [ariaAnnouncement, setAriaAnnouncement] = useState<string>('');

  const stepCardRefs = useRef<Record<number, HTMLDivElement | null>>({});

  useEffect(() => {
    document.title = 'SDN Lab Guide — iCloudNet';
    const refresh = () => setProgress(getProgress());
    refresh();
    window.addEventListener('vn_progress_changed', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('vn_progress_changed', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const totalSteps = labContent.steps.length; // 3
  const labDone = progress.labDone; // Normalized contiguous prefix starting at 1
  const completedStepsCount = labDone.length;
  const progressPercent = Math.round((completedStepsCount / totalSteps) * 100);

  // Highest completed step (only this step can be un-marked)
  const highestCompletedStep = labDone.length > 0 ? Math.max(...labDone) : 0;
  // First not-yet-done step ID (for "Up next" badge)
  const upNextStepId = [1, 2, 3].find(id => !labDone.includes(id)) ?? null;

  const handleToggleStep = (stepId: number) => {
    if (labDone.includes(stepId)) {
      // Un-marking: only allowed if it's the highest completed step
      if (stepId === highestCompletedStep) {
        const nextDone = labDone.slice(0, stepId - 1);
        updateProgress({ labDone: nextDone });
        setProgress(getProgress());
        setAriaAnnouncement(`Step ${stepId} un-marked.`);
      }
    } else {
      // Marking done: only allowed if unlocked (step 1 or stepId - 1 is completed)
      if (stepId === 1 || labDone.includes(stepId - 1)) {
        const nextDone = Array.from(new Set([...labDone, stepId])).sort((a, b) => a - b);
        updateProgress({ labDone: nextDone });
        setProgress(getProgress());

        if (stepId < totalSteps) {
          setAriaAnnouncement(`Step ${stepId} complete. Step ${stepId + 1} unlocked.`);
          // Smoothly scroll next step into view if reduced motion is not preferred
          if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setTimeout(() => {
              stepCardRefs.current[stepId + 1]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }, 100);
          }
        } else {
          setAriaAnnouncement(`Step 3 complete. Lab finished!`);
        }
      }
    }
  };

  const togglePrepChecked = (prepId: number) => {
    if (prepChecked.includes(prepId)) {
      setPrepChecked(prev => prev.filter(id => id !== prepId));
    } else {
      setPrepChecked(prev => [...prev, prepId]);
    }
  };

  return (
    <div className="w-full flex flex-col justify-between space-y-8">
      {/* Screen Reader Announcement */}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {ariaAnnouncement}
      </div>

      {/* Top Navigation & Header */}
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs sm:text-sm">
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

        {/* Title & Objectives Card */}
        <div className="p-6 sm:p-8 lg:p-10 rounded-3xl bg-surface border border-deepIndigo shadow-card space-y-6">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0 shadow-glow">
              <Terminal className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Hands-On Technical Guide
              </span>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight">
                {labContent.title}
              </h1>
            </div>
          </div>

          {/* Objectives */}
          <div className="pt-4 border-t border-deepIndigo/80 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-techGray block">
              Core Lab Objectives
            </span>
            <ul className="space-y-2.5">
              {labContent.objectives.map((obj, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm sm:text-base text-slate-200 leading-relaxed">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 mt-2 shrink-0 shadow-sm" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Prep Checklist Section */}
      <div className="p-6 sm:p-8 rounded-3xl bg-surface border border-deepIndigo shadow-card space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-deepIndigo/80">
          <div className="flex items-center gap-2.5">
            <ListChecks className="w-5 h-5 text-cyberBlue" />
            <h2 className="text-lg sm:text-xl font-bold text-white">Environment Preparation</h2>
          </div>
          <span className="text-xs text-techGray font-medium">Local workspace checklist</span>
        </div>

        <div className="space-y-4">
          {labContent.prep.map((prepItem: LabPrepItem) => {
            const isChecked = prepChecked.includes(prepItem.id);
            return (
              <div
                key={prepItem.id}
                className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                  isChecked
                    ? 'bg-midnight/70 border-deepIndigo/60'
                    : 'bg-surfaceRaised/40 border-deepIndigo'
                }`}
              >
                {/* Row Checkbox & Text */}
                <div
                  onClick={() => togglePrepChecked(prepItem.id)}
                  className="flex items-start gap-3.5 cursor-pointer select-none group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue rounded-lg p-0.5"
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
                  <div className="flex-1">
                    <span className={`text-sm sm:text-base font-semibold leading-relaxed ${isChecked ? 'line-through text-techGray' : 'text-slate-100'}`}>
                      {prepItem.text}
                    </span>
                  </div>
                </div>

                {/* Optional Command Blocks */}
                {prepItem.commands && prepItem.commands.length > 0 && (
                  <div className="mt-3.5 pl-8">
                    {prepItem.commands.map((cmd, cIdx) => (
                      <CodeBlock key={cIdx} command={cmd} />
                    ))}
                  </div>
                )}

                {/* Optional Notes / Callouts */}
                {prepItem.notes && prepItem.notes.length > 0 && (
                  <div className="mt-3 pl-8 space-y-2">
                    {prepItem.notes.map((note, nIdx) => (
                      <div
                        key={nIdx}
                        className="p-4 rounded-xl bg-surfaceRaised/60 border-l-4 border-cyberBlue text-xs sm:text-sm text-slate-200 flex items-start gap-3 leading-relaxed"
                      >
                        <Info className="w-4 h-4 text-cyberBlue shrink-0 mt-0.5" />
                        <span>{note}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 3 Step Cards (Sequential Gating) */}
      <div className="space-y-6">
        <div className="flex items-center gap-2.5">
          <Layers className="w-5 h-5 text-emerald-400" />
          <h2 className="text-xl sm:text-2xl font-bold text-white">Lab Execution Steps</h2>
        </div>

        {labContent.steps.map((step: LabStepItem) => {
          const isStepDone = labDone.includes(step.id);
          const isUnlocked = step.id === 1 || labDone.includes(step.id - 1);
          const isUpNext = !isStepDone && isUnlocked && upNextStepId === step.id;
          const isHighestCompleted = isStepDone && step.id === highestCompletedStep;
          const undoDisabledHint = isStepDone && !isHighestCompleted ? `Undo Step ${step.id + 1} first` : null;

          // Card visual state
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
              ref={(el) => { stepCardRefs.current[step.id] = el; }}
              className={`p-6 sm:p-8 lg:p-10 rounded-3xl border transition-all duration-200 shadow-card ${cardStyle}`}
            >
              {/* Step Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-deepIndigo/80">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                      Step {step.id}
                    </span>

                    {/* Locked badge */}
                    {!isUnlocked && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-techGray bg-midnight/80 border border-deepIndigo/60 px-2 py-0.5 rounded-md">
                        <Lock className="w-3.5 h-3.5" />
                        Locked
                      </span>
                    )}

                    {/* Up next badge */}
                    {isUpNext && (
                      <span className="inline-flex items-center gap-1 text-xs font-black uppercase tracking-wider text-midnight bg-cyberBlue px-2.5 py-0.5 rounded-full shadow-glow">
                        Up next
                      </span>
                    )}

                    {/* Completed badge */}
                    {isStepDone && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-md">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Done
                      </span>
                    )}
                  </div>

                  <h3 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                    {step.title}
                  </h3>
                </div>

                {/* Step Action / Status Button */}
                <div className="shrink-0 flex flex-col sm:items-end gap-1.5">
                  {!isUnlocked ? (
                    // LOCKED STEP: Disabled, tabIndex -1, aria-describedby pointing to reason
                    <div className="flex flex-col sm:items-end gap-1">
                      <button
                        disabled={true}
                        aria-disabled="true"
                        tabIndex={-1}
                        aria-describedby={`locked-reason-${step.id}`}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm border opacity-40 cursor-not-allowed bg-midnight text-techGray border-deepIndigo/40"
                      >
                        <Lock className="w-4 h-4 text-techGray" />
                        <span>Locked</span>
                      </button>
                      <span id={`locked-reason-${step.id}`} className="text-xs text-techGray font-medium flex items-center gap-1">
                        <Lock className="w-3 h-3 text-techGray" />
                        Complete Step {step.id - 1} first
                      </span>
                    </div>
                  ) : isStepDone ? (
                    // COMPLETED STEP: Can undo only if it's the highest completed step
                    isHighestCompleted ? (
                      <button
                        onClick={() => handleToggleStep(step.id)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all border shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue bg-emerald-500/20 border-emerald-500/50 text-emerald-300 shadow-glow hover:bg-rose-500/20 hover:border-rose-500/50 hover:text-rose-300 active:scale-95 group/btn"
                        title="Click to un-mark this step"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 group-hover/btn:hidden" />
                        <span className="group-hover/btn:hidden">Step Completed</span>
                        <span className="hidden group-hover/btn:inline">Undo Step</span>
                      </button>
                    ) : (
                      // Earlier completed step: cannot undo until subsequent step is undone
                      <div className="flex flex-col sm:items-end gap-1">
                        <button
                          disabled={true}
                          aria-disabled="true"
                          tabIndex={-1}
                          aria-describedby={`undo-hint-${step.id}`}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm border opacity-70 cursor-not-allowed bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          <span>Step Completed</span>
                        </button>
                        <span id={`undo-hint-${step.id}`} className="text-xs text-techGray font-medium">
                          {undoDisabledHint}
                        </span>
                      </div>
                    )
                  ) : (
                    // UNLOCKED & NOT DONE: Can mark done
                    <button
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
              <p className="mt-5 text-base sm:text-lg text-slate-100 leading-relaxed font-normal max-w-[70ch]">
                {step.description}
              </p>

              {/* Step 2 Text-Only Layer Chain (NO command blocks and NO screenshots) */}
              {step.textOnly && step.layers && (
                <div className="my-4">
                  <LayerChain layers={step.layers} />
                </div>
              )}

              {/* Command Blocks (Disabled copy button when step is locked) */}
              {!step.textOnly && step.commands && step.commands.length > 0 && (
                <div className="mt-6 space-y-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-techGray block">
                    CLI Commands
                  </span>
                  {step.commands.map((cmd, cIdx) => (
                    <CodeBlock key={cIdx} command={cmd} disabled={!isUnlocked} />
                  ))}
                </div>
              )}

              {/* Notes Callouts */}
              {step.notes && step.notes.length > 0 && (
                <div className="mt-6 space-y-3">
                  {step.notes.map((note, nIdx) => (
                    <div
                      key={nIdx}
                      className="p-4 sm:p-5 rounded-2xl bg-surfaceRaised/70 border-l-4 border-cyberBlue text-xs sm:text-sm text-slate-100 flex items-start gap-3 shadow-inner leading-relaxed"
                    >
                      <Info className="w-5 h-5 text-cyberBlue shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-cyberBlue mr-1">Note:</span>
                        <span>{note}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer Navigation */}
      <footer className="pt-8 border-t border-deepIndigo/60 flex items-center justify-between text-xs text-techGray">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-techGray hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue rounded"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>
        <span>SDN Micro-Segmentation &amp; VXLAN Lab Guide</span>
      </footer>
    </div>
  );
};
