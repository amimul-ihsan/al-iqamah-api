# al-iqamah-api

`al-iqamah-api` is a small Next.js REST API for clients that need prayer time ranges instead of only five clock times. It fetches calculated times from Aladhan and returns windows for obligatory prayers, forbidden times, nafl times, and sehri/iftar. The intended consumer is an application that already has a location and date and wants derived time ranges in JSON. On top of the provider's times, this project adds obligatory windows, forbidden times, nafl times, and sehri/iftar values.

## Table of contents

- [Important notice](#important-notice)
- [Scope and limitations](#scope-and-limitations)
- [Quick start](#quick-start)
- [API overview](#api-overview)
- [Query parameters](#query-parameters)
- [Endpoint reference](#endpoint-reference)
- [How the times are derived](#how-the-times-are-derived)
- [Madhab and calculation method](#madhab-and-calculation-method)
- [Error handling](#error-handling)
- [Caching and rate limits](#caching-and-rate-limits)
- [Project structure](#project-structure)
- [Testing](#testing)
- [How the output was checked](#how-the-output-was-checked)
- [Known limitations and roadmap](#known-limitations-and-roadmap)
- [Data source and credits](#data-source-and-credits)
- [License](#license)

## Important notice

Prayer times and the juristic values used here are matters where scholarly opinion varies. This applies to the forbidden-time minutes, the Ishraq/Duha/Tahajjud windows, and the choice of Iftar = Sunset. Users must confirm the returned times with their local mosque or local Islamic authority before using them for religious practice. This API returns calculated values from code; it does not make a determination of what is correct for a given community.

## Scope and limitations

The repository has no explicit region setting. The checked-in test script uses `latitude=22.3569&longitude=91.7832`, which is a Bangladesh-focused example, and the defaults are `method=1` and `school=hanafi`. The accepted latitude range is `-45` to `45`, which limits use to mid-latitudes and rejects polar and high-latitude locations. The code does not state why this range was chosen.

`date` is required for every timing endpoint and must be a real calendar date in `dd-mm-yyyy` form. `latitude` and `longitude` are also required. `method` defaults to `"1"` and `school` defaults to `"hanafi"`. Unknown query keys are ignored. A request to `/timings`, `/timings/wajib`, or `/timings/nafl` makes two provider calls: one for the requested date and one for the next day. `/timings/haram` and `/timings/siyam` make one provider call. The provider fetch has a 4000 ms timeout and a 3600 second revalidation window. There is no authentication, no request body, and no environment variable in the code.

## Quick start

`package.json` has no `engines` field, so no Node version is declared. It pins pnpm to `12.23.0` through `packageManager`. The runs used for this README used Node `v24.15.0` and pnpm `12.23.0`.

Install is skipped here because dependencies were already present. The other commands below were run:

```bash
pnpm install
pnpm dev
curl -sS 'http://localhost:3000/api/v1/health'
pnpm lint
pnpm build
pnpm start
```

Run one server at a time on port `3000`. `pnpm dev` prints the Next.js development banner and serves `http://localhost:3000`. `pnpm lint` runs ESLint and produced no output on success. `pnpm build` completed and listed all API routes as dynamic. `pnpm start` served the same health response from the production build.

Scripts from `package.json`:

| Script | Command | Purpose |
| --- | --- | --- |
| `dev` | `NODE_OPTIONS='--no-network-family-autoselection --dns-result-order=ipv4first' next dev` | Start the development server. |
| `start` | `NODE_OPTIONS='--no-network-family-autoselection --dns-result-order=ipv4first' next start` | Start the built production server. |
| `build` | `next build` | Build the Next.js app. |
| `lint` | `eslint` | Run ESLint. |

There is no `test` script in `package.json`. No example environment file exists, and no source file reads `process.env`; no environment variable is needed for local runs.

## API overview

All successful JSON responses use `application/json`. Error responses use `application/problem+json`.

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/v1/health` | Returns a fixed status message. |
| GET | `/api/v1/methods` | Returns the calculation methods defined in `configs/constants.ts`. |
| GET | `/api/v1/timings` | Returns wajib, nafl, haram, and siyam values together. |
| GET | `/api/v1/timings/wajib` | Returns start/end windows for the five obligatory prayers. |
| GET | `/api/v1/timings/haram` | Returns sunrise, zawal, and sunset forbidden windows. |
| GET | `/api/v1/timings/nafl` | Returns Ishraq, Duha, Awwabin, and Tahajjud windows. |
| GET | `/api/v1/timings/siyam` | Returns suhur and iftar times. |
| POST, PUT, PATCH, DELETE | each route above | Returns `405` with a problem+json body. |
| GET, POST, PUT, PATCH, DELETE | any unmatched path under `/api` | Returns `404` with a problem+json body. |

The catch-all handler is `app/api/[...slug]/route.ts`. It applies to unmatched `/api` paths.

## Query parameters

The five timing endpoints share the same query schema from `validators/query.schema.ts`.

| Name | Type | Required | Default | Allowed values | Notes |
| --- | --- | --- | --- | --- | --- |
| `latitude` | number string | yes | none | `-45` to `45`, inclusive | Trimmed, then converted with `Number`. Invalid values produce a `400` error with `param: "latitude"`. |
| `longitude` | number string | yes | none | `-180` to `180`, inclusive | Trimmed, then converted with `Number`. Invalid values produce a `400` error with `param: "longitude"`. |
| `date` | string | yes | none | valid `dd-mm-yyyy` date | Checked by `utils/date_utils.ts`. Invalid values produce a `400` error with `param: "date"`. |
| `school` | string | no | `hanafi` | `shafi`, `hanafi` | Trimmed and lowercased before validation. Mapped to provider school index `0` or `1`. |
| `method` | string | no | `1` | ids in `/api/v1/methods`: `0,1,2,3,4,5,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23` | Id `6` is not in the list. Invalid ids produce a `400` error with `param: "method"`. |
| any other key | string | no | ignored | any | Zod strips unknown keys from the parsed object. |

Invalid query values are reported before any provider call. The response is `400` with `application/problem+json`, `detail: "invalid query"`, and an `errors` array. Some coordinate pairs pass this schema but are rejected by the provider; in that case the API forwards `400` with `detail: "Provider didn't take your params"`. For example, `latitude=0&longitude=0` produced that response during the runs for this README.

## Endpoint reference

Each request below was run against `pnpm dev` on 30 November 2026. The query uses Dhaka-style coordinates from `tests/test.sh`.

### GET /api/v1/health

Purpose: report that the HTTP server is responding. It does not call the provider and takes no query parameters.

```bash
curl -sS 'http://localhost:3000/api/v1/health'
```

```json
{"status":200,"message":"API is working properly"}
```

The run returned HTTP `200`.

### GET /api/v1/methods

Purpose: list the calculation methods that the query validator accepts. It takes no query parameters.

```bash
curl -sS 'http://localhost:3000/api/v1/methods'
```

```json
{"status":200,"data":[{"id":0,"name":"Jafari / Shia Ithna-Ashari"},{"id":1,"name":"University of Islamic Sciences, Karachi"},{"id":2,"name":"Islamic Society of North America"},... {"id":23,"name":"Ministry of Awqaf, Islamic Affairs and Holy Places, Jordan"}]}
```

The run returned HTTP `200`. The `...` replaces the middle entries of the array.

### GET /api/v1/timings

Purpose: return every derived group in one response.

```bash
curl -sS 'http://localhost:3000/api/v1/timings?latitude=22.3569&longitude=91.7832&date=30-11-2026&method=1&school=hanafi'
```

```json
{"wajib":{"fajr":{"start":"04:56","end":"06:14"},"dhuhr":{"start":"11:41","end":"15:31"},"asr":{"start":"15:32","end":"17:07"},"maghrib":{"start":"17:08","end":"18:26"},"isha":{"start":"18:27","end":"04:56"}},"nafl":{"ishraq":{"start":"06:31","end":"08:57"},"duha":{"start":"08:58","end":"11:30"},"awwabin":{"start":"17:08","end":"18:26"},"tahajjud":{"start":"18:27","end":"04:56"}},"haram":{"sunrise":{"start":"06:15","end":"06:30"},"zawal":{"start":"11:31","end":"11:40"},"sunset":{"start":"16:53","end":"17:08"}},"siyam":{"suhur":"04:46","iftar":"17:08"}}
```

The run returned HTTP `200`. Field meanings:

| Field | Meaning | Format | Crosses midnight |
| --- | --- | --- | --- |
| `wajib.fajr.start` | Provider Fajr | `HH:MM` string | No |
| `wajib.fajr.end` | One minute before Sunrise | `HH:MM` string | No |
| `wajib.dhuhr.start` | Provider Dhuhr | `HH:MM` string | No |
| `wajib.dhuhr.end` | One minute before Asr | `HH:MM` string | No |
| `wajib.asr.start` | Provider Asr | `HH:MM` string | No |
| `wajib.asr.end` | One minute before Maghrib | `HH:MM` string | No |
| `wajib.maghrib.start` | Provider Maghrib | `HH:MM` string | No |
| `wajib.maghrib.end` | One minute before Isha | `HH:MM` string | No |
| `wajib.isha.start` | Provider Isha | `HH:MM` string | No |
| `wajib.isha.end` | One minute before next-day Fajr | `HH:MM` string | Yes; it is a next-day clock time |
| `nafl.ishraq.start` | Sunrise plus 16 minutes | `HH:MM` string | No |
| `nafl.ishraq.end` | One minute before Duha start | `HH:MM` string | No |
| `nafl.duha.start` | Sunrise plus one quarter of the day length | `HH:MM` string | No |
| `nafl.duha.end` | Eleven minutes before Dhuhr | `HH:MM` string | No |
| `nafl.awwabin.start` | Provider Maghrib | `HH:MM` string | No |
| `nafl.awwabin.end` | One minute before Isha | `HH:MM` string | No |
| `nafl.tahajjud.start` | Provider Isha | `HH:MM` string | No |
| `nafl.tahajjud.end` | One minute before next-day Fajr | `HH:MM` string | Yes; it is a next-day clock time |
| `haram.sunrise.start` | Provider Sunrise | `HH:MM` string | No |
| `haram.sunrise.end` | Sunrise plus 15 minutes | `HH:MM` string | No |
| `haram.zawal.start` | Ten minutes before Dhuhr | `HH:MM` string | No |
| `haram.zawal.end` | One minute before Dhuhr | `HH:MM` string | No |
| `haram.sunset.start` | Fifteen minutes before Sunset | `HH:MM` string | No |
| `haram.sunset.end` | Provider Sunset | `HH:MM` string | No |
| `siyam.suhur` | Provider Imsak | `HH:MM` string | No |
| `siyam.iftar` | Provider Sunset | `HH:MM` string | No |

All values are clock strings without a date. `addMins` in `utils/timing_utils.ts` wraps across 24 hours with modulo `1440`, so a next-day end time is returned as its clock value only.

### GET /api/v1/timings/wajib

Purpose: return the start and end of each obligatory prayer window.

```bash
curl -sS 'http://localhost:3000/api/v1/timings/wajib?latitude=22.3569&longitude=91.7832&date=30-11-2026&method=1&school=hanafi'
```

```json
{"fajr":{"start":"04:56","end":"06:14"},"dhuhr":{"start":"11:41","end":"15:31"},"asr":{"start":"15:32","end":"17:07"},"maghrib":{"start":"17:08","end":"18:26"},"isha":{"start":"18:27","end":"04:56"}}
```

The run returned HTTP `200`. Isha ends one minute before the next day's Fajr. For this run, the direct provider Fajr for `01-12-2026` was `04:57`, so the API returned `04:56`.

### GET /api/v1/timings/haram

Purpose: return forbidden windows around sunrise, zawal, and sunset.

```bash
curl -sS 'http://localhost:3000/api/v1/timings/haram?latitude=22.3569&longitude=91.7832&date=30-11-2026&method=1&school=hanafi'
```

```json
{"sunrise":{"start":"06:15","end":"06:30"},"zawal":{"start":"11:31","end":"11:40"},"sunset":{"start":"16:53","end":"17:08"}}
```

The run returned HTTP `200`.

### GET /api/v1/timings/nafl

Purpose: return windows for Ishraq, Duha, Awwabin, and Tahajjud.

```bash
curl -sS 'http://localhost:3000/api/v1/timings/nafl?latitude=22.3569&longitude=91.7832&date=30-11-2026&method=1&school=hanafi'
```

```json
{"ishraq":{"start":"06:31","end":"08:57"},"duha":{"start":"08:58","end":"11:30"},"awwabin":{"start":"17:08","end":"18:26"},"tahajjud":{"start":"18:27","end":"04:56"}}
```

The run returned HTTP `200`. Tahajjud ends one minute before the next day's Fajr.

### GET /api/v1/timings/siyam

Purpose: return suhur and iftar.

```bash
curl -sS 'http://localhost:3000/api/v1/timings/siyam?latitude=22.3569&longitude=91.7832&date=30-11-2026&method=1&school=hanafi'
```

```json
{"suhur":"04:46","iftar":"17:08"}
```

The run returned HTTP `200`. Suhur is the provider's Imsak value. Iftar is the provider's Sunset value.

## How the times are derived

All offsets are applied with `addMins` from `utils/timing_utils.ts`, which converts a time to minutes, adds or subtracts an offset, and wraps the result into a 24-hour `HH:MM` string.

### Wajib windows

`libs/prayer_times/wajib.ts` uses provider times directly and subtracts one minute from the following boundary:

- Fajr: Fajr to Sunrise minus one minute.
- Dhuhr: Dhuhr to Asr minus one minute.
- Asr: Asr to Maghrib minus one minute.
- Maghrib: Maghrib to Isha minus one minute.
- Isha: Isha to the next day's Fajr minus one minute.

There is no fiqh constant in this file. The one-minute rule is hard-coded in `libs/prayer_times/wajib.ts:21-25`. Scholarly opinion varies on prayer window boundaries; change this file if a different rule is needed.

### Forbidden times

`libs/prayer_times/haram.ts` uses three constants from `configs/constants.ts:4-6`:

| Constant | Value | Use |
| --- | --- | --- |
| `SUNRISE_FORBIDDEN_MIN` | `15` | Sunrise window ends 15 minutes after Sunrise. |
| `ZAWAL_FORBIDDEN_MIN` | `10` | Zawal window starts 10 minutes before Dhuhr and ends one minute before Dhuhr. |
| `SUNSET_FORBIDDEN_MIN` | `15` | Sunset window starts 15 minutes before Sunset. |

Each of these three values is fiqh-dependent and scholarly opinion varies. Change them in `configs/constants.ts`. The one-minute offsets before Dhuhr are in `libs/prayer_times/haram.ts:21-27`.

### Nafl times

`libs/prayer_times/nafl.ts` derives windows as follows:

- Ishraq starts at Sunrise plus `SUNRISE_FORBIDDEN_MIN + 1` minutes and ends one minute before Duha start.
- Duha start is Sunrise plus one quarter of `Sunset - Sunrise`, with the minutes floored. Duha ends at Dhuhr minus `ZAWAL_FORBIDDEN_MIN + 1` minutes.
- Awwabin runs from Maghrib to one minute before Isha.
- Tahajjud runs from Isha to the next day's Fajr minus one minute.

`SUNRISE_FORBIDDEN_MIN` and `ZAWAL_FORBIDDEN_MIN` come from `configs/constants.ts:4-5`. These values, the quarter-day rule, and the Tahajjud window are fiqh-dependent; scholarly opinion varies. Change the minute constants in `configs/constants.ts` and the formulas in `libs/prayer_times/nafl.ts:25-47`.

### Siyam times

`libs/prayer_times/siyam.ts:11-16` maps `Imsak` to `suhur` and `Sunset` to `iftar`. The choice of Iftar = Sunset is fiqh-dependent and scholarly opinion varies; change this mapping in `libs/prayer_times/siyam.ts` if a different rule is needed.

## Madhab and calculation method

`school` is mapped by `MAJHAB_SCHOOLS.findIndex` in `libs/aladhan/client.ts:11`. `shafi` becomes provider school `0`; `hanafi` becomes provider school `1`. The default is `hanafi` from `DEFAULT_SCHOOL` in `configs/constants.ts:2`.

Both schools were run with the same date and coordinates. Only Asr changed at the provider level, and that also changed `dhuhr.end` and `asr.start` because both are derived from Asr:

| Field | `school=hanafi` | `school=shafi` |
| --- | --- | --- |
| `dhuhr.end` | `15:31` | `14:46` |
| `asr.start` | `15:32` | `14:47` |
| `fajr`, `maghrib`, `isha`, `suhur`, `iftar` | unchanged | unchanged |

`method` is passed to the provider as the calculation method id. The supported ids are returned by `GET /api/v1/methods` and defined in `SUPPORTED_METHODS` in `configs/constants.ts:8-36`. The default is `"1"` from `validators/query.schema.ts:39`; the code does not state a reason for that default. `configs/constants.ts:23` notes that method `15` requires a `shafaq` parameter, but this API's query schema has no `shafaq` field.

## Error handling

Errors use RFC 9457 `application/problem+json`. `utils/error_handling_utils.ts` builds this shape:

```json
{"type":"about:blank","title":"Bad Request","status":400,"detail":"invalid query","errors":[{"param":"latitude","message":"latitude must be a number"}]}
```

That body came from this real request:

```bash
curl -sS -i 'http://localhost:3000/api/v1/timings?latitude=abc&longitude=91.7832&date=30-11-2026'
```

The response line was `HTTP/1.1 400 Bad Request` and the content type was `application/problem+json`.

| Status | When it is returned | Verified today |
| --- | --- | --- |
| `400` | Query validation fails in `parseQueryParams`. | Yes, invalid latitude, date, and method. |
| `400` | The provider returns `400`; detail is `"Provider didn't take your params"`. | Yes, `latitude=0&longitude=0`. |
| `404` | No route matches the request path under `/api`. | Yes, `/api/v1/this-route-does-not-exist`. |
| `405` | POST, PUT, PATCH, or DELETE is sent to a defined route. | Yes, POST `/api/v1/health` and DELETE `/api/v1/timings/wajib`. |
| `500` | A non-`AppError` exception reaches `throwErrorToClient`. | No; mapped from code only. |
| `502` | The provider response fails `TimingsResponseSchema`. | No; mapped from code only. |
| `504` | The provider fetch throws or times out after 4000 ms. | No; mapped from code only. |
| provider status | Any other non-ok provider status is forwarded with detail `"Got error from provider"`. | No 429 or 5xx was observed. |

The `404` body from the run was:

```json
{"type":"about:blank","title":"Not Found","status":404,"detail":"Route not found!"}
```

The `405` body from the run was:

```json
{"type":"about:blank","title":"Requested HTTP method not allowed","status":405,"detail":"method not allowed"}
```

## Caching and rate limits

`libs/aladhan/client.ts:23-26` calls the provider with `next: { revalidate: 3600 }`. Each exact provider URL is therefore revalidated after 3600 seconds by Next.js. The two provider calls for one date pair use different URLs because the date differs.

The API routes do not set their own cache headers. Success responses use `Response.json`; error responses set only `application/problem+json`.

The provider's response headers were checked directly on 30 November 2026 with:

```bash
curl -sS -D - -o /dev/null 'https://api.aladhan.com/v1/timings/30-11-2026?latitude=22.3569&longitude=91.7832&method=1&school=1'
```

The observed headers included:

```text
HTTP/1.1 200 OK
X-RateLimit-Remaining-Second: 9
X-RateLimit-Limit-Second: 12
RateLimit-Limit: 12
RateLimit-Remaining: 9
RateLimit-Reset: 1
...
Cache-Control: public,max-age=3600
```

This API enforces no rate limit of its own and has no retry or backoff. A provider `429` would be forwarded as the provider's status.

## Project structure

```text
.
├── app/api/
│   ├── [...slug]/route.ts
│   └── v1/
│       ├── health/route.ts
│       ├── methods/route.ts
│       └── timings/
│           ├── route.ts
│           ├── haram/route.ts
│           ├── nafl/route.ts
│           ├── siyam/route.ts
│           └── wajib/route.ts
├── configs/constants.ts
├── libs/
│   ├── aladhan/client.ts
│   └── prayer_times/
│       ├── all.ts
│       ├── haram.ts
│       ├── nafl.ts
│       ├── siyam.ts
│       └── wajib.ts
├── tests/test.sh
├── utils/
│   ├── date_utils.ts
│   ├── error_handling_utils.ts
│   ├── formatters.ts
│   ├── invalid_http_method_error.ts
│   └── timing_utils.ts
├── validators/
│   ├── parse_query_params.ts
│   ├── provider_response.schema.ts
│   └── query.schema.ts
├── .gitignore
├── README.md
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
└── tsconfig.json
```

| Path | Role |
| --- | --- |
| `app/api/` | Route handlers for health, methods, timings, and the catch-all 404. |
| `configs/` | Schools, default values, forbidden-time minutes, and method ids. |
| `libs/aladhan/` | Provider URL building, fetch, timeout, cache option, and response schema use. |
| `libs/prayer_times/` | Derivation of wajib, haram, nafl, siyam, and combined responses. |
| `utils/` | Date parsing, time arithmetic, formatting, and problem+json error responses. |
| `validators/` | Query validation, query-to-error mapping, and provider response validation. |
| `tests/` | Bash-driven manual checks. |
| root files | Next.js, TypeScript, ESLint, pnpm, and ignore configuration. |

Ignored paths such as `node_modules`, `.next`, `next-env.d.ts`, `*.tsbuildinfo`, and `REVIEWS` are not listed.

## Testing

There is no automated test runner configured. `package.json` has no `test` script. `tests/test.sh` is a Bash script that expects a dev server at `BASE`, defaulting to `http://localhost:3000/api/v1`. It writes a report file in the project root and briefly creates a temporary TypeScript file for a `getNextDay` check:

```bash
BASE=http://localhost:3000/api/v1 bash tests/test.sh
```

The script covers static checks (`tsc` and `pnpm lint`), success requests for all timing routes, invalid inputs, boundary values, a hanafi/shafi comparison, `getNextDay`, the Isha-next-day-Fajr relation, latitude limits, HTTP method behavior, repeated-request timing, and direct Aladhan comparison. Its expectations are comments in the shell script, not assertions in a test framework. The script was not run for this README because it writes a report file and a temporary TypeScript file. During this documentation pass, `pnpm lint` and `pnpm build` were run and completed, `pnpm dev` and `pnpm start` each served the health response, and the curl requests in this README were run directly.

## How the output was checked

Every request and response shown here was produced on 30 November 2026 with the dev server running. Provider values used for the sample were compared with a direct Aladhan request for `30-11-2026` at the same coordinates, method, and school. The Fajr value used for the Isha and Tahajjud end boundary was checked with a direct provider request for `01-12-2026`. The hanafi and shafi outputs were both run and compared. No comparison with Islamic Foundation Bangladesh timetables was performed, and no claim about agreement with any local timetable is made.

## Known limitations and roadmap

Known limitations from the code:

- Latitude accepts only `-45` to `45`; the code does not explain this choice.
- `date`, `latitude`, and `longitude` are required; there is no default location or date.
- `/timings`, `/timings/wajib`, and `/timings/nafl` make two provider calls per API request.
- Provider rate limiting has no retry or backoff; upstream status codes are forwarded.
- Fiqh minutes and window rules are fixed in code or constants, not request options.
- Method `15` is listed, but its provider `shafaq` parameter is not available in this API.

Possible future work, one line each:

- Expose the fiqh minutes as configuration or query parameters.
- Add a test runner with assertions and no report-file side effects.
- Add retry and backoff for provider `429` and `5xx` responses.
- Add API-level rate limiting if this service is exposed publicly.
- Compare results with locally published timetables before making claims about agreement.

## Data source and credits

Prayer time calculations come from the [Aladhan prayer times API](https://aladhan.com/prayer-times-api). The repository remote is `git@github.com:amimul-ihsan/al-iqamah-api.git`. Aladhan's [credits and terms](https://aladhan.com/credits-and-terms), last updated 13 November 2026 when checked here, state that the website and API are free and work without an account, that times are calculated with the methods and formulas described on PrayTimes.org using the chosen method, that times may differ by some standards, that users should check against their local mosque, that request data is kept only as needed and logs are not kept for more than 29 days, and that the service is offered as is without warranty. The per-second rate limit was observed in the provider's response headers during the request shown in the caching section. Read the provider's terms and header values before building a high-volume client.

## License

License: not yet specified.
