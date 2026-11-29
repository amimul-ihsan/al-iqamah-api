import { getNaflTimings } from "@/libs/prayer_times/nafl";
import { throwErrorToClient } from "@/utils/error_handling_utils";
import { parseQueryParams } from "@/validators/parse_query_params";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const parsedQueryParams = parseQueryParams(request);
    const naflTimings = await getNaflTimings(parsedQueryParams);
    return Response.json(naflTimings);
  } catch (error) {
    return throwErrorToClient(error);
  }
}
