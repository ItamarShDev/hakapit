import { Link } from "@tanstack/react-router";
import { Image } from "@unpic/react";
import { ArrowRight, Headphones } from "lucide-react";

import { DETAIL_IMAGE_SIZES } from "~/features/podcast/image-layout";
import { PODCASTS } from "~/features/podcast/podcasts";
import { toDateString } from "~/lib/format-date";
import { sanitizeContent } from "~/lib/html";

import type { PodcastName } from "~/features/podcast/podcasts";
import type { Episode as EpisodeData } from "~/features/podcast/types";

export default function Episode({ data, podcast }: { data: EpisodeData | null; podcast: PodcastName }) {
  const published = data?.publishedAt ? toDateString(new Date(data.publishedAt)) : null;
  const description = data?.htmlDescription || data?.description;

  return (
    <section className="episode-detail">
      <Link className="matchday-text-link episode-back" to="/$podcast" params={{ podcast }}>
        <ArrowRight size={18} aria-hidden="true" />
        חזרה לארכיון
      </Link>
      {data ? (
        <div className="episode-detail-grid">
          <Image
            src={data.imageUrl || PODCASTS[podcast].imageUrl}
            className="episode-detail-art"
            alt=""
            sizes={DETAIL_IMAGE_SIZES}
            width={768}
            height={768}
            priority
          />
          <div className="episode-detail-copy">
            <p className="matchday-kicker">
              {PODCASTS[podcast].title}
              {published && ` / ${published}`}
            </p>
            <h1>{data.title}</h1>
            {data.audioUrl && (
              <div className="episode-detail-audio">
                <p id="episode-audio-label">
                  <Headphones size={19} aria-hidden="true" /> האזנה לפרק
                </p>
                <audio
                  aria-labelledby="episode-audio-label"
                  className="audio"
                  controls
                  preload="metadata"
                  src={data.audioUrl}
                >
                  <track kind="captions" />
                </audio>
              </div>
            )}
            {description && (
              <div
                className="episode-detail-description"
                dangerouslySetInnerHTML={{ __html: sanitizeContent(description) }}
              />
            )}
          </div>
        </div>
      ) : (
        <h1>הפרק אינו זמין כרגע</h1>
      )}
    </section>
  );
}
