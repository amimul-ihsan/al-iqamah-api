import { PrayerTimesResponse } from "@/types/types";
import { formatDate, formatNumberToString } from "@/utils/formatters.utils";
import { addMins, toMin } from "@/utils/date.utils";

const methods = {
  shafi: 0,
  hanafi: 1,
};

const getPrayerTimes = async (
  lat: number,
  lon: number,
  method: "hanafi" | "shafi" = "hanafi",
  date: string = formatDate(new Date()),
): Promise<PrayerTimesResponse> => {
  const url = `https://api.aladhan.com/v1/timings/${date}?latitude=${lat}&longitude=${lon}&method=${methods[method]}&school=1`;

  try {
    const fetchedBuffer = await fetch(url, { next: { revalidate: 3600 } });
    if (!fetchedBuffer.ok) throw Error("API Error");

    const data = await fetchedBuffer.json();
    return data;
  } catch (error) {
    throw error;
  }
};

export const getWujubs = async (
  lat: number,
  lon: number,
  method: "hanafi" | "shafi" = "hanafi",
  date?: string,
) => {
  const prayerTimeData = await getPrayerTimes(lat, lon, method, date);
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

export const getFastingTimes = async (
  lat: number,
  lon: number,
  method: "hanafi" | "shafi" = "hanafi",
  date?: string,
) => {
  const prayerTimeData = await getPrayerTimes(lat, lon, method, date);
  if (prayerTimeData.status !== "OK")
    throw Error("Prayer timing data feching error");

  const { Imsak: suhur, Sunset: iftar } = prayerTimeData.data.timings;
  return {
    suhur,
    iftar,
  };
};

export const getForbiddenTimes = async (
  lat: number,
  lon: number,
  method: "hanafi" | "shafi" = "hanafi",
  date?: string,
) => {
  const prayerTimeData = await getPrayerTimes(lat, lon, method, date);
  if (prayerTimeData.status !== "OK")
    throw Error("Prayer timing data feching error");

  const { Sunrise, Sunset, Dhuhr } = prayerTimeData.data.timings;

  return {
    sunrise: [Sunrise, addMins(Sunrise, 15)],
    jawal: [addMins(Dhuhr, -11), addMins(Dhuhr, -1)],
    sunset: [addMins(Sunset, -16), Sunset],
  };
};

export const getNafals = async (
  lat: number,
  lon: number,
  method: "hanafi" | "shafi" = "hanafi",
  date?: string,
) => {
  const prayerTimeData = await getPrayerTimes(lat, lon, method, date);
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

export const getTimingsByDate = async (
  lat: number,
  lon: number,
  method: "hanafi" | "shafi" = "hanafi",
  date?: string,
) => {
  const WUJUBS = await getWujubs(lat, lon, method, date);
  const NAFALS = await getNafals(lat, lon, method, date);
  const FORBIDDEN_TIMES = await getForbiddenTimes(lat, lon, method, date);
  const FASTING_TIMES = await getFastingTimes(lat, lon, method, date);

  return {
    wujubs: WUJUBS,
    nafals: NAFALS,
    forbidden_times: FORBIDDEN_TIMES,
    fasting_times: FASTING_TIMES,
  };
};
