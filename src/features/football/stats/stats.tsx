import { TeamTournamentInformation } from "./tables";

import type { League } from "~/server/soccer-api/types/league";

export function StatTable({ initialData }: { initialData: League }) {
  const league = initialData;

  if (!league?.competition) return null;

  const { id: leagueID, name: leagueName, emblem } = league.competition;
  if (!leagueID || !leagueName) return null;

  return (
    <article className="standings-card">
      <h3 className="standings-card-title">
        {emblem && <img className="size-7 object-contain" src={emblem} alt="" loading="lazy" decoding="async" />}
        <bdi lang="en">{leagueName}</bdi>
      </h3>
      <TeamTournamentInformation league={league} />
    </article>
  );
}

export function StatsTable({ leaguesData }: { leaguesData: Array<{ league: League }> }) {
  return (
    <div className="standings-grid">
      {leaguesData.map(({ league }) => (
        <StatTable key={league.competition?.id} initialData={league} />
      ))}
    </div>
  );
}
