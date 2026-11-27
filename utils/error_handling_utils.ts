export type ProblemError = {
  param: string;
  message: string;
};

const STATUS_TITLES: Record<number, string> = {
  400: "Bad Request",
  404: "Not Found",
  500: "Internal Server Error",
  502: "Bad Gateway",
  504: "Gateway Timeout",
};

export const errorResponse = (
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

export class UpstreamError extends Error {
  constructor(
    public readonly status: 500 | 502 | 504,
    message: string,
  ) {
    super(message);
    this.name = "UpstreamError";
  }
}

export class ValidationError extends Error {
  constructor(
    public readonly status: 400 | 404,
    message: string,
  ) {
    super(message);
    this.name = "UpstreamError";
  }
}
