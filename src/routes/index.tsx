import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpLeft, AudioLines, Goal, Trophy } from "lucide-react";

import { FloatingChat } from "~/features/chat/floating-chat";
import { MatchdayHero } from "~/features/football/matchday-hero";
import { NextMatchOverview } from "~/features/football/next-match";
import { RecentTransfers } from "~/features/football/recent-transfers";
import { StatsTable } from "~/features/football/stats/stats";
import { Trophies } from "~/features/football/stats/trophies";
import { LatestEpisode } from "~/features/podcast/latest-episode";
import { ConvexBoundary } from "~/integrations/convex/convex-boundary";
import { isConvexAvailable } from "~/lib/convex-url";
import { loadHomeSnapshot } from "~/lib/home-snapshot";
import { pageHead, SITE_TITLE, SITE_URL } from "~/lib/seo";
import { fetchUpdatedLatestEpisode } from "~/server/podcasts";
import { getSoccerSnapshot } from "~/server/soccer-api";
import { getTransfersSnapshot } from "~/server/transfers";

import type { Episode } from "~/features/podcast/types";

async function getLatestEpisodeSnapshot(): Promise<Episode | null> {
  return await fetchUpdatedLatestEpisode("hakapit");
}

export const Route = createFileRoute("/")({
  component: Home,
  loader: async () => {
    return loadHomeSnapshot({
      snapshot: getSoccerSnapshot,
      transfers: getTransfersSnapshot,
      latestEpisode: getLatestEpisodeSnapshot,
    });
  },
  head: () =>
    pageHead({
      title: SITE_TITLE,
      description: "דף הבית של משפחת הכפית",
      image: `${SITE_URL}/matchday-hero.webp`,
      path: "/",
    }),
});

const useSoccerSnapshot = (initialSnapshot: Awaited<ReturnType<typeof getSoccerSnapshot>> | null) => {
  return useQuery({
    queryKey: ["soccerSnapshot"],
    queryFn: () => getSoccerSnapshot(),
    staleTime: 10 * 60 * 1000,
    refetchOnWindowFocus: true,
    initialData: initialSnapshot ?? undefined,
    initialDataUpdatedAt: Date.now(),
  });
};

function Home() {
  const { snapshot: initialSnapshot, transfers, latestEpisode } = Route.useLoaderData();
  const convexEnabled = isConvexAvailable();

  const { data: soccerSnapshot, isLoading: snapshotLoading } = useSoccerSnapshot(initialSnapshot);
  const leaguesData = soccerSnapshot?.leaguesData ?? [];
  const nextMatchData = soccerSnapshot?.nextMatchData ?? undefined;

  return (
    <div className="matchday-home">
      <MatchdayHero />
      <section className="matchday-trophies" aria-labelledby="trophies-title">
        <div className="matchday-panel-heading">
          <Trophy size={21} aria-hidden="true" />
          <h2 id="trophies-title">ארון הגביעים</h2>
        </div>
        <Trophies />
      </section>
      <div id="matchday" className="matchday-section-heading">
        <div>
          <div className="matchday-kicker" dir="ltr" lang="en">
            <span /> MATCHDAY
          </div>
          <h2>מרכז המשחקים</h2>
        </div>
      </div>
      <div className="matchday-grid">
        <section className="matchday-panel matchday-fixture" aria-labelledby="fixture-title">
          <div className="matchday-panel-heading">
            <Goal size={22} aria-hidden="true" />
            <h3 id="fixture-title">
              {nextMatchData?.matchDetails?.status === "IN_PLAY" || nextMatchData?.matchDetails?.status === "PAUSED"
                ? "עכשיו במגרש"
                : "המשחק הבא בסיקור שלנו"}
            </h3>
          </div>
          {nextMatchData?.matchDetails ? (
            <NextMatchOverview nextMatchData={nextMatchData} />
          ) : (
            <p className="matchday-empty" role="status">
              {snapshotLoading ? "טוען את פרטי המשחק…" : "אין פרטי משחק זמינים כרגע."}
            </p>
          )}
          <a href="https://www.liverpoolfc.com/matches/mens-team/fixtures" className="matchday-text-link">
            ללוח המשחקים הרשמי של ליברפול <ArrowUpLeft size={16} aria-hidden="true" />
          </a>
        </section>
        <section className="matchday-panel matchday-latest" aria-labelledby="latest-episode-title">
          <div className="matchday-panel-heading">
            <AudioLines size={21} aria-hidden="true" />
            <h3 id="latest-episode-title">הפרק האחרון</h3>
          </div>
          {convexEnabled ? (
            <ConvexBoundary fallback={<p className="matchday-empty">לא ניתן לטעון את הפרק כרגע.</p>}>
              <LatestEpisode podcast="hakapit" initialEpisode={latestEpisode} />
            </ConvexBoundary>
          ) : (
            <p className="matchday-empty">אין פרק זמין כרגע.</p>
          )}
          <Link to="/$podcast" params={{ podcast: "hakapit" }} className="matchday-text-link">
            ארכיון הפרקים <ArrowUpLeft size={16} aria-hidden="true" />
          </Link>
        </section>
      </div>
      <section className="matchday-standings" aria-labelledby="standings-title">
        <div className="matchday-section-heading">
          <div>
            <div className="matchday-kicker" dir="ltr" lang="en">
              <span /> THE SEASON
            </div>
            <h2 id="standings-title">טבלאות ומפעלים</h2>
          </div>
        </div>
        {leaguesData.length > 0 ? (
          <StatsTable leaguesData={leaguesData} />
        ) : (
          <p className="matchday-empty" role="status">
            {snapshotLoading ? "טוען טבלאות…" : "אין נתוני טבלה זמינים כרגע."}
          </p>
        )}
      </section>
      {convexEnabled && (
        <section className="matchday-panel matchday-transfers" aria-label="העברות אחרונות">
          <ConvexBoundary fallback={<p className="matchday-empty">לא ניתן לטעון העברות כרגע.</p>}>
            <RecentTransfers initialTransfers={transfers ?? undefined} />
          </ConvexBoundary>
        </section>
      )}
      <FloatingChat />
    </div>
  );
}
