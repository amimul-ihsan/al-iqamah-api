import { getSiyamTimings } from "@/libs/prayer_times/siyam";
import { throwErrorToClient } from "@/utils/error_handling_utils";
import { parseQueryParams } from "@/validators/parse_query_params";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const parsedQueryParams = parseQueryParams(request);
    const siyamTimings = await getSiyamTimings(parsedQueryParams);
    return Response.json(siyamTimings);
  } catch (error) {
    return throwErrorToClient(error);
  }
}

export { POST, PUT, PATCH, DELETE } from "@/utils/invalid_http_method_error";
