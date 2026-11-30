import { errorResponse } from "./error_handling_utils";

export const methodNotAllowed = () => {
  return errorResponse(405, "method not allowed");
};

export const POST = methodNotAllowed;
export const PUT = methodNotAllowed;
export const PATCH = methodNotAllowed;
export const DELETE = methodNotAllowed;
