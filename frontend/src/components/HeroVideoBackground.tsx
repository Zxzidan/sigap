'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

const HERO_VIDEO_SCENES = [
  '/videos/semeru-bg-scene-1.mp4',
  '/videos/semeru-bg-scene-2.mp4',
] as const;

const SCENE_DURATION_SECONDS = 6;
const CROSSFADE_LEAD_SECONDS = 1.6;
const CROSSFADE_DURATION_MS = 1500;

type VideoWithFrameCallback = HTMLVideoElement & {
  requestVideoFrameCallback?: (callback: () => void) => number;
  cancelVideoFrameCallback?: (handle: number) => void;
};

/**
 * Dual-layer ambient video background with fixed z-order crossfade between 2 scenes.
 * Scene 1 remains permanently on the bottom layer (`z-[1]`) while Scene 2 (`z-[2]`)
 * smoothly dissolves between `opacity-0` and `opacity-100` inside one isolated opacity
 * wrapper, avoiding GPU overlay re-ordering hitches, alpha dips, or frame freezes.
 */
export function HeroVideoBackground() {
  const [showScene2, setShowScene2] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);

  const activeSceneRef = useRef<0 | 1>(0);
  const isTransitioningRef = useRef(false);
  const transitionSeqRef = useRef(0);
  const pendingCleanupRef = useRef<{ seq: number; outgoingVideo: HTMLVideoElement | null } | null>(
    null,
  );
  const fallbackTimerRef = useRef<number | null>(null);
  const rafMonitorRef = useRef<number | null>(null);
  const frameWaitCancelRef = useRef<(() => void) | null>(null);
  const unmountedRef = useRef(false);
  const videoRefs = useRef<[HTMLVideoElement | null, HTMLVideoElement | null]>([null, null]);

  const clearFallbackTimer = useCallback(() => {
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  }, []);

  const clearFrameWait = useCallback(() => {
    if (frameWaitCancelRef.current) {
      frameWaitCancelRef.current();
      frameWaitCancelRef.current = null;
    }
  }, []);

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

  const finalizeTransition = useCallback(
    (seq: number) => {
      const pending = pendingCleanupRef.current;
      if (!pending || pending.seq !== seq) {
        return;
      }

      clearFallbackTimer();
      pendingCleanupRef.current = null;
      pauseAndReset(pending.outgoingVideo);
      isTransitioningRef.current = false;
    },
    [clearFallbackTimer, pauseAndReset],
  );

  const waitForDecodedFrame = useCallback(
    (video: HTMLVideoElement, onReady: () => void) => {
      clearFrameWait();
      let settled = false;
      const finish = () => {
        if (settled) {
          return;
        }
        settled = true;
        clearFrameWait();
        onReady();
      };

      const v = video as VideoWithFrameCallback;
      // Safety cap ensures transition never stalls if a browser throttles rVFC on opacity-0 layers
      const safetyTimer = window.setTimeout(finish, 120);

      if (typeof v.requestVideoFrameCallback === 'function') {
        const handle = v.requestVideoFrameCallback(finish);
        frameWaitCancelRef.current = () => {
          window.clearTimeout(safetyTimer);
          v.cancelVideoFrameCallback?.(handle);
        };
        return;
      }

      let raf2: number | null = null;
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(finish);
      });
      frameWaitCancelRef.current = () => {
        window.clearTimeout(safetyTimer);
        window.cancelAnimationFrame(raf1);
        if (raf2 !== null) {
          window.cancelAnimationFrame(raf2);
        }
      };
    },
    [clearFrameWait],
  );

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
      if (prefersReducedMotion || isTransitioningRef.current || activeSceneRef.current !== fromIndex) {
        return;
      }

      const nextIndex: 0 | 1 = fromIndex === 0 ? 1 : 0;
      const outgoingVideo = videoRefs.current[fromIndex];
      const incomingVideo = videoRefs.current[nextIndex];

      if (!incomingVideo) {
        return;
      }

      isTransitioningRef.current = true;
      incomingVideo.muted = true;

      if (Math.abs(incomingVideo.currentTime) > 0.05) {
        try {
          incomingVideo.currentTime = 0;
        } catch {
          // Ignore if media metadata is not yet loaded
        }
      }

      const startDissolve = () => {
        if (unmountedRef.current || activeSceneRef.current !== fromIndex) {
          return;
        }

        // Wait until the incoming video has actually painted a live frame before dissolving
        waitForDecodedFrame(incomingVideo, () => {
          if (unmountedRef.current || activeSceneRef.current !== fromIndex) {
            return;
          }

          activeSceneRef.current = nextIndex;
          transitionSeqRef.current += 1;
          const seq = transitionSeqRef.current;

          pendingCleanupRef.current = { seq, outgoingVideo };
          setShowScene2(nextIndex === 1);

          clearFallbackTimer();
          fallbackTimerRef.current = window.setTimeout(() => {
            finalizeTransition(seq);
          }, CROSSFADE_DURATION_MS + 250);
        });
      };

      const playPromise = incomingVideo.play();
      if (playPromise !== undefined) {
        playPromise
          .then(startDissolve)
          .catch(() => {
            setAutoplayBlocked(true);
            isTransitioningRef.current = false;
          });
      } else {
        startDissolve();
      }
    },
    [prefersReducedMotion, clearFallbackTimer, finalizeTransition, waitForDecodedFrame],
  );

  useEffect(() => {
    const [firstVideo, secondVideo] = videoRefs.current;
    clearFallbackTimer();
    clearFrameWait();
    pendingCleanupRef.current = null;
    isTransitioningRef.current = false;
    activeSceneRef.current = 0;
    setShowScene2(false);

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
      clearFallbackTimer();
      clearFrameWait();
    };
  }, [prefersReducedMotion, clearFallbackTimer, clearFrameWait, pauseAndReset]);

  // Monitor playback at 60fps via rAF so each 6s scene begins crossfading cleanly at 4.4s
  useEffect(() => {
    if (prefersReducedMotion || autoplayBlocked) {
      return;
    }

    const checkPlayback = () => {
      const currentIdx = activeSceneRef.current;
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

    if (index === activeSceneRef.current && !isTransitioningRef.current) {
      triggerCrossfade(index);
    }
  };

  const handleScene2TransitionEnd = (event: React.TransitionEvent<HTMLVideoElement>) => {
    if (event.target !== event.currentTarget || event.propertyName !== 'opacity') {
      return;
    }
    if (pendingCleanupRef.current) {
      finalizeTransition(pendingCleanupRef.current.seq);
    }
  };

  return (
    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {/* Fixed z-order layers inside one isolated opacity wrapper: Scene 1 stays beneath, Scene 2 dissolves smoothly */}
      <div className="absolute inset-0 isolate opacity-90 dark:opacity-75">
        <video
          ref={(el) => {
            videoRefs.current[0] = el;
          }}
          src={HERO_VIDEO_SCENES[0]}
          poster="/images/hero-semeru.jpg"
          muted
          playsInline
          preload="auto"
          onEnded={() => handleEnded(0)}
          className="absolute inset-0 z-[1] w-full h-full object-cover object-center opacity-100 will-change-opacity transform-gpu"
        />

        <video
          ref={(el) => {
            videoRefs.current[1] = el;
          }}
          src={HERO_VIDEO_SCENES[1]}
          muted
          playsInline
          preload="auto"
          onEnded={() => handleEnded(1)}
          onTransitionEnd={handleScene2TransitionEnd}
          style={{ transitionDuration: `${CROSSFADE_DURATION_MS}ms` }}
          className={`absolute inset-0 z-[2] w-full h-full object-cover object-center transition-opacity ease-in-out will-change-opacity transform-gpu ${
            showScene2 ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>

      {/* Soft readability scrim preserving dark text contrast while keeping mountain video clear */}
      <div className="absolute inset-0 z-[3] bg-gradient-to-r from-white/65 via-white/15 to-transparent dark:from-[#0F1419]/75 dark:via-[#0F1419]/25 dark:to-transparent" />

      {/* Bottom vertical fade blending video seamlessly into the white partner section below */}
      <div className="absolute inset-x-0 bottom-0 z-[4] h-28 sm:h-36 bg-gradient-to-t from-[var(--surface)] via-[var(--surface)]/75 to-transparent" />
    </div>
  );
}
