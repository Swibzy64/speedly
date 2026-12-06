import React, { useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import { Card } from '../components/common/Card';
import { useHistory } from '../hooks/useHistory';
import { useServers } from '../hooks/useServers';
import { useSettings } from '../hooks/useSettings';
import type { SpeedUnit, ThemeMode } from '../types/settings';

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, resetSettings } = useSettings();
  const { servers } = useServers();
  const { results, clearHistory } = useHistory();
  const [clearedBanner, setClearedBanner] = useState(false);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">Settings</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Customize appearance, speed units, server preferences, privacy controls, and local history storage.
          </p>
        </div>

        <button
          type="button"
          onClick={resetSettings}
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Defaults
        </button>
      </div>

      {/* Theme & Units */}
      <Card className="space-y-5">
        <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">Appearance &amp; Display</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Theme
            </label>
            <select
              value={settings.theme}
              onChange={(e) => updateSettings({ theme: e.target.value as ThemeMode })}
              className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
            >
              <option value="dark">Dark (Deep Space Navy)</option>
              <option value="light">Light</option>
              <option value="system">Automatic (Match OS)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Speed Units
            </label>
            <select
              value={settings.speedUnit}
              onChange={(e) => updateSettings({ speedUnit: e.target.value as SpeedUnit })}
              className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
            >
              <option value="Mbps">Mbps (Megabits/sec)</option>
              <option value="Gbps">Gbps (Gigabits/sec)</option>
              <option value="MB/s">MB/s (Megabytes/sec)</option>
            </select>
          </div>
        </div>

        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
          <div>
            <div className="text-sm font-semibold text-[var(--text-primary)]">Background &amp; UI Animations</div>
            <div className="text-xs text-[var(--text-secondary)]">
              Disable subtle background glow animations (also automatically honors OS prefers-reduced-motion).
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.enableAnimations}
            onChange={(e) => updateSettings({ enableAnimations: e.target.checked })}
            className="h-4 w-4 accent-cyan-400"
          />
        </label>
      </Card>

      {/* Server & Test Engine */}
      <Card className="space-y-5">
        <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">Server &amp; Engine Tuning</h2>

        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
          <div>
            <div className="text-sm font-semibold text-[var(--text-primary)]">Automatic Server Selection</div>
            <div className="text-xs text-[var(--text-secondary)]">
              Automatically pick the lowest-latency online server before starting a test.
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.autoSelectServer}
            onChange={(e) => updateSettings({ autoSelectServer: e.target.checked })}
            className="h-4 w-4 accent-cyan-400"
          />
        </label>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Preferred Server
            </label>
            <select
              disabled={settings.autoSelectServer || servers.length === 0}
              value={settings.preferredServerId || ''}
              onChange={(e) => updateSettings({ preferredServerId: e.target.value || null })}
              className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] disabled:opacity-50"
            >
              <option value="">{servers.length === 0 ? 'No servers configured' : 'Select server...'}</option>
              {servers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.city})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Phase Duration
            </label>
            <select
              value={settings.testDurationSeconds}
              onChange={(e) => updateSettings({ testDurationSeconds: Number(e.target.value) as 8 | 12 | 16 })}
              className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
            >
              <option value={8}>8 seconds (Quick)</option>
              <option value={12}>12 seconds (Standard)</option>
              <option value={16}>16 seconds (Extended)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Parallel Streams
            </label>
            <select
              value={settings.parallelStreams}
              onChange={(e) => updateSettings({ parallelStreams: Number(e.target.value) as 2 | 4 | 6 })}
              className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
            >
              <option value={2}>2 streams</option>
              <option value={4}>4 streams (Recommended)</option>
              <option value={6}>6 streams (High-bandwidth)</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Privacy & History Management */}
      <Card className="space-y-4">
        <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">Privacy &amp; History Storage</h2>

        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
          <div>
            <div className="text-sm font-semibold text-[var(--text-primary)]">Save Test History Locally</div>
            <div className="text-xs text-[var(--text-secondary)]">
              Persist completed test results in browser IndexedDB for analytics and comparisons.
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.saveHistoryLocally}
            onChange={(e) => updateSettings({ saveHistoryLocally: e.target.checked })}
            className="h-4 w-4 accent-cyan-400"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
          <div>
            <div className="text-sm font-semibold text-[var(--text-primary)]">Include ISP Name in Saved History</div>
            <div className="text-xs text-[var(--text-secondary)]">
              Opt-in to resolving and storing your ISP label alongside local test history entries.
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.includeIspInHistory}
            onChange={(e) => updateSettings({ includeIspInHistory: e.target.checked })}
            className="h-4 w-4 accent-cyan-400"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-400/25 bg-rose-500/5 p-4">
          <div>
            <div className="text-sm font-semibold text-[var(--text-primary)]">
              Stored History ({results.length} records)
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              Permanently erase all speed test records from local IndexedDB storage.
            </div>
          </div>
          <button
            type="button"
            disabled={results.length === 0}
            onClick={() => {
              void clearHistory();
              setClearedBanner(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/25 disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Saved History
          </button>
        </div>

        {clearedBanner && (
          <p className="text-xs text-emerald-400">All local test history has been removed.</p>
        )}
      </Card>
    </div>
  );
};
