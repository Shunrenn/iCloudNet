import React from 'react';
import lessonContent from '../content/lesson.json';
import { APP_NAME } from '../config/brand';

interface BrandLogoProps {
  className?: string;
  size?: number;
  showText?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = '',
  size = 48,
  showText = true,
}) => {
  return (
    <div className={`flex items-center gap-2.5 sm:gap-3 min-w-0 ${className}`}>
      <div 
        className="relative flex items-center justify-center shrink-0 rounded-2xl p-1.5 transition-transform hover:scale-105"
        style={{
          width: size,
          height: size,
          background: 'linear-gradient(135deg, rgba(27,24,69,0.9) 0%, rgba(10,8,24,0.95) 100%)',
          border: '1px solid rgba(45,42,110,0.8)',
          boxShadow: '0 0 15px -2px rgba(30,167,240,0.3)'
        }}
      >
        <svg
          viewBox="0 0 512 512"
          className="w-full h-full drop-shadow-sm"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="logoCloudGrad" x1="64" y1="90" x2="448" y2="360" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1EA7F0" />
              <stop offset="60%" stopColor="#2B5FD0" />
              <stop offset="100%" stopColor="#2D2A6E" />
            </linearGradient>
            <linearGradient id="logoBaseGrad" x1="160" y1="410" x2="352" y2="470" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#CBD5E1" />
              <stop offset="50%" stopColor="#F1F5F9" />
              <stop offset="100%" stopColor="#64748B" />
            </linearGradient>
            <filter id="logoGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="8" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Cloud Body */}
          <g filter="url(#logoGlow)">
            <path
              d="M 180 340 L 370 340 A 60 60 0 0 0 395 225 A 75 75 0 0 0 315 130 A 80 80 0 0 0 170 185 A 65 65 0 0 0 135 305 A 55 55 0 0 0 180 340 Z"
              fill="url(#logoCloudGrad)"
            />
          </g>

          {/* Network Mesh Lines */}
          <g stroke="#FFFFFF" strokeWidth="3" strokeOpacity="0.75">
            <line x1="180" y1="260" x2="230" y2="200" />
            <line x1="230" y1="200" x2="295" y2="180" />
            <line x1="295" y1="180" x2="355" y2="230" />
            <line x1="230" y1="200" x2="265" y2="275" />
            <line x1="265" y1="275" x2="330" y2="295" />
            <line x1="355" y1="230" x2="330" y2="295" />
            <line x1="180" y1="260" x2="265" y2="275" />
            <line x1="295" y1="180" x2="265" y2="275" />
            <line x1="330" y1="295" x2="256" y2="340" />
          </g>

          {/* Mesh Nodes */}
          <circle cx="180" cy="260" r="8" fill="#FFFFFF" />
          <circle cx="230" cy="200" r="9" fill="#1EA7F0" stroke="#FFFFFF" strokeWidth="3" />
          <circle cx="295" cy="180" r="10" fill="#FFFFFF" />
          <circle cx="355" cy="230" r="9" fill="#1EA7F0" stroke="#FFFFFF" strokeWidth="3" />
          <circle cx="265" cy="275" r="10" fill="#1EA7F0" stroke="#FFFFFF" strokeWidth="3.5" />
          <circle cx="330" cy="295" r="8" fill="#FFFFFF" />

          {/* Ethernet Pedestal Stand */}
          <rect x="244" y="340" width="24" height="48" rx="4" fill="#64748B" />
          <rect x="140" y="388" width="232" height="26" rx="8" fill="url(#logoBaseGrad)" />
          <rect x="242" y="394" width="28" height="14" rx="3" fill="#0A0818" />
          <circle cx="170" cy="401" r="3.5" fill="#1EA7F0" />
          <circle cx="190" cy="401" r="3.5" fill="#1EA7F0" />
          <circle cx="320" cy="401" r="3.5" fill="#1EA7F0" />
          <circle cx="340" cy="401" r="3.5" fill="#1EA7F0" />
        </svg>
      </div>

      {showText && (
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <span className="text-lg sm:text-xl font-bold tracking-tight text-white truncate">
              {APP_NAME === 'iCloudNet' ? (
                <>
                  iCloud<span className="text-cyberBlue">Net</span>
                </>
              ) : (
                APP_NAME
              )}
            </span>
            <span className="text-xs font-bold uppercase tracking-wider bg-cyberBlue/10 text-cyberBlue border border-cyberBlue/30 px-1.5 py-0.5 rounded shrink-0">
              PWA
            </span>
          </div>
          <span className="text-xs text-techGray font-medium leading-tight truncate" title={lessonContent.meta.title}>
            {lessonContent.meta.title}
          </span>
        </div>
      )}
    </div>
  );
};
