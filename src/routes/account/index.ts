import { Elysia, t } from 'elysia'
import { Failure, Session, SessionHeaders, Success } from '../../lib/schemas'
import { errorResponse } from '../../lib/util'
import { handler as changePassword } from './change-password/post'
import { handler as changeUsername } from './change-username/post'
import { handler as forgotPassword } from './forgot-password/post'
import { handler as forgotUsername } from './forgot-username/post'
import { handler as login } from './login/post'
import { handler as register } from './register/post'
import { handler as resetPassword } from './reset-password/post'

const captcha = {
  token: t.Optional(t.String()),
  verifyCode: t.Optional(t.String())
}

const Done = t.Object({ success: t.Literal(true), message: t.Null() })
const NewSession = Success(
  t.String({ description: 'The new session token' }),
  t.Null()
)

export const accountRoutes = new Elysia({
  prefix: '/account',
  tags: ['Accounts']
})
  .onError(({ code }) => errorResponse(code))
  .post('/login', login, {
    detail: {
      description:
        'The endpoint for logging into an account. This is also the endpoint for refreshing login.'
    },
    body: t.Object({ username: t.String(), password: t.String() }),
    response: { 200: Success(Session, t.Null()), 401: Failure }
  })
  .post('/register', register, {
    detail: { description: 'The endpoint for registering an account.' },
    body: t.Object({
      ...captcha,
      username: t.String(),
      password: t.String(),
      email: t.String()
    }),
    response: { 200: Done, 400: Failure }
  })
  .post('/change-username', changeUsername, {
    detail: {
      description: "The endpoint for changing the account's user name."
    },
    body: t.Object({ newUsername: t.String() }),
    headers: SessionHeaders,
    response: { 200: NewSession, 400: Failure, 401: Failure }
  })
  .post('/change-password', changePassword, {
    detail: {
      description: "The endpoint for changing the account's password."
    },
    body: t.Object({ newPassword: t.String() }),
    headers: SessionHeaders,
    response: { 200: NewSession, 400: Failure, 401: Failure }
  })
  .post('/forgot-username', forgotUsername, {
    detail: {
      description: 'The endpoint for retreiving the username for an account.'
    },
    body: t.Object({ ...captcha, email: t.String() }),
    response: { 200: Done, 400: Failure }
  })
  .post('/forgot-password', forgotPassword, {
    detail: {
      description: 'The endpoint for retreiving the password for an account.'
    },
    body: t.Object({ ...captcha, email: t.String() }),
    response: { 200: Done, 400: Failure }
  })
  .post('/reset-password', resetPassword, {
    detail: { hide: true },
    body: t.Object({ ...captcha, code: t.String(), password: t.String() }),
    response: { 200: NewSession, 400: Failure }
  })
