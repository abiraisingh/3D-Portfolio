import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Pause,
  Pencil,
  Play,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import {
  type ContributionDay,
  fetchGithubStats,
  type GithubDashboardData,
} from '../lib/github';
import { GithubScene } from '../three/GithubScene';

interface GithubPageProps {
  onGoProjects: () => void;
  onGoHome: () => void;
  onGoContact: () => void;
}

const DEFAULT_USERNAME = 'abiraisingh';
const EMPTY_GRID = new Array<number>(84).fill(0);

const LEVEL_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'var(--gh-level-0, #ebf2ed)',
  1: '#9be9a8',
  2: '#40c463',
  3: '#30a14e',
  4: '#216e39',
};

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatHumanDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function groupIntoWeeks(days: ContributionDay[]): Array<{
  monthLabel: string | null;
  cells: Array<ContributionDay | null>;
}> {
  if (days.length === 0) return [];

  // Pad leading days so row 0 is always Sunday
  const firstDate = new Date(`${days[0].date}T00:00:00`);
  const leadingPad = Number.isNaN(firstDate.getDay()) ? 0 : firstDate.getDay();

  const padded: Array<ContributionDay | null> = [
    ...new Array<null>(leadingPad).fill(null),
    ...days,
  ];

  const weeks: Array<{ monthLabel: string | null; cells: Array<ContributionDay | null> }> = [];
  let prevMonth = -1;

  for (let i = 0; i < padded.length; i += 7) {
    const slice = padded.slice(i, i + 7);
    while (slice.length < 7) slice.push(null);

    const firstReal = slice.find((c): c is ContributionDay => c !== null);
    let monthLabel: string | null = null;
    if (firstReal) {
      const mIdx = Number(firstReal.date.slice(5, 7)) - 1;
      if (mIdx !== prevMonth && mIdx >= 0 && mIdx < 12) {
        monthLabel = MONTH_NAMES[mIdx];
        prevMonth = mIdx;
      }
    }
    weeks.push({ monthLabel, cells: slice });
  }

  return weeks;
}

export function GithubPage({ onGoProjects, onGoHome, onGoContact }: GithubPageProps) {
  const [username, setUsername] = useState(DEFAULT_USERNAME);
  const [draftUser, setDraftUser] = useState(DEFAULT_USERNAME);
  const [editingUser, setEditingUser] = useState(false);

  const [data, setData] = useState<GithubDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredDay, setHoveredDay] = useState<ContributionDay | null>(null);

  const [paused, setPaused] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);
  const [resetToken, setResetToken] = useState(0);
  const [visibleSteps, setVisibleSteps] = useState(0);

  const loadStats = useCallback(async (user: string, force = false) => {
    setLoading(true);
    setError(null);
    setHoveredDay(null);
    try {
      const result = await fetchGithubStats(user, force);
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch GitHub stats.');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStats(username, false);
  }, [username, loadStats]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setVisibleSteps(4);
      return;
    }

    const timers = [100, 240, 380, 520].map((delay, i) =>
      window.setTimeout(() => setVisibleSteps(i + 1), delay)
    );
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, []);

  const reveal = (step: number) => `reveal-line ${visibleSteps >= step ? 'is-visible' : ''}`;

  const handleSwitchUser = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = draftUser.trim().replace(/^@/, '');
    if (!trimmed) return;
    setEditingUser(false);
    setUsername(trimmed);
  };

  // Show the most recent ~30 weeks (cleanly crisp without tiny unreadable cells)
  const weeks = useMemo(() => {
    if (!data) return [];
    const recent = data.contributions.slice(-210);
    return groupIntoWeeks(recent);
  }, [data]);

  const kpis = data
    ? [
        { label: 'Public Repos', value: String(data.profile.public_repos), accent: 'text-[#14532d]' },
        { label: 'Followers', value: String(data.profile.followers), accent: 'text-[#0f766e]' },
        { label: 'Total Stars', value: String(data.totalStars), accent: 'text-[#92400e]' },
        {
          label: data.contributionSource === 'calendar' ? 'Contributions (1Y)' : 'Recent Activity',
          value: String(data.totalContributions),
          accent: 'text-[#14532d]',
        },
        {
          label: 'Current Streak',
          value: `${data.currentStreak}d`,
          accent: 'text-[#0f766e]',
        },
        {
          label: 'Longest Streak',
          value: `${data.longestStreak}d`,
          accent: 'text-[#14532d]',
        },
      ]
    : [];

  return (
    <>
      {/* Isolated Full-Viewport 3D GitHub Contribution & Branch Animation (left side on desktop) */}
      <GithubScene
        activityGrid={data?.activityGrid ?? EMPTY_GRID}
        paused={paused}
        resetToken={resetToken}
      />

      {/* Strong Right-Side Readability Wash (desktop) + soft top-down fade (mobile) */}
      <div
        aria-hidden="true"
        className="wash-right hidden md:block pointer-events-none fixed inset-y-0 right-0 w-[62%] z-[1]"
      />
      <div
        aria-hidden="true"
        className="wash-mobile-top md:hidden pointer-events-none fixed inset-x-0 top-0 h-[68%] z-[1]"
      />

      {/* Right-Side Live GitHub Stats & Activity Table — safe clearance below fixed navbar */}
      <main
        className="pointer-events-none fixed inset-0 z-10 overflow-y-auto px-6 md:px-14 lg:px-20 pt-24 pb-28"
        aria-live="polite"
      >
        <div className="min-h-full flex items-start md:items-center justify-end">
          <div className="pointer-events-auto w-full max-w-[560px] select-text">
            {/* Two-color heading matching portfolio motif */}
            <h1
              className={`${reveal(1)} font-display font-bold tracking-[-0.03em] leading-[1.08] mb-2`}
              style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.25rem)' }}
            >
              <span className="text-[#14532d]">GitHub</span>{' '}
              <span className="text-[#0f766e]">Activity</span>
            </h1>

            {/* Handle bar with optional live username switch */}
            <div className={`${reveal(2)} flex flex-wrap items-center gap-3 mb-5`}>
              {!editingUser ? (
                <>
                  {data?.profile.avatar_url && (
                    <img
                      src={data.profile.avatar_url}
                      alt={`${data.profile.login} avatar`}
                      className="w-7 h-7 rounded-full border border-[#c3dac9] shrink-0"
                    />
                  )}
                  <a
                    href={data?.profile.html_url ?? `https://github.com/${username}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono-code text-sm font-semibold text-[#14532d] hover:underline"
                  >
                    @{username}
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftUser(username);
                      setEditingUser(true);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#355240] hover:text-[#09140d] cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" aria-hidden="true" />
                    Change user
                  </button>
                  <span className="text-xs font-medium text-[#445e4e]">
                    · Live stats
                  </span>
                </>
              ) : (
                <form onSubmit={handleSwitchUser} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={draftUser}
                    onChange={(e) => setDraftUser(e.target.value)}
                    placeholder="GitHub username"
                    aria-label="GitHub username"
                    autoFocus
                    className="px-2.5 py-1 text-sm font-mono-code text-[#112017] bg-white border border-[#9fc0a8] rounded-md focus:outline-2 focus:outline-[#166534] w-44"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1 text-xs font-semibold text-white bg-[#166534] hover:bg-[#14532d] rounded-md cursor-pointer"
                  >
                    Fetch
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingUser(false)}
                    className="px-2 py-1 text-xs font-medium text-[#354a3d] hover:text-[#111f16] cursor-pointer"
                  >
                    Cancel
                  </button>
                </form>
              )}
            </div>

            {/* Loading State */}
            {loading && (
              <div className={`${reveal(3)} space-y-4`}>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      className="h-[74px] rounded-xl border border-[#d6e4da] bg-[#eff6f1] animate-pulse"
                    />
                  ))}
                </div>
                <div className="h-[156px] rounded-xl border border-[#d6e4da] bg-[#eff6f1] animate-pulse" />
                <div className="h-14 rounded-xl border border-[#d6e4da] bg-[#eff6f1] animate-pulse" />
                <p className="text-xs font-medium text-[#355240]">
                  Fetching live stats &amp; activity for @{username}…
                </p>
              </div>
            )}

            {/* Error / Rate Limit / Not Found State */}
            {!loading && error && (
              <div className={`${reveal(3)} rounded-xl border border-[#e3b9a8] bg-[#fff7f3] p-5`}>
                <h2 className="font-display text-base font-bold text-[#9a3412] mb-1">
                  Could not load live GitHub stats
                </h2>
                <p className="font-body text-sm font-medium text-[#4a2618] mb-4">
                  {error}
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => void loadStats(username, true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#166534] hover:bg-[#14532d] rounded-lg cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    Retry
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftUser(username);
                      setEditingUser(true);
                    }}
                    className="px-3.5 py-1.5 text-xs font-semibold text-[#166534] bg-white border border-[#b9d4c1] hover:bg-[#ecf5ef] rounded-lg cursor-pointer"
                  >
                    Try another username
                  </button>
                </div>
              </div>
            )}

            {/* Live Stats Only (No repository list) */}
            {!loading && data && (
              <div className={`${reveal(3)} space-y-5`}>
                {/* 6 Core Stat Tiles: Repos, Followers, Stars, Contributions, Current Streak, Longest Streak */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {kpis.map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-xl border border-[#d1e2d5] bg-white px-4 py-3"
                    >
                      <p className={`font-display text-[26px] font-bold tabular-nums leading-tight ${stat.accent}`}>
                        {stat.value}
                      </p>
                      <p className="text-[11.5px] font-semibold text-[#2d4738] mt-0.5">
                        {stat.label}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Live GitHub Activity Heatmap Table */}
                <div className="rounded-xl border border-[#d1e2d5] bg-white p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2.5">
                    <h2 className="font-display text-sm font-bold text-[#14532d]">
                      Activity Table
                    </h2>
                    <span className="font-mono-code text-[11px] font-medium text-[#2c4436] tabular-nums">
                      {hoveredDay
                        ? `${hoveredDay.count} contribution${hoveredDay.count === 1 ? '' : 's'} · ${formatHumanDate(hoveredDay.date)}`
                        : `${data.activeDays} active days in past year`}
                    </span>
                  </div>

                  <div className="overflow-x-auto pb-1">
                    <div className="inline-flex flex-col gap-1 min-w-max">
                      {/* Month labels row */}
                      <div className="flex items-center gap-[3px] pl-7">
                        {weeks.map((wk, wi) => (
                          <span
                            key={`m-${wi}`}
                            className="w-[11px] text-[10px] font-semibold text-[#3d5748] leading-none overflow-visible whitespace-nowrap"
                          >
                            {wk.monthLabel ?? ''}
                          </span>
                        ))}
                      </div>

                      {/* 7-day × N-week contribution heatmap grid */}
                      <div className="flex gap-1.5">
                        <div className="flex flex-col justify-between py-[1px] text-[9.5px] font-medium text-[#4f6859] w-5 shrink-0">
                          <span>&nbsp;</span>
                          <span>Mon</span>
                          <span>&nbsp;</span>
                          <span>Wed</span>
                          <span>&nbsp;</span>
                          <span>Fri</span>
                          <span>&nbsp;</span>
                        </div>
                        <div className="flex gap-[3px]">
                          {weeks.map((wk, wi) => (
                            <div key={`w-${wi}`} className="flex flex-col gap-[3px]">
                              {wk.cells.map((cell, di) =>
                                cell ? (
                                  <button
                                    key={cell.date}
                                    type="button"
                                    onMouseEnter={() => setHoveredDay(cell)}
                                    onFocus={() => setHoveredDay(cell)}
                                    onMouseLeave={() => setHoveredDay(null)}
                                    aria-label={`${cell.count} contributions on ${cell.date}`}
                                    title={`${cell.count} contribution${cell.count === 1 ? '' : 's'} on ${cell.date}`}
                                    className="w-[11px] h-[11px] rounded-[2px] border border-[rgba(20,83,45,0.08)] cursor-pointer transition-transform hover:scale-125 focus-visible:outline-1 focus-visible:outline-[#14532d]"
                                    style={{ backgroundColor: LEVEL_COLORS[cell.level] }}
                                  />
                                ) : (
                                  <span key={`e-${wi}-${di}`} className="w-[11px] h-[11px]" />
                                )
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Compact Legend & secondary stats */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5 pt-2 border-t border-[#e7f0e9] text-[11px] font-medium text-[#3d5748]">
                    <span className="tabular-nums">
                      Following: <strong className="text-[#112017]">{data.profile.following}</strong>
                      {' · '}
                      Forks: <strong className="text-[#112017]">{data.totalForks}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span>Less</span>
                      {([0, 1, 2, 3, 4] as const).map((lvl) => (
                        <span
                          key={lvl}
                          aria-hidden="true"
                          className="w-[10px] h-[10px] rounded-[2px] border border-[rgba(20,83,45,0.08)]"
                          style={{ backgroundColor: LEVEL_COLORS[lvl] }}
                        />
                      ))}
                      <span>More</span>
                    </span>
                  </div>
                </div>

                {/* Top Languages Proportional Bar */}
                {data.languages.length > 0 && (
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#14532d] mb-2">
                      Top Languages
                    </h2>
                    <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#e3efe6]">
                      {data.languages.map((lang) => (
                        <div
                          key={lang.name}
                          style={{ width: `${lang.percent}%`, backgroundColor: lang.color }}
                          title={`${lang.name}: ${lang.percent}%`}
                        />
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs font-semibold text-[#1e3326]">
                      {data.languages.map((lang) => (
                        <span key={lang.name} className="inline-flex items-center gap-1.5">
                          <span
                            aria-hidden="true"
                            className="w-2.5 h-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: lang.color }}
                          />
                          <span>{lang.name}</span>
                          <span className="font-mono-code font-medium text-[#3c5647] tabular-nums">
                            {lang.percent}%
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Collapsible Bottom Control Dock — desktop only */}
      <div
        className={`hidden md:flex fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex-col items-center transition-transform duration-300 ease-out ${
          dockOpen ? 'translate-y-0' : 'translate-y-[calc(100%-34px)]'
        }`}
      >
        <button
          type="button"
          onClick={() => setDockOpen((prev) => !prev)}
          aria-expanded={dockOpen}
          className="inline-flex items-center gap-1.5 px-3 py-1 mb-1.5 text-[11px] font-medium text-[#354a3d] hover:text-[#111f16] bg-[rgba(255,255,255,0.92)] border border-[#d1e2d5] rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0"
        >
          {dockOpen ? (
            <>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              Hide Controls
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              Show Controls
            </>
          )}
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2 px-2.5 py-2 bg-[rgba(255,255,255,0.95)] border border-[#d1e2d5] rounded-xl shadow-[0_8px_28px_rgba(17,31,22,0.08)] max-w-[95vw] overflow-x-auto">
          <button
            type="button"
            onClick={onGoProjects}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#1e3527] hover:bg-[#e6f1e9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Projects
          </button>

          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center px-2.5 py-1.5 text-xs font-medium text-[#1e3527] hover:bg-[#e6f1e9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Home
          </button>

          <span aria-hidden="true" className="h-4 w-px bg-[#d6e4da] mx-0.5 shrink-0" />

          <button
            type="button"
            onClick={() => void loadStats(username, true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#14532d] hover:bg-[#e6f1e9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-pressed={paused}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#1e3527] hover:bg-[#e6f1e9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {paused ? (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                Play
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                Pause
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setResetToken((n) => n + 1)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#1e3527] hover:bg-[#e6f1e9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset
          </button>

          <span aria-hidden="true" className="h-4 w-px bg-[#d6e4da] mx-0.5 shrink-0" />

          <button
            type="button"
            onClick={onGoContact}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#166534] hover:bg-[#e6f1e9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Contact &rarr;
          </button>
        </div>
      </div>
    </>
  );
}
