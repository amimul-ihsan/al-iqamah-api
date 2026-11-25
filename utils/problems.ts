export type ProblemError = {
  param: string;
  expected: string;
  received: string | number | null;
};

const STATUS_TITLES: Record<number, string> = {
  400: "Bad Request",
  404: "Not Found",
  500: "Internal Server Error",
  502: "Bad Gateway",
  504: "Gateway Timeout",
};

export const problemResponse = (
  status: number,
  detail: string,
  errors: ProblemError[],
): Response => {
  return Response.json(
    {
      type: "about:blank",
      title: STATUS_TITLES[status],
      status,
      detail,
      errors,
    },
    { status, headers: { "Content-Type": "application/problem+json" } },
  );
};
