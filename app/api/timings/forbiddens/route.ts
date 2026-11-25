import { getForbiddenTimes } from "@/libs/prayertimes-info";
import { parseTimingQuery } from "@/utils/parse-timing-query";
import { problemResponse } from "@/utils/problems";
import { NextRequest } from "next/server";

export const GET = async (req: NextRequest) => {
  const searchParams = req.nextUrl.searchParams;
  const timingQueries = parseTimingQuery(searchParams);

  // validate params
  if (!timingQueries.ok)
    return problemResponse(
      400,
      "One or more query parameters are missing or invalid",
      timingQueries.errors,
    );

  const { lat, lon, method, date } = timingQueries.data;
  const forbiddenTimes = await getForbiddenTimes(lat, lon, method, date);

  return Response.json({
    status: 200,
    data: forbiddenTimes,
  });
};
