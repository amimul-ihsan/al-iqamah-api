import { QueryParamsType } from "@/validator/query.schema";
import { getPrayerTimings } from "../aladhan/client";
import { TimingsResponseType } from "@/validator/provider_response.schema";
import { addMins } from "@/utils/timing_utils";

export const getWajibTimings = async (params: QueryParamsType) => {
  const wajibTimings = await getPrayerTimings(params);

  return formatWajibTimings(wajibTimings);
};

export const formatWajibTimings = (response: TimingsResponseType) => {
  const { Fajr, Dhuhr, Asr, Maghrib, Isha, Sunrise, Sunset } =
    response.data.timings;

  return {
    fajr: { start: Fajr, end: addMins(Sunrise, -1) },
    dhuhr: { start: Dhuhr, end: addMins(Asr, -1) },
    asr: { start: Asr, end: addMins(Sunset, -1) },
    maghrib: { start: Maghrib, end: addMins(Isha, -1) },
    isha: { start: Isha, end: addMins(Fajr, -1) },
  };
};
