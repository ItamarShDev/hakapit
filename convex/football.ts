import { fetchGoalFixtures } from "../shared/goal-fixtures";
import { internal } from "./_generated/api";
import { action, internalAction } from "./_generated/server";
import { parseCachedJson, withRefreshLease } from "./cache";

import type { ActionCtx } from "./_generated/server";

const FOOTBALL_API_KEY = process.env.FOOTBALL_DATA_API_KEY;
const LIVERPOOL_ID = 64;

type FootballCtx = ActionCtx;

const HOUR_MS = 60 * 60 * 1000;
const TEAM_TTL_MS = 6 * HOUR_MS;
const STANDINGS_TTL_MS = 2 * HOUR_MS;
const FIXTURES_TTL_MS = 20 * 60 * 1000;
const LIVE_TTL_MS = 2 * 60 * 1000;
const FORM_TTL_MS = 3 * HOUR_MS;

// football-data.org returns 403 for competitions outside the plan and 429 on rate
// limits; a single failing sub-request must not take down the whole snapshot.
async function fetchFootball<T>(path: string): Promise<T | null> {
  if (!FOOTBALL_API_KEY) {
    throw new Error("FOOTBALL_DATA_API_KEY missing in Convex environment");
  }
  const res = await fetch(`https://api.football-data.org/v4/${path}`, {
    headers: { "X-Auth-Token": FOOTBALL_API_KEY },
  });
  if (!res.ok) {
    console.warn(`football-data ${res.status} for ${path}`);
    return null;
  }
  return (await res.json()) as T;
}

async function fetchFootballCached<T>(
  ctx: FootballCtx,
  key: string,
  ttl: number | ((value: T) => number),
  path: string,
): Promise<T | null> {
  const cachedEntry = await ctx.runQuery(internal.cache.getCacheTracking, { dataType: key });
  const cached = parseCachedJson(cachedEntry, Date.now()) as T | null;
  if (cached != null) return cached;
  const value = await fetchFootball<T>(path).catch(() => {
    console.warn(`football-data request failed for ${path}`);
    return null;
  });
  if (value != null) {
    await ctx.runMutation(internal.cache.updateCacheTracking, {
      dataType: key,
      source: "football-api",
      payload: JSON.stringify(value),
      expiresAt: Date.now() + (typeof ttl === "function" ? ttl(value) : ttl),
    });
  }
  return value;
}

type StandingLeague = {
  competition?: { id?: number; code?: string; name?: string; emblem?: string };
  standings?: Array<{ table?: Array<{ team: MatchTeam }> }>;
};

type TeamResponse = {
  id?: number;
  name?: string;
  shortName?: string;
  crest?: string;
  runningCompetitions?: Array<{ code?: string }>;
};

type MatchTeam = { id?: number; name?: string; shortName?: string; crest?: string };
type MatchScore = { fullTime?: { home?: number | null; away?: number | null } };
type Match = {
  id?: number | string;
  competition?: { id?: number; code?: string; name?: string; emblem?: string };
  homeTeam?: MatchTeam;
  awayTeam?: MatchTeam;
  score?: MatchScore;
  status?: string;
  utcDate?: string;
};

type MatchesResponse = { matches?: Match[] };

const LIVE_STATUSES = ["IN_PLAY", "PAUSED"];
const UPCOMING_STATUSES = ["SCHEDULED", "TIMED"];

function isLive(match?: Match | null) {
  return !!match?.status && LIVE_STATUSES.includes(match.status);
}

// Live: refresh often. Upcoming: expire no later than kickoff so the first
// post-kickoff request picks up the live status.
function matchTtl(match: Match | null | undefined, defaultTtl: number) {
  if (isLive(match)) return LIVE_TTL_MS;
  const kickoff = match?.utcDate ? Date.parse(match.utcDate) : NaN;
  if (Number.isNaN(kickoff)) return defaultTtl;
  return Math.max(LIVE_TTL_MS, Math.min(defaultTtl, kickoff - Date.now()));
}

// Prefer a match in progress; otherwise the earliest upcoming one.
export function pickNextMatch<T extends Match>(matches: T[] = [], now = Date.now()): T | null {
  let earliest: T | null = null;
  let nextTime = Infinity;
  for (const match of matches) {
    if (isLive(match)) return match;
    if (!match.status || !UPCOMING_STATUSES.includes(match.status) || !match.utcDate) continue;
    const kickoff = Date.parse(match.utcDate);
    // Allow one refresh window for the provider to report live status.
    // matchTtl polls these recently started games at the live interval.
    if (kickoff >= now - FIXTURES_TTL_MS && kickoff < nextTime) {
      earliest = match;
      nextTime = kickoff;
    }
  }
  return earliest;
}

// Only football-data team IDs can be used to look up form. Cup opponents
// outside the known teams still have a name and badge from GOAL.
function resolveTeam(team: MatchTeam, known: MatchTeam[]) {
  const normalize = (name?: string) =>
    name
      ?.toLowerCase()
      .replace(/\b(afc|fc)\b/g, "")
      .trim();
  const name = normalize(team.name);
  return (
    known.find((candidate) => normalize(candidate.shortName) === name || normalize(candidate.name) === name) ?? team
  );
}

function collectTeams(team: TeamResponse, games: Match[], leagues: Snapshot["leaguesData"]) {
  const known: MatchTeam[] = [team];
  for (const game of games) {
    if (game.homeTeam) known.push(game.homeTeam);
    if (game.awayTeam) known.push(game.awayTeam);
  }
  for (const { league } of leagues) {
    for (const group of league.standings ?? []) {
      for (const row of group.table ?? []) known.push(row.team);
    }
  }
  return known;
}

async function getGoalMatch() {
  const key = process.env.GOAL_API_KEY;
  if (!key) return null;
  try {
    return pickNextMatch(await fetchGoalFixtures(key));
  } catch {
    console.warn("GOAL fixtures unavailable, using football-data");
    return undefined;
  }
}

async function getPastMatches(ctx: FootballCtx, teamId?: number) {
  if (!teamId) return null;
  const data = await fetchFootballCached<MatchesResponse>(
    ctx,
    `games-${teamId}-past-5`,
    FORM_TTL_MS,
    `teams/${teamId}/matches?status=FINISHED&limit=5`,
  );
  return data?.matches ?? null;
}

type Snapshot = {
  team: TeamResponse;
  leaguesData: Array<{ leagueId: string; league: StandingLeague }>;
  nextMatchData: { matchDetails: Match | null; awayForm: Match[] | null; homeForm: Match[] | null };
};

async function buildSnapshot(ctx: FootballCtx): Promise<Snapshot> {
  const team = await fetchFootballCached<TeamResponse>(
    ctx,
    `team-${LIVERPOOL_ID}`,
    TEAM_TTL_MS,
    `teams/${LIVERPOOL_ID}`,
  );
  if (!team) {
    throw new Error("football-data team request failed");
  }

  const leagueIds = [
    ...new Set((team.runningCompetitions ?? []).map((c) => c.code).filter((code): code is string => !!code)),
  ];

  const leagues = await Promise.all(
    leagueIds.map((leagueId) =>
      leagueId
        ? fetchFootballCached<StandingLeague>(
            ctx,
            `league-${leagueId}`,
            STANDINGS_TTL_MS,
            `competitions/${leagueId}/standings`,
          )
        : null,
    ),
  );
  const leaguesData = leagues
    .map((league, index) => {
      const leagueId = leagueIds[index];
      if (!league || !leagueId) return null;
      return { leagueId, league };
    })
    .filter(Boolean) as Array<{ leagueId: string; league: StandingLeague }>;

  const [goalMatch, nextGames] = await Promise.all([
    getGoalMatch(),
    fetchFootballCached<MatchesResponse>(
      ctx,
      "games-liverpool-next",
      (data) => matchTtl(pickNextMatch(data.matches), FIXTURES_TTL_MS),
      `teams/${LIVERPOOL_ID}/matches?status=${[...LIVE_STATUSES, ...UPCOMING_STATUSES].join(",")}`,
    ),
  ]);
  const fallback = pickNextMatch(nextGames?.matches);
  const previousEntry = await ctx.runQuery(internal.cache.getCacheTracking, { dataType: SNAPSHOT_CACHE_KEY });
  const previous = parseCachedJson(previousEntry, Date.now(), true) as Snapshot | null;
  const priorMatch = previous?.nextMatchData?.matchDetails;
  let matchDetails = fallback;
  if (goalMatch && (isLive(goalMatch) || !isLive(fallback))) {
    const known = collectTeams(team, nextGames?.matches ?? [], leaguesData);
    matchDetails = {
      ...goalMatch,
      homeTeam: resolveTeam(goalMatch.homeTeam, known),
      awayTeam: resolveTeam(goalMatch.awayTeam, known),
    };
  } else if (
    goalMatch === undefined &&
    priorMatch?.status === "SCHEDULED" &&
    String(priorMatch.id).startsWith("goal:")
  ) {
    // A temporary GOAL outage should not hide a still-upcoming cup tie.
    matchDetails = pickNextMatch(fallback ? [fallback, priorMatch] : [priorMatch]);
  }
  const awayForm = await getPastMatches(ctx, matchDetails?.awayTeam?.id);
  const homeForm = await getPastMatches(ctx, matchDetails?.homeTeam?.id);

  const fresh: Snapshot = { team, leaguesData, nextMatchData: { matchDetails, awayForm, homeForm } };
  return previous ? mergeWithPrevious(fresh, previous, leagueIds, goalMatch != null || nextGames != null) : fresh;
}

// A failed sub-request yields null/empty; keep the previous snapshot's section
// rather than replacing complete data with a hole.
function mergeWithPrevious(
  fresh: Snapshot,
  previous: Snapshot,
  requestedLeagueIds: string[],
  fixturesFetched: boolean,
): Snapshot {
  const next = fresh.nextMatchData;
  const prev: Snapshot["nextMatchData"] | undefined = previous.nextMatchData;
  const nextId = next.matchDetails?.id;
  const sameMatch = nextId != null && nextId === prev?.matchDetails?.id;

  const freshLeagues = new Map(fresh.leaguesData.map((entry) => [entry.leagueId, entry]));
  const previousLeagues = new Map((previous.leaguesData ?? []).map((entry) => [entry.leagueId, entry]));

  return {
    team: fresh.team,
    leaguesData: requestedLeagueIds.flatMap((leagueId) => {
      const entry = freshLeagues.get(leagueId) ?? previousLeagues.get(leagueId);
      return entry ? [entry] : [];
    }),
    nextMatchData:
      !fixturesFetched && prev
        ? prev
        : {
            matchDetails: next.matchDetails,
            awayForm: next.awayForm ?? (sameMatch ? prev.awayForm : null),
            homeForm: next.homeForm ?? (sameMatch ? prev.homeForm : null),
          },
  };
}

const SNAPSHOT_CACHE_KEY = "soccer-snapshot";
const SNAPSHOT_TTL_MS = 20 * 60 * 1000;

async function refreshSnapshotWithLease(ctx: FootballCtx): Promise<Snapshot> {
  const result = await withRefreshLease<Snapshot>(ctx, {
    key: SNAPSHOT_CACHE_KEY,
    dataType: SNAPSHOT_CACHE_KEY,
    source: "football-api",
    requirePayload: true,
    refresh: () => buildSnapshot(ctx),
    expiresAt: (snapshot, now) => now + matchTtl(snapshot.nextMatchData?.matchDetails, SNAPSHOT_TTL_MS),
    payload: (snapshot) => JSON.stringify(snapshot),
  });

  if (result.status === "busy") {
    if (result.value) return result.value;
    throw new Error("Soccer snapshot refresh in progress");
  }
  if (result.status === "failed") {
    if (result.value) return result.value;
    throw result.error instanceof Error ? result.error : new Error("Soccer snapshot refresh failed");
  }
  if (!result.value) throw new Error("Soccer snapshot refresh returned no data");
  return result.value;
}

export const refreshSnapshot = internalAction({
  args: {},
  handler: async (ctx) => {
    return await refreshSnapshotWithLease(ctx);
  },
});

export const ensureSnapshot = action({
  args: {},
  handler: async (ctx): Promise<unknown> => {
    try {
      return await refreshSnapshotWithLease(ctx);
    } catch (err) {
      console.warn("soccer snapshot refresh failed, serving stale snapshot", err);
      const entry = await ctx.runQuery(internal.cache.getCacheTracking, { dataType: SNAPSHOT_CACHE_KEY });
      const stale = parseCachedJson(entry, Date.now(), true);
      if (stale != null) return stale;
      throw err;
    }
  },
});
