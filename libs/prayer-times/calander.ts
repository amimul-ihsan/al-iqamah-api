import { getFastingTimes } from "./fasting";
import { getForbiddenTimes } from "./forbidden";
import { getNafals } from "./nafl";
import { getWujubs } from "./obligatory";

export const getTimingsByDate = async (
  lat: number,
  lon: number,
  school: "hanafi" | "shafi" = "hanafi",
  date?: string,
) => {
  const WUJUBS = await getWujubs(lat, lon, school, date);
  const NAFALS = await getNafals(lat, lon, school, date);
  const FORBIDDEN_TIMES = await getForbiddenTimes(lat, lon, school, date);
  const FASTING_TIMES = await getFastingTimes(lat, lon, school, date);

  return {
    wujubs: WUJUBS,
    nafals: NAFALS,
    forbidden_times: FORBIDDEN_TIMES,
    fasting_times: FASTING_TIMES,
  };
};
