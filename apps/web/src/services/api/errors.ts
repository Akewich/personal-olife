export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code?: string,
    options?: ErrorOptions,
  ) {
    super(status ? `API request failed (${status})` : 'API connection failed', options);
    this.name = 'ApiError';
  }
}
