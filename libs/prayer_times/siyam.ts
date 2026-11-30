import { QueryParamsType } from "@/validators/query.schema";
import { TimingsResponseType } from "@/validators/provider_response.schema";
import { getPrayerTimings } from "../aladhan/client";

export const getSiyamTimings = async (params: QueryParamsType) => {
  const timings = await getPrayerTimings(params);

  return formatSiyamTimings(timings);
};

export const formatSiyamTimings = (timingsResponse: TimingsResponseType) => {
  const { Imsak: suhur, Sunset: iftar } = timingsResponse.data.timings;
  return {
    suhur,
    iftar,
  };
};
