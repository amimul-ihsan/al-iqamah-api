import { getTimingsByDate } from "@/libs/prayertimes-info";
import { isValidDate } from "@/utils/date.utils";
import { NextRequest } from "next/server";

export const GET = async (req: NextRequest) => {
  const searchParams = req.nextUrl.searchParams;
  // get query params
  const [date, lat, lon, method] = [
    searchParams.get("date") || "",
    searchParams.get("lat") || "",
    searchParams.get("lon") || "",
    searchParams.get("method") || "hanafi",
  ];
  // validate params
  if (
    !date ||
    !isValidDate(date) ||
    !Number(lat) ||
    !Number(lon) ||
    (method !== "hanafi" && method !== "shafi")
  )
    return Response.json({
      status: 400,
      message: "null_or_invalid_query_params",
      detail: [
        {
          param: "date",
          required: true,
          expected: "dd-mm-yyyy",
          recived: date,
        },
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

  const timings = await getTimingsByDate(lat, lon, method, date);

  return Response.json({
    status: 200,
    data: timings,
  });
};

//   https://api.aladhan.com/v1/timings/24-11-3000?latitude=22.3569&longitude=91.7832&method=0&school=1
