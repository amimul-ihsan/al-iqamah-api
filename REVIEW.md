# al-iqamah-api — কোড রিভিউ

> স্কোপ: `app/`, `libs/`, `utils/`, `types/`, কনফিগারেশন ফাইল, `package.json` এবং `REVIEW_INSTRUCTION.md` পড়া হয়েছে। কোনো existing file পরিবর্তন করা হয়নি; শুধু এই `REVIEW.md` তৈরি করা হয়েছে। `next dev`/`next build` চালানো হয়নি, যাতে `.next` artifact তৈরি না হয়। মানগুলো কোড পড়ে এবং Aladhan-এ সরাসরি কল করে যাচাই করা হয়েছে।

## ১. নির্বাহী সারাংশ (Executive summary)

- প্রকল্পটি Next.js `16.4.6`, React `19.3.0`, pnpm `12.23.0`, TypeScript strict-mode REST API; `cacheComponents: true` এবং `partialPrefetching: true` সক্রিয়, কিন্তু কোনো test, Zod, OpenAPI বা README লেখা নেই (`package.json:6-24`, `next.config.ts:5-9`, `tsconfig.json:7`, `README.md` খালি)।
- সবচেয়ে মারাত্মক বাগ: `libs/prayertimes-info.ts:5-8`-এ `shafi: 0`, `hanafi: 1` আসলে **calculation method**; আবার `libs/prayertimes-info.ts:16`-এ সবসময় `school=1` (Hanafi) পাঠানো হয়। ফলে দুই madhab আলাদা method ব্যবহার করে এবং Asr সবসময় Hanafi হয় (`/v1/methods` অনুযায়ী `0 = Jafari`, `1 = Karachi`; `PrayTimes.org` অনুযায়ী Asr factor 1x/2x)।
- সব validation error-এ body-এ `status: 400` থাকলেও প্রকৃত HTTP status `200`, কারণ `Response.json()`-এ `status` দেওয়া হয়নি (`app/api/timings/calender/route.ts:22-41` এবং অন্য ৪টি route)। RFC 9457-এ body `status` ও HTTP status একই হওয়া আবশ্যক।
- চাটগাম, ঢাকা ও লন্ডনে ৫টি তারিখে Aladhan-এর Sunrise/Sunset/Dhuhr `timeanddate.com`-এর সাথে ০–১ মিনিটের মধ্যে মিলেছে; কিন্তু `shafi` ও `hanafi`-র মধ্যে Fajr/Isha/Maghrib ৯–২৯ মিনিট পরিবর্তন হয়, যা domain rules-এর বিপরীত।
- `getNafals`-এ দিনের এক-চতুর্থাংশ ভগ্নাংশ মিনিট উৎপন্ন করে `"08:32.5"`-এর মতো অবৈধ `HH:MM` তৈরি করে (`libs/prayertimes-info.ts:99-105`, `utils/formatters.utils.ts:11-13`)।
- forbidden/nafl offset গুলো magic number; Zawal, Sunset, Ishraq, Duha এবং Tahajjud-এর সীমা ফিকহি ikhtilaf-এর বিষয় হওয়ায় সেগুলো ডকুমেন্ট/কনফিগারেবল নয়। Islamic Foundation Bangladesh-এর দলীয় নির্ধারিত পদ্ধতি যাচাই করা যায়নি (unverified)।
- `websearch` টুল বারবার “Web search cancelled” দিয়েছে; তাই দাবিগুলো webfetch/curl দিয়ে সরাসরি খোলা ডকুমেন্টশন থেকে যাচাই করা হয়েছে। Twilio ও Muslim Pro-র ডকুমেন্টশন যাচাই করা যায়নি, তাই সেগুলো সম্পর্কে কোনো দাবি করা হচ্ছে না।

## ২. স্কোরকার্ড (Scorecard)

| Section | Score | সংক্ষিপ্ত কারণ |
|---|---:|---|
| 1. Naming conventions | ৪/১০ | বেশিরভাগ function camelCase, কিন্তু route/folder typo, JSON typo, uppercase local variable এবং অস্পষ্ট resource name রয়েছে। |
| 2. Comparison with real-world projects | ২/১০ | mature REST API-র versioning, status code, error format, rate-limit, OpenAPI, testing practice-এর সাথে প্রায় কোনো মিল নেই। |
| 3. Bugs and correctness | ৩/১০ | HTTP status, input validation, upstream error handling, URL construction, caching ও fractional-time বাগ রয়েছে; তবে time wrap-around কিছুটা সতর্কতার সাথে করা হয়েছে। |
| 4. Prayer time logic | ২/১০ | madhab mapping ভুল; method silently বেছে নেওয়া হয়; একটি school বেস ধরে নেওয়া; derived times-এ off-by-one ও অবৈধ time string। |
| 5. Project structure | ৪/১০ | ভালো ভিত্তি আছে, কিন্তু client + domain logic এক ফাইলে, ৫টি route-এ duplication, dead config, কোনো test/Zod/docs নেই। |
| 6. Advice / engineering readiness | ২/১০ | পরিকল্পিত fix ছাড়া production-readiness কম; README, CI, observability, SLA নেই। |
| 7. New feature ideas / coverage | ২/১০ | শুধু single-day derived endpoints আছে; calendar, current/next, qibla, hijri, fallback, ETag, Bangla support নেই। |

## ৩. বিভাগভিত্তিক findings

### 3.1 Naming conventions — ৪/১০

| Location | বর্তমান | প্রস্তাবিত | মন্তব্য |
|---|---|---|---|
| `app/api/timings/calender/route.ts:1` | `calender` | `calendar` | REST route-এ spelling typo; এই spelling client contract-এও চলে যাচ্ছে। |
| `app/api/timings/wujubs/route.ts:1-3` | `wujubs`, `shafim`, `lattitude` | `wajib`/`obligatory`, `shafi`, `latitude` | comment-এ তিনটি typo; resource name-এর অর্থও অস্পষ্ট। |
| `app/api/timings/forbiddens/route.ts`, `app/api/timings/nafals/route.ts` | `forbiddens`, `nafals` | `forbidden-times`, `nafl-prayers` | noun phrase বেশি স্পষ্ট হবে; “forbiddens” শব্দটি API-তে প্রাকৃতিক নয়। |
| `app/api/route.ts:4` | `massage` | `message` | health response-এ typo। |
| `app/api/timings/*/route.ts:24-39`, `calender/route.ts:30-38` | `recived` | `received` |_validation error_ JSON key-এ typo, client parser ভাঙতে পারে। |
| `libs/prayertimes-info.ts:37,59,76,95` | `feching` | `fetching` | error message typo। |
| `utils/date.utils.ts:6` | `minuites` | `minutes` | comment typo। |
| `libs/prayertimes-info.ts:82` | `jawal` | `zawal` | JSON key-এর বানান; `zawal` বা `solar-noon` স্পষ্ট। |
| `libs/prayertimes-info.ts:5-8` | `methods` | `METHOD_IDS` | UPPER_SNAKE_CASE constant হওয়া উচিত; এটা method-এর মানচিত্র, madhab-এর নয়। |
| `libs/prayertimes-info.ts:10` | `getPrayerTimes` | `fetchAladhanTimings` | function টি upstream client; derived prayer time নয়। |
| `libs/prayertimes-info.ts:101,117-120` | `DUHA_START_TIME`, `WUJUBS`, `NAFALS`, `FORBIDDEN_TIMES`, `FASTING_TIMES` | `duhaStart`, `wajib`, `nafl`, `forbiddenTimes`, `fastingTimes` | এগুলো local variable; constants নয়। `DUHA_START_TIME` আসলে `constants.ts`-এ যোগ্য। |
| `utils/date.utils.ts:21` | `DAY`, `MONTH`, `YEAR` | `day`, `month`, `year` | local destructured variable-এ uppercase অপ্রয়োজনীয়। |
| `libs/prayertimes-info.ts` | `prayertimes-info.ts` | `aladhan.client.ts` + `prayer-times.service.ts` | file name-এ purpose ও boundary স্পষ্ট হবে। |
| `types/types.ts` | `types/types.ts` | `types/api.ts` | redundant path segment; বেশিরভাগ exported type বাইরে ব্যবহৃতও নেই (শুধু `PrayerTimesResponse` `libs/prayertimes-info.ts:1`-এ import হয়)। |

ইতিবাচক দিক হিসেবে `isValidDate`, `formatDate`, `toMin`, `addMins` এবং response key `wujubs/nafals/forbidden_times/fasting_times`-এ camelCase/snake_case ধারাবাহিকতা আছে; কিন্তু route name ও typo গুলো client-facing হওয়ায় rating বেশি দেওয়া যাচ্ছে না।

### 3.2 Comparison with real-world projects — ২/১০

**A. সাধারণ ভালো-ডিজাইন করা REST API**

| Project | যাচাই করা source URL | যা দেখা গেছে | এই প্রকল্পে গ্রহণ / এড়ানো |
|---|---|---|---|
| GitHub REST API | https://docs.github.com/en/rest/using-the-rest-api/getting-started-with-the-rest-api?apiVersion=2022-11-28 | `GET/POST/PATCH/DELETE`, `Accept`, `X-GitHub-Api-Version`, `User-Agent`, `x-ratelimit-*`, `ETag`, `Link` pagination, ISO 8601 UTC timestamp, status code-এর স্পষ্ট ভূমিকা। | গ্রহণ: `/v1`, version header, `RateLimit-*`, `ETag`, `Cache-Control`, ISO timestamp, সঠিক HTTP status। single-day response-এ pagination এড়ানো যায়; calendar endpoint যোগ করলে date-range filtering দরকার। |
| Stripe API | https://docs.stripe.com/error-codes | stable machine-readable `code`, `doc_url`, `rate_limit` code-এ exponential backoff পরামর্শ। | গ্রহণ: stable error code (যেমন `invalid_latitude`, `upstream_timeout`) ও retry guidance; internal error message/fallback ফাঁস এড়ানো। |
| Open-Meteo API | https://open-meteo.com/en/docs | query parameter-এর table, required/default, `timezone=auto`, successful JSON, এবং HTTP `400` সহ JSON error (`{"error": true, "reason": ...}`)। | গ্রহণ: query parameter docs, explicit defaults, `timezone` option, success/error shape-এর ধারাবাহিকতা। Public read-only API-তে API key এখনই বাধ্যতামূলক করার প্রয়োজন নেই; rate limiting রাখা উচিত। |
| Next.js (framework reference) | https://nextjs.org/docs/app/getting-started/route-handlers · https://nextjs.org/docs/app/api-reference/functions/fetch · https://nextjs.org/docs/app/getting-started/caching | Cache Components-এ `GET` Route Handler request time-এ চলে, `use cache` + `cacheLife` সুপারিশ করা হয়; fetch memoization Route Handler-এ প্রযোজ্য নয়। | গ্রহণ: `getTimingsByDate`-এর মতো helper-এ `use cache` + `cacheLife('hours')`; legacy `next: { revalidate }` মিক্স করা কমাতে হবে। |

**B. Prayer time API ও library**

| Project | যাচাই করা source URL | যা দেখা গেছে | এই প্রকল্পে গ্রহণ / এড়ানো |
|---|---|---|---|
| Aladhan API | https://api.aladhan.com/v1/methods · https://aladhan.com/calculation-methods | `0 = Jafari (Fajr 16, Isha 14, Maghrib 4)`, `1 = Karachi (18/18)`, `3 = MWL (18/17)`; Aladhan নিজেই সতর্ক করে যে স্থানীয় কর্তৃপক্ষের সাথে কয়েক মিনিট পার্থক্য স্বাভাবিক। | গ্রহণ: `method` ও `school` আলাদা param হিসেবে অবশ্যই পাঠানো; Bangladesh-এর নির্দিষ্ট method নিশ্চিত না হওয়া পর্যন্ত default method চুপচাপ বেছে নেওয়া এড়ানো। |
| IslamicFinder (Chattogram) | https://www.islamicfinder.org/world/bangladesh/1205733/chittagong-prayer-times/ | পেজে method “University Of Islamic Sciences, Karachi” দেখানো হয়; ২৫-১১-২০২৬-এ Fajr `04:53`, Asr `02:47 PM`, Maghrib `05:09 PM`, Isha `06:26 PM` (default Shafi Asr)। | গ্রহণ: source method/school স্পষ্টভাবে লেখা; HTML-scraping নয়, বরং method+school কনফিগারেশন নিজের API-তে প্রকাশ করা। |
| `adhan-js` | https://github.com/batoulapps/adhan-js | typed library, `prayerTimes.isValid`, polar circle resolution, `SunnahTimes.lastThirdOfNight`, `Qibla()`, DST-সচেতন Time Zone formatting। | গ্রহণ: upstream down হলে local fallback; polar region-এ `isValid` check; `Lastthird` ব্যবহার করে Tahajjud; Qibla feature। |
| PrayTimes.org | https://praytimes.org/calculation | Asr = `Dhuhr + A(1)` (Shafi'i/Maliki/Hanbali/Ja'fari), Hanafi = `Dhuhr + A(2)`; method angles; solar-noon/sunrise/sunset formula; high-latitude solutions। | গ্রহণ: Asr shadow factor, method angles, high-latitude strategy ডকুমেন্ট করা; magic offset-এর পরিবর্তে named constants। |

**যাচাই করা যায়নি:** Islamic Foundation Bangladesh-এর homepage `curl -k` দিলে খোলে কিন্তু TLS certificate self-signed (`curl` ছাড়া `-k` → `SSL certificate problem`); homepage-এ district-wise prayer timetable বা method-এর কোনো লিংক পাওয়া যায়নি। তাই সরকারি বাংলাদেশ method সম্পর্কে কোনো মান দাবি করা হচ্ছে না — **unverified**।

### 3.3 Bugs and correctness — ৩/১০

**HTTP status。** `app/api/timings/calender/route.ts:22-41`, `fasting/route.ts:14-27`, `forbiddens/route.ts:14-27`, `nafals/route.ts:14-27`, `wujubs/route.ts:18-31` — সব জায়গায় `Response.json({ status: 400, ... })` লেখা আছে, কিন্তু দ্বিতীয় আর্গুমেন্টে `{ status: 400 }` দেওয়া হয়নি。`Response.json()` ডিফল্ট `200` দেয়, ফলে client/proxy 400 হিসেবে দেখতে পায় না। RFC 9457 §3.1.2-এ বলা আছে body-এর `status` ছাড়াও প্রকৃত HTTP response-এ একই status ব্যবহার করতে হবে — উৎস: https://www.rfc-editor.org/rfc/rfc9457.html। Upstream failure-এ `libs/prayertimes-info.ts:20,36-37,58-59,75-76,94-95` এ throw করা error route-এ ধরা হয় না (`calender/route.ts:43`, অন্য route-এও একইভাবে), ফলে নিয়ন্ত্রিত `502/504/500` response নেই।

**Input validation。** `app/api/timings/calender/route.ts:15-21` `!Number(lat)` ও `!Number(lon)` ব্যবহার করে; এটি `lat=0`/`lon=0` (বৈধ equator/Greenwich) বাতিল করে, কিন্তু `999`, `91.99999`, `Infinity` বা whitespace-ঘেরা মান গ্রহণ করতে পারে। অন্য ৪টি route-এ `!lat || !lon` আছে (`fasting:13`, `forbiddens:13`, `nafals:13`, `wujubs:17`) — কোনো numeric/range check নেই। `isValidDate` (`utils/date.utils.ts:17-30`) `31-02` ধরতে পারে, leap day ঠিকভাবে যাচাই করে, কিন্তু year-এর কোনো upper/lower bound নেই; `date` ছাড়া অন্য routes-এ date param-এর অর্থই নেই (always “today”)। Unknown query param চুপচাপ ignore হয়।

**Upstream URL injection / hardening。** `libs/prayertimes-info.ts:16` sample string দিয়ে URL বানানো হয়। Next.js query value decode করার পর ব্যবহারকারী `lat=22.3569%26method%3D3` দিলে upstream URL-এ `method=3` ঢুকে যেতে পারে; host fixed থাকায় classic SSRF নয়, কিন্তু **parameter injection** আছে। `URL` + `URLSearchParams` ব্যবহার করতে হবে। `fetch`-এ কোনো `AbortSignal.timeout`, retry, `429`/`Retry-After` handling নেই (`libs:18-26`)। `try/catch` শুধু `throw error` করে (`libs:24-26`) — এতে কোনো value যোগ হয়নি। `fetchedBuffer.json()`-কে type annotation দিয়ে `PrayerTimesResponse` হিসেবে গ্রহণ করা হয় (`libs:22-23`); runtime validation নেই, তাই upstream schema change চুপচাপ ভুল ফলাফল দিতে পারে।

**Caching / duplication。** `libs/prayertimes-info.ts:19`-এ legacy `next: { revalidate: 3600 }` আছে, কিন্তু `getTimingsByDate` (`libs:117-120`) একই lat/lon/method/date দিয়ে ৪বার `getPrayerTimes` calls করে। Next.js docs-এর মতে Route Handler-এ fetch memoization প্রযোজ্য নয়; অর্থাৎ প্রতিটি main request-এ ৪টি upstream call হতে পারে (persistent cache hit ছাড়া)। Cache Components-এ `use cache` + `cacheLife('hours')` ব্যবহার করে এক caller-এ একবার fetch করে সব derived result বানানো উচিত। উৎস: https://nextjs.org/docs/app/getting-started/route-handlers , https://nextjs.org/docs/app/api-reference/functions/fetch , https://nextjs.org/docs/app/getting-started/caching ।

**Fractional time bug。** `libs/prayertimes-info.ts:99-101`-এ `oneFourth` ভগ্নাংশ হতে পারে; `formatNumberToString` (`utils/formatters.utils.ts:11-13`) ভগ্নাংশকে pad করে। চাটগাম `21-06-2026`-এ Sunrise `05:10`, Sunset `18:40` → dayLength `810`, quarter `202.5`, ফলে `DUHA_START_TIME = "08:32.5"` (node দিয়ে reproduced)। পরের `addMins(DUHA_START_TIME, -1)` (`utils/date.utils.ts:3-10`) `"08:31.5"` দেয় — এটি বৈধ `HH:MM` নয়। `Math.round`/`Math.floor` করে পূর্ণ মিনিটে normalize করতে হবে।

**অন্য correctness বিষয়।** `getWujubs` (`libs:42-48`) প্রতিটি window-এর শেষ `nextPrayer - 1` করে — ১ মিনিট early close; `isha: [Isha, addMins(Fajr, -1)]` midnight wrap করে, তাই শেষ মান পরের দিনের Fajr-এর ১ মিনিট আগে বোঝা উচিত (স্পষ্ট documentation নেই)। `addMins` নিজে modulo `1440` দিয়ে wrap ঠিকভাবে করে (`utils/date.utils.ts:7`)। কোনো `any` টাইপ বা shared mutable state নেই; race/memory-leak-এর প্রমাণ নেই, কিন্তু unchecked `json()` cast আছে।

### 3.4 Prayer time logic / domain correctness — ২/১০

**বাস্তব কনফিগারেশন কোড থেকে:**

| Label | পাঠানো method | Aladhan method name | Angles | school | Asr factor |
|---|---:|---|---|---|---|
| `shafi` (`libs:6,16`) | `0` | Jafari / Shia Ithna-Ashari | Fajr `16`, Isha `14`, Maghrib `4` | `1` (Hanafi) | 2x |
| `hanafi` (`libs:7,16`) | `1` | Karachi | Fajr `18`, Isha `18` | `1` (Hanafi) | 2x |

Method/angle-এর উৎস: https://api.aladhan.com/v1/methods ; Asr 1x/2x-এর উৎস: https://praytimes.org/calculation ; `school=0 → STANDARD`, `school=1 → HANAFI` সরাসরি Aladhan response-এর `meta.school`-এ দেখা গেছে।

PrayTimes অনুযায়ী Shafi'i-র Asr `Dhuhr + A(1)`, Hanafi-র `Dhuhr + A(2)`; Fajr, Sunrise, Dhuhr, Maghrib, Isha method-এর উপর নির্ভর করে, মাদহাবে নয়। কিন্তু কোড `shafi`-কে Jafari method দেয় এবং `hanafi`-কে Karachi method দেয়; ফলে Fajr/Isha/Maghrib/Aladhan-এর Jafari Maghrib rule পরিবর্তন হয়। ২১-০৬-২০২৬ চাটগামে `shafi` Fajr `03:54`, Isha `19:45`, Maghrib `18:55`; `hanafi` Fajr `03:43`, Isha `20:06`, Maghrib `18:40` — যথাক্রমে ১১, −২১, ১৫ মিনিট পার্থক্য, অথচ Asr দুটোই `16:34`। একটি method রেখে শুধু `school` বদলালে MWL-এ Asr `15:13` → `16:34` (+৮১ মিনিট) হয় — এটিই প্রত্যাশিত আচরণ।

**Bangladesh method:** Aladhan-এর ডিফল্ট method এখানে `17 (JAKIM)`; প্রকল্প কখনো `method` ছাড়া কল না করলেও কোনো বাংলাদেশ-নির্দিষ্ট method বা tune কনফিগার নেই। Islamic Foundation Bangladesh-এর অফিশিয়াল পদ্ধতি/অফসেট **unverified** (ওয়েবসাইটে self-signed TLS; টেবিল পাওয়া যায়নি)। তাই “MWL নীরবভাবে বেছে নেওয়া হয়” বা “Karachi অফিশিয়াল” — কোনোটিই দাবি করা হচ্ছে না; শুধু বলা হচ্ছে পছন্দটি অদৃশ্য ও নামবিহীন।

**Forbidden times** (`libs/prayertimes-info.ts:80-84`):

- `sunrise: [Sunrise, Sunrise + 15]` — চেকলিস্টের “sunrise until ~15 min after” মডেলের সাথে মিলে।
- `jawal: [Dhuhr - 11, Dhuhr - 1]` — চেকলিস্টের “~10 min before Dhuhr until Dhuhr” মডেলের চেয়ে ১ মিনিট আগে শেষ; ১০ মিনিটের বদলে ১০ মিনিট window কিন্তু end `Dhuhr-1`।
- `sunset: [Sunset - 16, Sunset]` — চেকলিস্টের “~15 min before sunset” মডেলের চেয়ে ১ মিনিট বেশি; তবে `Maghrib` নয়, `Sunset` ব্যবহার করায় চেকলিস্টের নির্দেশের সাথে মিল আছে।

এই মিনিটগুলো ফিকহি ikhtilaf-এর বিষয়; এগুলোকে “ভুল” না বলে “REVIEW_INSTRUCTION-এর মডেল থেকে আলাদা” হিসেবে রিপোর্ট করা হচ্ছে। কোনো external fiqh উৎস সরাসরি যাচাই করা যায়নি (websearch ব্যর্থ)। অবশ্যই named constants + documentation + optional config-এ রূপান্তর করতে হবে।

**Extra prayers** (`libs/prayertimes-info.ts:99-108`):

- `ishraq: [Sunrise + 11, DUHA_START_TIME - 1]` — ১১ মিনিট offset magic number; শেষ সীমা fractional bug-এর কারণে অবৈধ।
- `duha: [DUHA_START_TIME, Dhuhr - 11]` — “one quarter of daylight after sunrise” হিসেবে হিসাব করা হয়, কিন্তু কোড `dayLength = Sunset - Sunrise` ব্যবহার করে (`libs:99-100`); PrayTimes-এর solar-day definition-এর সাথে এই choice ডকুমেন্ট করা নেই। শেষ `Dhuhr-11` আবার ১ মিনিট early।
- `awwabin: [Maghrib, Isha - 1]`; `tahajjud: [Isha, Fajr - 1]` — Tahajjud-এ শেষ সময় আসলে পরের দিনের Fajr; কোডে same-day Fajr কমে যাওয়ায় wrap-around-এ লুকিয়ে আছে। Aladhan `Lastthird` দেয় (`types/types.ts:22`, response-এও আছে), কিন্তু `getNafals` সেটি ব্যবহার করে না; `adhan-js`-এ `SunnahTimes.lastThirdOfNight` আছে (উৎস: https://github.com/batoulapps/adhan-js)।

সব offset সরাসরি literal (`1`, `11`, `15`, `16`, `1/4`) — `libs:43-47,81-83,99-107`; constants/config file আবশ্যক।

### 3.5 Project structure — ৪/১০

- `app/api/.../route.ts`, `libs/`, `utils/`, `types/` ভাগটি ছোট API-র জন্য বেশ reasonable; `src/` এখনই আবশ্যক নয় (`find` দেখিয়েছে মাত্র ৬টি route + ৪টি support file)।
- Separation of concerns অর্ধ-সম্পূর্ণ: `libs/prayertimes-info.ts` একই ফাইলে upstream HTTP client, response status check, madhab mapping এবং সব domain derivation রাখে (`libs:1-128`)। এগুলো `libs/aladhan/client.ts`, `libs/prayer-times/*.ts`-এ ভাগ হওয়া উচিত।
- ৫টি route-এ একই query parsing + validation + error JSON copy-paste করা হয়েছে (`calender/route.ts:5-41`, `fasting:4-27`, `forbiddens:4-27`, `nafals:4-27`, `wujubs:8-31`)। libs-এ `status !== "OK"` check ৪ বার পুনরাবৃত্তি (`libs:36,58,75,94`)।
- Dead/unused: `README.md` খালি; `types/types.ts`-এর বেশিরভাগ type শুধু একই ফাইলে recursively ব্যবহার হয়, বাইরে শুধু `PrayerTimesResponse` import হয় (`libs:1`); `next.config.ts:10-17`-এ Tailwind CSS loader rule আছে কিন্তু কোনো CSS/Tailwind dependency বা file নেই; `react`/`react-dom` App Router-এ framework peer হিসেবে থাকতে পারে, তবে কোনো UI code নেই।
- `tsconfig.json:7` strict mode ভাল; `eslint.config.mjs:5-16` শুধু default Next configs; কোনো custom rule, test script, env example, CI, logging বা const config নেই (`package.json:5-23`)।
- Zod বা equivalent দিয়ে request বা upstream response কোনোটিই validate হয় না। প্রথমে যে tests লেখা দরকার: date validation (`31-02`, leap day), `addMins` midnight wrap, fractional Duha fix, madhab invariant (শুধু Asr আলাদা), forbidden-time windows, upstream error mapping।

### 3.6 Advice / engineering readiness — ২/১০

- Production roadmap-এ সবচেয়ে বড় ফাঁক: সঠিক HTTP semantics, input contracts, upstream failure policy, observability (request id, structured log) ও automated tests — সবই এখন অনুপস্থিত (`app/api/timings/*/route.ts`, `libs/prayertimes-info.ts:16-26`, `package.json:5-10`)।
- `app/api/route.ts:1-5` health-check আছে, কিন্তু `massage` typo, কোনো `/v1` prefix, dependency check বা version info নেই।
- Rate limiting, CORS policy, `Cache-Control`/`ETag`, OpenAPI/Swagger, API key strategy — কিছুই নেই। Public read-only API-তে authentication এড়ানো যায়; rate limiting + ETag এড়ানো যায় না।
- Detailed prioritized actions §4-এ দেওয়া আছে; code examples শুধু সেখানকার প্রথম দুইটির জন্য।

### 3.7 New feature ideas / coverage — ২/১০

| Feature | Effort | বর্তমান অবস্থা / প্রস্তাব |
|---|---|---|
| Monthly/yearly calendar endpoint | মাঝারি | Aladhan-এ `/calendar` আছে; `calender` typo-র বদলে `/v1/timings/calendar?from=&to=` যোগ করুন। |
| Current/next prayer + countdown | ছোট–মাঝারি | `adhan-js`-এ `currentPrayer()`, `nextPrayer()`, `timeForPrayer()` আছে; route-এ `__next` param ছাড়া add করুন। |
| Qibla direction | ছোট | `adhan-js`-এ `Qibla(coordinates)` আছে; `/v1/qibla?lat=&lon=`। |
| Hijri date, Ramadan/Eid helpers, Sehri/Iftar | মাঝারি | Aladhan response-এ `date.hijri` ইতিমধ্যে আছে (`types/types.ts:25-36`); fasting endpoint-এ Sehri/Iftar label ও method/priority add করুন। |
| City-name geocoding | ছোট | Aladhan `timingsByAddress`/geocoding option আছে; lat/lon ছাড়া `city=` support। |
| Local `adhan` fallback | মাঝারি | upstream 502/504 হলে typed local calculation; Bangladesh method নিশ্চিত হওয়ার পর অর্থবহ। |
| API keys, rate limiting, OpenAPI | মাঝারি | GitHub/Stripe/Open-Meteo pattern অনুযায়ী; public API-তে key optional, rate limit mandatory। |
| Caching layer, ETag | ছোট–মাঝারি | `use cache` + `cacheLife`, `ETag`/`If-None-Match` → `304`; scrape/repeat call কমবে। |
| Bangla language responses/numerals | ছোট | `Accept-Language: bn` + optional `bn` numerals; APIs English key রেখে value/localization আলাদা করুন। |
| Iqamah time offsets per prayer | ছোট | mosque-specific config; `meta.iqamahOffsets` আকারে response-এ যোগ করুন। |
| Timezone auto-detection from coordinates | ছোট | upstream `timezonestring`/`timezone=auto` pass-through; DST-সচেতন formatting। |

## ৪. অগ্রাধিকারভিত্তিক top 10 করণীয়

### সবচেয়ে গুরুত্বপূর্ণ fix — সংক্ষিপ্ত code উদাহরণ

**Fix 1 — method/school আলাদা করুন, URL encode করুন, timeout দিন (`libs/prayertimes-info.ts:5-19`):**

```ts
type Madhab = "hanafi" | "shafi";

// Bangladesh-এর নির্দিষ্ট method নিশ্চিত হওয়া পর্যন্ত উদাহরণ; config-এ রাখুন।
const CALCULATION_METHOD = 3; // MWL: Fajr 18, Isha 17
const SCHOOL: Record<Madhab, "0" | "1"> = { shafi: "0", hanafi: "1" };

const params = new URLSearchParams({
  latitude: lat,
  longitude: lon,
  method: String(CALCULATION_METHOD),
  school: SCHOOL[madhab],
});
const url = `https://api.aladhan.com/v1/timings/${date}?${params}`;
const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
```

**Fix 2 — RFC 9457 error, আসল HTTP status সহ (`app/api/timings/*/route.ts`):**

```ts
const problem = (
  status: 400 | 404 | 500 | 502 | 504,
  title: string,
  detail: string,
  errors?: unknown[],
) =>
  Response.json(
    {
      type: `https://api.example.com/problems/${status}`,
      title,
      status,
      detail,
      instance: "/v1/timings/calendar",
      ...(errors ? { errors } : {}),
    },
    {
      status,
      headers: { "content-type": "application/problem+json" },
    },
  );
```

| # | Priority | কাজ | File:line | Acceptance criteria |
|---:|---|---|---|---|
| 1 | **Must** | `methods` map ভেঙে একটি calculation method + `school` 0/1 পাঠান; ফলে শুধু Asr ছাড়া সব prayer time একই হবে। | `libs/prayertimes-info.ts:5-16` | ২১-০৬-২০২৬ চাটগামে Fajr/Isha/Maghrib পার্থক্য `0`, Asr পার্থক্য > `0`। |
| 2 | **Must** | সব error response-এ প্রকৃত HTTP status দিন; upstream failure-কে `502/504/500`-এ map করুন; `try/catch` route-এ যোগ করুন। | ৫টি route + `libs:18-26` | Invalid date → HTTP `400` + body `status: 400`; upstream timeout → HTTP `504`। |
| 3 | **Must** | `lat/lon` finite number ও range (`-90..90`, `-180..180`) যাচাই করুন; `lat=0/lon=0` গ্রহণযোগ্য; unknown param reject বা document করুন; year bound দিন। | `calender/route.ts:15-21`, অন্য ৪ route, `utils/date.utils.ts:17-30` | `lat=0&lon=0` → `200`; `lat=91` → `400`। |
| 4 | **Must** | `URLSearchParams` + `AbortSignal.timeout` + bounded retry + `429`/`Retry-After` handling; upstream JSON schema validate করুন। | `libs/prayertimes-info.ts:16-26,36` | Injection test `lat=22%26method%3D3` method override করতে পারবে না; 5s-এ timeout। |
| 5 | **Must** | Fractional Duha time fix করুন; সব derived time পূর্ণ `HH:MM` আকারে normalize করুন। | `libs:99-105`, `utils/formatters.utils.ts:11-13` | `DUHA_START_TIME` কখনো `"08:32.5"` হবে না; unit test with `810`-minute daylight। |
| 6 | **Should** | `getTimingsByDate`-এ একটিমাত্র upstream call; ৪টি derived function pure function হোক। | `libs:111-128` | Main endpoint-এ Aladhan call সংখ্যা ৪ থেকে ১। |
| 7 | **Should** | Validation/error helper, constants file, route rename (`calendar`, `forbidden-times`, `nafl-prayers`) + legacy redirect; typos fix করুন। | ৫টি route, `app/api/route.ts:4`, `libs:82` | `/v1/timings/calendar` প্রধান route; পুরোনো `calender` 308 redirect; `recived/massage/jawal` শূন্য। |
| 8 | **Should** | Zod request schema + upstream schema, unit/integration test, CI; README ও OpenAPI লিখুন। | `package.json:5-23`, `types/types.ts` | `pnpm test`, `pnpm lint` CI-তে চলে; কমপক্ষে একটি madhab invariant test। |
| 9 | **Should** | Cache Components-এ `use cache` + `cacheLife('hours')`, `ETag`, `Cache-Control`, `RateLimit-*`, CORS policy, structured logging/request id। | `next.config.ts:8`, `libs:19`, routes | Repeat request-এ upstream hit না; `304` support; rate-limit headers present। |
| 10 | **Nice** | Islamic Foundation Bangladesh method নিশ্চিত করে config-এ রাখুন; তারপর `adhan` fallback, `Lastthird` Tahajjud, Qibla/current/Bangla features যোগ করুন। | `libs:97-108`, `types/types.ts:22` | অফিশিয়াল উৎস যাচাই ছাড়া কোনো “Bangladesh method” দাবি নেই; fallback test upstream failure-এ পাস। |

## ৫. প্রস্তাবিত folder structure

```text
al-iqamah-api/
├── app/
│   └── api/
│       └── v1/
│           ├── health/route.ts
│           ├── qibla/route.ts                 # future
│           └── timings/
│               ├── calendar/route.ts          # পুরোনো: calender
│               ├── current/route.ts           # ভবিষ্যত
│               ├── forbidden/route.ts         # পুরোনো: forbiddens
│               ├── nafl/route.ts              # পুরোনো: nafals
│               ├── obligatory/route.ts        # পুরোনো: wujubs
│               └── fasting/route.ts
├── app/api/timings/calender/route.ts           # শুধু legacy 308 redirect
├── libs/
│   ├── aladhan/
│   │   ├── client.ts                          # fetch, URLSearchParams, timeout, retry
│   │   └── schema.ts                          # Zod upstream schema
│   └── prayer-times/
│       ├── constants.ts                       # offsets, method ids, school map
│       ├── forbidden.ts
│       ├── nafl.ts
│       ├── obligatory.ts
│       ├── fasting.ts
│       └── service.ts                         # one fetch -> all derived results
├── validators/
│   └── query.schema.ts                        # shared Zod schemas
├── types/
│   ├── api.ts
│   └── problem.ts                             # RFC 9457 shape
├── tests/
│   ├── date.utils.test.ts
│   ├── time-shift.test.ts
│   ├── madhab-invariant.test.ts
│   └── forbidden-nafl.test.ts
├── docs/
│   ├── openapi.yaml
│   └── calculation-methods.md                 # Bangla + উৎসের লিংক
├── .env.example                               # ALADHAN_METHOD, TIMEOUT_MS, CACHE_TTL
├── README.md
└── REVIEW.md
```

## ৬. প্রস্তাবিত response/error JSON shape

**Success — `HTTP 200`, `application/json` (body-এ `status` field রাখবেন না):**

```json
{
  "data": {
    "date": "21-06-2026",
    "location": {
      "latitude": 22.3569,
      "longitude": 91.7832,
      "timezone": "Asia/Dhaka"
    },
    "method": {
      "id": 3,
      "name": "Muslim World League",
      "school": "STANDARD",
      "fajrAngle": 18,
      "ishaAngle": 17
    },
    "prayerTimes": {
      "fajr": "03:43",
      "sunrise": "05:10",
      "dhuhr": "11:55",
      "asr": "15:13",
      "maghrib": "18:40",
      "isha": "20:01"
    },
    "wajib": { "fajr": ["03:43", "05:09"] },
    "forbidden": {
      "sunrise": ["05:10", "05:25"],
      "zawal": ["11:44", "11:54"],
      "sunset": ["18:24", "18:40"]
    },
    "nafl": {
      "ishraq": ["05:21", "08:32"],
      "duha": ["08:32", "11:44"],
      "awwabin": ["18:40", "20:00"],
      "tahajjud": ["01:40", "03:42"]
    },
    "fasting": { "suhur": "03:33", "iftar": "18:40" }
  },
  "meta": {
    "requestId": "01J9...",
    "generatedAt": "2026-11-25T12:00:00+06:00",
    "source": "https://api.aladhan.com/v1",
    "cached": true
  }
}
```

**Error — `HTTP 400`, `application/problem+json` (body `status` === HTTP status):**

```json
{
  "type": "https://api.example.com/problems/invalid-query",
  "title": "Invalid query parameters",
  "status": 400,
  "detail": "lat must be a finite number between -90 and 90.",
  "instance": "/v1/timings/calendar",
  "errors": [
    {
      "param": "lat",
      "reason": "out_of_range",
      "received": "91",
      "expected": "-90..90"
    }
  ]
}
```

**Status mapping:** `400` validation · `404` unknown route · `405` unsupported method · `429` upstream/local rate limit (with `Retry-After`) · `502` upstream bad response · `504` upstream timeout · `500` unexpected error — internal stack/exception text কখনো expose করবেন না (RFC 9457 §5, https://www.rfc-editor.org/rfc/rfc9457.html)।

## ৭. Prayer time যাচাই-টেবিল

**পদ্ধতি ও সতর্কতা:**

- “Project value” Aladhan-এ `libs/prayertimes-info.ts:16`-এর হুবহু URL pattern (`method=0&school=1` = `shafi`, `method=1&school=1` = `hanafi`) দিয়ে সরাসরি নেওয়া। কোনো local server চালানো হয়নি। পার্থক্য = **project − source**, একক = মিনিট; ±১–২ মিনিট সাধারণ, >৩ মিনিট flag।
- `shafi` label আসলে Jafari (`Fajr 16`, `Isha 14`, `Maghrib 4`) + Hanafi Asr; `hanafi` label Karachi (`18/18`) + Hanafi Asr — উৎস: https://api.aladhan.com/v1/methods , https://aladhan.com/calculation-methods ।
- IslamicFinder পেজের default method Karachi, Shafi Asr; উৎস: https://www.islamicfinder.org/world/bangladesh/1205733/chittagong-prayer-times/ ।
- timeanddate.com prayer site নয়; শুধু Sunrise/Sunset/solar noon যাচাই করেছে। Project-এ `Dhuhr`-কে solar-noon proxy হিসেবে নেওয়া হয়েছে; উৎস: নিচের URLগুলো। সব solar row-এ একই source method/proxy ব্যবহার করায় “pass” মানে solar ভিত্তি ঠিক আছে, madhab ঠিক আছে এমন নয়।

| Date | Location | Madhab / config | Prayer / field | Project value | Source value | Source (URL) | Diff (min) | Result |
|---|---|---|---|---|---|---|---|---|
| 21-06-2026 | Chattogram | `shafi` vs `hanafi` | Fajr | `03:54` vs `03:43` | একই হওয়া উচিত | PrayTimes — https://praytimes.org/calculation | +11 | **FAIL** |
| 21-06-2026 | Chattogram | `shafi` vs `hanafi` | Isha | `19:45` vs `20:06` | একই হওয়া উচিত | PrayTimes — https://praytimes.org/calculation | −21 | **FAIL** |
| 21-06-2026 | Chattogram | `shafi` vs `hanafi` | Maghrib | `18:55` vs `18:40` | একই হওয়া উচিত | PrayTimes — https://praytimes.org/calculation | +15 | **FAIL** |
| 21-06-2026 | Chattogram | `shafi` vs `hanafi` | Asr | `16:34` vs `16:34` | Hanafi-র আলাদা হওয়া উচিত (~50–80; MWL ডায়াগনস্টিক `15:13`→`16:34` = +81) | PrayTimes — https://praytimes.org/calculation | 0 | **FAIL** |
| 22-12-2026 | Chattogram | `shafi` vs `hanafi` | Fajr | `05:17` vs `05:08` | একই হওয়া উচিত | PrayTimes — https://praytimes.org/calculation | +9 | **FAIL** |
| 21-06-2026 | London | `shafi` vs `hanafi` | Isha | `23:05` vs `23:34` | একই হওয়া উচিত | PrayTimes — https://praytimes.org/calculation | −29 | **FAIL** |
| 21-06-2026 | Chattogram | `hanafi` | Sunrise / Sunset / Dhuhr | `05:10 / 18:40 / 11:55` | `05:09 / 18:39 / 11:54` | timeanddate — `https://www.timeanddate.com/sun/bangladesh/chittagong?month=6&year=2026` | +1 / +1 / +1 | PASS |
| 22-12-2026 | Chattogram | `hanafi` | Sunrise / Sunset / Dhuhr | `06:28 / 17:14 / 11:51` | `06:27 / 17:14 / 11:51` | timeanddate — `https://www.timeanddate.com/sun/bangladesh/chittagong?month=12&year=2026` | +1 / 0 / 0 | PASS |
| 01-11-2026 | Chattogram | `hanafi` | Sunrise / Sunset / Dhuhr | `05:57 / 17:16 / 11:36` | `05:56 / 17:15 / 11:36` | timeanddate — `https://www.timeanddate.com/sun/bangladesh/chittagong?month=11&year=2026` | +1 / +1 / 0 | PASS |
| 30-11-2026 | Chattogram | `hanafi` | Sunrise / Sunset / Dhuhr | `06:15 / 17:08 / 11:41` | `06:14 / 17:07 / 11:41` | timeanddate — `https://www.timeanddate.com/sun/bangladesh/chittagong?month=11&year=2026` | +1 / +1 / 0 | PASS |
| 29-02-2028 | Chattogram | `hanafi` | Sunrise / Sunset / Dhuhr | `06:15 / 17:56 / 12:05` | `06:14 / 17:56 / 12:05` | timeanddate — `https://www.timeanddate.com/sun/bangladesh/chittagong?month=2&year=2028` | +1 / 0 / 0 | PASS |
| 21-06-2026 | Dhaka | `hanafi` | Sunrise / Sunset / Dhuhr | `05:12 / 18:48 / 12:00` | `05:12 / 18:48 / 12:00` | timeanddate — `https://www.timeanddate.com/sun/bangladesh/dhaka?month=6&year=2026` | 0 / 0 / 0 | PASS |
| 22-12-2026 | Dhaka | `hanafi` | Sunrise / Sunset / Dhuhr | `06:37 / 17:17 / 11:57` | `06:36 / 17:17 / 11:56` | timeanddate — `https://www.timeanddate.com/sun/bangladesh/dhaka?month=12&year=2026` | +1 / 0 / +1 | PASS |
| 29-02-2028 | Dhaka | `hanafi` | Sunrise / Sunset / Dhuhr | `06:21 / 18:01 / 12:11` | `06:21 / 18:00 / 12:10` | timeanddate — `https://www.timeanddate.com/sun/bangladesh/dhaka?month=2&year=2028` | 0 / +1 / +1 | PASS |
| 21-06-2026 | London | `hanafi` | Sunrise / Sunset / Dhuhr | `04:43 / 21:22 / 13:02` | `04:43 / 21:21 / 13:02` | timeanddate — `https://www.timeanddate.com/sun/uk/london?month=6&year=2026` | 0 / +1 / 0 | PASS |
| 22-12-2026 | London | `hanafi` | Sunrise / Sunset / Dhuhr | `08:04 / 15:54 / 11:59` | `08:04 / 15:53 / 11:59` | timeanddate — `https://www.timeanddate.com/sun/uk/london?month=12&year=2026` | 0 / +1 / 0 | PASS |
| 25-11-2026 | Chattogram | `shafi` (Jafari+Hanafi) | Fajr | `05:02` | `04:53` | IslamicFinder — `https://www.islamicfinder.org/world/bangladesh/1205733/chittagong-prayer-times/` | +9 | **FAIL** |
| 25-11-2026 | Chattogram | `shafi` (Jafari+Hanafi) | Isha | `18:08` | `18:26` | IslamicFinder — `https://www.islamicfinder.org/world/bangladesh/1205733/chittagong-prayer-times/` | −18 | **FAIL** |
| 25-11-2026 | Chattogram | `shafi` (Jafari+Hanafi) | Maghrib | `17:23` | `17:09` | IslamicFinder — `https://www.islamicfinder.org/world/bangladesh/1205733/chittagong-prayer-times/` | +14 | **FAIL** |
| 25-11-2026 | Chattogram | `shafi` (Jafari+Hanafi) | Asr | `15:32` | `14:47` (source Shafi) | IslamicFinder — `https://www.islamicfinder.org/world/bangladesh/1205733/chittagong-prayer-times/` | +45 | **FAIL** |
| 25-11-2026 | Chattogram | `hanafi` (Karachi+Hanafi) | Fajr / Sunrise / Dhuhr / Sunset / Maghrib / Isha | `04:53 / 06:12 / 11:40 / 17:08 / 17:08 / 18:26` | `04:53 / 06:10 / 11:41 / 17:09 / 17:09 / 18:26` | IslamicFinder — `https://www.islamicfinder.org/world/bangladesh/1205733/chittagong-prayer-times/` | 0 / +2 / −1 / −1 / −1 / 0 | PASS |
| 25-11-2026 | Chattogram | `hanafi` (Karachi+Hanafi) | Asr | `15:32` | `14:47` (source Shafi; Hanafi value page-এ দেখানো হয়নি) | IslamicFinder — `https://www.islamicfinder.org/world/bangladesh/1205733/chittagong-prayer-times/` | n/a | UNVERIFIED |
| যেকোনো | বাংলাদেশ | যেকোনো | অফিশিয়াল জেলা timetable / method | — | — | Islamic Foundation Bangladesh — `https://www.islamicfoundation.gov.bd` | — | UNVERIFIED |

**সারাংশ:** সৌর-ভিত্তিক সময় (Sunrise/Sunset/solar noon) ভালো; Fajr/Isha/Maghrib-এর মতো method-নির্ভর সময় ও Asr-এর মাদহাব আচরণ ভুল; অফিশিয়াল বাংলাদেশ method যাচাই না হওয়ায় সেটি নিয়ে কোনো দাবি করা হয়নি।
