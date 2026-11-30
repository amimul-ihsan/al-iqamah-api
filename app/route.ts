export const GET = () => {
  return Response.json({
    status: 200,
    message: "Welcome to al-iqamah-api. Read documentetion for using API",
  });
};

export { POST, PATCH, PUT, DELETE } from "@/utils/invalid_http_method_error";
