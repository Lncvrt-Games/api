import { Context, Elysia, Static, TSchema } from 'elysia'
import { generateSignature } from './util'

export type Responses = Record<number, TSchema>

export type RouteOptions = {
  detail?: Record<string, unknown>
  query?: TSchema
  headers?: TSchema
  body?: TSchema
  params?: TSchema
  response: Responses
}

type Method = 'get' | 'post' | 'put' | 'delete'

type ResponseBody<R extends Responses> =
  R[keyof R] extends infer S extends TSchema ? Static<S> : never

type MaybePromise<T> = T | Promise<T>

export type Route = {
  method: Method
  path: string
  options: RouteOptions
  handler: (context: any) => unknown
}

export const defineRoute = <M extends Method, O extends RouteOptions>(
  method: M,
  path: string,
  options: O,
  handler: (
    context: Context<O>
  ) => MaybePromise<ResponseBody<O['response']> | Response>
): Route => ({ method, path, options, handler })

export const registerRoutes =
  (...routes: Route[]) =>
  (app: Elysia) =>
    routes.reduce<Elysia>(
      (acc, route) =>
        (acc as any)[route.method](route.path, route.handler, route.options),
      app
    )

export const signResponse = (
  value: unknown,
  set: { status?: unknown; headers: Record<string, unknown> }
) => {
  if (value === null || value === undefined || value instanceof Response)
    return undefined
  if (value instanceof Error) return undefined

  const isText = typeof value === 'string'
  const body = isText ? value : JSON.stringify(value)

  const headers = new Headers()
  for (const [key, val] of Object.entries(set.headers))
    if (val !== undefined) headers.set(key, String(val))
  headers.set('Content-Type', isText ? 'text/plain' : 'application/json')
  headers.set('X-Signature', generateSignature(body))

  return new Response(body, { status: Number(set.status ?? 200), headers })
}
