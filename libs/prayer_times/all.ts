import { QueryParamsType } from "@/validators/query.schema";
import { getPrayerTimings } from "../aladhan/client";
import { TimingsResponseType } from "@/validators/provider_response.schema";
import { formatWajibTimings } from "./wajib";
import { formatNaflTimings } from "./nafl";
import { formatSiyamTimings } from "./siyam";
import { formatHaramTimings } from "./haram";
import { getNextDay } from "@/utils/date_utils";

export const getAllTimings = async (params: QueryParamsType) => {
  const timings = await getPrayerTimings(params);

  const nextDay = getNextDay(params.date);
  const nextDayTimings = await getPrayerTimings({
    ...params,
    date: nextDay,
  });

  return formatAllTimings(timings, nextDayTimings);
};

export const formatAllTimings = (
  timingsResponse: TimingsResponseType,
  nextDayTimingsResponse: TimingsResponseType,
) => {
  return {
    wajib: formatWajibTimings(timingsResponse, nextDayTimingsResponse),
    nafl: formatNaflTimings(timingsResponse, nextDayTimingsResponse),
    haram: formatHaramTimings(timingsResponse),
    siyam: formatSiyamTimings(timingsResponse),
  };
};
