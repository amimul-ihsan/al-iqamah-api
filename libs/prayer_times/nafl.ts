import { QueryParamsType } from "@/validators/query.schema";
import { getPrayerTimings } from "../aladhan/client";
import { TimingsResponseType } from "@/validators/provider_response.schema";
import { formatNumberToString } from "@/utils/formatters";
import { addMins, toMin } from "@/utils/timing_utils";
import {
  SUNRISE_FORBIDDEN_MIN,
  ZAWAL_FORBIDDEN_MIN,
} from "@/configs/constants";
import { getNextDay } from "@/utils/date_utils";

export const getNaflTimings = async (params: QueryParamsType) => {
  const nextDay = getNextDay(params.date);
  const [timings, nextDayTimings] = await Promise.all([
    getPrayerTimings(params),
    await getPrayerTimings({
      ...params,
      date: nextDay,
    }),
  ]);

  return formatNaflTimings(timings, nextDayTimings);
};

export const formatNaflTimings = (
  timingsResponse: TimingsResponseType,
  nextDayTimingsResponse: TimingsResponseType,
) => {
  const { Sunrise, Sunset, Dhuhr, Maghrib, Isha } =
    timingsResponse.data.timings;
  const { Fajr: nextDayFajr } = nextDayTimingsResponse.data.timings;

  const dayLength = toMin(Sunset) - toMin(Sunrise);

  const startingOfOneFourth = toMin(Sunrise) + (1 / 4) * dayLength;
  const oneFourthClockHour = formatNumberToString(
    Math.floor(startingOfOneFourth / 60),
  );
  const oneFourthClockMin = formatNumberToString(
    Math.floor(startingOfOneFourth % 60),
  );

  const duhaStartTime = `${oneFourthClockHour}:${oneFourthClockMin}`;

  return {
    ishraq: {
      start: addMins(Sunrise, +SUNRISE_FORBIDDEN_MIN + 1),
      end: addMins(duhaStartTime, -1),
    },
    duha: {
      start: duhaStartTime,
      end: addMins(Dhuhr, -ZAWAL_FORBIDDEN_MIN - 1),
    },
    awwabin: { start: Maghrib, end: addMins(Isha, -1) },
    tahajjud: { start: Isha, end: addMins(nextDayFajr, -1) },
  };
};
