import { formatNumberToString } from "@/utils/formatters.utils";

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

export const isValidDate = (date: string): boolean => {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(date);
  if (!match) return false;

  const [DAY, MONTH, YEAR] = match.slice(1).map(Number);

  const validDate = new Date(YEAR, MONTH - 1, DAY);

  return (
    validDate.getDate() === DAY &&
    validDate.getMonth() === MONTH - 1 &&
    validDate.getFullYear() === YEAR
  );
};
