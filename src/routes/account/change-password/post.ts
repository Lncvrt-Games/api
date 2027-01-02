import { defineRoute } from '../../../lib/route'
import { Failure, NewSession, SessionHeaders } from '../../../lib/schemas'
import { gamesDb } from '../../../lib/db'
import { getClientIp } from '../../../lib/util'
import { checkAuthorization } from '../../../lib/auth'
import { users } from '../../../lib/tables'
import { t } from 'elysia'
import { eq } from 'drizzle-orm'
import bcrypt from 'bcryptjs'
import { randomBytes } from 'node:crypto'

export const route = defineRoute(
  'post',
  '/change-password',
  {
    detail: {
      description: "The endpoint for changing the account's password."
    },
    body: t.Object({ newPassword: t.String() }),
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

    const newPassword = context.body.newPassword

    if (
      !/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d!@#$%^&*()_\-+=]{8,}$/.test(newPassword)
    ) {
      context.set.status = 400
      return {
        success: false as const,
        message:
          'New password must be at least 8 characters with at least one letter and one number',
        data: null
      }
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10)
    const token = randomBytes(256).toString('hex')

    await gamesDb
      .update(users)
      .set({ password: hashedPassword, token })
      .where(eq(users.id, authResult.id))
      .execute()

    return { success: true as const, message: null, data: token }
  }
)
