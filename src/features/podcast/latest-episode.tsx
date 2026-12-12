import { LastEpisodeCardPreview } from "~/features/podcast/episode-preview";
import { useLatestEpisode } from "~/features/podcast/use-podcasts";

import type { PodcastName } from "~/features/podcast/podcasts";
import type { Episode } from "~/features/podcast/types";

export function resolveLatestEpisode(liveEpisode: Episode | null | undefined, initialEpisode?: Episode | null) {
  return liveEpisode === undefined ? initialEpisode : liveEpisode;
}

export function LatestEpisode({ podcast, initialEpisode }: { podcast: PodcastName; initialEpisode?: Episode | null }) {
  const liveEpisode = useLatestEpisode(podcast);
  const episode = resolveLatestEpisode(liveEpisode, initialEpisode);

  if (episode === undefined) {
    return (
      <p className="matchday-empty" role="status">
        טוען פרק…
      </p>
    );
  }

  if (!episode) {
    return <p className="matchday-empty">אין פרק זמין כרגע.</p>;
  }

  return <LastEpisodeCardPreview episode={{ ...episode, podcast: { name: podcast } }} />;
}
