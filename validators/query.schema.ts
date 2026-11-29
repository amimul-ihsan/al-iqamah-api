import {
  DEFAULT_SCHOOL,
  MAJHAB_SCHOOLS,
  SUPPORTED_METHOD_IDS,
} from "@/configs/constants";
import { isValidDate } from "@/utils/date_utils";
import z from "zod";

const numberParam = (name: string, min: number, max: number) => {
  return z
    .string()
    .trim()
    .min(1, { error: `${name} is required` })
    .transform(Number)
    .pipe(
      z
        .number({ error: `${name} must be a number` })
        .min(min, { error: `${name} must be at least ${min}` })
        .max(max, { error: `${name} must be at most ${max}` }),
    );
};

export const QueryParamsSchema = z.object({
  latitude: numberParam("latitude", -90, 90),
  longitude: numberParam("longitude", -180, 180),
  school: z.preprocess(
    (value) => (typeof value === "string" ? value.trim().toLowerCase() : value),
    z
      .enum(MAJHAB_SCHOOLS, {
        error: `Invalid school, expected: ${MAJHAB_SCHOOLS.join(" or ")}`,
      })
      .default(DEFAULT_SCHOOL),
  ),
  method: z
    .string()
    .refine((id) => SUPPORTED_METHOD_IDS.has(id), {
      error: "Invalid method. read docs for detail",
    })
    .default("1"),
  date: z.string({ error: "Date is reqired" }).refine(isValidDate, {
    error: "Invalid date. Date must be in valid dd-mm-yyyy format",
  }),
});

export type QueryParamsType = z.infer<typeof QueryParamsSchema>;
