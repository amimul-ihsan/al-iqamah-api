import { isValidDate } from "@/utils/date.utils";
import { ProblemError } from "@/utils/problems";

export type TimingQuery = {
  date: string;
  lat: number;
  lon: number;
  method: "hanafi" | "shafi";
};

type ParseResult =
  | { ok: true; data: TimingQuery }
  | { ok: false; errors: ProblemError[] };

export const parseTimingQuery = (params: URLSearchParams): ParseResult => {
  const date = params.get("date") ?? "";
  const method = params.get("method") ?? "hanafi";
  const lat = params.get("lat") ?? "";
  const lon = params.get("lon") ?? "";

  const isInLatValid = lat && Math.abs(Number(lat)) <= 90;
  const isInLonValid = lon && Math.abs(Number(lon)) <= 180;

  const errors: ProblemError[] = [];

  // check if date passed and valid
  if (!date || !isValidDate(date))
    errors.push({
      param: "date",
      expected: "Date in dd-mm-yyyy format",
      received: date,
    });
  // check if method is valid
  if (method !== "hanafi" && method !== "shafi")
    errors.push({
      param: "method",
      expected: "hanafi or shafi",
      received: method,
    });
  // check if lat and lon is valid
  if (!isInLatValid)
    errors.push({
      param: "lat",
      expected: "number between -90 and 90",
      received: lat,
    });
  if (!isInLonValid)
    errors.push({
      param: "lon",
      expected: "number between -180 and 180",
      received: lon,
    });

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    data: {
      date,
      lat: Number(lat),
      lon: Number(lon),
      method: method as TimingQuery["method"],
    },
  };
};
