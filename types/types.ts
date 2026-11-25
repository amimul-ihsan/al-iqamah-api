export type Designation = {
  abbreviated: string;
  expanded: string;
};

export type Coordinates = {
  latitude: number;
  longitude: number;
};

export type Timings = {
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Sunset: string;
  Maghrib: string;
  Isha: string;
  Imsak: string;
  Midnight: string;
  Firstthird: string;
  Lastthird: string;
};

export type HijriDate = {
  date: string;
  format: string;
  day: string;
  weekday: { en: string; ar: string };
  month: { number: number; en: string; ar: string; days: number };
  year: string;
  designation: Designation;
  holidays: string[];
  adjustedHolidays: string[];
  method: string;
};

export type GregorianDate = {
  date: string;
  format: string;
  day: string;
  weekday: { en: string };
  month: { number: number; en: string };
  year: string;
  designation: Designation;
  lunarSighting: boolean;
};

export type DateInfo = {
  readable: string;
  timestamp: string;
  hijri: HijriDate;
  gregorian: GregorianDate;
};

export type CalculationMethod = {
  id: number;
  name: string;
  params: { Fajr: number; Isha: number };
  location: Coordinates;
};

export type Offset = {
  Imsak: number;
  Fajr: number;
  Sunrise: number;
  Dhuhr: number;
  Asr: number;
  Sunset: number;
  Maghrib: number;
  Isha: number;
  Midnight: number;
};

export type Meta = Coordinates & {
  timezone: string;
  method: CalculationMethod;
  latitudeAdjustmentMethod: string;
  midnightMode: string;
  school: string;
  offset: Offset;
};

export type PrayerTimesData = {
  timings: Timings;
  date: DateInfo;
  meta: Meta;
};

export type PrayerTimesResponse = {
  code: number;
  status: string;
  data: PrayerTimesData;
};
