import { z } from "zod";

const LIVERPOOL_ID = "cmr7hvad33yp7rx06q6tlbmde";
const score = z
  .union([z.string().regex(/^\d+$/), z.number()])
  .nullish()
  .transform((value) => (value == null ? null : Number(value)));

const fixture = z.object({
  id: z.string().min(1),
  kickoffUtc: z.iso.datetime(),
  leagueName: z.string().min(1),
  matchStatus: z.enum(["LIVE", "SCHEDULED", "PAUSED"]),
  matchPeriod: z.string().nullish(),
  homeTeamId: z.string(),
  awayTeamId: z.string(),
  homeTeamName: z.string().min(1),
  awayTeamName: z.string().min(1),
  teamHomeBadge: z.string().nullish(),
  teamAwayBadge: z.string().nullish(),
  homeTeamScore: score,
  awayTeamScore: score,
});

// GOAL returns the season in reverse order, including completed matches.
// The shorter /upcoming feed can drop a game as soon as it goes live.
export async function fetchGoalFixtures(key: string) {
  const response = await fetch(`https://api.goal-api.com/v1/teams/${LIVERPOOL_ID}/fixtures?limit=100`, {
    headers: { Authorization: `Bearer ${key}` },
    redirect: "error",
  });
  if (!response.ok) throw new Error(`GOAL fixtures HTTP ${response.status}`);
  const { data } = z.object({ data: z.array(z.unknown()) }).parse(await response.json());
  return data.flatMap((row) => {
    const parsed = fixture.safeParse(row);
    if (!parsed.success) return [];
    const game = parsed.data;
    if (game.homeTeamId !== LIVERPOOL_ID && game.awayTeamId !== LIVERPOOL_ID) return [];
    const paused = game.matchStatus === "PAUSED" || game.matchPeriod === "HALF_TIME";
    return [
      {
        id: `goal:${game.id}`,
        utcDate: game.kickoffUtc,
        status: paused ? "PAUSED" : game.matchStatus === "LIVE" ? "IN_PLAY" : "SCHEDULED",
        competition: { name: game.leagueName },
        homeTeam: { name: game.homeTeamName, crest: game.teamHomeBadge ?? undefined },
        awayTeam: { name: game.awayTeamName, crest: game.teamAwayBadge ?? undefined },
        score: { fullTime: { home: game.homeTeamScore, away: game.awayTeamScore }, halfTime: {} },
      },
    ];
  });
}
