import { getWajibTimings } from "@/libs/prayer_times/wajib";
import { throwErrorToClient } from "@/utils/error_handling_utils";
import { parseQueryParams } from "@/validators/parse_query_params";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const parsedQueryParams = parseQueryParams(request);
    const wajibTimings = await getWajibTimings(parsedQueryParams);
    return Response.json(wajibTimings);
  } catch (error) {
    return throwErrorToClient(error);
  }
}

export { POST, PUT, PATCH, DELETE } from "@/utils/invalid_http_method_error";
