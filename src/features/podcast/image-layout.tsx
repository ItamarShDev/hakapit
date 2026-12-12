import { useEffect, useMemo, useRef, useState } from "react";

import type { EpisodeWithPodcast } from "~/features/podcast/types";

export const FEED_IMAGE_SIZES = "(min-width: 84rem) 26rem, (min-width: 70rem) 31vw, (min-width: 46rem) 46vw, 94vw";
export const FEED_LAZY_IMAGE_SIZES = `auto, ${FEED_IMAGE_SIZES}`;

export const LATEST_IMAGE_SIZES = "84px";
export const DETAIL_IMAGE_SIZES = "(min-width: 1088px) 395px, (min-width: 768px) 34vw, calc(100vw - 32px)";

export function getEpisodeImageKey(episode: EpisodeWithPodcast, index = 0) {
  return String(episode._id ?? episode.guid ?? episode.episodeNumber ?? index);
}

export function useAdaptiveImageLayout(episodes: EpisodeWithPodcast[]) {
  const gridRef = useRef<HTMLDivElement>(null);
  const keys = useMemo(() => episodes.map((episode, index) => getEpisodeImageKey(episode, index)), [episodes]);
  const keySignature = keys.join("\u001f");
  const [priorityKeys, setPriorityKeys] = useState<Set<string>>(() => new Set(keys.slice(0, 1)));
  const [cardWidth, setCardWidth] = useState<number | null>(null);

  useEffect(() => {
    setPriorityKeys((current) => {
      const next = new Set(keys.slice(0, 1));
      return current.size === next.size && [...current].every((key) => next.has(key)) ? current : next;
    });
    setCardWidth((current) => (current === null ? current : null));

    const grid = gridRef.current;
    if (!grid) return;

    const cards = Array.from(grid.querySelectorAll<HTMLElement>("[data-image-key]"));
    const promote = (elements: HTMLElement[]) => {
      const visibleKeys = elements
        .map((element) => element.dataset.imageKey)
        .filter((key): key is string => Boolean(key));
      if (!visibleKeys.length) return;
      setPriorityKeys((current) => {
        const next = new Set(current);
        visibleKeys.forEach((key) => next.add(key));
        return next.size === current.size ? current : next;
      });
    };

    const measureCard = () => {
      const cover = cards[0]?.querySelector(".episode-card-cover") ?? cards[0];
      const width = cover?.getBoundingClientRect().width ?? 0;
      if (width > 0) {
        setCardWidth((current) => (current === Math.round(width) ? current : Math.round(width)));
      }
    };

    measureCard();

    const intersectionObserver =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(
            (entries) => {
              promote(entries.filter((entry) => entry.isIntersecting).map((entry) => entry.target as HTMLElement));
            },
            { rootMargin: "0px" },
          );
    if (cards[0]) {
      intersectionObserver?.observe(cards[0]);
    }
    cards.slice(1).forEach((card) => intersectionObserver?.observe(card));

    const resizeObserver =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            measureCard();
          });
    resizeObserver?.observe(grid);
    if (cards[0]) resizeObserver?.observe(cards[0]);

    return () => {
      intersectionObserver?.disconnect();
      resizeObserver?.disconnect();
    };
  }, [keySignature]);

  return {
    gridRef,
    imageSizes: cardWidth ? `${cardWidth}px` : FEED_IMAGE_SIZES,
    priorityKeys,
  };
}
