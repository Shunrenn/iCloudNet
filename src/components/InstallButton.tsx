import React, { useEffect, useState } from 'react';
import { Download, CheckCircle, Share2, Smartphone } from 'lucide-react';
import lessonContent from '../content/lesson.json';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const InstallButton: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(false);
  const [isIOS, setIsIOS] = useState<boolean>(false);
  const [showIOSHint, setShowIOSHint] = useState<boolean>(false);

  useEffect(() => {
    // Check if running in standalone mode (already installed)
    const checkStandalone = () => {
      const isStandaloneMedia = window.matchMedia('(display-mode: standalone)').matches;
      const isStandaloneIOS = (window.navigator as unknown as { standalone?: boolean }).standalone === true;
      return isStandaloneMedia || isStandaloneIOS;
    };

    if (checkStandalone()) {
      setIsInstalled(true);
      return;
    }

    // Detect iOS Safari
    const ua = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(ua);
    const isSafari = /safari/.test(ua) && !/chrome|crios|fxios/.test(ua);
    if (isIOSDevice && isSafari && !checkStandalone()) {
      setIsIOS(true);
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      if (choiceResult.outcome === 'accepted') {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
    } else if (isIOS) {
      setShowIOSHint(prev => !prev);
    }
  };

  // If already installed, hide button or show a subtle installed badge
  if (isInstalled) {
    return (
      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-medium">
        <CheckCircle className="w-4 h-4" />
        <span>App Installed</span>
      </div>
    );
  }

  // If on iOS or beforeinstallprompt is ready
  return (
    <div className="flex flex-col items-end gap-2">
      <button
        onClick={handleInstallClick}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm text-white bg-royalBlue hover:bg-blue-600 transition-all duration-200 border border-cyberBlue/40 shadow-glow hover:shadow-glow-lg active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue focus-visible:ring-offset-2 focus-visible:ring-offset-midnight"
        title={`Install ${lessonContent.meta.title} for full offline access`}
      >
        {isIOS ? (
          <>
            <Smartphone className="w-4 h-4 text-cyberBlue" />
            <span>Install App</span>
          </>
        ) : (
          <>
            <Download className="w-4 h-4 text-cyberBlue" />
            <span>Install App</span>
          </>
        )}
      </button>

      {/* iOS instruction banner */}
      {isIOS && (
        <div className={`text-xs text-techGray bg-indigoSurface/90 border border-cyberBlue/30 rounded-xl p-3 max-w-xs shadow-lg transition-all ${showIOSHint ? 'block' : 'hidden'}`}>
          <div className="flex items-start gap-2">
            <Share2 className="w-4 h-4 text-cyberBlue shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-white mb-1">To install on iOS:</p>
              <p>Tap <span className="text-cyberBlue font-semibold">Share</span> in Safari, then select <span className="text-white font-medium">"Add to Home Screen"</span>.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
