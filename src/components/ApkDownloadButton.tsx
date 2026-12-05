import React, { useEffect, useState } from 'react';
import { Smartphone, ExternalLink, WifiOff } from 'lucide-react';
import { ANDROID_APK } from '../config/links';

export const ANDROID_APK_HELPER_TEXT =
  'Android only. After downloading, open the file and allow installs from this source if asked.';

interface ApkDownloadButtonProps {
  className?: string;
  showHelperText?: boolean;
  fullWidth?: boolean;
  compact?: boolean;
}

export const ApkDownloadButton: React.FC<ApkDownloadButtonProps> = ({
  className = '',
  showHelperText = true,
  fullWidth = false,
  compact = false,
}) => {
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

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

  const widthClass = fullWidth ? 'w-full' : '';
  const sizeClass = compact ? 'px-3 py-2 text-xs' : 'px-4 py-2.5 text-sm';

  return (
    <div className={`flex flex-col gap-1.5 ${widthClass} ${className}`}>
      {isOnline ? (
        <a
          href={ANDROID_APK.url}
          target="_blank"
          rel="noopener noreferrer"
          title={`${ANDROID_APK.label} (${ANDROID_APK.fileName})`}
          className={`inline-flex items-center justify-center gap-2 ${sizeClass} ${widthClass} rounded-xl font-semibold text-slate-100 bg-midnight/90 hover:bg-surfaceRaised border border-deepIndigo hover:border-cyberBlue/60 transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue focus-visible:ring-offset-2 focus-visible:ring-offset-midnight`}
        >
          <Smartphone className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span className="truncate">{ANDROID_APK.label}</span>
          <ExternalLink className="w-3.5 h-3.5 text-techGray shrink-0" aria-hidden="true" />
        </a>
      ) : (
        <button
          type="button"
          disabled
          aria-disabled="true"
          title="Needs internet connection to download APK"
          className={`inline-flex items-center justify-center gap-2 ${sizeClass} ${widthClass} rounded-xl font-semibold text-techGray bg-midnight/60 border border-deepIndigo/50 opacity-60 cursor-not-allowed`}
        >
          <WifiOff className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
          <span className="truncate">{ANDROID_APK.label}</span>
          <span className="text-[11px] font-bold text-amber-400 shrink-0">· Needs internet</span>
        </button>
      )}

      {showHelperText && (
        <p className="text-[11px] text-techGray leading-snug">
          {ANDROID_APK_HELPER_TEXT}
        </p>
      )}
    </div>
  );
};
