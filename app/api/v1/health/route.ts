export const GET = () => {
  return Response.json({
    status: 200,
    message: "API is working properly",
  });
};

export { POST, PUT, PATCH, DELETE } from "@/utils/invalid_http_method_error";
