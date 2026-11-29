export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function errorMessage(error: Error): string {
  return error instanceof ApiError
    ? error.message
    : "Cannot reach the server. Check your connection and try again.";
}
