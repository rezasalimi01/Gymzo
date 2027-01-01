# Gymzo — راهنمای پروژه و قوانین توسعه‌دهندگان و ایجنت‌ها

وب‌اپلیکیشن باشگاهی **Gymzo** با رویکرد **Mobile-First**، راست‌چین کامل (`RTL`)، ظاهر شیشه‌ای و تیره (Obsidian Glass + رنگ اصلی قابل تغییر در تنظیمات)، اجرای آفلاین به‌عنوان `PWA`، و آماده‌ی انتشار روی **GitHub Pages** ساخته شده است.

## پشته فنی

- **فرانت‌اند:** React 19 + Vite + TypeScript (بدون Next.js یا فریم‌ورک سنگین)
- **استایل:** Tailwind CSS v4 + CSS custom properties برای تم پویا و حالت Glassmorphism
- **انیمیشن:** Framer Motion (با رعایت کامل `prefers-reduced-motion`)
- **ابزارها و کامپوننت‌های فارسی:** پکیج‌های کاشی (`@kashi-ui/persian`، `@kashi-ui/react`، `@kashi-ui/css`)
- **فونت و اعداد:** `Dana` (کپی‌شده از `poolbesaz/admin`) با مدیریت اعداد فارسی/انگلیسی از طریق `font-feature-settings: "ss02"` و `"ss03"`
- **ذخیره‌سازی آفلاین (نسخه ۱):** `IndexedDB` برای ویدیوهای آپلودی و داده‌های اصلی + اسنپ‌شات سبک در `localStorage` برای بوت فوری
- **مسیریابی و انتشار:** `HashRouter` + GitHub Actions → GitHub Pages (`base: '/Gymzo/'`)

## قوانین تفکیک‌شده

پیش از ویرایش یا افزودن ویژگی جدید، این قوانین را در `.agents/rules/` رعایت کنید:

1. `.agents/rules/design-and-glassmorphism.md` — رنگ‌ها، متغیرهای `--accent`، تایپوگرافی `Dana`، قواعد اعداد فارسی/انگلیسی و انیمیشن‌های روان.
2. `.agents/rules/rtl-ios-pwa.md` — قواعد `RTL`، جلوگیری قطعی از اسکرول افقی، سازگاری با iPhone Safari (`safe-area`, `100dvh`, `16px` روی ورودی‌ها) و پیکربندی `PWA`.
3. `.agents/rules/data-and-kashi.md` — جداسازی لایه‌ی داده (`src/lib/storage.ts`) برای مهاجرت آسان به `PHP + MariaDB` در آینده، ذخیره‌سازی ایمن ویدیو با `Blob` در `IndexedDB`، و استفاده صحیح از `@kashi-ui/*`.

## ساختار پروژه

- `src/types/gym.ts` — تایپ‌های دامنه (برنامه، روز، بخش، تمرین، ست، لاگ، پروفایل، تنظیمات)
- `src/data/defaultProgram.ts` — برنامه‌ی کامل ۷ روزه با تمام جزئیات فنی و لینک‌های مرجع
- `src/lib/storage.ts` — لایه‌ی ذخیره‌سازی انتزاعی (`IndexedDB` + Backup JSON)
- `src/lib/theme.ts` — پالت‌های رنگ اصلی قابل انتخاب و محاسبه‌ی خودکار کنتراست متن روی دکمه‌ها
- `src/lib/jalali.ts` — توابع تاریخ شمسی مبتنی بر `@kashi-ui/persian`
- `src/lib/video.ts` — تشخیص منبع ویدیو (فایل محلی، یوتیوب، آپارات، اینستاگرام، مقاله‌ی وب)
- `src/context/AppContext.tsx` — وضعیت مشترک اپ، تایمر استراحت ماندگار بین صفحات، پلیر ویدیو و اعلان‌ها
- `src/components/` — کامپوننت‌های شیشه‌ای و قابل استفاده‌ی مجدد (`BottomNav`, `BottomSheet`, `VideoPlayerSheet`, `RestTimerPill`, `ActivityRing`, `MiniBarChart`, `PersianCalendarCard`)
- `src/pages/` — `HomePage`, `WorkoutPage`, `SchedulePage`, `HistoryPage`, `SettingsPage`

## دستورات اصلی

- `npm run dev` — اجرای محیط توسعه روی `http://localhost:5173/`
- `npm run build` — بررسی TypeScript و تولید بیلد نهایی در `dist/` با `base` مناسب GitHub Pages
- `npm run preview` — تست محلی خروجی نهایی

## اصول غیرقابل مذاکره

- **موبایل اول، بدون اسکرول افقی:** هر صفحه باید در عرض `360px` تا `390px` (آیفون) و همچنین دسکتاپ (`1280px+`) تمیز و بدون سرریز افقی باشد.
- **حریم خصوصی آفلاین:** هیچ داده یا ویدیویی بدون رضایت کاربر به سرویس خارجی ارسال نمی‌شود.
- **پیشنیاز مهاجرت به بک‌اند:** کامپوننت‌های UI هرگز مستقیم با `indexedDB` یا `localStorage` صحبت نمی‌کنند؛ همه‌ی خواندن و نوشتن‌ها باید از `src/lib/storage.ts` عبور کنند تا در آینده با `api/php` جایگزین شوند.
- **راستی‌آزمایی پیش از اتمام کار:** بعد از هر تغییر معنادار، `npm run build` باید بدون خطا اجرا شود.
