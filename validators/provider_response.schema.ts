import z from "zod";

const isValidTime = (time: string) => {
  const parts = time.split(":");

  if (parts.length !== 2) return false;
  if (!parts.every((v) => /^\d{2}$/.test(v))) return false;

  const [hours, mins] = parts.map(Number);

  return hours >= 0 && hours <= 23 && mins >= 0 && mins <= 59;
};

export const TimingsResponseSchema = z.object({
  data: z.object({
    timings: z.object({
      Fajr: z.string().refine(isValidTime),
      Sunrise: z.string().refine(isValidTime),
      Dhuhr: z.string().refine(isValidTime),
      Asr: z.string().refine(isValidTime),
      Sunset: z.string().refine(isValidTime),
      Maghrib: z.string().refine(isValidTime),
      Isha: z.string().refine(isValidTime),
      Imsak: z.string().refine(isValidTime),
    }),
  }),
});

export type TimingsResponseType = z.infer<typeof TimingsResponseSchema>;
