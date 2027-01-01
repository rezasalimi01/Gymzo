import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ExternalLink,
  FastForward,
  Maximize,
  Pause,
  Play,
  Repeat,
  Rewind,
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
  const videoRef = useRef<HTMLVideoElement>(null);

  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loadingLocal, setLoadingLocal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showEmbed, setShowEmbed] = useState(false);

  // Player controls state
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [loop, setLoop] = useState(true);
  const [muted, setMuted] = useState(false);

  const meta = activeVideoExercise ? videoMetas[activeVideoExercise.id] : undefined;
  const external = useMemo(
    () => parseExternalVideoUrl(activeVideoExercise?.referenceUrl),
    [activeVideoExercise?.referenceUrl],
  );
  const altExternal = useMemo(
    () => parseExternalVideoUrl(activeVideoExercise?.alternativeUrl),
    [activeVideoExercise?.alternativeUrl],
  );

  // Load local Blob from IndexedDB & properly revoke ObjectURL on cleanup
  useEffect(() => {
    let alive = true;
    let createdUrl: string | null = null;
    setShowEmbed(false);
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);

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
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [activeVideoExercise, meta]);

  // Keep playbackRate in sync
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  }, [speed, blobUrl]);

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
    } catch {
      showToast('خطا در ذخیره‌ی ویدیو. فضای دستگاه را بررسی کنید.', 'danger');
    } finally {
      setUploading(false);
    }
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      void v.play().catch(() => {});
    } else {
      v.pause();
    }
  };

  const seekBy = (delta: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min(v.duration || duration, v.currentTime + delta));
  };

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = Number(e.target.value);
    setCurrentTime(next);
    if (videoRef.current) {
      videoRef.current.currentTime = next;
    }
  };

  const toggleFullscreen = () => {
    const v = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (!v) return;
    if (typeof v.requestFullscreen === 'function') {
      void v.requestFullscreen().catch(() => {});
    } else if (typeof v.webkitEnterFullscreen === 'function') {
      v.webkitEnterFullscreen();
    }
  };

  return (
    <BottomSheet
      open={Boolean(activeVideoExercise)}
      onClose={closeVideoSheet}
      title={activeVideoExercise?.name}
      subtitle={activeVideoExercise?.subtitle || activeVideoExercise?.sectionTitle}
      maxWidthClass="max-w-2xl"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime,video/*"
        className="hidden"
        onChange={handleFileChange}
      />

      {activeVideoExercise && (
        <div className="space-y-4">
          {/* LOCAL VIDEO PLAYER */}
          {loadingLocal ? (
            <div className="flex aspect-video w-full items-center justify-center rounded-3xl border border-white/10 bg-black/50 text-xs text-[var(--muted)]">
              در حال بارگذاری ویدیو از حافظه‌ی مرورگر...
            </div>
          ) : blobUrl ? (
            <div className="overflow-hidden rounded-3xl border border-white/12 bg-black shadow-2xl">
              <div className="relative aspect-video w-full bg-black">
                <video
                  ref={videoRef}
                  src={blobUrl}
                  playsInline
                  loop={loop}
                  muted={muted}
                  onClick={togglePlay}
                  onPlay={() => setPlaying(true)}
                  onPause={() => setPlaying(false)}
                  onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
                  onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                  className="h-full w-full cursor-pointer object-contain"
                />

                {!playing && (
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label="پخش ویدیو"
                    className="accent-glow-btn absolute top-1/2 left-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full transition active:scale-90"
                  >
                    <Play className="ms-0.5 h-7 w-7 fill-current" />
                  </button>
                )}

                <div className="absolute top-3 start-3 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-medium text-[var(--accent)] backdrop-blur-md">
                  آفلاین • {meta ? formatBytes(meta.sizeBytes) : ''}
                </div>
              </div>

              {/* Sleek Custom Controls Bar (inherently LTR for media timeline) */}
              <div dir="ltr" className="space-y-3 bg-[#0e100d] px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <span className="num-en w-10 text-[11px] text-[var(--text-2)]">
                    {formatSecondsClock(currentTime)}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={duration || 0}
                    step={0.1}
                    value={currentTime}
                    onChange={handleScrub}
                    aria-label="نوار زمان ویدیو"
                    className="gymzo-range flex-1"
                    style={{
                      background: duration
                        ? `linear-gradient(to right, var(--accent) ${(currentTime / duration) * 100}%, rgba(255,255,255,0.16) ${(currentTime / duration) * 100}%)`
                        : undefined,
                    }}
                  />
                  <span className="num-en w-10 text-end text-[11px] text-[var(--muted)]">
                    {formatSecondsClock(duration)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => seekBy(-10)}
                      className="inline-flex h-9 items-center gap-1 rounded-full bg-white/8 px-2.5 text-xs text-[var(--text-2)] transition active:scale-90 hover:bg-white/14"
                      title="۱۰ ثانیه عقب"
                    >
                      <Rewind className="h-3.5 w-3.5" />
                      <span className="num-en">10</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => seekBy(-5)}
                      className="inline-flex h-9 items-center justify-center rounded-full bg-white/8 px-2.5 text-xs text-[var(--text-2)] transition active:scale-90 hover:bg-white/14"
                      title="۵ ثانیه عقب"
                    >
                      <span className="num-en">-5s</span>
                    </button>
                    <button
                      type="button"
                      onClick={togglePlay}
                      className="accent-glow-btn inline-flex h-10 w-10 items-center justify-center rounded-full transition active:scale-90"
                      aria-label={playing ? 'توقف' : 'پخش'}
                    >
                      {playing ? (
                        <Pause className="h-4.5 w-4.5 fill-current" />
                      ) : (
                        <Play className="ms-0.5 h-4.5 w-4.5 fill-current" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => seekBy(5)}
                      className="inline-flex h-9 items-center justify-center rounded-full bg-white/8 px-2.5 text-xs text-[var(--text-2)] transition active:scale-90 hover:bg-white/14"
                      title="۵ ثانیه جلو"
                    >
                      <span className="num-en">+5s</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => seekBy(10)}
                      className="inline-flex h-9 items-center gap-1 rounded-full bg-white/8 px-2.5 text-xs text-[var(--text-2)] transition active:scale-90 hover:bg-white/14"
                      title="۱۰ ثانیه جلو"
                    >
                      <span className="num-en">10</span>
                      <FastForward className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setLoop((l) => !l)}
                      aria-label="تکرار خودکار"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full transition"
                      style={{
                        background: loop ? 'var(--accent-soft-strong)' : 'rgba(255,255,255,0.08)',
                        color: loop ? 'var(--accent)' : 'var(--muted)',
                      }}
                    >
                      <Repeat className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setMuted((m) => !m)}
                      aria-label={muted ? 'وصل صدا' : 'بی‌صدا'}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/8 text-[var(--text-2)] transition hover:bg-white/14"
                    >
                      {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={toggleFullscreen}
                      aria-label="تمام‌صفحه"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/8 text-[var(--text-2)] transition hover:bg-white/14"
                    >
                      <Maximize className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Speed chips */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
                  <span className="me-1 text-[11px] text-[var(--muted)]">سرعت:</span>
                  {SPEED_OPTIONS.map((sp) => {
                    const active = speed === sp;
                    return (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => setSpeed(sp)}
                        className="num-en shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition"
                        style={{
                          background: active ? 'var(--accent)' : 'rgba(255,255,255,0.07)',
                          color: active ? 'var(--on-accent)' : 'var(--text-2)',
                        }}
                      >
                        {sp}×
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            /* UPLOAD PROMPT + OPTIONAL ONLINE EMBED */
            <div className="space-y-3">
              <div className="glass-card-soft flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/18 p-6 text-center">
                <div
                  className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl"
                  style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                >
                  <Video className="h-6 w-6" />
                </div>
                <h3 className="text-sm font-bold text-white">
                  ویدیوی آفلاین برای این حرکت ثبت نشده
                </h3>
                <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[var(--muted)]">
                  فایل کوتاه `MP4` را از گوشی یا سیستم انتخاب کنید تا توی مرورگر ذخیره شود و با پلیر اختصاصی (عقب/جلو، تغییر سرعت و لوپ) بدون اینترنت پخش شود.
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
                <div className="overflow-hidden rounded-2xl border border-white/10 bg-black">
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

          {/* Local Video Actions (Replace / Delete) */}
          {blobUrl && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-white/12 bg-white/5 px-4 py-2.5 text-xs font-medium text-white transition hover:bg-white/10"
              >
                <Upload className="h-4 w-4 text-[var(--accent)]" />
                <span>جایگزین کردن ویدیو</span>
              </button>
              <button
                type="button"
                onClick={() => void removeExerciseVideo(activeVideoExercise.id)}
                className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-4 py-2.5 text-xs font-medium text-[var(--danger)] transition hover:opacity-90"
              >
                <Trash2 className="h-4 w-4" />
                <span>حذف</span>
              </button>
            </div>
          )}

          {/* External Reference Link Fallback */}
          {(external || altExternal) && (
            <div className="glass-card-soft space-y-2.5 p-3.5">
              <div className="text-xs font-bold text-[var(--text-2)]">
                لینک مرجع آنلاین (از برنامه‌ی اصلی)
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
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-2 text-xs font-medium text-[var(--accent)] transition hover:opacity-90"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>{showEmbed ? 'بستن پخش آنلاین' : `پخش آنلاین از ${external.label}`}</span>
                      </button>
                    )}
                    <a
                      href={external.originalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/6 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-white/12"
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
                  className="inline-flex items-center gap-1.5 text-xs text-[var(--accent)] hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>لینک حرکت جایگزین: {activeVideoExercise.alternativeName || altExternal.label}</span>
                </a>
              )}
            </div>
          )}

          {/* Live Technical Cue Summary Below Player */}
          <div className="glass-card-soft space-y-2.5 p-4">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-xl bg-white/5 px-3 py-2">
                <div className="text-[10.5px] text-[var(--muted)]">ست و تکرار</div>
                <div className="num mt-0.5 text-xs font-bold text-white">
                  {activeVideoExercise.sets} × {activeVideoExercise.repsText}
                </div>
              </div>
              {activeVideoExercise.intensity && (
                <div className="rounded-xl bg-white/5 px-3 py-2">
                  <div className="text-[10.5px] text-[var(--muted)]">شدت</div>
                  <div className="num-en mt-0.5 text-xs font-bold text-white">
                    {activeVideoExercise.intensity}
                  </div>
                </div>
              )}
              {activeVideoExercise.restText && (
                <div className="rounded-xl bg-white/5 px-3 py-2">
                  <div className="text-[10.5px] text-[var(--muted)]">استراحت</div>
                  <div className="num mt-0.5 text-xs font-bold text-white">
                    {activeVideoExercise.restText}
                  </div>
                </div>
              )}
              {activeVideoExercise.tempo && (
                <div className="rounded-xl bg-white/5 px-3 py-2">
                  <div className="text-[10.5px] text-[var(--muted)]">تمپو</div>
                  <div className="num-en mt-0.5 text-xs font-bold text-[var(--accent)]">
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
                    : 'rgba(255,255,255,0.04)',
                  border: activeVideoExercise.isKneeSafetyNote
                    ? '1px solid rgba(245, 185, 66, 0.28)'
                    : '1px solid rgba(255,255,255,0.06)',
                  color: activeVideoExercise.isKneeSafetyNote ? '#ffd77d' : 'var(--text-2)',
                }}
              >
                {activeVideoExercise.isKneeSafetyNote && (
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]" />
                )}
                <span>{activeVideoExercise.notes}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
