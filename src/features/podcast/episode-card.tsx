import { Link } from "@tanstack/react-router";
import { Image } from "@unpic/react";
import { Headphones } from "lucide-react";

import { isSameEpisode } from "~/features/podcast/episode-identity";
import { FEED_COVER_SIZE, FEED_IMAGE_SIZES } from "~/features/podcast/image-layout";
import { PlayButton } from "~/features/podcast/play-button";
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
  const podcast = episode?.podcast?.name || "hakapit";
  const episodeNumber = episode?.episodeNumber;
  const isCurrentEpisode = isSameEpisode(playerProps?.currentlyPlaying, episode);
  const playbackLabel = isCurrentEpisode ? "הפרק מתנגן" : "הפעל פרק";

  return (
    <Card className={cn("episode-card", className)} data-image-key={imageKey}>
      <CardHeader className="episode-card-header">
        {episode?.imageUrl ? (
          <Image
            src={episode?.imageUrl}
            alt=""
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            sizes={imageSizes}
            className="episode-card-cover"
            layout="fixed"
            width={FEED_COVER_SIZE}
            height={FEED_COVER_SIZE}
          />
        ) : (
          <div className="episode-card-cover episode-cover-fallback">
            <Headphones size={24} aria-hidden="true" />
          </div>
        )}
        <div className="min-w-0">
          <CardDescription className="episode-card-date">{isoDate}</CardDescription>
          <CardTitle className="episode-card-title">
            <Link to="/$podcast/episodes/$id" params={{ podcast, id: String(episodeNumber) }}>
              {episode?.title}
            </Link>
          </CardTitle>
        </div>
      </CardHeader>
      {episode?.htmlDescription && (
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
            disabled={isCurrentEpisode}
            aria-label={`${playbackLabel}: ${episode?.title ?? "פרק"}`}
            className="matchday-button matchday-button-red"
            onClick={() => playerProps.setCurrentlyPlaying(episode)}
          >
            <div className="flex items-center justify-center gap-2">
              {episode && <PlayButton episode={episode} size="sm" />}
              {isCurrentEpisode ? "מנגן כרגע" : "נגן פרק"}
            </div>
          </Button>
        ) : (
          <audio className="audio" controls src={episode?.audioUrl}>
            <track kind="captions" />
          </audio>
        )}
      </CardFooter>
    </Card>
  );
}
