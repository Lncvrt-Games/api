import { defineRoute } from '../../../lib/route'
import { Done, Failure } from '../../../lib/schemas'
import { gamesDb } from '../../../lib/db'
import {
  getClientIp,
  sendEmail,
  verifyTurstileOrVerifyCode
} from '../../../lib/util'
import { resetCodes, users } from '../../../lib/tables'
import { t } from 'elysia'
import { and, desc, eq, sql } from 'drizzle-orm'
import isEmail from 'validator/lib/isEmail'
import { randomBytes } from 'node:crypto'

export const route = defineRoute(
  'post',
  '/forgot-password',
  {
    detail: {
      description: 'The endpoint for retreiving the password for an account.'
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
    const time = Math.floor(Date.now() / 1000)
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

    const notFound = `You requested information about your account. Unfortunately, we were unable to find your account associated with this email. This is caused by either an incorrect email provided during signup, or this email not owning a Lncvrt Games account.`

    if (!isEmail(body.email)) return { success: true as const, message: null }

    const result = await gamesDb
      .select({ id: users.id, username: users.username })
      .from(users)
      .where(eq(users.email, body.email))
      .execute()

    if (!result[0]) {
      sendEmail(body.email, 'User information reset - Password', notFound)
      return { success: true as const, message: null }
    }

    let code = randomBytes(32).toString('hex')
    const resetCodeExists = await gamesDb
      .select({ code: resetCodes.code })
      .from(resetCodes)
      .where(
        and(
          eq(resetCodes.userId, result[0].id),
          eq(resetCodes.ip, ip),
          eq(resetCodes.usedTimestamp, 0),
          sql`${resetCodes.timestamp} >= UNIX_TIMESTAMP() - 600`,
          eq(resetCodes.type, 0)
        )
      )
      .orderBy(desc(resetCodes.id))
      .limit(1)
      .execute()
    if (resetCodeExists[0]) {
      code = resetCodeExists[0].code
    } else {
      await gamesDb
        .insert(resetCodes)
        .values({ code, userId: result[0].id, ip, timestamp: time, type: 0 })
    }

    sendEmail(
      body.email,
      'User information request - Password',
      `You have requested a password reset for your Lncvrt Games account.\n\nYour account information:\nUsername: ${result[0].username}\n\nPlease click on the link below to reset your password:\nhttps://games.lncvrt.xyz/account/reset-password?code=${code}\n\nNote: This password reset link expires in 10 minutes or until used.`
    )

    return { success: true as const, message: null }
  }
)
