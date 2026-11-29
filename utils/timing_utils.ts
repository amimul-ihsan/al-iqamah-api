import { formatNumberToString } from "./formatters";

export const addMins = (time: string, offsetMin: number = 0) => {
  const [hour, min] = time.split(":").map(Number);

  // turn into minuites + offsetMin and keep in 24 hours
  const total = (((hour * 60 + min + offsetMin) % 1440) + 1440) % 1440;

  return `${formatNumberToString(Math.floor(total / 60))}:${formatNumberToString(total % 60)}`;
};

export const toMin = (time: string): number => {
  const [hours, mins] = time.split(":").map((t) => Number(t));
  return hours * 60 + mins;
};
