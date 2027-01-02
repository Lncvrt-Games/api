import { RequestContext } from '../../../lib/context'
import { gamesDb } from '../../../lib/db'
import {
  getClientIp,
  failure,
  jsonResponse,
  sendEmail,
  verifyTurstileOrVerifyCode
} from '../../../lib/util'
import isEmail from 'validator/lib/isEmail'
import { users } from '../../../lib/tables'
import { eq } from 'drizzle-orm'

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

  const notFound = `You requested information about your account, your username\n\nUnfortunately, we were unable to find your username associated with this email. This is caused by either an incorrect email provided during signup, or this email not owning a Lncvrt Games account.`

  if (!isEmail(body.email))
    return jsonResponse({ success: true, message: null })

  const result = await gamesDb
    .select({ username: users.username })
    .from(users)
    .where(eq(users.email, body.email))
    .execute()

  if (!result[0]) {
    sendEmail(body.email, 'User information request - Username', notFound)
    return jsonResponse({ success: true, message: null })
  }

  sendEmail(
    body.email,
    'User information request - Username',
    `You have requested information about your Lncvrt Games account.\n\nYour account information:\nUsername: ${result[0].username}`
  )

  return jsonResponse(
    {
      success: true,
      message: null
    },
    200
  )
}
