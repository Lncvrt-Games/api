import { defineRoute } from '../../../lib/route'
import { Failure, NewSession } from '../../../lib/schemas'
import { gamesDb } from '../../../lib/db'
import { getClientIp, verifyTurstileOrVerifyCode } from '../../../lib/util'
import { resetCodes, users } from '../../../lib/tables'
import { t } from 'elysia'
import { and, desc, eq, sql } from 'drizzle-orm'
import bcrypt from 'bcryptjs'
import { randomBytes } from 'node:crypto'

export const route = defineRoute(
  'post',
  '/reset-password',
  {
    detail: { hide: true },
    body: t.Object({
      token: t.Optional(t.String()),
      verifyCode: t.Optional(t.String()),
      code: t.String(),
      password: t.String()
    }),
    response: { 200: NewSession, 400: Failure }
  },
  async context => {
    const body = context.body
    if (body.code.length != 64) {
      context.set.status = 400
      return {
        success: false as const,
        message: 'Invalid verify code (codes can only be used once)',
        data: null
      }
    }
    if (
      !/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d!@#$%^&*()_\-+=]{8,}$/.test(
        body.password
      )
    ) {
      context.set.status = 400
      return {
        success: false as const,
        message:
          'Password must be at least 8 characters with at least one letter and one number',
        data: null
      }
    }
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

    const time = Math.floor(Date.now() / 1000)
    const codeExists = await gamesDb
      .select({ id: resetCodes.id, userId: resetCodes.userId })
      .from(resetCodes)
      .where(
        and(
          eq(resetCodes.ip, ip),
          eq(resetCodes.usedTimestamp, 0),
          eq(resetCodes.code, body.code),
          sql`${resetCodes.timestamp} >= UNIX_TIMESTAMP() - 600`,
          eq(resetCodes.type, 0)
        )
      )
      .orderBy(desc(resetCodes.id))
      .limit(1)
      .execute()
    if (!codeExists[0]) {
      context.set.status = 400
      return {
        success: false as const,
        message: 'Invalid reset code (codes can only be used once)',
        data: null
      }
    }

    await gamesDb
      .update(resetCodes)
      .set({ usedTimestamp: time })
      .where(
        and(
          eq(resetCodes.id, codeExists[0].id),
          eq(resetCodes.ip, ip),
          eq(resetCodes.usedTimestamp, 0),
          eq(resetCodes.code, body.code),
          eq(resetCodes.type, 0)
        )
      )
      .execute()
    const hashedPassword = await bcrypt.hash(body.password, 10)
    const token = randomBytes(256).toString('hex')
    await gamesDb
      .update(users)
      .set({ password: hashedPassword, token })
      .where(eq(users.id, codeExists[0].userId))
      .execute()

    return { success: true as const, message: null, data: token }
  }
)
