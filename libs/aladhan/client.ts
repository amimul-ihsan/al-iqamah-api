import { UpstreamError } from "@/utils/error_handling_utils";
import { TimingsResponseSchema } from "@/validator/provider_response.schema";
import { QueryParamsType } from "@/validator/query.schema";

const PROVIDER_BASE_URL = "https://api.aladhan.com/v1";

export const getPrayerTimings = async (queryParams: QueryParamsType) => {
  const { date, latitude, longitude, method, school } = queryParams;
  const params = new URLSearchParams();
  params.set("latitude", String(latitude));
  params.set("longitude", String(longitude));
  params.set("school", school);
  params.set("method", method);

  const url = `${PROVIDER_BASE_URL}/timings/${date}?${params.toString()}`;
  const fetchedTimingBuffur = await fetch(url, { next: { revalidate: 3600 } });
  const parsedResponse = TimingsResponseSchema.safeParse(
    await fetchedTimingBuffur.json(),
  );

  if (!parsedResponse.success)
    throw new UpstreamError(500, "got invalid data from provider");

  return parsedResponse.data;
};
