export interface GithubProfile {
  login: string;
  name: string | null;
  avatar_url: string;
  html_url: string;
  bio: string | null;
  public_repos: number;
  followers: number;
  following: number;
  created_at: string;
}

export interface ContributionDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface LanguageStat {
  name: string;
  count: number;
  percent: number;
  color: string;
}

export interface GithubDashboardData {
  profile: GithubProfile;
  totalStars: number;
  totalForks: number;
  totalContributions: number;
  currentStreak: number;
  longestStreak: number;
  activeDays: number;
  contributions: ContributionDay[];
  contributionSource: 'calendar' | 'events';
  languages: LanguageStat[];
  /** 12 weeks × 7 days (84 values, oldest → newest) driving the 3D tower sculpture */
  activityGrid: number[];
  fetchedAt: number;
}

const LANG_COLORS: Record<string, string> = {
  JavaScript: '#d99b06',
  TypeScript: '#1d4ed8',
  HTML: '#c2410c',
  CSS: '#2563eb',
  Python: '#0f766e',
  Java: '#b45309',
  'C++': '#4338ca',
  C: '#475569',
  PHP: '#6d28d9',
  Shell: '#15803d',
  SCSS: '#be185d',
};

const CACHE_TTL_MS = 5 * 60 * 1000;

interface RawContributionsResponse {
  total?: Record<string, number>;
  contributions?: ContributionDay[];
}

interface RawRepoTotalsOnly {
  stargazers_count?: number;
  forks_count?: number;
  language?: string | null;
}

interface RawEvent {
  created_at: string;
  type: string;
  payload?: {
    commits?: Array<unknown>;
    size?: number;
  };
}

function computeStreaks(days: ContributionDay[]): {
  currentStreak: number;
  longestStreak: number;
  activeDays: number;
} {
  let longestStreak = 0;
  let running = 0;
  let activeDays = 0;

  for (let i = 0; i < days.length; i++) {
    if (days[i].count > 0) {
      activeDays += 1;
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 0;
    }
  }

  // Current streak: start from today, or allow yesterday if today has 0 so far
  let currentStreak = 0;
  let idx = days.length - 1;
  if (idx >= 0 && days[idx].count === 0) {
    idx -= 1;
  }
  while (idx >= 0 && days[idx].count > 0) {
    currentStreak += 1;
    idx -= 1;
  }

  return { currentStreak, longestStreak, activeDays };
}

function buildFallbackDaysFromEvents(rawEvents: RawEvent[]): ContributionDay[] {
  const countMap: Record<string, number> = {};
  for (const ev of rawEvents) {
    const key = ev.created_at.slice(0, 10);
    const weight =
      ev.type === 'PushEvent'
        ? Math.max(1, Math.min(8, ev.payload?.size ?? ev.payload?.commits?.length ?? 1))
        : 1;
    countMap[key] = (countMap[key] || 0) + weight;
  }

  const days: ContributionDay[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const maxCount = Math.max(1, ...Object.values(countMap));

  for (let offset = 181; offset >= 0; offset--) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    const iso = d.toISOString().slice(0, 10);
    const count = countMap[iso] || 0;
    let level: 0 | 1 | 2 | 3 | 4 = 0;
    if (count > 0) {
      const ratio = count / maxCount;
      level = ratio <= 0.25 ? 1 : ratio <= 0.5 ? 2 : ratio <= 0.78 ? 3 : 4;
    }
    days.push({ date: iso, count, level });
  }
  return days;
}

export async function fetchGithubStats(
  username: string,
  forceRefresh = false
): Promise<GithubDashboardData> {
  const cleanUser = username.trim().replace(/^@/, '');
  if (!cleanUser) {
    throw new Error('Please enter a valid GitHub username.');
  }

  const cacheKey = `gh_stats_v2_${cleanUser.toLowerCase()}`;
  if (!forceRefresh) {
    try {
      const raw = sessionStorage.getItem(cacheKey);
      if (raw) {
        const parsed = JSON.parse(raw) as GithubDashboardData;
        if (Date.now() - parsed.fetchedAt < CACHE_TTL_MS) {
          return parsed;
        }
      }
    } catch {
      // Ignore storage read errors
    }
  }

  const headers = { Accept: 'application/vnd.github+json' };
  const [profileRes, totalsRes, contribRes] = await Promise.all([
    fetch(`https://api.github.com/users/${encodeURIComponent(cleanUser)}`, { headers }),
    fetch(
      `https://api.github.com/users/${encodeURIComponent(cleanUser)}/repos?per_page=100`,
      { headers }
    ),
    fetch(
      `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(cleanUser)}?y=last`
    ).catch(() => null),
  ]);

  if (profileRes.status === 404) {
    throw new Error(`GitHub user "${cleanUser}" was not found.`);
  }
  if (profileRes.status === 403) {
    throw new Error(
      'GitHub API rate limit reached for this hour. Please try again in a few minutes.'
    );
  }
  if (!profileRes.ok) {
    throw new Error(`Unable to fetch GitHub profile (HTTP ${profileRes.status}).`);
  }

  const profile = (await profileRes.json()) as GithubProfile;

  // Aggregate numeric star/fork/language totals only — never expose or store repo lists
  let totalStars = 0;
  let totalForks = 0;
  const langCounts: Record<string, number> = {};

  if (totalsRes.ok) {
    const rawItems = (await totalsRes.json()) as RawRepoTotalsOnly[];
    for (const item of rawItems) {
      totalStars += item.stargazers_count || 0;
      totalForks += item.forks_count || 0;
      if (item.language) {
        langCounts[item.language] = (langCounts[item.language] || 0) + 1;
      }
    }
  }

  const totalWithLang = Object.values(langCounts).reduce((a, b) => a + b, 0) || 1;
  const languages: LanguageStat[] = Object.entries(langCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, count]) => ({
      name,
      count,
      percent: Math.round((count / totalWithLang) * 100),
      color: LANG_COLORS[name] ?? '#166534',
    }));

  // Live full-year contribution calendar & streaks (with public events fallback)
  let contributions: ContributionDay[] = [];
  let totalContributions = 0;
  let contributionSource: 'calendar' | 'events' = 'calendar';

  if (contribRes && contribRes.ok) {
    const json = (await contribRes.json()) as RawContributionsResponse;
    if (Array.isArray(json.contributions) && json.contributions.length > 0) {
      contributions = json.contributions.map((d) => ({
        date: d.date,
        count: d.count || 0,
        level: (d.level ?? 0) as 0 | 1 | 2 | 3 | 4,
      }));
      totalContributions =
        json.total?.lastYear ??
        contributions.reduce((acc, d) => acc + d.count, 0);
    }
  }

  if (contributions.length === 0) {
    contributionSource = 'events';
    const eventsRes = await fetch(
      `https://api.github.com/users/${encodeURIComponent(cleanUser)}/events/public?per_page=100`,
      { headers }
    ).catch(() => null);
    const rawEvents = eventsRes && eventsRes.ok ? ((await eventsRes.json()) as RawEvent[]) : [];
    contributions = buildFallbackDaysFromEvents(rawEvents);
    totalContributions = contributions.reduce((acc, d) => acc + d.count, 0);
  }

  const { currentStreak, longestStreak, activeDays } = computeStreaks(contributions);

  // Last 84 days (12 weeks × 7 days) power the 3D animated contribution towers
  const tail = contributions.slice(-84);
  const activityGrid = new Array<number>(84).fill(0);
  const offset = 84 - tail.length;
  for (let i = 0; i < tail.length; i++) {
    activityGrid[offset + i] = tail[i].count;
  }

  const data: GithubDashboardData = {
    profile,
    totalStars,
    totalForks,
    totalContributions,
    currentStreak,
    longestStreak,
    activeDays,
    contributions,
    contributionSource,
    languages,
    activityGrid,
    fetchedAt: Date.now(),
  };

  try {
    sessionStorage.setItem(cacheKey, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }

  return data;
}
