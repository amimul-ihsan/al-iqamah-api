import { QueryParamsType } from "@/validators/query.schema";
import { getPrayerTimings } from "../aladhan/client";
import { TimingsResponseType } from "@/validators/provider_response.schema";
import { addMins } from "@/utils/timing_utils";
import { getNextDay } from "@/utils/date_utils";

export const getWajibTimings = async (params: QueryParamsType) => {
  const nextDay = getNextDay(params.date);
  const [timings, nextDayTimings] = await Promise.all([
    getPrayerTimings(params),
    await getPrayerTimings({
      ...params,
      date: nextDay,
    }),
  ]);

  return formatWajibTimings(timings, nextDayTimings);
};

export const formatWajibTimings = (
  timingsResponse: TimingsResponseType,
  nextDayTimingsResponse: TimingsResponseType,
) => {
  const { Fajr, Dhuhr, Asr, Maghrib, Isha, Sunrise, Sunset } =
    timingsResponse.data.timings;
  const { Fajr: nextDayFajr } = nextDayTimingsResponse.data.timings;

  return {
    fajr: { start: Fajr, end: addMins(Sunrise, -1) },
    dhuhr: { start: Dhuhr, end: addMins(Asr, -1) },
    asr: { start: Asr, end: addMins(Sunset, -1) },
    maghrib: { start: Maghrib, end: addMins(Isha, -1) },
    isha: { start: Isha, end: addMins(nextDayFajr, -1) },
  };
};
