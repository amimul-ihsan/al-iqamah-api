export const formatDate = (date: Date) => {
  const dateFormatter = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  return dateFormatter.format(date).replace(/\//g, "-");
};

export const formatNumberToString = (num: number) => {
  return String(num).padStart(2, "0");
};
