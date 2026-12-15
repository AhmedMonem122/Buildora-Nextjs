export interface ApiFieldError {
  property: string;
  constraints?: Record<string, string>;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;
  readonly fieldErrors: ApiFieldError[];

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.fieldErrors = Array.isArray(details)
      ? (details as ApiFieldError[]).filter((d) => d && typeof d.property === "string")
      : [];
  }

  get isUnauthorized() {
    return this.status === 401;
  }
  get isForbidden() {
    return this.status === 403;
  }
  get isNotFound() {
    return this.status === 404;
  }
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiFailure {
  success: false;
  error: { code: string; message: string; details?: unknown };
  meta?: { requestId?: string; timestamp?: string; path?: string; method?: string };
}
