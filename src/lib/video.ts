export type ExternalVideoKind = 'youtube' | 'aparat' | 'instagram' | 'article';

export interface ParsedExternalLink {
  kind: ExternalVideoKind;
  originalUrl: string;
  embedUrl?: string;
  label: string;
  hint: string;
}

export function parseExternalVideoUrl(url?: string): ParsedExternalLink | null {
  if (!url) return null;

  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '').toLowerCase();

    // YouTube watch / shorts / youtu.be
    if (host.includes('youtube.com') || host === 'youtu.be') {
      let videoId = '';
      if (host === 'youtu.be') {
        videoId = u.pathname.slice(1).split('/')[0];
      } else if (u.pathname.startsWith('/shorts/')) {
        videoId = u.pathname.split('/shorts/')[1]?.split('/')[0] ?? '';
      } else if (u.pathname.startsWith('/embed/')) {
        videoId = u.pathname.split('/embed/')[1]?.split('/')[0] ?? '';
      } else {
        videoId = u.searchParams.get('v') ?? '';
      }

      if (videoId) {
        return {
          kind: 'youtube',
          originalUrl: url,
          embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`,
          label: 'یوتیوب',
          hint: 'در ایران ممکن است برای پخش آنلاین نیاز به فیلترشکن باشد؛ می‌توانید فایلش را روی گوشی ذخیره کنید.',
        };
      }
    }

    // Aparat
    if (host.includes('aparat.com')) {
      const match = u.pathname.match(/\/v\/([a-zA-Z0-9]+)/);
      const hash = match?.[1];
      if (hash) {
        return {
          kind: 'aparat',
          originalUrl: url,
          embedUrl: `https://www.aparat.com/video/video/embed/videohash/${hash}/vt/frame`,
          label: 'آپارات',
          hint: 'پخش آنلاین از آپارات بدون نیاز به فیلترشکن در دسترس است.',
        };
      }
    }

    // Instagram Reel / Post
    if (host.includes('instagram.com')) {
      return {
        kind: 'instagram',
        originalUrl: url,
        label: 'اینستاگرام',
        hint: 'اینستاگرام اجازه‌ی پخش اختصاصی با کنترل عقب/جلو را در وب نمی‌دهد؛ می‌توانید مستقیماً بازش کنید یا ویدیوی حرکت را آفلاین آپلود کنید.',
      };
    }

    return {
      kind: 'article',
      originalUrl: url,
      label: 'راهنمای آنلاین',
      hint: 'این لینک یک صفحه‌ی راهنمای آموزشی در وب است.',
    };
  } catch {
    return {
      kind: 'article',
      originalUrl: url,
      label: 'لینک مرجع',
      hint: 'برای مشاهده‌ی منبع حرکت روی دکمه‌ی زیر بزنید.',
    };
  }
}

export function validateVideoFile(file: File): { ok: boolean; warning?: string; error?: string } {
  const isVideo = file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v)$/i.test(file.name);
  if (!isVideo) {
    return { ok: false, error: 'لطفاً یک فایل ویدیویی معتبر (ترجیحاً MP4) انتخاب کنید.' };
  }
  const sizeMb = file.size / (1024 * 1024);
  if (sizeMb > 80) {
    return {
      ok: true,
      warning: `حجم این فایل (${sizeMb.toFixed(0)} مگابایت) زیاد است. برای عملکرد عالی در مرورگر موبایل، ویدیوهای کوتاه زیر ۲۰ مگابایت پیشنهاد می‌شوند.`,
    };
  }
  if (!file.type.includes('mp4') && /\.mov$/i.test(file.name)) {
    return {
      ok: true,
      warning: 'فایل MOV ممکن است در بعضی مرورگرهای اندروید/دسکتاپ پخش نشود؛ MP4 سازگارترین فرمت است.',
    };
  }
  return { ok: true };
}
