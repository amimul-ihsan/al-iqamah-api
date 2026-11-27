//   "status": "OK",
//   "data": {
//     "timings": {
//       "Fajr": "05:00",
//       "Sunrise": "06:09",
//       "Dhuhr": "11:38",
//       "Asr": "15:31",
//       "Sunset": "17:07",
//       "Maghrib": "17:21",
//       "Isha": "18:07",
//       "Imsak": "04:50",
//       "Midnight": "23:38",
//       "Firstthird": "21:28",
//       "Lastthird": "01:48"
//     },

import z from "zod";

export const timingsSchema = z.object({
  data: z.object({
    timings: z.object({
      Fajr: z.string(),
      Sunrise: z.string(),
      Dhuhr: z.string(),
      Asr: z.string(),
      Sunset: z.string(),
      Maghrib: z.string(),
      Isha: z.string(),
    }),
  }),
});
