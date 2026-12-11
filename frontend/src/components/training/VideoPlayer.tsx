import { useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { playableVideoUrl, videoPoster } from "./utils";
import { useVideoTracking } from "./useVideoTracking";

export default function VideoPlayer({
  url,
  moduleId,
  track = false,
}: {
  url: string;
  moduleId?: number;
  track?: boolean;
}) {
  const [src, setSrc] = useState(url);
  const [failed, setFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useVideoTracking(
    videoRef,
    moduleId ?? 0,
    track && !!moduleId && !failed,
    src,
  );

  const handleError = () => {
    const fallback = playableVideoUrl(url);
    if (src !== fallback) setSrc(fallback);
    else setFailed(true);
  };

  if (failed) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 bg-slate-900 px-4 text-center text-white">
        <AlertTriangle size={28} className="text-amber-400" />
        <p className="text-sm font-semibold">Video play nahi ho paayi.</p>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="text-xs font-bold text-sky-300 underline"
        >
          Naye tab me kholein
        </a>
      </div>
    );
  }

  return (
    <video
      ref={videoRef}
      key={src}
      src={src}
      poster={videoPoster(url)}
      controls
      playsInline
      preload="metadata"
      onError={handleError}
      className="aspect-video w-full bg-black"
    />
  );
}
