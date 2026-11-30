import { MAJHAB_SCHOOLS } from "@/configs/constants";
import { getNextDay } from "@/utils/date_utils";
import { AppError } from "@/utils/error_handling_utils";
import { TimingsResponseSchema } from "@/validators/provider_response.schema";
import { QueryParamsType } from "@/validators/query.schema";

const PROVIDER_BASE_URL = "https://api.aladhan.com/v1";

export const getPrayerTimings = async (queryParams: QueryParamsType) => {
  const { date, latitude, longitude, method, school } = queryParams;
  const majhabSchool = String(MAJHAB_SCHOOLS.findIndex((m) => m === school));
  const params = new URLSearchParams();
  params.set("latitude", String(latitude));
  params.set("longitude", String(longitude));
  params.set("school", majhabSchool);
  params.set("method", method);

  const url = `${PROVIDER_BASE_URL}/timings/${date}?${params.toString()}`;

  let fetchedTimingBuffur;

  try {
    fetchedTimingBuffur = await fetch(url, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(4000),
    });
  } catch (error) {
    console.error(error);
    throw new AppError(504, "provider is unreachable");
  }

  if (!fetchedTimingBuffur.ok) {
    const { code, data } = await fetchedTimingBuffur.json();
    throw new AppError(code, data);
  }

  const parsedResponse = TimingsResponseSchema.safeParse(
    await fetchedTimingBuffur.json(),
  );

  if (!parsedResponse.success)
    throw new AppError(502, "got invalid data from provider");

  return parsedResponse.data;
};

export const getTimings = async (params: QueryParamsType) => {
  const nextDay = getNextDay(params.date);
  const [timings, nextDayTimings] = await Promise.all([
    getPrayerTimings(params),
    await getPrayerTimings({
      ...params,
      date: nextDay,
    }),
  ]);

  return { timings, nextDayTimings };
};
