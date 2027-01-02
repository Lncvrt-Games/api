import { Elysia } from 'elysia'
import { registerRoutes } from '../lib/route'
import { route as canLoadClient } from './can-load-client'
import { route as getVerifyCode } from './get-verify-code'
import { route as newgroundsInfo } from './newgrounds/info/get'

const onError = ({
  code,
  set
}: {
  code: string | number
  set: { status?: unknown }
}) => {
  const invalid = code === 'VALIDATION' || code === 'PARSE'
  set.status = invalid ? 400 : 500
  return {
    success: false as const,
    message: invalid ? 'Invalid request' : 'Internal server error',
    data: null
  }
}

export const verifyCodeRoutes = new Elysia()
  .onError(onError)
  .use(registerRoutes(getVerifyCode))

export const miscRoutes = new Elysia().use(registerRoutes(canLoadClient))

export const newgroundsRoutes = new Elysia({ prefix: '/newgrounds' })
  .onError(onError)
  .use(registerRoutes(newgroundsInfo))
