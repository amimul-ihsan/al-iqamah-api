import { addMins } from "@/utils/date.utils";
import { getPrayerTimes } from "../aladhan/client";

export const getForbiddenTimes = async (
  lat: number,
  lon: number,
  school: "hanafi" | "shafi" = "hanafi",
  date?: string,
) => {
  const prayerTimeData = await getPrayerTimes(lat, lon, school, date);
  if (prayerTimeData.status !== "OK")
    throw Error("Prayer timing data feching error");

  const { Sunrise, Sunset, Dhuhr } = prayerTimeData.data.timings;

  return {
    sunrise: [Sunrise, addMins(Sunrise, 15)],
    jawal: [addMins(Dhuhr, -11), addMins(Dhuhr, -1)],
    sunset: [addMins(Sunset, -16), Sunset],
  };
};
