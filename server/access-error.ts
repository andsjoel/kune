export class AccessError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}
