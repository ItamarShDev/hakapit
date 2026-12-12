import { Link } from "@tanstack/react-router";
import { Image } from "@unpic/react";
import { ArrowUpLeft } from "lucide-react";

import { isSameEpisode } from "~/features/podcast/episode-identity";
import { FEED_IMAGE_SIZES } from "~/features/podcast/image-layout";
import { PlayButton } from "~/features/podcast/play-button";
import { isPodcastName, PODCASTS } from "~/features/podcast/podcasts";
import { usePlayer } from "~/layouts/player/provider";
import { toDateString } from "~/lib/format-date";
import { sanitizeContent } from "~/lib/html";
import { Button } from "~/lib/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "~/lib/ui/card";
import { cn } from "~/lib/utils";

import type { EpisodeWithPodcast } from "~/features/podcast/types";

export function EpisodeCard({
  episode,
  className,
  contentClassName,
  priority = false,
  imageKey,
  imageSizes = FEED_IMAGE_SIZES,
}: {
  episode?: EpisodeWithPodcast;
  contentClassName?: React.HTMLAttributes<HTMLDivElement>["className"];
  priority?: boolean;
  imageKey?: string;
  imageSizes?: string;
} & React.HTMLAttributes<HTMLDivElement>) {
  const isoDate = toDateString(episode?.publishedAt ? new Date(episode.publishedAt) : null);
  const playerProps = usePlayer();
  if (!episode) return null;
  const name = episode.podcast?.name;
  const podcast = name && isPodcastName(name) ? name : "hakapit";
  const isPlaying = playerProps?.isPlaying && isSameEpisode(playerProps.currentlyPlaying, episode);
  const episodeLink =
    episode.episodeNumber > 0
      ? ({ to: "/$podcast/episodes/$id", params: { podcast, id: String(episode.episodeNumber) } } as const)
      : null;

  return (
    <Card className={cn("episode-card", className)} data-image-key={imageKey}>
      <CardHeader className="episode-card-header">
        <Image
          src={episode.imageUrl || PODCASTS[podcast].imageUrl}
          alt=""
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : undefined}
          sizes={imageSizes}
          className="episode-card-cover"
          layout="fullWidth"
          unstyled
        />
        <div className="episode-card-heading">
          {isoDate && <CardDescription className="episode-card-date">{isoDate}</CardDescription>}
          <CardTitle className="episode-card-title">
            {episodeLink ? (
              <Link {...episodeLink} preload="intent">
                {episode.title}
              </Link>
            ) : (
              episode.title
            )}
          </CardTitle>
        </div>
      </CardHeader>
      {episode.htmlDescription && (
        <CardContent className={cn("episode-card-excerpt", contentClassName)}>
          <div
            className="card-content"
            dangerouslySetInnerHTML={{ __html: sanitizeContent(episode.htmlDescription) }}
          />
        </CardContent>
      )}
      <CardFooter className="episode-card-footer">
        {playerProps ? (
          <Button
            aria-label={`${isPlaying ? "השהה פרק" : "הפעל פרק"}: ${episode.title}`}
            className="matchday-button matchday-button-red"
            onClick={() => playerProps.setCurrentlyPlaying(episode)}
          >
            <div className="flex items-center justify-center gap-2">
              <PlayButton episode={episode} size="sm" />
              {isPlaying ? "השהה" : "נגן פרק"}
            </div>
          </Button>
        ) : (
          <audio className="audio" controls src={episode.audioUrl}>
            <track kind="captions" />
          </audio>
        )}
        {episodeLink && (
          <Link {...episodeLink} className="matchday-text-link" aria-label={`לפרק המלא: ${episode.title}`}>
            לפרק המלא
            <ArrowUpLeft size={16} aria-hidden="true" />
          </Link>
        )}
      </CardFooter>
    </Card>
  );
}
