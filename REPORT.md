# al-iqamah-api — কোড অডিট রিপোর্ট

## ১. Summary

- বর্তমান কোডে route হলো `/api/v1/timings/*` (plural) এবং `/api/v1/health`; প্রদত্ত facts অনুযায়ী `/api/v1/timing/*` (singular) বলা হলেও সেই path-এর ফাইলগুলো working tree-এ ডিলিটেড (`git status`)।
- স্ট্যাক মেলে: Next.js `16.4.6`, React `19.3.0`, TypeScript strict, Zod `^4.6.7`, pnpm `12.23.0`; শুধু route handler আছে (`package.json:5-25`, `tsconfig.json:7`)।
- প্রতিটি request-এ একটিমাত্র Aladhan fetch; `all` endpoint এক fetch থেকে সব derived result বানায় (`libs/prayer_times/all.ts:9-12`)।
- `latitude`/`longitude` range, `school`, `method`, `date` ভ্যালিডেশন আছে; URL-এ `URLSearchParams` ব্যবহার হয়; error helper প্রকৃত HTTP status সেট করে (`validators/query.schema.ts:23-46`, `utils/error_handling_utils.ts:19-28`)।
- প্রধান বাগ: `health/route.ts` খালি—`tsc` ব্যর্থ; `duhaStartTime`-এ `HH:60` হতে পারে; upstream time string validate হয় না; `isha` window-এর শেষ সময় midnight-এর পর বোঝা হয় কিন্তু body-এ তারিখ নেই।
- কোনো test script/test file নেই; `old/` ও `.vscode/` untracked এবং ignored নয়; `pnpm lint` শুধু `old/`-এ একটি warning দেয়।

## ২. Findings

### ২.১ Bugs and correctness

| ID | Severity | Confidence | File:Line | Problem | Evidence |
|---|---|---|---|---|---|
| B1 | high | verified | `app/api/v1/health/route.ts:1` | ফাইলটি খালি—কোনো `GET` export নেই; generated type এটিকে module হিসেবে পাই না, ফলে `tsc --noEmit` ব্যর্থ (`TS2306`)। | `'(খালি ফাইল; 0 লাইন)'` |
| B2 | medium | verified | `libs/prayer_times/nafl.ts:18-25`, `utils/formatters.ts:1-2` | `Math.ceil(minutes)`-এর কারণে minute `60` হতে পারে; ফলে `duhaStartTime` অবৈধ `HH:MM` (`06:60`) হতে পারে। node দিয়ে `sunrise=06:00`, `dayLength=239` এ `"60"` reproduce করা হয়েছে। | `Math.ceil(startingOfOneFourth % 60),` / `return String(num).padStart(2, "0");` |
| B3 | medium | verified | `validators/provider_response.schema.ts:6-13`, `utils/timing_utils.ts:12-14` | Upstream time string শুধু `z.string()` দিয়ে validate হয়; `HH:MM` ফরম্যাট চেক নেই। বিকৃত মান পাস করে `"25:70"` → `1570` minute দেয় (node-এ চালিয়ে দেখা হয়েছে)। | `"Fajr": z.string(),` / `return hours * 60 + mins;` |
| B4 | medium | verified | `libs/prayer_times/wajib.ts:21`, `utils/timing_utils.ts:7` | `isha.end` একই দিনের `Fajr - 1` দেখায়, অথচ শেষ সময় পরের দিনের ভোর; response-এ date/timezone field নেই, তাই client এটি ভুল ব্যাখ্যা করতে পারে। node-এ `Isha=20:00`, `Fajr=05:00` → end `04:59`। | `isha: { start: Isha, end: addMins(Fajr, -1) },` |
| B5 | medium | verified | `libs/aladhan/client.ts:36-37` | Upstream-এর ভুল ডেটা হিসেবে 500 দেওয়া হয়; এই ব্যর্থতা upstream-এর দ্বারা সৃষ্ট। | `throw new UpstreamError(500, "got invalid data from provider");` |
| B6 | low | verified | `libs/aladhan/client.ts:29-30`, `utils/error_handling_utils.ts:6-12` | Upstream `429`/`Retry-After` আলাদাভাবে handle হয় না; সব non-OK কে 502 করা হয়। Retry mechanism-ও কোডে নেই। | `if (!fetchedTimingBuffur.ok)` |
| B7 | low | verified | `utils/error_handling_utils.ts:49-57` | `ValidationError`-এর `name` ভুলভাবে `"UpstreamError"` সেট করা—error log/debugging বিভ্রান্তিকর। | `this.name = "UpstreamError";` |
| B8 | low | verified | `validators/query.schema.ts:40-45`, `utils/date_utils.ts:16-23` | Default date সার্ভারের স্থানীয় `new Date()` থেকে তৈরি; request-এ timezone pass করা হয় না, তাই Deployment TZ-এর উপর ফলাফল নির্ভর করে। | `.default(formatDate(new Date())),` |

Scoped ফাইলে `any` টাইপ বা module-level mutable state পাওয়া যায়নি (grep)।

### ২.২ Validation and security

| ID | Severity | Confidence | File:Line | Problem | Evidence |
|---|---|---|---|---|---|
| V1 | low | verified | `validators/parse_query_params.ts:6-8`, `validators/query.schema.ts:23` | অজানা query param চুপচাপ বাদ দেওয়া হয়; reject বা document করা হয় না। node-এ `foo=bar` সহ parse সফল হয়েছে। | `const params = Object.fromEntries(queryParams);` |
| V2 | low | verified | `configs/constants.ts:23-24`, `libs/aladhan/client.ts:8-13` | `method=15` গ্রহণযোগ্য, কিন্তু client `shafaq` পাঠায় না; Aladhan `/v1/methods`-এ মেথডের `params.shafaq="general"` দেখা যায়—অর্থাৎ default চুপচাপ ব্যবহৃত হয়। | `// Requires the \`shafaq\` parameter.` |
| V3 | low | verified | `app/api/v1/timings/route.ts:10` (এবং অন্য ৪ route) | কোনো `Access-Control-Allow-Origin`, `Cache-Control`, `ETag` বা rate-limit header সেট করা হয় না (grep-এ কোনো matches নেই)। | `return Response.json(allTimings);` |
| V4 | low | verified | `utils/date_utils.ts:5-13` | `0000-0099` সাল JS `Date(year, …)`-এ `1900+year` হওয়ায় সবসময় invalid; কোনো স্পষ্ট year bound/documentation নেই। node-এ `01-01-0099` → `false`। | `const validDate = new Date(year, month - 1, day);` |

যাচাই করা হয়েছে: `latitude=0`/`longitude=0` গ্রহণযোগ্য; `Infinity`, `91`, `abc` reject হয়; `31-02-2026` reject হয়; `29-02-2028` গ্রহণযোগ্য; upstream URL-এ value `URLSearchParams` দিয়ে encoded; fetch-এ `AbortSignal.timeout(4000)` আছে; unexpected error-এ client-এ শুধু generic `"something went wrong!"` যায়—এক্ষেত্রে internal detail leak-এর প্রমাণ নেই।

### ২.৩ Error handling consistency

সব route-এর আচরণ (read করা হয়েছে):

| Route | আচরণ |
|---|---|
| `GET /api/v1/timings` | `parseQueryParams` → `getAllTimings` → `Response.json(..., 200)`; catch → `throwErrorToClient` |
| `GET /api/v1/timings/wajib` | একই প্যাটার্ন; `getWajibTimings` |
| `GET /api/v1/timings/nafl` | একই প্যাটার্ন; `getNaflTimings` |
| `GET /api/v1/timings/haram` | একই প্যাটার্ন; `getHaramTimings` |
| `GET /api/v1/timings/siyam` | একই প্যাটার্ন; `getSiyamTimings` |
| `GET /api/v1/health` | কোনো handler নেই (B1) |
| অজানা route / unsupported method | framework-এর default 404/405; problem+json ফরম্যাট প্রযোজ্য কি না চালিয়ে যাচাই করা হয়নি |

পাঁচটি timings route-এ একই error class, একই catch block এবং একই `application/problem+json` body ব্যবহৃত হয়; `errorResponse`-এ `{ status }` দেওয়ায় body-এর `status` ও প্রকৃত HTTP status মেলে (`utils/error_handling_utils.ts:19-28`)。

| ID | Severity | Confidence | File:Line | Problem | Evidence |
|---|---|---|---|---|---|
| E1 | low | verified | `utils/error_handling_utils.ts:6-12`, `49-53`, `validators/parse_query_params.ts:10-11` | `404` title define করা আছে এবং `ValidationError` 404 নিতে পারে, কিন্তু কোনো code path 404 emit করে না; parse সবসময় 400 দেয়। | `404: "Not Found",` / `400,` |

### ২.৪ Prayer time logic

Formulas (সব সময় `HH:MM` string; `-1` মানে আগের মিনিট):

| Derived | File:Line | Formula | Fiqh-dependent / setting |
|---|---|---|---|
| wajib | `libs/prayer_times/wajib.ts:17-21` | fajr `[Fajr, Sunrise-1]`; dhuhr `[Dhuhr, Asr-1]`; asr `[Asr, Sunset-1]`; maghrib `[Maghrib, Isha-1]`; isha `[Isha, Fajr-1]` | Asr-এর শেষ `Sunset` বা `Maghrib`—`scholarly opinion varies`; setting: `school` শুধু Asr-এর শুরু নির্ধারণ করে |
| haram | `libs/prayer_times/haram.ts:16-18` | sunrise `[Sunrise, Sunrise+15]`; jawal `[Dhuhr-11, Dhuhr-1]`; sunset `[Sunset-16, Sunset]` | মিনিটের নির্দিষ্ট সীমা `scholarly opinion varies`; setting: কোনো expose নেই |
| nafl | `libs/prayer_times/nafl.ts:15-31` | `duhaStart = Sunrise + (Sunset-Sunrise)/4` (hour `floor`, minute `ceil`); ishraq `[Sunrise+11, duhaStart-1]`; duha `[duhaStart, Dhuhr-11]`; awwabin `[Maghrib, Isha-1]`; tahajjud `[Isha, Fajr-1]` | Ishraq/Duha/Tahajjud window `scholarly opinion varies`; setting: expose নেই |
| siyam | `libs/prayer_times/siyam.ts:12-16` | `suhur=Imsak`; `iftar=Sunset` | `iftar` Sunset না Maghrib—`scholarly opinion varies`; setting: expose নেই |

Hanafi/Shafi'i: client শুধু `params.set("school", school)` দিয়ে মাযহাব পাঠায় (`libs/aladhan/client.ts:12`), কোডে কোনো branch নেই। Aladhan-এ একই `method=1`, একই তারিখ/কোঅর্ডিনেটে `school=0` ও `school=1` কল করে দেখা গেছে: শুধু Asr `14:47` → `15:32`, বাকি সব সময় অপরিবর্তিত (URL §৬-এ)।

| ID | Severity | Confidence | File:Line | Problem | Evidence |
|---|---|---|---|---|---|
| P1 | medium | verified | `libs/prayer_times/haram.ts:17-18`, `configs/constants.ts:5-6` | `ZAWAL_FORBIDDEN_MIN=10` ও `SUNSET_FORBIDDEN_MIN=15` define থাকলেও কোডে `-11`/`-16` literal ব্যবহার হয়; constant ও বাস্তব ফরম্যাট মেলে না। | `jawal: { start: addMins(Dhuhr, -11), end: addMins(Dhuhr, -1) },` / `export const ZAWAL_FORBIDDEN_MIN = 10;` |
| P2 | low | verified | `libs/prayer_times/nafl.ts:28-31`, `validators/provider_response.schema.ts:6-13` | `11`, `1/4`, `-11` magic number; Upstream-এর `Lastthird` field schema-এ বাদ দেওয়া হয়, tahajjud same-day `Fajr-1` পর্যন্ত দেখানো হয় (`scholarly opinion varies`; setting: `Lastthird` ব্যবহার)। | `tahajjud: { start: Isha, end: addMins(Fajr, -1) },` |
| P3 | low | verified | `libs/prayer_times/siyam.ts:12-15` | `iftar` হিসেবে `Sunset` নেওয়া হয়, যদিচ upstream `Maghrib`-ও দেয় (`scholarly opinion varies`; setting: iftar source)। | `const { Imsak: suhur, Sunset: iftar } = response.data.timings;` |

`11`/`16`-এর মতো offset-এর বৈধতা কোনো fiqh উৎস থেকে যাচাই করা হয়নি; সেগুলোকে “ভুল” বলা হচ্ছে না, শুধু magic number ও অব্যবহৃত constant হিসেবে রিপোর্ট করা হচ্ছে।

### ২.৫ Naming and structure

| ID | Severity | Confidence | File:Line | Problem | Evidence |
|---|---|---|---|---|---|
| N1 | medium | verified | `app/api/v1/timings/route.ts:1`, `git status --short` | প্রদত্ত facts অনুযায়ী route `/api/v1/timing/*`; বাস্তব untracked folder `timings/`, tracked `timing/*/route.ts` ডিলিটেড; `validator/` বদলে `validators/`, `types/types.ts` ডিলিটেড—মাইগ্রেশন অবস্থা অস্পষ্ট। | `?? app/api/v1/timings/` / `D app/api/v1/timing/wajib/route.ts` |
| N2 | low | verified | `libs/aladhan/schema.ts:19-31` | `timingsSchema` `validators/provider_response.schema.ts`-এর duplicate, কিন্তু `Imsak` নেই; grep-এ কোনো usage নেই—dead code। | `export const timingsSchema = z.object({` |
| N3 | low | verified | `next.config.ts:10-17`, `package.json:11-24` | Tailwind turbopack rule আছে, কিন্তু কোনো CSS file বা Tailwind dependency নেই। | `loaders: ["@tailwindcss/turbopack"],` |
| N4 | low | verified | `libs/aladhan/client.ts:17`, `utils/timing_utils.ts:6`, `utils/error_handling_utils.ts:56` | টাইপো: `fetchedTimingBuffur`, `minuites`, এবং `ValidationError.name = "UpstreamError"` (B7)। | `let fetchedTimingBuffur;` / `// turn into minuites + offsetMin and keep in 24 hours` |
| N5 | low | verified | `app/api/v1/timings/{route,wajib,nafl,haram,siyam}/route.ts:6-13` | একই parse/catch/response boilerplate ৫ বার duplication। | `return throwErrorToClient(error);` |

### ২.৬ Tests and tooling

| ID | Severity | Confidence | File:Line | Problem | Evidence |
|---|---|---|---|---|---|
| T1 | medium | verified | `package.json:5-10`, `tests/` (খালি) | কোনো `test` script, test dependency বা test file নেই; `tests/` directory খালি। | `"lint": "eslint"` |
| T2 | low | verified | `.gitignore:1-41`, `old/.libs/aladhan/client.ts:10` | `old/` untracked এবং ignored নয়; `pnpm lint` সেখান থেকে ১টি warning দেয় (scope অনুযায়ী `old/` পড়া হয়নি, শুধু lint output)। | `'method' is defined but never used` |
| T3 | low | verified | `.vscode/settings.json:2-4`, `.gitignore` | `.vscode/` untracked/ignored নয়; settings-এ `"*.*": true` দিয়ে editor-এ সব file লুকানো হয়। | `"*.*": true,` |
| T4 | low | verified | `README.md:1` | `README.md` খালি; API contract/docs কোডে নেই। | `'(খালি ফাইল; 0 লাইন)'` |

ignored হওয়া উচিত এমন untracked file: `.vscode/settings.json` এবং `old/`-এর সব file। `app/api/v1/timings/*` ও `validators/*` untracked হলেও এগুলো বর্তমান source—এগুলো ignore করা উচিত নয়।

## ৩. Top 10 findings by severity

- B1
- B2
- B3
- B4
- B5
- P1
- T1
- N1
- V3
- V2

## ৪. Could not verify

- Server চালানো হয়নি; তাই runtime-এ actual HTTP status, 404/405 body, CORS/cache/rate-limit header সরাসরি observe করা হয়নি—কোড-অনুপস্থিতি verify করা হয়েছে, runtime আচরণ নয়।
- `node_modules/next/dist/docs` খোঁজা হয়েছে কিন্তু কোনো `docs` directory পাওয়া যায়নি; Next.js 16.4.6-এর `next: { revalidate }` আচরণ framework docs থেকে cross-check করা যায়নি।
- Islamic Foundation Bangladesh-এর অফিশিয়াল method/timetable যাচাই করা হয়নি; তাই বাংলাদেশ-নির্দিষ্ট কোনো method দাবি করা হচ্ছে না।
- Haram/Nafl মিনিট offset-এর fiqh ভিত্তি কোনো external source থেকে যাচাই করা হয়নি; সেগুলো “scholarly opinion varies” হিসেবে রাখা হয়েছে।
- `git` ইতিহাস বা commit intent পড়া হয়নি; শুধু বর্তমান working tree ও `git status` ব্যবহার করা হয়েছে।

## ৫. Commands you ran and their results

- `git status --short` — ৫টি `app/api/v1/timing/*/route.ts`, `types/types.ts`, `validator/*` ডিলিটেড; `libs/`, `utils/`, `package.json` modified; `.vscode/`, `old/`, `app/api/v1/timings/`, `validators/` untracked।
- `git diff --stat` — 18 files changed, 133 insertions(+), 195 deletions(-)।
- `pnpm exec tsc --noEmit --incremental false` — ব্যর্থ: `.next/dev/types/validator.ts(24,39): error TS2306: File '.../app/api/v1/health/route.ts' is not a module.` (`tsconfig.tsbuildinfo` যাতে না বদলায় `--incremental false`)।
- `pnpm lint` — 0 error, 1 warning: `old/.libs/aladhan/client.ts:10:3 'method' is defined but never used`।
- Node type-stripping + alias hook দিয়ে project-এর `query.schema.ts`, `date_utils.ts`, `timing_utils.ts`, `formatters.ts` সরাসরি import করে চালানো হয়েছে — results: `lat=0` pass; `Infinity`/`91`/`abc` fail; `foo` strip; `31-02-2026` false, `29-02-2028` true, `01-01-0099` false; `toMin("25:70")=1570`; quarter → minute `"60"`; `addMins("20:00",-1)="19:59"`।
- `grep` (scoped files) — `any`, `Access-Control`, `Cache-Control`, `RateLimit`, `429`, `Retry-After`, `use cache` কোনো matches নেই; `AbortSignal.timeout(4000)` ও `next: { revalidate: 3600 }` আছে; `timingsSchema`, `ZAWAL_FORBIDDEN_MIN`, `SUNSET_FORBIDDEN_MIN` শুধু define হয়েছে, usage নেই।
- `webfetch` — Aladhan `/v1/methods`, Aladhan `school=0`/`school=1`, Open-Meteo docs, GitHub REST docs, Stripe errors, Aladhan `method=15` সফলভাবে পড়া হয়েছে (URL §৬-এ)।
- `find node_modules/next -maxdepth 4 -type d -name docs` — কোনো output নেই।

## ৬. Comparison with real projects (scope section 7)

| Project | Verified claim + exact URL | Project-এর অবস্থা |
|---|---|---|
| Aladhan API | `https://api.aladhan.com/v1/methods` — `method` আলাদা id/params (`1=Karachi Fajr 18/Isha 18`, `0=Jafari Fajr 16/Isha 14`)। `https://api.aladhan.com/v1/timings/28-11-2026?latitude=22.3569&longitude=91.7832&method=1&school=0` ও `...&school=1` — `meta.school` STANDARD/HANAFI; শুধু Asr `14:47`→`15:32`। | `school` আলাদা param হিসেবে পাঠানো হয় (`libs/aladhan/client.ts:12`), `method` default `"1"` (`validators/query.schema.ts:39`)। Aladhan-এ date path-এ, এখানে query-তে (`validators/query.schema.ts:40-45`)। |
| Open-Meteo | `https://open-meteo.com/en/docs` — `/v1/forecast`, `latitude`/`longitude` required, `timezone=auto` documented; error-এ HTTP `400` সহ `{"error": true, "reason": ...}`। | version path `/api/v1` (`app/api/v1/timings/route.ts`); error `application/problem+json` (`utils/error_handling_utils.ts:19-28`); `timezone` param নেই। |
| GitHub REST | `https://docs.github.com/en/rest/using-the-rest-api/getting-started-with-the-rest-api?apiVersion=2022-11-28` — `Accept`, `X-GitHub-Api-Version`, `User-Agent`; response-এ `ETag`, `Cache-Control`, `x-ratelimit-*`, `Access-Control-Allow-Origin` দেখানো হয়েছে। | version header নেই; rate-limit/ETag/CORS header কোডে নেই (V3)। |
| Stripe API | `https://docs.stripe.com/api/errors` — 2xx/4xx/5xx status semantics, `429`-এ exponential backoff, machine-readable `code`, `doc_url`, `param`। | status title map আছে (`utils/error_handling_utils.ts:6-12`), কিন্তু stable machine code নেই; upstream 429 → 502 (B6)। |

## ৭. Feature ideas (scope section 8)

- Monthly/calendar range endpoint — medium
- Current/next prayer with countdown — small
- OpenAPI documentation — small
- Rate-limit, ETag ও Cache-Control headers — small
- Upstream outage-এ local `adhan` fallback — large
