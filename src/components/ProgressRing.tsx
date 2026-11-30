import React from 'react';

interface ProgressRingProps {
  percentage: number;
  caption?: string;
  size?: number;
  strokeWidth?: number;
}

export const ProgressRing: React.FC<ProgressRingProps> = ({
  percentage,
  caption,
  size = 140,
  strokeWidth = 10,
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const clampedPct = Math.min(100, Math.max(0, Math.round(percentage)));
  const strokeDashoffset = circumference - (clampedPct / 100) * circumference;
  const isCompact = size < 90;

  return (
    <div className="flex flex-col items-center justify-center gap-2">
      <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="transform -rotate-90">
          <defs>
            <linearGradient id="ringGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1EA7F0" />
              <stop offset="100%" stopColor="#2B5FD0" />
            </linearGradient>
            <filter id="ringGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>
          {/* Background Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#1B1845"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          {/* Active Progress */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="url(#ringGradient)"
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
            filter="url(#ringGlow)"
            className="transition-all duration-700 ease-out"
          />
        </svg>

        {/* Center Percentage Label */}
        <div className="absolute flex flex-col items-center justify-center text-center select-none">
          <span className={`${isCompact ? 'text-xs font-bold' : 'text-3xl font-extrabold'} tracking-tight text-white drop-shadow-sm`}>
            {clampedPct}%
          </span>
        </div>
      </div>

      {caption && !isCompact && (
        <span className="text-xs font-semibold text-techGray text-center tracking-wide max-w-[260px] leading-relaxed">
          {caption}
        </span>
      )}
    </div>
  );
};
