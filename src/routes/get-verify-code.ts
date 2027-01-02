import { RequestContext } from '../lib/context'
import { gamesDb } from '../lib/db'
import { getClientIp, failure, success, validateTurnstile } from '../lib/util'
import { randomBytes } from 'node:crypto'
import { verifyCodes } from '../lib/tables'
import { and, desc, eq, sql } from 'drizzle-orm'

type Body = {
  token: string
}

export const handler = async (context: RequestContext) => {
  const body = context.body as Body
  const ip = getClientIp(context)
  const code = randomBytes(8).toString('hex')
  const time = Math.floor(Date.now() / 1000)

  if (!ip || !body.token) return failure('Unable to verify captcha key')

  const result = await validateTurnstile(body.token, ip)
  if (!result.success) return failure('Unable to verify captcha key')

  const codeExists = await gamesDb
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
  if (codeExists[0]) {
    return success(codeExists[0].code)
  }

  await gamesDb.insert(verifyCodes).values({ code, ip, timestamp: time })

  return success(code)
}
