import { NextRequest } from "next/server";
import { QueryParamsSchema } from "./query.schema";
import { ValidationError } from "@/utils/error_handling_utils";

export const parseQueryParams = (request: NextRequest) => {
  const queryParams = request.nextUrl.searchParams;
  const params = Object.fromEntries(queryParams);
  const parsedQueryParams = QueryParamsSchema.safeParse(params);
  if (!parsedQueryParams.success)
    throw new ValidationError(
      400,
      "invalid query",
      parsedQueryParams.error.issues.map((i) => ({
        param: i.path.join("."),
        message: i.message,
      })),
    );
  return parsedQueryParams.data;
};
