import React from 'react';
import { useSettings } from '../../hooks/useSettings';

export const NetworkBackground: React.FC = () => {
  const { prefersReducedMotion, resolvedTheme } = useSettings();
  const strokeColor = resolvedTheme === 'dark' ? 'rgba(34, 211, 238, 0.08)' : 'rgba(8, 145, 178, 0.07)';
  const nodeColor = resolvedTheme === 'dark' ? 'rgba(168, 85, 247, 0.25)' : 'rgba(124, 58, 237, 0.16)';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* Subtle radial atmosphere */}
      <div
        className="absolute -top-40 left-1/2 h-[540px] w-[820px] -translate-x-1/2 rounded-full opacity-30 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 35% 40%, rgba(34, 211, 238, 0.16), transparent 60%), radial-gradient(circle at 70% 50%, rgba(168, 85, 247, 0.14), transparent 60%)',
        }}
      />

      {/* Precision SVG network mesh */}
      <svg className="h-full w-full opacity-75" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="speedly-grid" width="64" height="64" patternUnits="userSpaceOnUse">
            <path d="M 64 0 L 0 0 0 64" fill="none" stroke={strokeColor} strokeWidth="1" />
            <circle cx="0" cy="0" r="1.5" fill={nodeColor} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#speedly-grid)" />
      </svg>

      {!prefersReducedMotion && (
        <div
          className="animate-speedly-pulse absolute bottom-0 right-10 h-72 w-72 rounded-full blur-3xl"
          style={{
            background: 'radial-gradient(circle, rgba(34, 211, 238, 0.09) 0%, transparent 70%)',
          }}
        />
      )}
    </div>
  );
};
