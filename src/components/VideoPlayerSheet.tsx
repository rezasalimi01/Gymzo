import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ExternalLink,
  Maximize2,
  Minimize2,
  MoreVertical,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  RotateCw,
  ShieldAlert,
  Trash2,
  Upload,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BottomSheet } from './ui/BottomSheet';
import { getExerciseVideoBlob } from '../lib/storage';
import { parseExternalVideoUrl, validateVideoFile } from '../lib/video';
import { formatBytes, formatSecondsClock } from '../lib/jalali';

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const SEEK_STEPS = [5, 10] as const;
const CONTROLS_HIDE_DELAY_MS = 2600;

interface SeekRipple {
  side: 'left' | 'right';
  step: number;
  nonce: number;
}

export function VideoPlayerSheet() {
  const {
    activeVideoExercise,
    closeVideoSheet,
    videoMetas,
    uploadExerciseVideo,
    removeExerciseVideo,
    showToast,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const progressTrackRef = useRef<HTMLDivElement>(null);
  const playedBarRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLSpanElement>(null);
  const hideTimerRef = useRef<number | null>(null);
  const singleTapTimerRef = useRef<number | null>(null);
  const lastTapRef = useRef<{ time: number; side: 'left' | 'right' } | null>(null);

  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loadingLocal, setLoadingLocal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showEmbed, setShowEmbed] = useState(false);

  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedRatio, setBufferedRatio] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [loop, setLoop] = useState(true);
  const [muted, setMuted] = useState(false);
  const [seekStep, setSeekStep] = useState<5 | 10>(10);

  const [controlsVisible, setControlsVisible] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [isImmersiveFullscreen, setIsImmersiveFullscreen] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [hoverRatio, setHoverRatio] = useState<number | null>(null);
  const [scrubRatio, setScrubRatio] = useState<number | null>(null);
  const [seekRipple, setSeekRipple] = useState<SeekRipple | null>(null);

  const isFullscreen = isNativeFullscreen || isImmersiveFullscreen;

  const meta = activeVideoExercise ? videoMetas[activeVideoExercise.id] : undefined;
  const external = useMemo(
    () => parseExternalVideoUrl(activeVideoExercise?.referenceUrl),
    [activeVideoExercise?.referenceUrl],
  );
  const altExternal = useMemo(
    () => parseExternalVideoUrl(activeVideoExercise?.alternativeUrl),
    [activeVideoExercise?.alternativeUrl],
  );

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const scheduleHideControls = useCallback(() => {
    clearHideTimer();
    if (!playing || menuOpen || isScrubbing) return;
    hideTimerRef.current = window.setTimeout(() => {
      setControlsVisible(false);
    }, CONTROLS_HIDE_DELAY_MS);
  }, [clearHideTimer, isScrubbing, menuOpen, playing]);

  const revealControls = useCallback(() => {
    setControlsVisible(true);
    scheduleHideControls();
  }, [scheduleHideControls]);

  // Reset state & load local blob URL from IndexedDB
  useEffect(() => {
    let alive = true;
    let createdUrl: string | null = null;
    setShowEmbed(false);
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setBufferedRatio(0);
    setMenuOpen(false);
    setControlsVisible(true);
    setIsImmersiveFullscreen(false);
    setScrubRatio(null);
    setIsScrubbing(false);

    if (!activeVideoExercise || !meta) {
      setBlobUrl(null);
      return;
    }

    setLoadingLocal(true);
    (async () => {
      try {
        const record = await getExerciseVideoBlob(activeVideoExercise.id);
        if (!alive) return;
        if (record) {
          createdUrl = URL.createObjectURL(record.blob);
          setBlobUrl(createdUrl);
        } else {
          setBlobUrl(null);
        }
      } catch {
        if (alive) setBlobUrl(null);
      } finally {
        if (alive) setLoadingLocal(false);
      }
    })();

    return () => {
      alive = false;
      clearHideTimer();
      if (singleTapTimerRef.current !== null) {
        window.clearTimeout(singleTapTimerRef.current);
      }
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [activeVideoExercise, clearHideTimer, meta]);

  // Keep playback rate synced
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  }, [speed, blobUrl]);

  // 60/120fps buttery-smooth progress bar via direct GPU DOM updates (zero React re-renders per frame!)
  useEffect(() => {
    if (!playing || isScrubbing || !blobUrl) return;
    let rafId = 0;

    const tick = () => {
      const v = videoRef.current;
      if (v && v.duration > 0) {
        const ratio = Math.max(0, Math.min(1, v.currentTime / v.duration));
        if (playedBarRef.current) {
          playedBarRef.current.style.transform = `scaleX(${ratio})`;
        }
        if (thumbRef.current) {
          thumbRef.current.style.left = `${ratio * 100}%`;
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [blobUrl, isScrubbing, playing]);

  // Auto-hide controls whenever playback/menu/scrubbing state changes
  useEffect(() => {
    if (!playing || menuOpen || isScrubbing) {
      clearHideTimer();
      setControlsVisible(true);
      return;
    }
    scheduleHideControls();
  }, [clearHideTimer, isScrubbing, menuOpen, playing, scheduleHideControls]);

  // Track native Fullscreen API state
  useEffect(() => {
    const onFsChange = () => {
      const fsEl = document.fullscreenElement;
      setIsNativeFullscreen(Boolean(fsEl && fsEl === playerContainerRef.current));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const exitFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    }
    setIsImmersiveFullscreen(false);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (isNativeFullscreen) {
      void document.exitFullscreen().catch(() => {});
      return;
    }
    if (isImmersiveFullscreen) {
      setIsImmersiveFullscreen(false);
      return;
    }

    const container = playerContainerRef.current;
    if (container && typeof container.requestFullscreen === 'function') {
      try {
        await container.requestFullscreen();
        if (document.fullscreenElement === container) {
          revealControls();
          return;
        }
      } catch {
        // Fallback to immersive custom fullscreen (e.g. iPhone Safari)
      }
    }
    setIsImmersiveFullscreen(true);
    revealControls();
  }, [isImmersiveFullscreen, isNativeFullscreen, revealControls]);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      void v.play().catch(() => {});
    } else {
      v.pause();
    }
  }, []);

  const seekBy = useCallback(
    (delta: number, showRipple = false) => {
      const v = videoRef.current;
      if (!v) return;
      const maxDur = v.duration || duration || 0;
      const nextTime = Math.max(0, Math.min(maxDur, v.currentTime + delta));
      v.currentTime = nextTime;
      setCurrentTime(nextTime);
      if (showRipple) {
        setSeekRipple({
          side: delta < 0 ? 'left' : 'right',
          step: Math.abs(delta),
          nonce: Date.now(),
        });
      }
      revealControls();
    },
    [duration, revealControls],
  );

  // Desktop keyboard shortcuts while player is active
  useEffect(() => {
    if (!activeVideoExercise || !blobUrl) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Escape') {
        if (menuOpen) {
          e.preventDefault();
          e.stopPropagation();
          setMenuOpen(false);
          return;
        }
        if (isImmersiveFullscreen) {
          e.preventDefault();
          e.stopPropagation();
          setIsImmersiveFullscreen(false);
          return;
        }
      }
      if (e.key === ' ' || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        togglePlay();
        revealControls();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekBy(-seekStep, true);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekBy(seekStep, true);
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        setMuted((m) => !m);
        revealControls();
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        void toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [
    activeVideoExercise,
    blobUrl,
    isImmersiveFullscreen,
    menuOpen,
    revealControls,
    seekBy,
    seekStep,
    toggleFullscreen,
    togglePlay,
  ]);

  const handleCloseSheet = () => {
    if (menuOpen) {
      setMenuOpen(false);
      return;
    }
    if (isFullscreen) {
      exitFullscreen();
      return;
    }
    closeVideoSheet();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeVideoExercise) return;

    const check = validateVideoFile(file);
    if (!check.ok) {
      showToast(check.error || 'فایل نامعتبر است.', 'danger');
      return;
    }
    if (check.warning) {
      showToast(check.warning, 'warning');
    }

    setUploading(true);
    try {
      await uploadExerciseVideo(activeVideoExercise.id, file);
      setMenuOpen(false);
    } catch {
      showToast('خطا در ذخیره‌ی ویدیو. فضای دستگاه را بررسی کنید.', 'danger');
    } finally {
      setUploading(false);
    }
  };

  // Single-tap toggles overlay controls; double-tap left/right seeks backward/forward
  const handleSurfaceClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (menuOpen) {
      setMenuOpen(false);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const side: 'left' | 'right' = relX < 0.5 ? 'left' : 'right';
    const now = Date.now();
    const last = lastTapRef.current;

    if (last && now - last.time < 280 && last.side === side) {
      lastTapRef.current = null;
      if (singleTapTimerRef.current !== null) {
        window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      seekBy(side === 'left' ? -seekStep : seekStep, true);
      return;
    }

    lastTapRef.current = { time: now, side };
    if (singleTapTimerRef.current !== null) {
      window.clearTimeout(singleTapTimerRef.current);
    }
    singleTapTimerRef.current = window.setTimeout(() => {
      singleTapTimerRef.current = null;
      setControlsVisible((v) => {
        const next = !v;
        if (next && playing) scheduleHideControls();
        return next;
      });
    }, 220);
  };

  // Pointer scrubbing helpers (buttery smooth on iOS Safari touch & desktop mouse)
  const computeRatioFromClientX = (clientX: number): number => {
    const track = progressTrackRef.current;
    if (!track) return 0;
    const rect = track.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  };

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const ratio = computeRatioFromClientX(e.clientX);
    setIsScrubbing(true);
    setScrubRatio(ratio);
    setControlsVisible(true);
    clearHideTimer();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on older WebKit
    }
    if (videoRef.current && duration > 0) {
      videoRef.current.currentTime = ratio * duration;
      setCurrentTime(ratio * duration);
    }
  };

  const handleTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const ratio = computeRatioFromClientX(e.clientX);
    if (isScrubbing) {
      setScrubRatio(ratio);
      if (videoRef.current && duration > 0) {
        videoRef.current.currentTime = ratio * duration;
        setCurrentTime(ratio * duration);
      }
    } else if (e.pointerType === 'mouse') {
      setHoverRatio(ratio);
    }
  };

  const handleTrackPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isScrubbing) return;
    e.stopPropagation();
    setIsScrubbing(false);
    setScrubRatio(null);
    scheduleHideControls();
  };

  const displayRatio =
    scrubRatio !== null
      ? scrubRatio
      : duration > 0
        ? Math.max(0, Math.min(1, currentTime / duration))
        : 0;
  const previewRatio = isScrubbing ? scrubRatio : hoverRatio;
  const showOverlay = controlsVisible || !playing || menuOpen || isScrubbing;

  return (
    <BottomSheet
      open={Boolean(activeVideoExercise)}
      onClose={handleCloseSheet}
      title={activeVideoExercise?.name}
      subtitle={activeVideoExercise?.subtitle || activeVideoExercise?.sectionTitle}
      maxWidthClass="max-w-2xl"
      fullScreen={isImmersiveFullscreen}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime,video/*"
        className="hidden"
        onChange={handleFileChange}
      />

      {activeVideoExercise && (
        <div className={isImmersiveFullscreen ? 'h-full w-full' : 'space-y-4'}>
          {loadingLocal ? (
            <div className="flex aspect-video w-full items-center justify-center rounded-3xl border border-[var(--line)] bg-[var(--surface-soft)] text-xs text-[var(--muted)]">
              در حال بارگذاری ویدیو از حافظه‌ی مرورگر...
            </div>
          ) : blobUrl ? (
            <div
              ref={playerContainerRef}
              dir="ltr"
              onMouseMove={() => {
                if (playing) revealControls();
              }}
              onMouseLeave={() => {
                setHoverRatio(null);
                if (playing && !menuOpen && !isScrubbing) setControlsVisible(false);
              }}
              className={`group relative select-none ${
                isFullscreen
                  ? 'h-full w-full overflow-hidden rounded-none border-0 bg-black'
                  : 'aspect-video w-full overflow-visible'
              }`}
            >
              {/* Clipped inner video stage (keeps rounded corners on video/gradients while letting ⋮ popover overflow cleanly in normal mode!) */}
              <div
                className={`relative h-full w-full overflow-hidden bg-black ${
                  isFullscreen
                    ? 'rounded-none border-0'
                    : 'rounded-3xl border border-[var(--line-strong)] shadow-2xl'
                }`}
              >
              <video
                ref={videoRef}
                src={blobUrl}
                playsInline
                loop={loop}
                muted={muted}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
                onTimeUpdate={(e) => {
                  if (!isScrubbing) setCurrentTime(e.currentTarget.currentTime);
                }}
                onProgress={(e) => {
                  const v = e.currentTarget;
                  if (v.buffered.length > 0 && v.duration > 0) {
                    const end = v.buffered.end(v.buffered.length - 1);
                    setBufferedRatio(Math.max(0, Math.min(1, end / v.duration)));
                  }
                }}
                className="h-full w-full object-contain"
              />

              {/* Interactive tap / double-tap surface */}
              <div
                onClick={handleSurfaceClick}
                className="absolute inset-0 z-10 cursor-pointer"
                aria-hidden="true"
              />

              {/* Animated double-tap seek ripple feedback */}
              <AnimatePresence>
                {seekRipple && (
                  <motion.div
                    key={seekRipple.nonce}
                    initial={{ opacity: 0, scale: 0.75 }}
                    animate={{ opacity: [0, 1, 0], scale: [0.85, 1.06, 1.18] }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.55, ease: 'easeOut' }}
                    onAnimationComplete={() => setSeekRipple(null)}
                    className={`pointer-events-none absolute top-1/2 z-20 flex h-20 w-20 -translate-y-1/2 flex-col items-center justify-center rounded-full bg-white/18 text-white ${
                      seekRipple.side === 'left' ? 'left-[14%]' : 'right-[14%]'
                    }`}
                  >
                    {seekRipple.side === 'left' ? (
                      <RotateCcw className="h-5 w-5" />
                    ) : (
                      <RotateCw className="h-5 w-5" />
                    )}
                    <span className="num-en mt-0.5 text-[11px] font-bold">
                      {seekRipple.side === 'left' ? `-${seekRipple.step}s` : `+${seekRipple.step}s`}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Soft Top & Bottom Cinema Gradients (auto-fade with controls) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 z-20 h-20 transition-opacity duration-250"
                style={{
                  opacity: showOverlay ? 1 : 0,
                  background: 'linear-gradient(to bottom, rgba(0,0,0,0.72) 0%, transparent 100%)',
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-28 transition-opacity duration-250"
                style={{
                  opacity: showOverlay ? 1 : 0,
                  background: 'linear-gradient(to top, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.42) 55%, transparent 100%)',
                }}
              />

              {/* Minimal Center 3-Button Controls: -step | Play/Pause | +step */}
              <motion.div
                initial={false}
                animate={{
                  opacity: showOverlay ? 1 : 0,
                  scale: showOverlay ? 1 : 0.94,
                }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center gap-5 sm:gap-7"
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    seekBy(-seekStep, true);
                  }}
                  aria-label={`${seekStep} ثانیه عقب`}
                  className={`relative flex h-11 w-11 items-center justify-center rounded-full bg-black/50 text-white transition active:scale-88 hover:bg-black/70 ${
                    showOverlay ? 'pointer-events-auto' : 'pointer-events-none'
                  }`}
                >
                  <RotateCcw className="h-6 w-6 stroke-[1.7]" />
                  <span className="num-en absolute mt-0.5 text-[8.5px] font-bold leading-none">
                    {seekStep}
                  </span>
                </button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.88 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    togglePlay();
                    revealControls();
                  }}
                  aria-label={playing ? 'توقف' : 'پخش'}
                  className={`accent-glow-btn flex h-14 w-14 items-center justify-center rounded-full sm:h-16 sm:w-16 ${
                    showOverlay ? 'pointer-events-auto' : 'pointer-events-none'
                  }`}
                >
                  {playing ? (
                    <Pause className="h-6 w-6 fill-current sm:h-7 sm:w-7" />
                  ) : (
                    <Play className="ms-0.5 h-6 w-6 fill-current sm:h-7 sm:w-7" />
                  )}
                </motion.button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    seekBy(seekStep, true);
                  }}
                  aria-label={`${seekStep} ثانیه جلو`}
                  className={`relative flex h-11 w-11 items-center justify-center rounded-full bg-black/50 text-white transition active:scale-88 hover:bg-black/70 ${
                    showOverlay ? 'pointer-events-auto' : 'pointer-events-none'
                  }`}
                >
                  <RotateCw className="h-6 w-6 stroke-[1.7]" />
                  <span className="num-en absolute mt-0.5 text-[8.5px] font-bold leading-none">
                    {seekStep}
                  </span>
                </button>
              </motion.div>

              {/* Bottom Overlay Bar: Animated Scrubber + Single Compact Control Row */}
              <motion.div
                initial={false}
                animate={{ opacity: showOverlay ? 1 : 0, y: showOverlay ? 0 : 8 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className={`absolute inset-x-0 bottom-0 z-30 space-y-2 px-3.5 ${
                  showOverlay ? 'pointer-events-auto' : 'pointer-events-none'
                }`}
                style={{
                  paddingBottom: isFullscreen
                    ? 'max(env(safe-area-inset-bottom, 0px), 16px)'
                    : '12px',
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Animated GPU Progress Bar with live floating preview tooltip */}
                <div
                  ref={progressTrackRef}
                  role="slider"
                  tabIndex={0}
                  aria-label="نوار زمان ویدیو"
                  aria-valuemin={0}
                  aria-valuemax={Math.round(duration)}
                  aria-valuenow={Math.round(currentTime)}
                  onPointerDown={handleTrackPointerDown}
                  onPointerMove={handleTrackPointerMove}
                  onPointerUp={handleTrackPointerUp}
                  onPointerCancel={handleTrackPointerUp}
                  onPointerLeave={() => {
                    if (!isScrubbing) setHoverRatio(null);
                  }}
                  className="group/bar relative flex h-5 w-full cursor-pointer items-center touch-none"
                >
                  {/* Floating time preview tooltip while hovering or dragging */}
                  <AnimatePresence>
                    {previewRatio !== null && duration > 0 && (
                      <motion.div
                        initial={{ opacity: 0, y: 4, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.9 }}
                        transition={{ duration: 0.12 }}
                        className="num-en pointer-events-none absolute -top-7 -translate-x-1/2 rounded-md bg-black/85 px-2 py-0.5 text-[10.5px] font-bold text-white shadow-lg"
                        style={{
                          left: `${Math.max(8, Math.min(92, previewRatio * 100))}%`,
                        }}
                      >
                        {formatSecondsClock(previewRatio * duration)}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Track background (expands smoothly on hover/drag!) */}
                  <div
                    className={`relative w-full overflow-hidden rounded-full bg-white/22 transition-[height] duration-150 ${
                      isScrubbing ? 'h-2' : 'h-1 group-hover/bar:h-1.5'
                    }`}
                  >
                    {/* Buffered track */}
                    <div
                      className="absolute inset-0 origin-left bg-white/28"
                      style={{ transform: `scaleX(${bufferedRatio})` }}
                    />
                    {/* Played accent fill (60fps rAF GPU scaleX + soft fallback transition) */}
                    <div
                      ref={playedBarRef}
                      className="absolute inset-0 origin-left"
                      style={{
                        background: 'var(--accent)',
                        transform: `scaleX(${displayRatio})`,
                        transition: isScrubbing || playing ? 'none' : 'transform 0.18s cubic-bezier(0.22, 1, 0.36, 1)',
                      }}
                    />
                  </div>

                  {/* Animated glowing scrubber thumb (synced at 60fps via ref while playing) */}
                  <motion.span
                    ref={thumbRef}
                    aria-hidden="true"
                    animate={{
                      scale: isScrubbing ? 1.25 : showOverlay ? 1 : 0,
                    }}
                    transition={{ type: 'spring', stiffness: 460, damping: 28 }}
                    className="pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-black shadow-md"
                    style={{
                      left: `${displayRatio * 100}%`,
                      background: 'var(--accent)',
                      boxShadow: '0 0 12px var(--accent-glow)',
                      transition: isScrubbing || playing ? 'none' : 'left 0.18s cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  />
                </div>

                {/* Single clean bottom row */}
                <div className="flex items-center justify-between gap-2 text-white">
                  <div className="flex items-center gap-2">
                    <span className="num-en text-[11px] font-medium text-white/95">
                      {formatSecondsClock(currentTime)}
                      <span className="mx-1 text-white/40">/</span>
                      <span className="text-white/60">{formatSecondsClock(duration)}</span>
                    </span>
                    {speed !== 1 && (
                      <button
                        type="button"
                        onClick={() => setMenuOpen(true)}
                        className="num-en rounded-full px-2 py-0.5 text-[10px] font-bold leading-none"
                        style={{
                          background: 'var(--accent)',
                          color: 'var(--on-accent)',
                        }}
                      >
                        {speed}×
                      </button>
                    )}
                    {loop && (
                      <Repeat
                        className="h-3.5 w-3.5 opacity-75"
                        style={{ color: 'var(--accent)' }}
                        aria-label="تکرار خودکار فعال است"
                      />
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMuted((m) => !m);
                        revealControls();
                      }}
                      aria-label={muted ? 'وصل صدا' : 'بی‌صدا'}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white/90 transition active:scale-90 hover:bg-white/15"
                    >
                      {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleFullscreen()}
                      aria-label={isFullscreen ? 'خروج از تمام‌صفحه' : 'تمام‌صفحه'}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white/90 transition active:scale-90 hover:bg-white/15"
                    >
                      {isFullscreen ? (
                        <Minimize2 className="h-4 w-4" />
                      ) : (
                        <Maximize2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </motion.div>
              </div>{/* end clipped inner video stage */}

              {/* Click-away layer when frosted ⋮ menu is open */}
              {menuOpen && (
                <div
                  aria-hidden="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuOpen(false);
                  }}
                  className={`${isFullscreen ? 'absolute' : 'fixed'} inset-0 z-40`}
                />
              )}

              {/* Top Overlay Bar & Floating Frosted Glass ⋮ Popover (lives OUTSIDE overflow-hidden clip in normal mode!) */}
              <motion.div
                initial={false}
                animate={{ opacity: showOverlay ? 1 : 0, y: showOverlay ? 0 : -6 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className={`absolute inset-x-0 top-0 z-50 flex items-center justify-between gap-2 px-3 ${
                  showOverlay ? 'pointer-events-auto' : 'pointer-events-none'
                }`}
                style={{
                  paddingTop: isFullscreen
                    ? 'max(env(safe-area-inset-top, 0px), 14px)'
                    : '12px',
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white/95">
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ background: 'var(--accent)' }}
                    />
                    <span>آفلاین</span>
                    {meta && (
                      <span dir="rtl" className="text-white/70">
                        • {formatBytes(meta.sizeBytes)}
                      </span>
                    )}
                  </span>
                  {isFullscreen && (
                    <span
                      dir="rtl"
                      className="truncate text-xs font-bold text-white drop-shadow-sm"
                    >
                      {activeVideoExercise.name}
                    </span>
                  )}
                </div>

                <div className="relative flex shrink-0 items-center">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen((o) => !o);
                      setControlsVisible(true);
                    }}
                    aria-label="گزینه‌های بیشتر پلیر"
                    aria-expanded={menuOpen}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white transition active:scale-90 hover:bg-black/80"
                    style={
                      menuOpen
                        ? {
                            background: 'var(--accent)',
                            color: 'var(--on-accent)',
                          }
                        : undefined
                    }
                  >
                    <MoreVertical className="h-4.5 w-4.5" />
                  </button>

                  {/* Minimal Frosted Glass Popover: Speed, Seek Step & Loop ONLY (freely overflows small 16:9 frame!) */}
                  <AnimatePresence>
                    {menuOpen && (
                      <motion.div
                        dir="rtl"
                        initial={{ opacity: 0, y: -8, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.95 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                        className="absolute top-11 right-0 z-50 w-64 space-y-3 rounded-2xl border border-white/16 p-3.5 text-white shadow-2xl"
                        style={{
                          background: 'rgba(14, 16, 13, 0.78)',
                          backdropFilter: 'blur(18px) saturate(165%)',
                          WebkitBackdropFilter: 'blur(18px) saturate(165%)',
                          boxShadow:
                            '0 22px 48px -12px rgba(0, 0, 0, 0.75), inset 0 1px 0 rgba(255, 255, 255, 0.14)',
                        }}
                      >
                        {/* Speed Picker */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between px-0.5 text-[11px] text-white/70">
                            <span>سرعت پخش</span>
                            <span className="num-en font-bold" style={{ color: 'var(--accent)' }}>
                              {speed}×
                            </span>
                          </div>
                          <div className="grid grid-cols-6 gap-0.5 rounded-full bg-white/10 p-1">
                            {SPEED_OPTIONS.map((sp) => {
                              const active = speed === sp;
                              return (
                                <button
                                  key={sp}
                                  type="button"
                                  onClick={() => setSpeed(sp)}
                                  className="relative rounded-full py-1.5 text-[10.5px] font-bold transition"
                                  style={{ color: active ? 'var(--on-accent)' : 'rgba(255,255,255,0.85)' }}
                                >
                                  {active && (
                                    <motion.span
                                      layoutId="player-speed-pill"
                                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                                      className="absolute inset-0 rounded-full"
                                      style={{ background: 'var(--accent)' }}
                                    />
                                  )}
                                  <span className="num-en relative z-10">{sp}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Seek Step with gliding layoutId pill */}
                        <div className="flex items-center justify-between gap-2 rounded-2xl bg-white/8 px-3 py-2 text-xs text-white/90">
                          <span>گام جلو/عقب</span>
                          <div className="flex gap-1 rounded-full bg-white/10 p-0.5">
                            {SEEK_STEPS.map((st) => {
                              const active = seekStep === st;
                              return (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => setSeekStep(st)}
                                  className="relative rounded-full px-2.5 py-1 text-[11px] font-bold transition"
                                  style={{
                                    color: active ? 'var(--on-accent)' : 'rgba(255,255,255,0.8)',
                                  }}
                                >
                                  {active && (
                                    <motion.span
                                      layoutId="player-seek-step-pill"
                                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                                      className="absolute inset-0 rounded-full"
                                      style={{ background: 'var(--accent)' }}
                                    />
                                  )}
                                  <span className="num-en relative z-10">{st}s</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Auto-loop toggle (dir="ltr": left = OFF, right = ON) */}
                        <button
                          type="button"
                          role="switch"
                          aria-checked={loop}
                          onClick={() => setLoop((l) => !l)}
                          className="flex w-full items-center justify-between gap-2 rounded-2xl bg-white/8 px-3 py-2.5 text-xs text-white/92 transition hover:bg-white/14"
                        >
                          <span className="inline-flex items-center gap-2">
                            <Repeat
                              className="h-3.5 w-3.5"
                              style={{ color: loop ? 'var(--accent)' : 'rgba(255,255,255,0.55)' }}
                            />
                            تکرار خودکار
                          </span>
                          <span
                            dir="ltr"
                            className="flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors"
                            style={{ background: loop ? 'var(--accent)' : 'rgba(255,255,255,0.22)' }}
                          >
                            <span
                              className="h-4 w-4 rounded-full shadow transition-transform duration-200"
                              style={{
                                background: loop ? 'var(--on-accent)' : '#fff',
                                transform: loop ? 'translateX(16px)' : 'translateX(0)',
                              }}
                            />
                          </span>
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="glass-card-soft flex flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--line-strong)] p-6 text-center">
                <div
                  className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl"
                  style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
                >
                  <Video className="h-6 w-6" />
                </div>
                <h3 className="text-sm font-bold text-[var(--text)]">
                  ویدیوی آفلاین برای این حرکت ثبت نشده
                </h3>
                <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[var(--muted)]">
                  فایل کوتاه MP4 را از گوشی انتخاب کنید تا توی مرورگر ذخیره شود و با پلیر اختصاصی آفلاین پخش شود.
                </p>

                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="accent-glow-btn mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition active:scale-95 disabled:opacity-60"
                >
                  <Upload className="h-4 w-4" />
                  <span>{uploading ? 'در حال ذخیره...' : 'انتخاب و ذخیره‌ی ویدیو'}</span>
                </button>
              </div>

              {external && showEmbed && external.embedUrl && (
                <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-black">
                  <div className="aspect-video w-full">
                    <iframe
                      src={external.embedUrl}
                      title={activeVideoExercise.name}
                      className="h-full w-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Option A: Sleek file-management bar directly under the player (hidden in fullscreen) */}
          {!isImmersiveFullscreen && blobUrl && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="gymzo-chip-btn inline-flex flex-1 items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition active:scale-[0.98] disabled:opacity-60"
              >
                <Upload className="h-4 w-4 text-[var(--accent-text)]" />
                <span>{uploading ? 'در حال ذخیره...' : 'جایگزین کردن ویدیو'}</span>
              </button>
              <button
                type="button"
                onClick={() => void removeExerciseVideo(activeVideoExercise.id)}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-4 py-2.5 text-xs font-bold text-[var(--danger)] transition hover:opacity-90 active:scale-[0.98]"
              >
                <Trash2 className="h-4 w-4" />
                <span>حذف</span>
              </button>
            </div>
          )}

          {/* Hide secondary sections while in iOS immersive fullscreen */}
          {!isImmersiveFullscreen && (
            <>
              {(external || altExternal) && (
                <div className="glass-card-soft space-y-2.5 p-3.5">
                  <div className="text-xs font-bold text-[var(--text-2)]">
                    لینک مرجع آنلاین
                  </div>

                  {external && (
                    <div className="space-y-2">
                      <p className="text-[11.5px] leading-relaxed text-[var(--muted)]">
                        {external.hint}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {!blobUrl && external.embedUrl && (
                          <button
                            type="button"
                            onClick={() => setShowEmbed((v) => !v)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-2 text-xs font-medium text-[var(--accent-text)] transition hover:opacity-90"
                          >
                            <Play className="h-3.5 w-3.5" />
                            <span>{showEmbed ? 'بستن پخش آنلاین' : `پخش آنلاین از ${external.label}`}</span>
                          </button>
                        )}
                        <a
                          href={external.originalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="gymzo-chip-btn inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>باز کردن در {external.label}</span>
                        </a>
                      </div>
                    </div>
                  )}

                  {altExternal && (
                    <a
                      href={altExternal.originalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-text)] hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>لینک حرکت جایگزین: {activeVideoExercise.alternativeName || altExternal.label}</span>
                    </a>
                  )}
                </div>
              )}

              <div className="glass-card-soft space-y-2.5 p-4">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded-xl bg-[var(--surface-input)] px-3 py-2">
                    <div className="text-[10.5px] text-[var(--muted)]">ست و تکرار</div>
                    <div className="num mt-0.5 text-xs font-bold text-[var(--text)]">
                      {activeVideoExercise.sets} × {activeVideoExercise.repsText}
                    </div>
                  </div>
                  {activeVideoExercise.intensity && (
                    <div className="rounded-xl bg-[var(--surface-input)] px-3 py-2">
                      <div className="text-[10.5px] text-[var(--muted)]">شدت</div>
                      <div className="num-en mt-0.5 text-xs font-bold text-[var(--text)]">
                        {activeVideoExercise.intensity}
                      </div>
                    </div>
                  )}
                  {activeVideoExercise.restText && (
                    <div className="rounded-xl bg-[var(--surface-input)] px-3 py-2">
                      <div className="text-[10.5px] text-[var(--muted)]">استراحت</div>
                      <div className="num mt-0.5 text-xs font-bold text-[var(--text)]">
                        {activeVideoExercise.restText}
                      </div>
                    </div>
                  )}
                  {activeVideoExercise.tempo && (
                    <div className="rounded-xl bg-[var(--surface-input)] px-3 py-2">
                      <div className="text-[10.5px] text-[var(--muted)]">تمپو</div>
                      <div className="num-en mt-0.5 text-xs font-bold text-[var(--accent-text)]">
                        {activeVideoExercise.tempo}
                      </div>
                    </div>
                  )}
                </div>

                {activeVideoExercise.notes && (
                  <div
                    className="flex items-start gap-2 rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed"
                    style={{
                      background: activeVideoExercise.isKneeSafetyNote
                        ? 'var(--warning-soft)'
                        : 'var(--surface-input)',
                      border: activeVideoExercise.isKneeSafetyNote
                        ? '1px solid var(--warning-border)'
                        : '1px solid var(--line)',
                      color: activeVideoExercise.isKneeSafetyNote ? 'var(--warning-text)' : 'var(--text-2)',
                    }}
                  >
                    {activeVideoExercise.isKneeSafetyNote && (
                      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]" />
                    )}
                    <span>{activeVideoExercise.notes}</span>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </BottomSheet>
  );
}
