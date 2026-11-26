import { addMins, toMin } from "@/utils/date.utils";
import { getPrayerTimes } from "../aladhan/client";
import { formatNumberToString } from "@/utils/formatters.utils";

export const getNafals = async (
  lat: number,
  lon: number,
  school: "hanafi" | "shafi" = "hanafi",
  date?: string,
) => {
  const prayerTimeData = await getPrayerTimes(lat, lon, school, date);
  if (prayerTimeData.status !== "OK")
    throw Error("Prayer timing data feching error");

  const { Sunrise, Sunset, Dhuhr, Maghrib, Isha, Fajr } =
    prayerTimeData.data.timings;
  const dayLength = toMin(Sunset) - toMin(Sunrise);
  const oneFourth = toMin(Sunrise) + (1 / 4) * dayLength;
  const DUHA_START_TIME = `${formatNumberToString(Math.floor(oneFourth / 60))}:${formatNumberToString(oneFourth % 60)}`;

  return {
    ishraq: [addMins(Sunrise, 11), addMins(DUHA_START_TIME, -1)],
    duha: [DUHA_START_TIME, addMins(Dhuhr, -11)],
    awwabin: [Maghrib, addMins(Isha, -1)],
    tahajjud: [Isha, addMins(Fajr, -1)],
  };
};
