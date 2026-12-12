import { Link } from "@tanstack/react-router";
import { AudioLines, X } from "lucide-react";
import { createContext, forwardRef, useCallback, useContext, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { toast } from "sonner";

import { isPodcastName, PODCASTS } from "~/features/podcast/podcasts";
import { Button } from "~/lib/ui/button";
import { Toaster } from "~/lib/ui/sonner";

import type { Episode } from "~/features/podcast/types";

type PlayerContextType = {
  currentlyPlaying: Episode | undefined;
  setCurrentlyPlaying: (episode?: Episode) => void;
  isPlaying: boolean;
  playerHeight: number;
};

const PlayerContext = createContext<PlayerContextType | null>(null);
const Player = forwardRef(function Player(
  {
    episode,
    closePlayer,
    containerRef,
    onPlayStateChange,
  }: {
    episode: Episode | undefined;
    closePlayer: () => void;
    containerRef: React.Ref<HTMLDivElement>;
    onPlayStateChange: (playing: boolean) => void;
  },
  ref: React.ForwardedRef<HTMLAudioElement>,
) {
  const showError = useCallback(() => {
    closePlayer();
    toast.error("הניגון נכשל", { description: "סביר להניח שנחסמת על ידי השירות" });
  }, [closePlayer]);
  const name = episode?.podcast?.name;
  const podcast = name && isPodcastName(name) ? name : "hakapit";

  return (
    <div ref={containerRef} className="episode-player" data-podcast={podcast} hidden={!episode}>
      <section className="episode-player-inner" aria-label="נגן הפודקאסט">
        <div className="episode-player-identity">
          {episode && <img src={episode.imageUrl || PODCASTS[podcast].imageUrl} alt="" width={48} height={48} />}
          <div className="episode-player-copy">
            <p>
              <AudioLines size={15} aria-hidden="true" />
              {PODCASTS[podcast].title}
            </p>
            {episode && episode.episodeNumber > 0 ? (
              <Link
                to="/$podcast/episodes/$id"
                params={{ podcast, id: String(episode.episodeNumber) }}
                className="episode-player-title"
              >
                {episode.title}
              </Link>
            ) : (
              <span className="episode-player-title">{episode?.title}</span>
            )}
          </div>
        </div>
        <audio
          ref={ref}
          className="episode-player-controls"
          aria-label="בקרי השמעת הפרק"
          controls
          preload="metadata"
          src={episode?.audioUrl}
          onPlaying={() => onPlayStateChange(true)}
          onPause={() => onPlayStateChange(false)}
          onEnded={() => onPlayStateChange(false)}
          onError={showError}
        >
          <track kind="captions" />
        </audio>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="episode-player-close"
          aria-label="סגור נגן"
          onClick={closePlayer}
        >
          <X size={20} aria-hidden="true" />
        </Button>
      </section>
    </div>
  );
});

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const [currentlyPlaying, setCurrentlyPlaying] = useState<Episode | undefined>(undefined);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playerHeight, setPlayerHeight] = useState(0);
  const ref = useRef<HTMLAudioElement | null>(null);
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const closePlayer = useCallback(() => {
    ref.current?.pause();
    setIsPlaying(false);
    setCurrentlyPlaying(undefined);
  }, []);

  const setCurrentEpisode = useCallback(
    (episode?: Episode) => {
      if (!episode?.audioUrl) {
        closePlayer();
        return;
      }
      const audio = ref.current;
      if (!audio) return;
      if (episode.audioUrl === currentlyPlaying?.audioUrl && !audio.paused) {
        audio.pause();
        return;
      }
      if (episode.audioUrl !== currentlyPlaying?.audioUrl) {
        audio.pause();
        // Commit the media source before play() so it can use this click's activation.
        flushSync(() => {
          setIsPlaying(false);
          setCurrentlyPlaying(episode);
        });
      }
      void audio.play().catch(() => undefined);
    },
    [closePlayer, currentlyPlaying?.audioUrl],
  );
  useEffect(() => {
    const element = playerContainerRef.current;
    if (!element || typeof ResizeObserver === "undefined") return;

    const updateHeight = () => setPlayerHeight(element.getBoundingClientRect().height);
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(element);
    return () => observer.disconnect();
  }, [currentlyPlaying]);
  return (
    <PlayerContext.Provider
      value={{ currentlyPlaying, setCurrentlyPlaying: setCurrentEpisode, isPlaying, playerHeight }}
    >
      <div style={{ marginBottom: playerHeight > 0 ? `${playerHeight}px` : undefined }}>{children}</div>
      <Player
        episode={currentlyPlaying}
        ref={ref}
        closePlayer={closePlayer}
        containerRef={playerContainerRef}
        onPlayStateChange={setIsPlaying}
      />
      <Toaster richColors closeButton dir="rtl" />
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  return useContext(PlayerContext);
}
