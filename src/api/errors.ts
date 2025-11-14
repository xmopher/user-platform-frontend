export class ApiError<T = unknown> extends Error {
  code: string
  payload?: T

  constructor(code: string, message: string, payload?: T) {
    super(message)
    this.code = code
    this.payload = payload
  }
}

