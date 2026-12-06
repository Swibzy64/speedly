import React from 'react';

interface SpeedlyLogoProps {
  size?: number;
  showWordmark?: boolean;
  showTagline?: boolean;
}

export const SpeedlyLogo: React.FC<SpeedlyLogoProps> = ({
  size = 34,
  showWordmark = true,
  showTagline = false,
}) => {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="64" height="64" rx="16" className="fill-[#070B19] dark:fill-[#070B19]" />
        <rect x="2" y="2" width="60" height="60" rx="14" stroke="url(#logoBorder)" strokeWidth="2" />
        <path
          d="M14 42C14 31.5066 22.5066 23 33 23C43.4934 23 52 31.5066 52 42"
          stroke="#1E293B"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M14 42C14 31.5066 22.5066 23 33 23C39.2 23 44.7 25.98 48.2 30.6"
          stroke="url(#logoArc)"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path d="M33 42L46 27" stroke="#22D3EE" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="33" cy="42" r="4.5" fill="#070B19" stroke="#22D3EE" strokeWidth="3" />
        <circle cx="46" cy="27" r="2.5" fill="#A855F7" />
        <defs>
          <linearGradient id="logoArc" x1="14" y1="42" x2="48" y2="27" gradientUnits="userSpaceOnUse">
            <stop stopColor="#06B6D4" />
            <stop offset="1" stopColor="#8B5CF6" />
          </linearGradient>
          <linearGradient id="logoBorder" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop stopColor="#22D3EE" stopOpacity="0.45" />
            <stop offset="1" stopColor="#A855F7" stopOpacity="0.35" />
          </linearGradient>
        </defs>
      </svg>
      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span className="font-display text-lg font-bold tracking-tight text-[var(--text-primary)]">
            Speed<span className="text-cyan-400">ly</span>
          </span>
          {showTagline && (
            <span className="text-[11px] font-medium tracking-wide text-[var(--text-secondary)]">
              Understand your connection.
            </span>
          )}
        </span>
      )}
    </span>
  );
};
