import { Elysia, t } from 'elysia'
import { Failure, PlainText, Success } from '../lib/schemas'
import { errorResponse } from '../lib/util'
import { handler as canLoadClient } from './can-load-client'
import { handler as getVerifyCode } from './get-verify-code'
import { handler as newgroundsInfo, Song } from './newgrounds/info/get'

export const verifyCodeRoutes = new Elysia()
  .onError(({ code }) => errorResponse(code))
  .post('/get-verify-code', getVerifyCode, {
    detail: { hide: true },
    body: t.Object({ token: t.String() }),
    response: {
      200: Success(t.String({ description: 'The verify code' }), t.Null()),
      400: Failure
    }
  })

export const miscRoutes = new Elysia().get('/can-load-client', canLoadClient, {
  headers: t.Object({
    requester: t.Optional(t.String()),
    clientversion: t.Optional(t.String())
  }),
  response: { 200: PlainText('A status code for the client') }
})

export const newgroundsRoutes = new Elysia({ prefix: '/newgrounds' })
  .onError(({ code }) => errorResponse(code))
  .get('/info/:id', newgroundsInfo, {
    detail: { hide: true },
    params: t.Object({ id: t.Numeric({ minimum: 1 }) }),
    response: {
      200: Success(Song, t.Null()),
      400: Failure,
      404: Failure,
      502: Failure
    }
  })
