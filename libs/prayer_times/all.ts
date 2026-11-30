import { QueryParamsType } from "@/validators/query.schema";
import { getTimings } from "../aladhan/client";
import { TimingsResponseType } from "@/validators/provider_response.schema";
import { formatWajibTimings } from "./wajib";
import { formatNaflTimings } from "./nafl";
import { formatSiyamTimings } from "./siyam";
import { formatHaramTimings } from "./haram";

export const getAllTimings = async (params: QueryParamsType) => {
  const { timings, nextDayTimings } = await getTimings(params);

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
