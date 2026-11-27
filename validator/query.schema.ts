import {
  DEFAULT_SCHOOL,
  MAJHAB_SCHOOLS,
  SUPPORTED_METHOD_IDS,
} from "@/configs/constants";
import { formatDate, isValidDate } from "@/utils/date_utils";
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
    z.enum(MAJHAB_SCHOOLS).default(DEFAULT_SCHOOL),
  ),
  method: z
    .string()
    .refine((id) => SUPPORTED_METHOD_IDS.has(id), {
      error: "Invalid method. read docs for detail",
    })
    .default("1"),
  date: z
    .string()
    .refine(isValidDate, { error: "Date must be in dd-mm-yyyy format" })
    .default(formatDate(new Date())),
});

export type QueryParamsType = z.infer<typeof QueryParamsSchema>;
