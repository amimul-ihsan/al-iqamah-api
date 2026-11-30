import { QueryParamsType } from "@/validators/query.schema";
import { getPrayerTimings } from "../aladhan/client";
import { TimingsResponseType } from "@/validators/provider_response.schema";
import { addMins } from "@/utils/timing_utils";
import {
  SUNRISE_FORBIDDEN_MIN,
  SUNSET_FORBIDDEN_MIN,
  ZAWAL_FORBIDDEN_MIN,
} from "@/configs/constants";

export const getHaramTimings = async (params: QueryParamsType) => {
  const timings = await getPrayerTimings(params);

  return formatHaramTimings(timings);
};

export const formatHaramTimings = (timingsResponse: TimingsResponseType) => {
  const { Sunrise, Sunset, Dhuhr } = timingsResponse.data.timings;

  return {
    sunrise: { start: Sunrise, end: addMins(Sunrise, +SUNRISE_FORBIDDEN_MIN) },
    zawal: {
      start: addMins(Dhuhr, -ZAWAL_FORBIDDEN_MIN),
      end: addMins(Dhuhr, -1),
    },
    sunset: { start: addMins(Sunset, -SUNSET_FORBIDDEN_MIN), end: Sunset },
  };
};
