import { Image } from "@unpic/react";

import { formatMatchKickoff } from "./kickoff-time";
import { getDisplayScore } from "./score";
import Form from "~/features/football/stats/form";

import type { FixtureTeamData, NextMatchData } from "~/server/soccer-api";
import type { Match } from "~/server/soccer-api/types/team-matches";

function FixtureTeam({ team, form }: { team: FixtureTeamData; form: Match[] | null }) {
  return (
    <div className="fixture-team">
      <div className="fixture-crest">
        {team.crest && <Image src={team.crest} layout="fixed" width={42} height={42} alt="" />}
      </div>
      <bdi lang="en">{team.shortName || team.name}</bdi>
      {form && (
        <div className="fixture-form" dir="ltr">
          <Form form={form} />
        </div>
      )}
    </div>
  );
}

export function NextMatchOverview({ nextMatchData }: { nextMatchData: NextMatchData }) {
  const { awayForm, homeForm, matchDetails: nextGame } = nextMatchData;
  if (!nextGame) return null;

  const isRunning = nextGame.status === "IN_PLAY" || nextGame.status === "PAUSED";
  const kickoff = nextGame.utcDate ? formatMatchKickoff(nextGame.utcDate) : null;
  const homeScore = getDisplayScore(nextGame.score, "home");
  const awayScore = getDisplayScore(nextGame.score, "away");
  return (
    <div className="fixture-overview" data-testid="next-match-overview">
      <div className="fixture-scoreboard" dir="ltr">
        <FixtureTeam team={nextGame.homeTeam} form={homeForm} />
        <div className="fixture-score">
          <span lang="en">{nextGame.competition.name}</span>
          <strong>{isRunning && homeScore != null && awayScore != null ? `${homeScore} – ${awayScore}` : "VS"}</strong>
          {isRunning ? (
            <span className="fixture-live" lang="en">
              LIVE
            </span>
          ) : null}
        </div>
        <FixtureTeam team={nextGame.awayTeam} form={awayForm} />
      </div>
      {kickoff && (
        <div className="fixture-kickoff">
          <time dateTime={nextGame.utcDate} dir="ltr">
            {kickoff}
          </time>
          <span>שעון ישראל</span>
        </div>
      )}
    </div>
  );
}
