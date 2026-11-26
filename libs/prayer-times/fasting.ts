import { getPrayerTimes } from "@/libs/aladhan/client";

export const getFastingTimes = async (
  lat: number,
  lon: number,
  school: "hanafi" | "shafi" = "hanafi",
  date?: string,
) => {
  const prayerTimeData = await getPrayerTimes(lat, lon, school, date);
  if (prayerTimeData.status !== "OK")
    throw Error("Prayer timing data feching error");

  const { Imsak: suhur, Sunset: iftar } = prayerTimeData.data.timings;
  return {
    suhur,
    iftar,
  };
};
