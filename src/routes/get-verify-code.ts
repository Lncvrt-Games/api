import { defineRoute } from '../lib/route'
import { Failure, Success } from '../lib/schemas'
import { gamesDb } from '../lib/db'
import { getClientIp, validateTurnstile } from '../lib/util'
import { randomBytes } from 'node:crypto'
import { verifyCodes } from '../lib/tables'
import { and, desc, eq, sql } from 'drizzle-orm'
import { t } from 'elysia'

export const route = defineRoute(
  'post',
  '/get-verify-code',
  {
    detail: { hide: true },
    body: t.Object({ token: t.String() }),
    response: {
      200: Success(t.String({ description: 'The verify code' }), t.Null()),
      400: Failure
    }
  },
  async context => {
    const { body, set } = context
    const ip = getClientIp(context)
    const code = randomBytes(8).toString('hex')
    const time = Math.floor(Date.now() / 1000)

    const fail = () => {
      set.status = 400
      return {
        success: false as const,
        message: 'Unable to verify captcha key',
        data: null
      }
    }

    if (!ip || !body.token) return fail()

    const result = await validateTurnstile(body.token, ip)
    if (!result.success) return fail()

    const [existing] = await gamesDb
      .select({ code: verifyCodes.code })
      .from(verifyCodes)
      .where(
        and(
          eq(verifyCodes.ip, ip),
          eq(verifyCodes.usedTimestamp, 0),
          sql`${verifyCodes.timestamp} >= UNIX_TIMESTAMP() - 600`
        )
      )
      .orderBy(desc(verifyCodes.id))
      .limit(1)
      .execute()

    if (existing)
      return { success: true as const, message: null, data: existing.code }

    await gamesDb.insert(verifyCodes).values({ code, ip, timestamp: time })

    return { success: true as const, message: null, data: code }
  }
)
