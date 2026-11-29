import { SUPPORTED_METHODS } from "@/configs/constants";

export const GET = () => {
  return Response.json({
    status: 200,
    data: SUPPORTED_METHODS,
  });
};
