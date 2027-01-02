import { defineRoute } from '../../../lib/route'
import { Failure, NewSession, SessionHeaders } from '../../../lib/schemas'
import { gamesDb } from '../../../lib/db'
import { getClientIp } from '../../../lib/util'
import { checkAuthorization } from '../../../lib/auth'
import { users } from '../../../lib/tables'
import { t } from 'elysia'
import { eq } from 'drizzle-orm'
import { randomBytes } from 'node:crypto'

export const route = defineRoute(
  'post',
  '/change-username',
  {
    detail: {
      description: "The endpoint for changing the account's user name."
    },
    body: t.Object({ newUsername: t.String() }),
    headers: SessionHeaders,
    response: { 200: NewSession, 400: Failure, 401: Failure }
  },
  async context => {
    const ip = getClientIp(context)
    const authResult = await checkAuthorization(
      context.headers.authorization,
      gamesDb,
      ip
    )
    if (!authResult.valid) {
      context.set.status = 401
      return { success: false as const, message: 'Unauthorized', data: null }
    }

    const newUsername = context.body.newUsername

    if (!/^[a-zA-Z0-9]{3,16}$/.test(newUsername)) {
      context.set.status = 400
      return {
        success: false as const,
        message:
          'New username must be 3-16 characters, letters and numbers only',
        data: null
      }
    }

    const token = randomBytes(256).toString('hex')

    await gamesDb
      .update(users)
      .set({ username: newUsername, token })
      .where(eq(users.id, authResult.id))
      .execute()

    return { success: true as const, message: null, data: token }
  }
)
