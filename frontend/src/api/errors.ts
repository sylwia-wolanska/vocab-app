export class ApiError extends Error {
  status: number;
  details: string[];

  constructor(message: string, status: number, details: string[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export function errorMessage(error: Error): string {
  return error instanceof ApiError
    ? error.message
    : "Cannot reach the server. Check your connection and try again.";
}
