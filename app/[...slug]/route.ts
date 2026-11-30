import { errorResponse } from "@/utils/error_handling_utils";

const routeNotFound = () => errorResponse(404, "Route not found!");

export const GET = routeNotFound;
export const POST = routeNotFound;
export const PUT = routeNotFound;
export const PATCH = routeNotFound;
export const DELETE = routeNotFound;
