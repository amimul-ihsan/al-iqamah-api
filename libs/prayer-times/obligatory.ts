import { addMins } from "@/utils/date.utils";
import { getPrayerTimes } from "@/libs/aladhan/client";

export const getWujubs = async (
  lat: number,
  lon: number,
  school: "hanafi" | "shafi" = "hanafi",
  date?: string,
) => {
  const prayerTimeData = await getPrayerTimes(lat, lon, school, date);
  if (prayerTimeData.status !== "OK")
    throw Error("Prayer timing data feching error");

  const { Fajr, Dhuhr, Asr, Maghrib, Isha, Sunrise, Sunset } =
    prayerTimeData.data.timings;

  return {
    fajr: [Fajr, addMins(Sunrise, -1)],
    dhuhr: [Dhuhr, addMins(Asr, -1)],
    asr: [Asr, addMins(Sunset, -1)],
    maghrib: [Maghrib, addMins(Isha, -1)],
    isha: [Isha, addMins(Fajr, -1)],
  };
};
