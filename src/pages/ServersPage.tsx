import React, { useMemo, useState } from 'react';
import { Check, Plus, RefreshCw, Search, Server, Trash2, Zap } from 'lucide-react';
import { Card } from '../components/common/Card';
import { EmptyState } from '../components/common/EmptyState';
import { StatusBadge } from '../components/common/StatusBadge';
import { useServers } from '../hooks/useServers';
import { useSettings } from '../hooks/useSettings';
import { formatMs } from '../utils/format';

export const ServersPage: React.FC = () => {
  const { servers, healthMap, checkingHealth, selectedServer, selectServer, refreshHealth, addServer, deleteServer } =
    useServers();
  const { settings, updateSettings } = useSettings();

  const [search, setSearch] = useState('');
  const [countryFilter, setCountryFilter] = useState('ALL');
  const [showAddForm, setShowAddForm] = useState(false);

  const [formName, setFormName] = useState('');
  const [formCity, setFormCity] = useState('');
  const [formCountry, setFormCountry] = useState('');
  const [formUrl, setFormUrl] = useState('http://localhost:8787');
  const [formMode, setFormMode] = useState<'speedly' | 'librespeed-php'>('speedly');
  const [formError, setFormError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const countries = useMemo(() => {
    const set = new Set(servers.map((s) => s.country));
    return ['ALL', ...Array.from(set).sort()];
  }, [servers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return servers.filter((s) => {
      if (countryFilter !== 'ALL' && s.country !== countryFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.country.toLowerCase().includes(q) ||
        s.baseUrl.toLowerCase().includes(q)
      );
    });
  }, [servers, search, countryFilter]);

  const handleAddServer = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setAdding(true);
    try {
      await addServer({
        name: formName,
        city: formCity,
        country: formCountry,
        baseUrl: formUrl,
        mode: formMode,
      });
      setFormName('');
      setFormCity('');
      setFormCountry('');
      setShowAddForm(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to add server');
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">Test Servers</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Manage real Speedly / LibreSpeed-compatible testing nodes, probe live availability, and choose your target.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void refreshHealth()}
            disabled={checkingHealth}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:border-cyan-400/50"
          >
            <RefreshCw className={`h-4 w-4 text-cyan-400 ${checkingHealth ? 'animate-spin' : ''}`} />
            {checkingHealth ? 'Checking Nodes...' : 'Check Health'}
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-cyan-300"
          >
            <Plus className="h-4 w-4" />
            Add Custom Node
          </button>
        </div>
      </div>

      {/* Automatic selection & filter bar */}
      <Card className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <label className="flex cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={settings.autoSelectServer}
            onChange={(e) => updateSettings({ autoSelectServer: e.target.checked })}
            className="h-4 w-4 rounded border-slate-600 accent-cyan-400"
          />
          <div>
            <div className="flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
              <Zap className="h-4 w-4 text-cyan-400" />
              Automatic Lowest-Latency Selection
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              Automatically selects the fastest online node based on live HTTP health checks.
            </div>
          </div>
        </label>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-secondary)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search server, city, URL..."
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter servers by country"
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-cyan-400 focus:outline-none"
          >
            {countries.map((c) => (
              <option key={c} value={c}>
                {c === 'ALL' ? 'All Countries' : c}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {/* Add Custom Node Form */}
      {showAddForm && (
        <Card className="border-cyan-400/30">
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
            Register Custom LibreSpeed / Speedly Node
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Point Speedly to your own self-hosted <code className="font-mono">speedly-node</code> or LibreSpeed PHP
            instance. Stored locally in your browser.
          </p>

          <form onSubmit={handleAddServer} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <input
              type="text"
              required
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="Node Name (e.g. Frankfurt Edge)"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
            <input
              type="text"
              required
              value={formCity}
              onChange={(e) => setFormCity(e.target.value)}
              placeholder="City (e.g. Frankfurt)"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
            <input
              type="text"
              required
              value={formCountry}
              onChange={(e) => setFormCountry(e.target.value)}
              placeholder="Country (e.g. Germany)"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
            <input
              type="url"
              required
              value={formUrl}
              onChange={(e) => setFormUrl(e.target.value)}
              placeholder="https://speed.yourdomain.com"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
            <select
              value={formMode}
              onChange={(e) => setFormMode(e.target.value as 'speedly' | 'librespeed-php')}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
            >
              <option value="speedly">Speedly Node (/garbage, /empty)</option>
              <option value="librespeed-php">LibreSpeed PHP (/backend/*.php)</option>
            </select>

            <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-5">
              <button
                type="submit"
                disabled={adding}
                className="rounded-xl bg-cyan-400 px-5 py-2 text-sm font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-60"
              >
                {adding ? 'Verifying & Adding...' : 'Save & Probe Server'}
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-sm text-[var(--text-secondary)]"
              >
                Cancel
              </button>
              {formError && <span className="text-xs text-rose-400">{formError}</span>}
            </div>
          </form>
        </Card>
      )}

      {/* Server List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Server}
          title="No Test Servers Configured"
          description="Speedly never displays fictional servers as live infrastructure. Configure VITE_SPEEDTEST_SERVERS in your environment, run the included local backend (npm run dev:backend), or add a custom LibreSpeed-compatible node above."
          action={
            <button
              type="button"
              onClick={() => setShowAddForm(true)}
              className="rounded-xl bg-cyan-400 px-4 py-2 text-sm font-bold text-slate-950"
            >
              Add Custom Node
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((srv) => {
            const health = healthMap[srv.id];
            const isSelected = selectedServer?.id === srv.id;
            const statusTone =
              health?.status === 'online'
                ? 'emerald'
                : health?.status === 'degraded'
                  ? 'amber'
                  : health?.status === 'offline'
                    ? 'rose'
                    : 'slate';

            return (
              <Card
                key={srv.id}
                className={`flex flex-col justify-between gap-4 ${
                  isSelected ? 'border-cyan-400/60 ring-1 ring-cyan-400/30' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-base font-bold text-[var(--text-primary)]">{srv.name}</h3>
                      {isSelected && <StatusBadge tone="cyan">Active</StatusBadge>}
                      {srv.isCustom && <StatusBadge tone="violet">Custom</StatusBadge>}
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {srv.city}, {srv.country}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[var(--text-secondary)] break-all">{srv.baseUrl}</p>
                    {srv.providerNote && (
                      <p className="mt-1 text-[11px] text-[var(--text-secondary)]">{srv.providerNote}</p>
                    )}
                  </div>

                  <StatusBadge tone={statusTone} dot>
                    {health ? health.status.toUpperCase() : 'UNTESTED'}
                  </StatusBadge>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3">
                  <div className="text-xs text-[var(--text-secondary)]">
                    Latency:{' '}
                    <strong className="font-mono text-[var(--text-primary)]">
                      {health?.latencyMs !== null && health?.latencyMs !== undefined
                        ? formatMs(health.latencyMs, 1)
                        : health?.error || 'Not measured'}
                    </strong>
                  </div>

                  <div className="flex items-center gap-2">
                    {srv.isCustom && (
                      <button
                        type="button"
                        onClick={() => deleteServer(srv.id)}
                        aria-label={`Delete custom server ${srv.name}`}
                        className="rounded-lg border border-rose-400/30 p-1.5 text-rose-400 hover:bg-rose-500/15"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => selectServer(srv.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                        isSelected
                          ? 'bg-cyan-400/20 text-cyan-300'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-cyan-400 hover:text-slate-950'
                      }`}
                    >
                      {isSelected && <Check className="h-3.5 w-3.5" />}
                      {isSelected ? 'Selected' : 'Select Server'}
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
