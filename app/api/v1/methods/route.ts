import { SUPPORTED_METHODS } from "@/configs/constants";

export const GET = () => {
  return Response.json({
    status: 200,
    data: SUPPORTED_METHODS,
  });
};

export { POST, PUT, PATCH, DELETE } from "@/utils/invalid_http_method_error";
