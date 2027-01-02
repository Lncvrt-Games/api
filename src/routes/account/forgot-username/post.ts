import { defineRoute } from '../../../lib/route'
import { Done, Failure } from '../../../lib/schemas'
import { gamesDb } from '../../../lib/db'
import {
  getClientIp,
  sendEmail,
  verifyTurstileOrVerifyCode
} from '../../../lib/util'
import isEmail from 'validator/lib/isEmail'
import { users } from '../../../lib/tables'
import { t } from 'elysia'
import { eq } from 'drizzle-orm'

export const route = defineRoute(
  'post',
  '/forgot-username',
  {
    detail: {
      description: 'The endpoint for retreiving the username for an account.'
    },
    body: t.Object({
      token: t.Optional(t.String()),
      verifyCode: t.Optional(t.String()),
      email: t.String()
    }),
    response: { 200: Done, 400: Failure }
  },
  async context => {
    const body = context.body
    const ip = getClientIp(context)
    if (!ip) {
      context.set.status = 400
      return {
        success: false as const,
        message: 'Failed to get required info',
        data: null
      }
    }
    if (
      !(await verifyTurstileOrVerifyCode(
        body.token ?? null,
        body.verifyCode ?? null,
        ip,
        gamesDb
      ))
    ) {
      context.set.status = 400
      return {
        success: false as const,
        message:
          body.token != null
            ? 'Invalid captcha token'
            : 'Invalid verify code (codes can only be used once)',
        data: null
      }
    }

    const notFound = `You requested information about your account, your username\n\nUnfortunately, we were unable to find your username associated with this email. This is caused by either an incorrect email provided during signup, or this email not owning a Lncvrt Games account.`

    if (!isEmail(body.email)) return { success: true as const, message: null }

    const result = await gamesDb
      .select({ username: users.username })
      .from(users)
      .where(eq(users.email, body.email))
      .execute()

    if (!result[0]) {
      sendEmail(body.email, 'User information request - Username', notFound)
      return { success: true as const, message: null }
    }

    sendEmail(
      body.email,
      'User information request - Username',
      `You have requested information about your Lncvrt Games account.\n\nYour account information:\nUsername: ${result[0].username}`
    )

    return { success: true as const, message: null }
  }
)
