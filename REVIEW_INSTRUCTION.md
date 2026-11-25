You are a senior backend engineer reviewing a Next.js REST API project called
"al-iqamah-api". Read the entire codebase first (all files under app/, libs/,
utils/, types/, config files, package.json), then produce a structured review.
Do NOT modify any existing files. The only file you may create is REVIEW.md.

## Project context

- Purpose: REST API that returns Islamic prayer times, forbidden (makruh)
  prayer times, and extra (nafl) prayer times (Ishraq, Duha, Awwabin,
  Tahajjud, etc.) for a given date and coordinates.
- Stack: Next.js (App Router, route handlers only, no UI), TypeScript, pnpm.
- Upstream data source: Aladhan API (api.aladhan.com), with derived times
  calculated locally from the returned timings.
- Supports two madhabs (juristic schools): Hanafi and Shafi'i. This affects
  Asr time and may affect other derived values.
- Main endpoint example:
  GET /api/timings/calender?date=dd-mm-yyyy&lat=22.3569&lon=91.7832&method=hanafi
- Target region: primarily Bangladesh (UTC+6), but should work globally.

## Important: verify assumptions yourself

The context above was written from partial knowledge. Do NOT trust it blindly.
Before reviewing:

- Read the real code and config to confirm the actual stack, versions,
  endpoints, query params, upstream API(s), calculation method, school
  parameter, and caching setup.
- If the code contradicts the context above, trust the code and report the
  difference.
- Use web search and documentation to verify any claim you are unsure about
  (Next.js version-specific behavior, Aladhan parameters, fiqh rules).
- Mark anything you could not verify as "unverified". Never guess.

## Review checklist

For each section, give concrete findings with file path and line number
references. Rate each section 1-10 and explain the rating briefly.

### 1. Naming conventions

Check variables, functions, types, files, folders, and routes:

- JS/TS conventions (camelCase, PascalCase, UPPER_SNAKE_CASE for constants)
- File and folder naming consistency (kebab-case vs camelCase)
- REST route naming (nouns, plural/singular, spelling mistakes; e.g. check
  whether "calender" should be "calendar", and whether names like "wujubs"
  are clear and consistent)
- Typos in code, JSON keys, error messages (e.g. "recived")
- Meaningful, non-abbreviated names
  List every inconsistency and suggest the corrected name.

### 2. Comparison with real-world projects

Explore the web (GitHub, official docs, API directories) and compare this
project against two groups:

**A. General well-designed REST APIs (most important)**
Study how mature public REST APIs handle the same concerns, for example
GitHub REST API, Stripe API, Twilio, OpenWeatherMap, and the Open-Meteo API,
plus popular open-source Next.js/Node REST API projects. Compare:

- URL structure, resource naming, and versioning (/v1)
- Query parameter naming, validation, and defaults
- Error response format (RFC 9457 Problem Details), correct HTTP status codes
- Response envelope and consistency
- Rate limiting headers, caching headers (Cache-Control, ETag), CORS
- Pagination, filtering, OpenAPI/Swagger documentation
- Authentication/API keys, health-check endpoint, logging, testing practices

**B. Prayer time APIs and libraries**
Aladhan API, MuslimSalat, Islamic Finder, and the `adhan-js` library.
Compare endpoint design, supported parameters (method, school, timezone,
latitude adjustment), and response shape.

For each comparison, name the specific project, link the source you used,
and state what this project should adopt or deliberately skip. Do not make
claims about a real-world project that you did not verify from its docs or
source.

### 3. Bugs and correctness

Look carefully for:

- Logic errors (inverted conditions, wrong date/time methods, off-by-one)
- Time handling: midnight wrap-around, timezone handling, DST, date parsing
- Input validation gaps (lat/lon numeric check and range -90..90 / -180..180,
  date format, unknown params)
- HTTP status codes: body-level "status" field vs actual HTTP status.
  Verify every error response sets the real HTTP status (400, 404, 502, 504,
  500), not just a field in the JSON body
- Missing try/catch, timeouts, retries on upstream fetch failures
- Unhandled upstream errors and rate limits (Aladhan allows ~12 req/sec)
- Caching correctness (Next.js Cache Components / "use cache" / revalidate)
- Edge cases: polar regions, invalid dates like 31-02, leap years, very old
  or far-future years
- Race conditions, memory leaks, unsafe type assertions, `any` usage
- Security: input injection into upstream URL (use URLSearchParams/encoding),
  SSRF, exposing internal errors, missing CORS policy

### 4. Prayer time logic (domain correctness)

- Verify the Hanafi vs Shafi'i handling (Asr shadow factor: Shafi'i = 1x,
  Hanafi = 2x). Confirm the correct Aladhan "school" parameter is passed.
- Verify the calculation method (angles) is appropriate for Bangladesh.
  Check what the Islamic Foundation Bangladesh typically uses and whether the
  project's method matches it. Flag if a global default (e.g. Muslim World
  League) is used silently.
- Verify forbidden times:
  - Sunrise: from sunrise until ~15 minutes after
  - Zawal (solar noon): ~10 minutes before Dhuhr until Dhuhr
  - Sunset: ~15 minutes before sunset until sunset
  - Confirm "Sunset" (not "Maghrib") is used for forbidden-time calculation
- Verify extra prayers: Ishraq, Duha (and its best time, one quarter of the
  day after sunrise), Awwabin, Tahajjud, last third of night.
- Check that offsets are configurable constants, not magic numbers.
- Point out juristic differences (ikhtilaf) that the code treats as
  absolute, and suggest making them configurable or documenting them.

### 5. Project structure

- Folder layout (app/, libs/, utils/, types/): is it idiomatic? Should it use
  src/? Should it be split into services, validators, constants, types?
- Separation of concerns: route handler vs business logic vs upstream client
- Duplicated code (e.g. repeated time helper functions)
- Dead code, unused exports, unused dependencies
- Config: environment variables, constants, tsconfig strictness, ESLint rules
- Whether Zod (or similar) should be used for request validation and for
  upstream response validation
- Tests: existence, coverage, and what should be tested first
  (time shifting, date validation, forbidden-time calculation)

### 6. Advice

Give prioritized recommendations:

- Must fix (bugs, wrong status codes, security)
- Should fix (structure, naming, validation)
- Nice to have
  Include short code examples only for the most important fixes.

### 7. New feature ideas

Suggest realistic features, with effort estimates (small/medium/large):

- Monthly/yearly calendar endpoint
- Current/next prayer endpoint with countdown
- Qibla direction endpoint
- Hijri date endpoint and Ramadan/Eid helpers (Sehri/Iftar times)
- City name geocoding (instead of lat/lon only)
- Local calculation fallback using the `adhan` library when upstream is down
- API keys, rate limiting, OpenAPI/Swagger documentation
- Caching layer, ETag support
- Bangla language responses and Bangla numerals
- Iqamah time offsets per prayer
- Timezone auto-detection from coordinates

## Prayer time validation sources

Validate the project's computed times against independent, authoritative
sources. Do NOT use Aladhan as the only reference, since the project already
depends on it and a match would prove nothing.

### Primary reference (Bangladesh)

- Islamic Foundation Bangladesh: https://www.islamicfoundation.gov.bd
  (official district-wise prayer timetable; the Foundation publishes Dhaka
  times and district offsets, so apply the Chattogram offset or use the
  district table if available)

### Independent calculation and cross-check sources

- IslamicFinder: https://www.islamicfinder.org
  (supports Hanafi/Shafi'i selection and multiple calculation methods)
- Muslim Pro: https://www.muslimpro.com
  (supports Hanafi/Shafi'i selection)
- PrayTimes.org: https://praytimes.org
  (open-source calculation reference; documents the angles of each method,
  useful for verifying formulas)
- Time and Date: https://www.timeanddate.com/astronomy
  (not a prayer site; use it only to verify sunrise, sunset, and solar noon,
  which are the basis for forbidden times, Duha, and Zawal)
- Moonsighting Committee: https://www.moonsighting.com
  (alternative reference for Fajr/Isha calculation)

These URLs were written from memory. Verify each one by actually opening it,
and find the correct current page if a link has changed.

### Validation procedure

1. Test locations: Chattogram (22.3569, 91.7832) and Dhaka (23.8103, 90.4125),
   plus one high-latitude city (e.g. London) to check edge cases.
2. Test at least 5 dates: shortest day, longest day, first and last day of a
   month, and a leap day (29-02-2028).
3. For each location and date, run both madhabs (hanafi and shafi) and
   compare against the sources above.
4. Expected madhab behavior: only Asr should differ between Hanafi and
   Shafi'i (Hanafi is later, typically 50-80 minutes). Fajr, Sunrise, Dhuhr,
   Maghrib, and Isha must be identical. Flag any other difference as a bug.
5. Acceptable tolerance: up to 1-2 minutes is normal because of method and
   precaution offsets. Flag any difference above 3 minutes and identify the
   likely cause (calculation method, angle, school parameter, timezone, or
   rounding).
6. Verify that Sunrise, Sunset, and Dhuhr match timeanddate.com within
   1 minute, since forbidden times and Duha are derived from them.
7. Report the comparison as a table: date, location, madhab, prayer, project
   value, source value, source name, difference in minutes, pass/fail.

### Rules for the agent

- If you cannot access a website, say so explicitly. Never invent or guess
  values from memory, and mark those rows as "unverified".
- State which calculation method and angles the project uses (e.g. Fajr 18,
  Isha 17 for Muslim World League) and which method each source uses, because
  different methods legitimately produce different times.
- Fiqh decisions (forbidden-time minute offsets, Ishraq window, Duha start)
  differ between scholars. Do not label them "wrong"; report them as
  "differs from source X" and recommend documenting or making them
  configurable.
- Quote source URLs for every comparison.

## Output language and delivery

- Write the entire review in Bengali (Bangla). Keep code, file paths, function
  names, JSON keys, URLs, and technical terms (e.g. "RFC 9457", "HTTP 400",
  "Cache Components") in English.
- Save the full review as a single Markdown file named `REVIEW.md` in the
  project root. This is the only file you may create; do not modify any other
  file.
- Use proper Markdown: headings, tables, and fenced code blocks with language
  tags.
- At the end, print a short summary in the chat (5 lines max) and the path of
  the file.

## Output format

1. Executive summary (5-8 lines)
2. Scorecard table (section, score out of 10)
3. Findings per section, with file:line references
4. Top 10 prioritized action items
5. Suggested folder structure (tree)
6. Suggested response/error JSON shape
7. Prayer time validation table (from the validation section)

Be specific and honest. Do not praise without evidence. If something cannot
be verified from the code or the web, say so instead of guessing.
