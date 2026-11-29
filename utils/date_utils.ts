export const isValidDate = (date: string): boolean => {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(date);
  if (!match) return false;

  const [day, month, year] = match.slice(1).map(Number);

  const validDate = new Date(year, month - 1, day);

  return (
    validDate.getDate() === day &&
    validDate.getMonth() === month - 1 &&
    validDate.getFullYear() === year
  );
};

export const formatDate = (date: Date) => {
  const dateFormatter = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  return dateFormatter.format(date).replace(/\//g, "-");
};

export const getNextDay = (dateString: string) => {
  const [day, month, year] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + 1);
  return formatDate(date);
};
