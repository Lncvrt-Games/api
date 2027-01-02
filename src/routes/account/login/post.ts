import { defineRoute } from '../../../lib/route'
import { Failure, Session, Success } from '../../../lib/schemas'
import { gamesDb } from '../../../lib/db'
import { users } from '../../../lib/tables'
import { eq } from 'drizzle-orm'
import { t } from 'elysia'
import bcrypt from 'bcryptjs'

export const route = defineRoute(
  'post',
  '/login',
  {
    detail: {
      description:
        'The endpoint for logging into an account. This is also the endpoint for refreshing login.'
    },
    body: t.Object({ username: t.String(), password: t.String() }),
    response: { 200: Success(Session, t.Null()), 401: Failure }
  },
  async ({ body, set }) => {
    const user = await gamesDb
      .select({
        id: users.id,
        username: users.username,
        password: users.password,
        token: users.token,
        admin: users.admin
      })
      .from(users)
      .where(eq(users.username, body.username))
      .limit(1)
      .execute()

    if (!user[0] || !(await bcrypt.compare(body.password, user[0].password))) {
      set.status = 401
      return {
        success: false as const,
        message: 'Invalid username or password',
        data: null
      }
    }

    return {
      success: true as const,
      message: null,
      data: {
        session: user[0].token,
        username: user[0].username,
        id: user[0].id,
        admin: user[0].admin
      }
    }
  }
)
