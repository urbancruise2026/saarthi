import { useEffect, type RefObject } from "react";
import axiosInstance from "@/utils/axiosInstance";

type Range = [number, number];

// crypto.randomUUID sirf https / localhost par chalta hai, isliye fallback
const makeSessionId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
};

export function useVideoTracking(
  videoRef: RefObject<HTMLVideoElement | null>,
  moduleId: number,
  enabled: boolean,
  src: string, // video element remount ho to effect dobara chale
) {
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !enabled) return;

    const sessionId = makeSessionId();
    const url = `/training-modules/${moduleId}/progress`;

    const pending: Range[] = [];
    let seg: { start: number; end: number } | null = null;
    let lastTime = 0;
    let skipCount = 0;
    let skippedSeconds = 0;
    let seekBackCount = 0;
    let maxRate = 1;
    let ignoreSeek = false;
    let seekFrom: number | null = null; // drag kahan se shuru hua
    let seekTimer: ReturnType<typeof setTimeout> | undefined;
    let playTime = 0;
    let playStartedAt: number | null = null;
    let mutedTime = 0;
    let isMuted = v.muted || v.volume === 0;

    const commitSeek = () => {
      if (seekFrom === null) return;
      const jump = v.currentTime - seekFrom;
      seekFrom = null;
      if (jump > 2) {
        skipCount += 1;
        skippedSeconds += jump;
      } else if (jump < -2) {
        seekBackCount += 1;
      }
    };

    const closeSegment = () => {
      if (seg && seg.end - seg.start > 0.5) pending.push([seg.start, seg.end]);
      seg = null;
    };

    const collectPlayTime = () => {
      if (playStartedAt !== null) {
        const now = Date.now();
        const delta = (now - playStartedAt) / 1000;
        playTime += delta;
        if (isMuted) mutedTime += delta;
        playStartedAt = now;
      }
    };

    const flush = (unloading = false) => {
      if (unloading) commitSeek();
      // chalte hue segment ko bhi bhej do, lekin jaari rakho
      const live = seg && !v.paused ? { ...seg } : null;
      if (seg && seg.end - seg.start > 0.5) {
        pending.push([seg.start, seg.end]);
        seg = { start: seg.end, end: seg.end };
      } else if (!live) {
        seg = null;
      }

      collectPlayTime();

      if (!pending.length && !skipCount && !seekBackCount) return;
      if (!Number.isFinite(v.duration)) return;

      const payload = {
        sessionId,
        duration: v.duration,
        ranges: pending.splice(0),
        lastPosition: v.currentTime,
        skipCount,
        skippedSeconds,
        seekBackCount,
        maxPlaybackRate: maxRate,
        wallClockSeconds: playTime,
        mutedSeconds: mutedTime,
      };
      skipCount = 0;
      skippedSeconds = 0;
      seekBackCount = 0;
      playTime = 0;
      mutedTime = 0;

      if (unloading) {
        // tab band hone par bhi request puri ho
        fetch(`${axiosInstance.defaults.baseURL}${url}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          keepalive: true,
          credentials: "include", // cookie auth; Bearer token ho to header add karein
        }).catch(() => {});
      } else {
        axiosInstance.put(url, payload).catch(() => {});
      }
    };

    // ---- Resume ----
    const onLoadedMetadata = async () => {
      try {
        const res = await axiosInstance.get(url);
        const last = Number(res.data?.data?.lastPosition ?? 0);
        if (last > 3 && last < v.duration - 5) {
          ignoreSeek = true;
          v.currentTime = last;
        }
      } catch {
        /* resume fail ho to bhi video chalegi */
      }
    };

    const onPlay = () => {
      seg = { start: v.currentTime, end: v.currentTime };
      lastTime = v.currentTime;
      playStartedAt = Date.now();
    };

    const onTimeUpdate = () => {
      if (v.seeking) return;
      maxRate = Math.max(maxRate, v.playbackRate);
      if (seg && !v.paused) seg.end = v.currentTime;
      lastTime = v.currentTime;
    };

    const onSeeking = () => {
      clearTimeout(seekTimer);
      closeSegment();
      if (ignoreSeek) return; // resume wala seek, skip nahi
      if (seekFrom === null) seekFrom = lastTime;
    };

    const onSeeked = () => {
      ignoreSeek = false;
      lastTime = v.currentTime;
      if (!v.paused) seg = { start: v.currentTime, end: v.currentTime };
      clearTimeout(seekTimer);
      seekTimer = setTimeout(commitSeek, 800); // drag rukne ka wait
    };

    const onVolumeChange = () => {
      collectPlayTime(); // pehle purani state ka time jodo
      isMuted = v.muted || v.volume === 0;
    };

    const onPauseOrEnd = () => {
      closeSegment();
      collectPlayTime();
      playStartedAt = null;
      flush();
    };

    const onHidden = () => {
      if (document.visibilityState !== "hidden") return;
      if (!v.paused) {
        v.pause();
      } else {
        flush(true);
      }
    };
    const onPageHide = () => flush(true);

    v.addEventListener("loadedmetadata", onLoadedMetadata);
    v.addEventListener("play", onPlay);
    v.addEventListener("timeupdate", onTimeUpdate);
    v.addEventListener("seeking", onSeeking);
    v.addEventListener("seeked", onSeeked);
    v.addEventListener("volumechange", onVolumeChange);
    v.addEventListener("pause", onPauseOrEnd);
    v.addEventListener("ended", onPauseOrEnd);
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("pagehide", onPageHide);

    const timer = setInterval(() => flush(), 15000); // heartbeat

    return () => {
      clearInterval(timer);
      clearTimeout(seekTimer);
      closeSegment();
      flush(true);
      v.removeEventListener("loadedmetadata", onLoadedMetadata);
      v.removeEventListener("play", onPlay);
      v.removeEventListener("timeupdate", onTimeUpdate);
      v.removeEventListener("seeking", onSeeking);
      v.removeEventListener("seeked", onSeeked);
      v.removeEventListener("volumechange", onVolumeChange);
      v.removeEventListener("pause", onPauseOrEnd);
      v.removeEventListener("ended", onPauseOrEnd);
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [videoRef, moduleId, enabled, src]);
}
