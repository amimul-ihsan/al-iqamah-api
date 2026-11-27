import { getWajibTimings } from "@/libs/prayer_times/wajib";
import { errorResponse } from "@/utils/error_handling_utils";
import { QueryParamsSchema } from "@/validator/query.schema";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const queryParams = request.nextUrl.searchParams;
  const params = Object.fromEntries(queryParams);
  const parsedQueryParams = QueryParamsSchema.safeParse(params);
  if (!parsedQueryParams.success)
    return errorResponse(
      400,
      "invalid query",
      parsedQueryParams.error.issues.map((i) => ({
        param: i.path.join("."),
        message: i.message,
      })),
    );

  const wajibTimings = await getWajibTimings(parsedQueryParams.data);
  return Response.json(wajibTimings);
}
