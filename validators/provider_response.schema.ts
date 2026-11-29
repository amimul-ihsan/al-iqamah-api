import z from "zod";

export const TimingsResponseSchema = z.object({
  data: z.object({
    timings: z.object({
      Fajr: z.string(),
      Sunrise: z.string(),
      Dhuhr: z.string(),
      Asr: z.string(),
      Sunset: z.string(),
      Maghrib: z.string(),
      Isha: z.string(),
      Imsak: z.string(),
    }),
  }),
});

export type TimingsResponseType = z.infer<typeof TimingsResponseSchema>;
