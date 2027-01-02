import { RequestContext } from '../../../lib/context'
import { gamesDb } from '../../../lib/db'
import { getClientIp, jsonResponse } from '../../../lib/util'
import { checkAuthorization } from '../../../lib/auth'
import { users } from '../../../lib/tables'
import { eq } from 'drizzle-orm'
import { randomBytes } from 'node:crypto'

type Body = {
  newUsername: string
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

  if (!/^[a-zA-Z0-9]{3,16}$/.test(body.newUsername)) {
    return jsonResponse(
      {
        success: false,
        message:
          'New username must be 3-16 characters, letters and numbers only',
        data: null
      },
      400
    )
  }

  const token = randomBytes(256).toString('hex')

  await gamesDb
    .update(users)
    .set({ username: body.newUsername, token })
    .where(eq(users.id, userId))
    .execute()

  return jsonResponse({ success: true, message: null, data: token })
}
