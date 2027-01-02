import { Elysia } from 'elysia'
import { registerRoutes } from '../../lib/route'
import { route as changePassword } from './change-password/post'
import { route as changeUsername } from './change-username/post'
import { route as forgotPassword } from './forgot-password/post'
import { route as forgotUsername } from './forgot-username/post'
import { route as login } from './login/post'
import { route as register } from './register/post'
import { route as resetPassword } from './reset-password/post'

export const accountRoutes = new Elysia({
  prefix: '/account',
  tags: ['Accounts']
})
  .onError(({ code, set }) => {
    const invalid = code === 'VALIDATION' || code === 'PARSE'
    set.status = invalid ? 400 : 500
    return {
      success: false as const,
      message: invalid ? 'Invalid request' : 'Internal server error',
      data: null
    }
  })
  .use(
    registerRoutes(
      login,
      register,
      changeUsername,
      changePassword,
      forgotUsername,
      forgotPassword,
      resetPassword
    )
  )
