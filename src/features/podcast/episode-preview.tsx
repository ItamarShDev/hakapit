import { Link } from "@tanstack/react-router";
import { Image } from "@unpic/react";

import { isSameEpisode } from "~/features/podcast/episode-identity";
import { LATEST_IMAGE_SIZES } from "~/features/podcast/image-layout";
import { PlayButton } from "~/features/podcast/play-button";
import { usePlayer } from "~/layouts/player/provider";
import { toDateString } from "~/lib/format-date";
import { Button } from "~/lib/ui/button";

import type { EpisodeWithPodcast } from "~/features/podcast/types";

export function LatestEpisodePlaybackControl({ episode }: { episode: EpisodeWithPodcast }) {
  const playerProps = usePlayer();
  const isCurrentEpisode = isSameEpisode(playerProps?.currentlyPlaying, episode);
  const playbackAction = isCurrentEpisode && playerProps?.isPlaying ? "השהה" : "הפעל";

  if (!playerProps) return null;

  return (
    <Button
      type="button"
      aria-label={`${playbackAction} פרק: ${episode.title}`}
      className="latest-playback relative overflow-hidden"
      onClick={() => playerProps.setCurrentlyPlaying(episode)}
    >
      {episode.imageUrl && (
        <div className="absolute inset-0 overflow-hidden z-0">
          <Image
            src={episode.imageUrl}
            alt=""
            loading="eager"
            fetchPriority="high"
            sizes={LATEST_IMAGE_SIZES}
            className="size-full brightness-55 object-cover"
            layout="fullWidth"
          />
        </div>
      )}
      <PlayButton episode={episode} size="md" />
    </Button>
  );
}

export function LastEpisodeCardPreview({ episode }: { episode: EpisodeWithPodcast }) {
  const isoDate = toDateString(episode?.publishedAt ? new Date(episode.publishedAt) : null);
  const podcast = episode?.podcast?.name || "hakapit";
  const episodeNumber = episode?.episodeNumber;

  return (
    <div className="latest-preview">
      <LatestEpisodePlaybackControl episode={episode} />
      <div className="min-w-0">
        <Link
          preload="intent"
          className="latest-preview-title"
          {...(episodeNumber > 0
            ? { to: "/$podcast/episodes/$id", params: { podcast, id: String(episodeNumber) } }
            : { to: "/$podcast/latest", params: { podcast } })}
        >
          {episode?.title}
        </Link>
        {isoDate && <p className="latest-preview-date">{isoDate}</p>}
      </div>
    </div>
  );
}
