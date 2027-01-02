import { RequestContext } from '../../../lib/context'
import { gamesDb } from '../../../lib/db'
import {
  getClientIp,
  failure,
  jsonResponse,
  sendEmail,
  verifyTurstileOrVerifyCode
} from '../../../lib/util'
import { resetCodes, users } from '../../../lib/tables'
import { and, desc, eq, sql } from 'drizzle-orm'
import isEmail from 'validator/lib/isEmail'
import { randomBytes } from 'node:crypto'

type Body = {
  token: string | null
  verifyCode: string | null
  email: string
}

export const handler = async (context: RequestContext) => {
  const body = context.body as Body
  const ip = getClientIp(context)
  if (!ip) {
    return failure('Failed to get required info')
  }
  const time = Math.floor(Date.now() / 1000)
  if (
    !(await verifyTurstileOrVerifyCode(
      body.token,
      body.verifyCode,
      ip,
      gamesDb
    ))
  ) {
    return failure(
      body.token != null
        ? 'Invalid captcha token'
        : 'Invalid verify code (codes can only be used once)'
    )
  }

  const notFound = `You requested information about your account. Unfortunately, we were unable to find your account associated with this email. This is caused by either an incorrect email provided during signup, or this email not owning a Lncvrt Games account.`

  if (!isEmail(body.email))
    return jsonResponse({ success: true, message: null })

  const result = await gamesDb
    .select({ id: users.id, username: users.username })
    .from(users)
    .where(eq(users.email, body.email))
    .execute()

  if (!result[0]) {
    sendEmail(body.email, 'User information reset - Password', notFound)
    return jsonResponse({ success: true, message: null })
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

  return jsonResponse(
    {
      success: true,
      message: null
    },
    200
  )
}
