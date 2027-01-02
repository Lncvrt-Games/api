import { RequestContext } from '../../../lib/context'
import { gamesDb } from '../../../lib/db'
import { getClientIp, jsonResponse } from '../../../lib/util'
import { checkAuthorization } from '../../../lib/auth'
import { users } from '../../../lib/tables'
import { eq } from 'drizzle-orm'
import bcrypt from 'bcryptjs'
import { randomBytes } from 'node:crypto'

type Body = {
  newPassword: string
}

export const handler = async (context: RequestContext) => {
  const ip = getClientIp(context)
  const authorizationToken = context.headers.authorization
  const authResult = await checkAuthorization(
    authorizationToken as string,
    gamesDb,
    ip
  )
  if (!authResult.valid) {
    return jsonResponse(
      { success: false, message: 'Unauthorized', data: null },
      401
    )
  }
  const userId = authResult.id

  const body = context.body as Body

  if (
    !/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d!@#$%^&*()_\-+=]{8,}$/.test(
      body.newPassword
    )
  ) {
    return jsonResponse(
      {
        success: false,
        message:
          'New password must be at least 8 characters with at least one letter and one number',
        data: null
      },
      400
    )
  }

  const hashedPassword = await bcrypt.hash(body.newPassword, 10)
  const token = randomBytes(256).toString('hex')

  await gamesDb
    .update(users)
    .set({ password: hashedPassword, token })
    .where(eq(users.id, userId))
    .execute()

  return jsonResponse({ success: true, message: null, data: token })
}
