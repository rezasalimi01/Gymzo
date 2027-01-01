# قوانین RTL، سازگاری iPhone Safari و PWA

## RTL و عدم سرریز افقی (Zero Horizontal Scroll)

- جهت سند روی `<html lang="fa" dir="rtl">` تنظیم است.
- روی `html`, `body`, و `#root` همیشه `overflow-x: clip;` برقرار باشد تا انیمیشن‌های slide یا glow هیچ اسکرول افقی ایجاد نکنند.
- در Tailwind فقط از کلاس‌های منطقی (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`, `text-end`) استفاده کنید؛ از `ml-`, `mr-`, `pl-`, `pr-`, `left-`, `right-` پرهیز کنید مگر برای المان‌های کاملاً متقارن یا دکمه‌های کنترل پلیر ویدیو که جهتشان ذاتی است (`dir="ltr"`).
- هر فرزند `flex` یا `grid` که ممکن است متن طولانی فارسی یا انگلیسی داشته باشد، باید `min-w-0` بگیرد.
- آیکون‌های جهت‌دار (فلش‌ها، chevron) در RTL با `rtl:rotate-180` یا چیدمان درست نمایش داده شوند.
- خطوط متنی فارسی با واژه‌ی لاتین شروع نشوند تا جهت بند خراب نشود.

## سازگاری کامل با iPhone / Safari

- تگ `<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />` همیشه حفظ شود.
- ارتفاع صفحات و شیت‌ها بر پایه‌ی `100dvh` باشد نه `100vh`.
- فاصله‌ی امن ناچ و Home Indicator با `env(safe-area-inset-top)` و `env(safe-area-inset-bottom)` روی هدر، ناوبری شناور پایین و `BottomSheet` رعایت شود.
- اندازه‌ی فونت تمام `<input>`, `<select>`, `<textarea>` در موبایل حداقل `16px` (`text-base`) باشد تا Safari هنگام فوکوس صفحه را خودکار زوم نکند.
- از `-webkit-tap-highlight-color: transparent;` و `touch-action: manipulation;` روی دکمه‌ها استفاده شود.
- در هنگام باز شدن `BottomSheet`، اسکرول پس‌زمینه قفل شود ولی اسکرول داخلی شیت روان باشد (`overscroll-behavior: contain`).

## قوانین PWA و GitHub Pages

- مسیریابی حتماً با `HashRouter` باشد تا رفرش روی GitHub Pages هرگز ۴۰۴ ندهد.
- در `vite.config.ts` هنگام `build` مقدار `base` روی `'/Gymzo/'` تنظیم می‌شود تا تمام منابع و آیکون‌ها در `https://<user>.github.io/Gymzo/` درست لود شوند.
- فونت‌های `Dana` و فایل‌های اصلی اپ باید در `workbox.globPatterns` کش شوند تا اپ بدون اینترنت هم کامل بالا بیاید.
- برای جلوگیری از خطای نمایش `apple-touch-icon` روی آیفون، فایل PNG معتبر (`public/icons/apple-touch-icon.png`) در `index.html` معرفی شود.
- از `navigator.storage.persist()` هنگام ذخیره‌ی اولین ویدیو استفاده شود و راهنمای `Add to Home Screen` در تنظیمات قرار بگیرد تا ماندگاری `IndexedDB` روی آیفون افزایش یابد.
