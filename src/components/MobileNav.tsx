import React, { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Home,
  BookOpen,
  HelpCircle,
  Terminal,
  Wifi,
  WifiOff,
  Award,
  Lock,
  Smartphone,
  ChevronDown,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { InstallButton } from './InstallButton';
import { ApkDownloadButton } from './ApkDownloadButton';
import { getProgress } from '../utils/progress';
import { STORAGE_EVENTS } from '../utils/storageKeys';
import { checkCertificateEligibility, isQuizUnlocked, isLabUnlocked } from '../utils/constants';

export const MobileTopBar: React.FC = () => {
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [showAppMenu, setShowAppMenu] = useState<boolean>(false);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <header className="lg:hidden sticky top-0 z-40 bg-surface/95 backdrop-blur-md border-b border-deepIndigo">
      <div className="px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2 min-w-0">
        <NavLink to="/" className="flex items-center gap-2 min-w-0">
          <BrandLogo size={34} showText={true} />
        </NavLink>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold border ${
              isOnline
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
            }`}
            title={isOnline ? 'Online - Precached for offline' : 'Offline Mode'}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isOnline ? 'Ready Offline' : 'Offline'}</span>
          </div>

          <div className="hidden sm:block">
            <InstallButton />
          </div>

          <button
            type="button"
            onClick={() => setShowAppMenu((prev) => !prev)}
            aria-expanded={showAppMenu}
            aria-controls="mobile-get-app-menu"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-100 bg-midnight/90 hover:bg-surfaceRaised border border-deepIndigo hover:border-cyberBlue/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue"
          >
            <Smartphone className="w-3.5 h-3.5 text-cyberBlue" aria-hidden="true" />
            <span>Get app</span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-techGray transition-transform ${
                showAppMenu ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Collapsible Mobile App Options Menu (PWA + Android APK) */}
      {showAppMenu && (
        <div
          id="mobile-get-app-menu"
          className="px-4 py-3.5 border-t border-deepIndigo/80 bg-midnight/95 space-y-3"
        >
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-cyberBlue block">
              Install as web app (PWA)
            </span>
            <InstallButton fullWidth compact />
          </div>

          <div className="pt-2.5 border-t border-deepIndigo/60 space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 block">
              Download Android app (APK)
            </span>
            <ApkDownloadButton fullWidth compact showHelperText />
          </div>
        </div>
      )}
    </header>
  );
};

export const MobileBottomNav: React.FC = () => {
  const location = useLocation();
  const [prog, setProg] = useState(getProgress());

  useEffect(() => {
    const refresh = () => setProg(getProgress());
    refresh();
    window.addEventListener(STORAGE_EVENTS.PROGRESS_CHANGED, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(STORAGE_EVENTS.PROGRESS_CHANGED, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [location.pathname]);

  const quizUnlocked = isQuizUnlocked(prog);
  const labUnlocked = isLabUnlocked(prog);
  const isCertificateUnlocked = checkCertificateEligibility(prog).eligible;

  const navItems = [
    { label: 'Home', to: '/', icon: Home },
    { label: 'Lesson', to: `/lesson/${prog.lastSection || 1}`, icon: BookOpen, matchPrefix: '/lesson' },
    { label: 'Quiz', to: '/quiz', icon: HelpCircle, matchPrefix: '/quiz', locked: !quizUnlocked },
    { label: 'Lab', to: '/lab', icon: Terminal, matchPrefix: '/lab', locked: !labUnlocked },
    { label: 'Cert', to: '/certificate', icon: Award, locked: !isCertificateUnlocked, matchPrefix: '/certificate' },
  ];

  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-surface/95 backdrop-blur-md border-t border-deepIndigo px-2 py-1.5 flex items-center justify-around shadow-2xl select-none">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = item.matchPrefix
          ? location.pathname.startsWith(item.matchPrefix)
          : location.pathname === item.to;

        return (
          <NavLink
            key={item.label}
            to={item.to}
            className={`flex flex-col items-center justify-center flex-1 py-1.5 rounded-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue ${
              isActive
                ? 'text-cyberBlue font-bold'
                : 'text-techGray hover:text-white font-medium'
            }`}
          >
            <div className="relative mb-0.5">
              <Icon className={`w-5 h-5 ${isActive ? 'text-cyberBlue drop-shadow-sm' : 'text-techGray'}`} />
              {item.locked && (
                <Lock className="w-2.5 h-2.5 text-techGray/70 absolute -top-1 -right-1" />
              )}
            </div>
            <span className="text-xs leading-none">{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
};
