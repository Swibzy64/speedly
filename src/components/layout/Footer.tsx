import React from 'react';
import { Link } from 'react-router-dom';
import { SpeedlyLogo } from '../brand/SpeedlyLogo';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-16 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/70">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="space-y-1.5">
          <SpeedlyLogo size={28} showTagline />
          <p className="text-xs text-[var(--text-secondary)]">
            Client-side internet intelligence &amp; diagnostics. Measurements execute directly against configured test nodes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[var(--text-secondary)]">
          <Link to="/test" className="hover:text-cyan-400">
            Speed Test
          </Link>
          <Link to="/diagnostics" className="hover:text-cyan-400">
            Diagnostics
          </Link>
          <Link to="/servers" className="hover:text-cyan-400">
            Servers
          </Link>
          <Link to="/about" className="hover:text-cyan-400">
            Methodology &amp; About
          </Link>
          <Link to="/privacy" className="hover:text-cyan-400">
            Privacy Policy
          </Link>
          <Link to="/settings" className="hover:text-cyan-400">
            Settings
          </Link>
        </div>
      </div>
    </footer>
  );
};
