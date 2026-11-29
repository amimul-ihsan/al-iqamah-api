import { errorResponse } from "@/utils/error_handling_utils";

export const GET = () => {
  return errorResponse(404, "Route not found!");
};
