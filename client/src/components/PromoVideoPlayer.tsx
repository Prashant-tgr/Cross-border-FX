'use client';

import { useRef, useState } from 'react';
import { Play } from 'lucide-react';

export function PromoVideoPlayer() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  const startPlayback = async () => {
    const video = videoRef.current;
    if (!video) return;

    setStarted(true);
    try {
      await video.play();
    } catch {
      setStarted(false);
    }
  };

  return (
    <div className="relative overflow-hidden rounded-xl bg-slate-950">
      <video
        ref={videoRef}
        className="aspect-video w-full bg-slate-950 object-contain"
        preload="metadata"
        controls={started}
        playsInline
        poster="/cfx-logo.png"
        onPause={() => {
          if (videoRef.current?.ended) setStarted(false);
        }}
        onEnded={() => setStarted(false)}
      >
        <source src="/CFX_pitch_video_v2_captions.webm" type="video/webm" />
        <source src="/CFX_pitch_video_v2_captions.mp4" type="video/mp4" />
        Your browser does not support HTML5 video playback.
      </video>
      {!started && (
        <button
          type="button"
          onClick={startPlayback}
          className="absolute inset-0 flex items-center justify-center bg-slate-950/20 text-white"
          aria-label="Play Cross-Border FX promotional video"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full border border-emerald-300/60 bg-emerald-500 text-slate-950 shadow-xl transition hover:bg-emerald-400">
            <Play className="h-7 w-7 fill-current" aria-hidden="true" />
          </span>
        </button>
      )}
    </div>
  );
}
