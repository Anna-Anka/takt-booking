import { HTTPException } from 'hono/http-exception'

export function fail(message: string, status: 400 | 401 | 403 | 404 | 409 = 409): never {
  throw new HTTPException(status, { message })
}
