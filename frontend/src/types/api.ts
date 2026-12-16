/** Envelope response sesuai kontrak API v0.2 §4.4–4.5. */
export type ApiSuccess<T> = {
  success: true;
  message: string;
  data: T;
};

export type ApiFailure = {
  success: false;
  message: string;
  error: {
    code: string;
    details: unknown;
  };
};

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;
