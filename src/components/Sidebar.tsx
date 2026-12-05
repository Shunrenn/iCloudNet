import React, { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, BookOpen, HelpCircle, Terminal, Wifi, WifiOff, RotateCcw, Award, Lock } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { ProgressRing } from './ProgressRing';
import { InstallButton } from './InstallButton';
import { ApkDownloadButton } from './ApkDownloadButton';
import { getProgress } from '../utils/progress';
import { resetProgress, restoreProgressBackup, isQuizGuideSeen, getQuizState, ProgressBackup } from '../utils/storage';
import { STORAGE_EVENTS } from '../utils/storageKeys';
import { checkCertificateEligibility, isQuizUnlocked, isLabUnlocked } from '../utils/constants';

export const Sidebar: React.FC = () => {
  const [prog, setProg] = useState(getProgress());
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const location = useLocation();

  useEffect(() => {
    const refresh = () => setProg(getProgress());
    refresh();

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('storage', refresh);
    window.addEventListener(STORAGE_EVENTS.PROGRESS_CHANGED, refresh);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener(STORAGE_EVENTS.PROGRESS_CHANGED, refresh);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [location.pathname]);

  const [undoBackup, setUndoBackup] = useState<ProgressBackup | null>(null);
  const undoTimeoutRef = React.useRef<number | null>(null);

  const handleResetProgress = () => {
    if (window.confirm('Reset all course progress? This will clear your completed lessons, quiz scores, and lab steps.')) {
      const backup: ProgressBackup = {
        progress: { ...getProgress().raw },
        quizGuideSeen: isQuizGuideSeen(),
        quizState: getQuizState(),
      };
      setUndoBackup(backup);
      resetProgress();
      setProg(getProgress());

      if (undoTimeoutRef.current) {
        window.clearTimeout(undoTimeoutRef.current);
      }
      undoTimeoutRef.current = window.setTimeout(() => {
        setUndoBackup(null);
        undoTimeoutRef.current = null;
      }, 7000);
    }
  };

  const handleUndo = () => {
    if (undoBackup) {
      restoreProgressBackup(undoBackup);
      setProg(getProgress());
      setUndoBackup(null);
      if (undoTimeoutRef.current) {
        window.clearTimeout(undoTimeoutRef.current);
        undoTimeoutRef.current = null;
      }
    }
  };

  const quizUnlocked = isQuizUnlocked(prog);
  const labUnlocked = isLabUnlocked(prog);
  const isCertificateUnlocked = checkCertificateEligibility(prog).eligible;

  const navItems = [
    { label: 'Home', to: '/', icon: Home },
    { label: 'Lesson', to: `/lesson/${prog.lastSection || 1}`, icon: BookOpen, matchPrefix: '/lesson' },
    { label: 'Quiz Challenge', to: '/quiz', icon: HelpCircle, matchPrefix: '/quiz', locked: !quizUnlocked },
    { label: 'Lab Guide', to: '/lab', icon: Terminal, matchPrefix: '/lab', locked: !labUnlocked },
    { label: 'Certificate', to: '/certificate', icon: Award, locked: !isCertificateUnlocked },
  ];

  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-[16rem] lg:fixed lg:inset-y-0 lg:border-r lg:border-deepIndigo lg:bg-surface lg:z-30 select-none">
      {/* Brand Header */}
      <div className="p-6 border-b border-deepIndigo/80">
        <NavLink to="/" className="hover:opacity-95 transition-opacity block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue rounded-xl">
          <BrandLogo size={42} showText={true} />
        </NavLink>
      </div>

      {/* Nav Menu */}
      <div className="flex-1 py-6 px-4 space-y-1.5 overflow-y-auto">
        <div className="px-3 pb-2 text-xs font-bold uppercase tracking-wider text-techGray">
          Navigation
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.matchPrefix
            ? location.pathname.startsWith(item.matchPrefix)
            : location.pathname === item.to;

          return (
            <NavLink
              key={item.label}
              to={item.to}
              className={`flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue ${
                isActive
                  ? 'bg-surfaceRaised text-white border border-deepIndigo shadow-glow'
                  : 'text-techGray hover:text-white hover:bg-surfaceRaised/60'
              }`}
            >
              <div className="flex items-center gap-3.5">
                <Icon className={`w-5 h-5 ${isActive ? 'text-cyberBlue' : 'text-techGray'}`} />
                <span>{item.label}</span>
              </div>
              {item.locked && (
                <span title="Locked until prerequisites met">
                  <Lock className="w-3.5 h-3.5 text-techGray/60 shrink-0" />
                </span>
              )}
            </NavLink>
          );
        })}
      </div>

      {/* Progress & App Status Section */}
      <div className="p-4 border-t border-deepIndigo/80 bg-surfaceRaised/30 space-y-3.5">
        {/* Course Progress Card */}
        <div className="flex items-center gap-3 p-3 rounded-2xl bg-midnight/80 border border-deepIndigo">
          <ProgressRing
            percentage={prog.overallPct}
            size={58}
            strokeWidth={6}
          />
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              Course Progress
            </span>
            <span className="text-xs text-techGray font-medium truncate" title={prog.caption}>
              {prog.caption}
            </span>
          </div>
        </div>

        {/* Ready Offline Status */}
        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-midnight/50 border border-deepIndigo/60 text-xs">
          <span className="text-techGray font-medium">Status</span>
          <div
            className={`inline-flex items-center gap-1.5 font-semibold ${
              isOnline ? 'text-emerald-400' : 'text-amber-400'
            }`}
          >
            {isOnline ? (
              <>
                <Wifi className="w-3.5 h-3.5" />
                <span>Ready Offline</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5" />
                <span>Offline</span>
              </>
            )}
          </div>
        </div>

        {/* Install App (PWA) & Download Android App (APK) */}
        <div className="space-y-2.5">
          <InstallButton fullWidth compact />
          <ApkDownloadButton fullWidth compact showHelperText />
        </div>

        {/* Reset Progress Action */}
        <div className="pt-1 flex justify-center">
          <button
            onClick={handleResetProgress}
            className="inline-flex items-center gap-1.5 text-xs text-techGray hover:text-rose-400 transition-colors py-1 px-2 rounded-lg hover:bg-midnight focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-rose-400"
            title="Reset progress"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset progress</span>
          </button>
        </div>
      </div>

      {/* Floating Undo Toast */}
      {undoBackup && (
        <div className="fixed bottom-20 right-6 lg:bottom-8 lg:right-8 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl bg-surfaceRaised border border-cyberBlue text-white shadow-2xl animate-fadeIn">
          <span className="text-xs font-semibold text-slate-100">Progress reset</span>
          <button
            onClick={handleUndo}
            className="px-3 py-1 rounded-lg bg-cyberBlue hover:bg-blue-400 text-midnight text-xs font-black uppercase tracking-wider transition-all shadow-glow active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue"
          >
            Undo
          </button>
        </div>
      )}
    </aside>
  );
};
