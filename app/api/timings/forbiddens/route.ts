import { getForbiddenTimes } from "@/libs/prayertimes-info";
import { NextRequest } from "next/server";

export const GET = async (req: NextRequest) => {
  const searchParams = req.nextUrl.searchParams;
  // get query params
  const [lat, lon, method] = [
    searchParams.get("lat") || "",
    searchParams.get("lon") || "",
    searchParams.get("method") || "hanafi",
  ];
  // validate params
  if (!lat || !lon || (method !== "hanafi" && method !== "shafi"))
    return Response.json({
      status: 400,
      message: "null_or_invalid_query_params",
      detail: [
        { param: "lat", required: true, expected: "number", recived: lat },
        { param: "lon", required: true, expected: "number", recived: lon },
        {
          param: "method",
          required: false,
          expected: "hanafi|shafi",
          recived: method,
        },
      ],
    });

  const forbiddenTimes = await getForbiddenTimes(lat, lon, method);

  return Response.json({
    status: 200,
    data: forbiddenTimes,
  });
};
