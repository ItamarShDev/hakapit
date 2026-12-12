import { Pause, Play, RotateCcw, RotateCw, Volume2, VolumeX } from "lucide-react";
import { useState } from "react";

import type { RefObject } from "react";

function clock(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const remainder = Math.floor(seconds % 60);
  const pair = (value: number) => String(value).padStart(2, "0");
  return `${hours ? `${hours}:${pair(minutes)}` : minutes}:${pair(remainder)}`;
}

export function PlayerControls({
  audio,
  src,
  playing,
  onToggle,
  onPlayingChange,
  onError,
}: {
  src?: string;
  playing: boolean;
  onToggle: () => void;
  audio: RefObject<HTMLAudioElement | null>;
  onPlayingChange: (playing: boolean) => void;
  onError: () => void;
}) {
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);

  function seek(position: number) {
    if (audio.current && duration) {
      audio.current.currentTime = Math.max(0, Math.min(position, duration));
    }
  }

  return (
    <div className="episode-player-controls" dir="ltr">
      <audio
        ref={audio}
        preload="metadata"
        src={src}
        onPlaying={() => onPlayingChange(true)}
        onPause={() => onPlayingChange(false)}
        onEnded={() => onPlayingChange(false)}
        onError={onError}
        onEmptied={() => {
          setDuration(0);
          setElapsed(0);
        }}
        onDurationChange={({ currentTarget }) => {
          setDuration(Number.isFinite(currentTarget.duration) ? currentTarget.duration : 0);
        }}
        onTimeUpdate={({ currentTarget }) => setElapsed(currentTarget.currentTime)}
        onRateChange={({ currentTarget }) => setSpeed(currentTarget.playbackRate)}
        onVolumeChange={({ currentTarget }) => {
          setMuted(currentTarget.muted);
          setVolume(currentTarget.volume);
        }}
      >
        <track kind="captions" />
      </audio>
      <div className="player-transport">
        <button type="button" aria-label="חזרה 10 שניות" disabled={!duration} onClick={() => seek(elapsed - 10)}>
          <RotateCcw aria-hidden="true" size={26} />
          <span aria-hidden="true">10</span>
        </button>
        <button type="button" aria-label={playing ? "השהה" : "הפעל"} className="player-toggle" onClick={onToggle}>
          {playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
        </button>
        <button type="button" aria-label="קדימה 10 שניות" disabled={!duration} onClick={() => seek(elapsed + 10)}>
          <RotateCw aria-hidden="true" size={26} />
          <span aria-hidden="true">10</span>
        </button>
      </div>
      <div className="player-timeline">
        <span>{clock(elapsed)}</span>
        <input
          type="range"
          aria-label="מיקום בפרק"
          aria-valuetext={clock(elapsed)}
          min={0}
          max={duration}
          step={1}
          value={Math.floor(elapsed)}
          disabled={!duration}
          onChange={(event) => seek(event.currentTarget.valueAsNumber)}
        />
        <span>{duration ? clock(duration) : "–:––"}</span>
      </div>
      <select
        aria-label="מהירות השמעה"
        value={speed}
        onChange={(event) => {
          if (audio.current) {
            audio.current.defaultPlaybackRate = Number(event.target.value);
            audio.current.playbackRate = Number(event.target.value);
          }
        }}
      >
        {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((rate) => (
          <option key={rate} value={rate}>
            {rate}×
          </option>
        ))}
      </select>
      <div className="player-volume">
        <button
          type="button"
          aria-label={muted ? "ביטול השתקה" : "השתק"}
          onClick={() => {
            if (audio.current) audio.current.muted = !muted;
          }}
        >
          {muted || !volume ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
        <input
          type="range"
          aria-label="עוצמת קול"
          min={0}
          max={1}
          step={0.01}
          value={muted ? 0 : volume}
          onChange={(event) => {
            if (audio.current) {
              audio.current.muted = false;
              audio.current.volume = event.currentTarget.valueAsNumber;
            }
          }}
        />
      </div>
    </div>
  );
}
