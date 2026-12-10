'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

const HERO_VIDEO_SCENES = [
  '/videos/semeru-bg-scene-1.mp4',
  '/videos/semeru-bg-scene-2.mp4',
] as const;

const SCENE_DURATION_SECONDS = 7;
const CROSSFADE_LEAD_SECONDS = 1.5;
const CROSSFADE_DURATION_MS = 1500;

/**
 * Dual-layer ambient video background with mathematically seamless crossfade between 2 scenes.
 * Both videos render at 100% opacity inside a single opacity-controlled compositing wrapper so
 * total alpha never fluctuates or flashes during or after the transition.
 */
export function HeroVideoBackground() {
  const [frontIndex, setFrontIndex] = useState<0 | 1>(0);
  const [frontVisible, setFrontVisible] = useState(true);
  const [isCrossfading, setIsCrossfading] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);

  const frontIndexRef = useRef<0 | 1>(0);
  const isTransitioningRef = useRef(false);
  const cleanupTimerRef = useRef<number | null>(null);
  const rafMonitorRef = useRef<number | null>(null);
  const rafFadeRef = useRef<number | null>(null);
  const unmountedRef = useRef(false);
  const videoRefs = useRef<[HTMLVideoElement | null, HTMLVideoElement | null]>([null, null]);

  const clearCleanupTimer = useCallback(() => {
    if (cleanupTimerRef.current !== null) {
      window.clearTimeout(cleanupTimerRef.current);
      cleanupTimerRef.current = null;
    }
  }, []);

  const clearTimers = useCallback(() => {
    clearCleanupTimer();
    if (rafFadeRef.current !== null) {
      window.cancelAnimationFrame(rafFadeRef.current);
      rafFadeRef.current = null;
    }
  }, [clearCleanupTimer]);

  const pauseAndReset = useCallback((video: HTMLVideoElement | null) => {
    if (!video) {
      return;
    }
    video.pause();
    if (Math.abs(video.currentTime) > 0.05) {
      try {
        video.currentTime = 0;
      } catch {
        // Ignore if media metadata is not yet loaded
      }
    }
  }, []);

  useEffect(() => {
    unmountedRef.current = false;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPreference = () => {
      setPrefersReducedMotion(mediaQuery.matches);
    };

    syncPreference();
    mediaQuery.addEventListener('change', syncPreference);

    return () => {
      unmountedRef.current = true;
      mediaQuery.removeEventListener('change', syncPreference);
    };
  }, []);

  const triggerCrossfade = useCallback(
    (fromIndex: 0 | 1) => {
      if (prefersReducedMotion || isTransitioningRef.current || frontIndexRef.current !== fromIndex) {
        return;
      }

      const nextIndex: 0 | 1 = fromIndex === 0 ? 1 : 0;
      const prevVideo = videoRefs.current[fromIndex];
      const nextVideo = videoRefs.current[nextIndex];

      if (!nextVideo) {
        return;
      }

      isTransitioningRef.current = true;
      frontIndexRef.current = nextIndex;

      // Incoming layer mounts on top at opacity 0 while outgoing layer stays opaque (100%) underneath
      setFrontIndex(nextIndex);
      setFrontVisible(false);
      setIsCrossfading(true);

      nextVideo.muted = true;
      if (Math.abs(nextVideo.currentTime) > 0.05) {
        try {
          nextVideo.currentTime = 0;
        } catch {
          // Ignore if media metadata is not yet loaded
        }
      }

      const beginVisualFade = () => {
        if (unmountedRef.current || frontIndexRef.current !== nextIndex) {
          return;
        }

        // Wait two frames so CSS commits `opacity-0` on the top layer and the decoded frame is painted
        rafFadeRef.current = window.requestAnimationFrame(() => {
          rafFadeRef.current = window.requestAnimationFrame(() => {
            if (!unmountedRef.current && frontIndexRef.current === nextIndex) {
              setFrontVisible(true);
            }
          });
        });

        clearCleanupTimer();
        cleanupTimerRef.current = window.setTimeout(() => {
          if (unmountedRef.current) {
            return;
          }
          setIsCrossfading(false);
          pauseAndReset(prevVideo);
          isTransitioningRef.current = false;
          cleanupTimerRef.current = null;
        }, CROSSFADE_DURATION_MS + 150);
      };

      const playPromise = nextVideo.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            beginVisualFade();
          })
          .catch(() => {
            setAutoplayBlocked(true);
            isTransitioningRef.current = false;
            setIsCrossfading(false);
            setFrontVisible(true);
          });
      } else {
        beginVisualFade();
      }
    },
    [prefersReducedMotion, clearCleanupTimer, pauseAndReset],
  );

  useEffect(() => {
    const [firstVideo, secondVideo] = videoRefs.current;
    clearTimers();
    isTransitioningRef.current = false;
    frontIndexRef.current = 0;
    setFrontIndex(0);
    setFrontVisible(true);
    setIsCrossfading(false);

    if (firstVideo) {
      firstVideo.muted = true;
    }
    if (secondVideo) {
      secondVideo.muted = true;
    }

    if (prefersReducedMotion) {
      pauseAndReset(firstVideo);
      pauseAndReset(secondVideo);
      return;
    }

    pauseAndReset(secondVideo);

    if (!firstVideo) {
      return;
    }

    if (Math.abs(firstVideo.currentTime) > 0.05) {
      try {
        firstVideo.currentTime = 0;
      } catch {
        // Ignore if media metadata is not yet loaded
      }
    }

    const playPromise = firstVideo.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          setAutoplayBlocked(false);
        })
        .catch(() => {
          setAutoplayBlocked(true);
        });
    }

    return () => {
      clearTimers();
    };
  }, [prefersReducedMotion, clearTimers, pauseAndReset]);

  // Monitor playback at 60fps via rAF so each 7s scene begins crossfading cleanly at 5.5s
  useEffect(() => {
    if (prefersReducedMotion || autoplayBlocked) {
      return;
    }

    const checkPlayback = () => {
      const currentIdx = frontIndexRef.current;
      const activeVideo = videoRefs.current[currentIdx];

      if (
        activeVideo &&
        !isTransitioningRef.current &&
        !activeVideo.paused &&
        Number.isFinite(activeVideo.duration) &&
        activeVideo.duration > 0
      ) {
        const effectiveEnd = Math.min(SCENE_DURATION_SECONDS, activeVideo.duration);
        const triggerAt = Math.max(0, effectiveEnd - CROSSFADE_LEAD_SECONDS);
        if (activeVideo.currentTime >= triggerAt) {
          triggerCrossfade(currentIdx);
        }
      }

      rafMonitorRef.current = window.requestAnimationFrame(checkPlayback);
    };

    rafMonitorRef.current = window.requestAnimationFrame(checkPlayback);
    return () => {
      if (rafMonitorRef.current !== null) {
        window.cancelAnimationFrame(rafMonitorRef.current);
        rafMonitorRef.current = null;
      }
    };
  }, [prefersReducedMotion, autoplayBlocked, triggerCrossfade]);

  const handleEnded = (index: 0 | 1) => {
    if (prefersReducedMotion) {
      return;
    }

    if (index === frontIndexRef.current && !isTransitioningRef.current) {
      triggerCrossfade(index);
      return;
    }

    if (index !== frontIndexRef.current && !isCrossfading) {
      pauseAndReset(videoRefs.current[index]);
    }
  };

  return (
    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {/* Composite both 100%-opaque videos inside one opacity wrapper to prevent alpha dips or snaps */}
      <div className="absolute inset-0 isolate opacity-90 dark:opacity-75">
        {HERO_VIDEO_SCENES.map((src, idx) => {
          const sceneIndex = idx as 0 | 1;
          const isFront = frontIndex === sceneIndex;

          const layerClass = isFront
            ? `z-[2] transition-opacity ease-in-out ${
                frontVisible ? 'opacity-100' : 'opacity-0'
              }`
            : `z-[1] transition-none ${isCrossfading ? 'opacity-100' : 'opacity-0'}`;

          return (
            <video
              key={src}
              ref={(el) => {
                videoRefs.current[sceneIndex] = el;
              }}
              src={src}
              poster={sceneIndex === 0 ? '/images/hero-semeru.jpg' : undefined}
              muted
              playsInline
              preload="auto"
              onEnded={() => handleEnded(sceneIndex)}
              style={{ transitionDuration: isFront ? `${CROSSFADE_DURATION_MS}ms` : '0ms' }}
              className={`absolute inset-0 w-full h-full object-cover object-center will-change-opacity transform-gpu ${layerClass}`}
            />
          );
        })}
      </div>

      {/* Soft readability scrim preserving dark text contrast while keeping mountain video clear */}
      <div className="absolute inset-0 z-[3] bg-gradient-to-r from-white/65 via-white/15 to-transparent dark:from-[#0F1419]/75 dark:via-[#0F1419]/25 dark:to-transparent" />

      {/* Bottom vertical fade blending video seamlessly into the white partner section below */}
      <div className="absolute inset-x-0 bottom-0 z-[4] h-28 sm:h-36 bg-gradient-to-t from-[var(--surface)] via-[var(--surface)]/75 to-transparent" />
    </div>
  );
}
