# THIRDLINE | Football Analytics

**سامانه تحلیل داده فوتبال، مقایسه باشگاه‌ها و داده‌کاوی لیگ برتر انگلیس**

[English](#english) · [نسخه اولیه پروژه](https://github.com/MohammadBorji83/football-team-search)

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black) ![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white) ![Python](https://img.shields.io/badge/Python-3-3776AB?logo=python&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white) ![SQLite](https://img.shields.io/badge/SQLite-Database-003B57?logo=sqlite&logoColor=white)

## معرفی پروژه

Thirdline یک پروژه نمونه‌کار فول‌استک برای تبدیل داده مسابقات فوتبال به بینش قابل بررسی است. این پروژه بازطراحی و توسعه‌ی Football Team Search است؛ از یک ابزار ساده جست‌وجوی تیم‌ها به داشبورد تحلیل آماری، مقایسه تیم‌ها، داده‌کاوی و خط پردازش خودکار داده در Python تبدیل شده است.

> وضعیت انتشار: سورس پروژه و فایل طراحی در این ریپازیتوری قرار دارند. آرشیو مسابقات و نشان‌های باشگاهی که حق بازنشرشان تأیید نشده است عمداً در ریپو قرار نگرفته‌اند؛ اجرای دموی Vercel به یک آرشیو داده و دارایی‌های بصری مجاز نیاز دارد.

## امکانات

- صفحه اصلی تعاملی با طراحی اختصاصی زمین فوتبال، به همراه رابط واکنش‌گرا و دوزبانه فارسی/انگلیسی.
- داشبورد فصل، پروفایل باشگاه، جدول رده‌بندی، آمار بازی‌های خانگی و خارج از خانه و فرم تیم‌ها.
- مقایسه دو باشگاه، آمار رودررو، نمودارهای امتیاز و گل و شاخص‌های عملکرد.
- بخش Data Mining برای مرور الگوها، تحلیل ویژگی‌ها و نمایش نتایج ارزیابی مدل‌های آماری.
- DataScout: خط پردازش خودکار Python برای جمع‌آوری، اعتبارسنجی، نگهداری کش معتبر و تولید داده‌های تحلیلی در نسخه محلی.
- خروجی‌های CSV، JSON و SQLite در خط پردازش محلی؛ حالت دمو با داده آرشیوی و بدون نیاز به سرویس Python.

## داده و ارزیابی

آمار زیر مربوط به نسخه محلی بررسی‌شده در ۲۸ دسامبر ۲۰۲۶ است، نه یک سرویس زنده یا وعده به‌روز بودن داده‌ها:

| شاخص | مقدار |
| --- | ---: |
| مسابقات آرشیو نمایشی | ۳٬۹۷۰ |
| باشگاه‌ها در مجموع | ۳۵ |
| فصل‌های کامل | ۱۰ (۲۰۱۶–۱۷ تا ۲۰۲۵–۲۶) |
| مسابقات فصل جاری ۲۰۲۶–۲۷ | ۱۷۰ |
| آخرین تاریخ مسابقه در آرشیو | ۲۰۲۶-۱۲-۲۷ |

مدل طبقه‌بندی Softmax با تقسیم زمانی داده‌ها، ۳٬۴۲۰ مسابقه آموزشی و ۳۸۰ مسابقه آزمون از فصل ۲۰۲۵–۲۶ بررسی شده است. دقت مشاهده‌شده در این آزمون ۴۷٫۶۳٪ در مقابل ۴۲٫۶۳٪ مبنای فراوانی تاریخی است؛ نتیجه برای نمایش روش تحلیل است و تضمینی درباره مسابقات آینده نیست. خوشه‌بندی K-means نیز برای تحلیل توصیفی فصل‌های کامل پیاده‌سازی شده است.

## معماری و فناوری‌ها

```text
Data sources (authorized) → DataScout (Python)
                           ↓
                 Validation and cache
                           ↓
                 Pandas / NumPy analytics
                           ↓
               SQLite + CSV / JSON exports
                           ↓
                  React / Vite dashboard
```

| بخش | فناوری |
| --- | --- |
| رابط کاربری | React 19، TypeScript، Vite 7، Tailwind CSS 4، GSAP، Lenis |
| پردازش و API محلی | Python، requests، pandas، NumPy، HTTP server |
| ذخیره داده محلی | SQLite، CSV و JSON |
| طراحی | Figma، رابط RTL/LTR |
| تست | Python unittest، Node.js test runner، TypeScript |

ساختار موردنظر پس از تکمیل انتشار سورس:

```text
frontend/       # dashboard, tests, Vercel demo configuration
backend/        # local API and dataset export
agent/          # data collection, validation, processing
analytics/      # statistics, features, mining
tests/          # Python tests
Thirdline.fig   # original UI design
```

## اجرا و انتشار

دستورها برای زمانی هستند که سورس پروژه و آرشیو داده دارای مجوز در ریپو یا محیط توسعه در دسترس باشند.

**دموی آرشیوی (بدون بک‌اند):**

```bash
cd frontend
npm ci
npm run build:demo
```

پوشه خروجی `vercel-demo` را با یک سرور فایل استاتیک اجرا کنید. فایل `worker/agent.json` باید شامل نمونه داده‌ای باشد که اجازه استفاده و بازنشر آن وجود دارد. برای نمایش نشان باشگاه‌ها نیز دارایی‌های دارای مجوز را در `frontend/public/crests/` قرار دهید. تست‌های وابسته به داده و نشان‌ها بعد از آماده بودن این فایل‌ها قابل تکرارند.

تنظیمات Vercel برای ریپازیتوری کامل: Framework = Vite، Root Directory = `frontend`، Build Command = `npm run build:demo` و Output Directory = `vercel-demo`. در این حالت API و دیتابیس ابری لازم نیستند؛ اجرای DataScout و به‌روزرسانی داده در دمو غیرفعال است.

**نسخه محلی (خط پردازش و API):**

```bash
python -m pip install -r agent/requirements.txt
python -m agent.main --offline --years 10 --as-of 2026-12-28
python -m backend.dashboard
```

فرمان آفلاین نیازمند کش اولیه معتبر است. پس از ساخت فرانت‌اند با `npm run build` در `frontend`، از ریشه پروژه `python -m backend.main` را اجرا کنید. API محلی در `http://127.0.0.1:8035/` در دسترس است. برای سرویس عمومی زنده، استقرار API تولیدی، داده با مجوز مناسب، ذخیره‌سازی دائمی، محدودیت نرخ و احراز هویت برای به‌روزرسانی ضروری است.

## کیفیت و محدودیت‌ها

- در بازبینی محلی: ۱۸ تست Python و ۷ تست JavaScript پاس شدند؛ TypeScript نیز بدون خطا بررسی شد.
- هفت مسیر داخلی در اندازه دسکتاپ و موبایل، روی بیلد استاتیک بدون API، رندر شدند.
- DataScout یک خط پردازش خودکار و اعتبارسنجی داده است؛ ادعای اجرای مدل زبانی یا ایجنت مبتنی بر LLM ندارد.
- آرشیو داده فقط لیگ برتر انگلیس را پوشش می‌دهد. داده جزئی برخی مسابقات می‌تواند ناقص باشد و دموی استاتیک داده زنده دریافت نمی‌کند.

## منابع و حقوق داده

منابع استفاده‌شده در محیط توسعه: [Football-Data](https://football-data.co.uk/) و [Fantasy Premier League](https://fantasy.premierleague.com/). دسترسی رایگان به داده به معنی اجازه بازنشر نیست؛ شرایط [Football-Data](https://football-data.co.uk/contact.php) و [Premier League](https://www.premierleague.com/en/terms-and-conditions) را رعایت کنید. نشان‌های باشگاه‌ها متعلق به صاحبان حقوقشان هستند. این پروژه با لیگ برتر یا باشگاه‌ها وابستگی رسمی ندارد. داده‌ها، عکس‌ها و نشان‌های بدون مجوز بازنشر، کلیدها و فایل‌های خصوصی نباید وارد ریپوی عمومی یا دموی آنلاین شوند.

---

<a id="english"></a>

## English

Thirdline is a bilingual football analytics portfolio project. It reimagines the original [Football Team Search](https://github.com/MohammadBorji83/football-team-search) as a data-driven dashboard with club comparison, standings, head-to-head analysis, data mining and an automated Python data pipeline.

**Release status:** Source code and the design file are published here. The match archive and club crest assets whose redistribution permissions are unconfirmed are intentionally excluded. The Vercel demo requires an authorized archive and visual assets; no public demo is claimed.

### Features

- Responsive, custom football-themed interface with English and Persian layouts.
- Season dashboards, league tables, club profiles, head-to-head comparisons, home/away filters and interactive charts.
- DataScout pipeline for automated collection, validation, last-good cache fallback and analytical exports in the local version.
- Exploratory data analysis, reproducible clustering and a temporally separated classification backtest.
- Static archive demo built with Vite, without Python services or a hosted database.

### Data and engineering

The reviewed local dataset on December 28, 2026 contains 3,970 matches across 35 clubs: ten complete Premier League seasons (2016–17 to 2025–26) and 170 matches from 2026–27. The latest archived match is dated December 27, 2026. A softmax classifier achieved 47.63% accuracy on the 380-match 2025–26 holdout, versus a 42.63% historical-frequency baseline (3,420 training matches). These are historical evaluation results, not predictions or performance guarantees.

**Stack:** React 19, TypeScript, Vite 7, Tailwind CSS 4, GSAP, Lenis, Python, pandas, NumPy, SQLite and Figma.

### Run and deploy

Once an authorized archive and approved visual assets are available, run `npm ci` and `npm run build:demo` from `frontend/`. The Vercel static deployment uses root directory `frontend`, build command `npm run build:demo`, and output directory `vercel-demo`. No environment variables or hosted backend are required for that demo. Refresh and data collection are deliberately disabled. The local Python workflow and commands are documented above.

### Verification and limitations

The local review passed 18 Python tests, 7 JavaScript tests and TypeScript checking. Seven internal routes rendered in both desktop and mobile viewports without API requests in the static build. DataScout is an automated pipeline, not an LLM-powered agent. The public demo is historical, not a live feed. The production live API would require persistent storage and authenticated, rate-limited refresh operations.

Thirdline is an independent educational portfolio project. Development data sources are Football-Data and Fantasy Premier League. Their data and club marks are subject to separate usage rights; use only data and artwork authorized for redistribution in public deployments. See the source terms linked above.

**Developer:** [Mohammad Borji](https://github.com/MohammadBorji83)
