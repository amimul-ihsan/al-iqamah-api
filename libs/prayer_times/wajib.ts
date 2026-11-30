import { QueryParamsType } from "@/validators/query.schema";
import { TimingsResponseType } from "@/validators/provider_response.schema";
import { addMins } from "@/utils/timing_utils";
import { getTimings } from "../aladhan/client";

export const getWajibTimings = async (params: QueryParamsType) => {
  const { timings, nextDayTimings } = await getTimings(params);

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
