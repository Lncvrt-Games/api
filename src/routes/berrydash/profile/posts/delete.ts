import { gamesDb, berryDashDb } from '../../../../lib/db'
import { defineRoute } from '../../../../lib/route'
import { Failure, SessionHeaders, Success } from '../../../../lib/schemas'
import { getClientIp } from '../../../../lib/util'
import { berryDashUserPosts } from '../../../../lib/tables'
import { and, eq } from 'drizzle-orm'
import { checkAuthorization } from '../../../../lib/auth'
import { t } from 'elysia'

export const route = defineRoute(
  'delete',
  '/profile/posts',
  {
    detail: {
      description:
        'This endpoint is for deleting a post.\n\n**The type for parameter `id` is actually a `number`, but it shows as a `string` here.**',
      tags: ['Berry Dash', 'Profiles']
    },
    query: t.Object({ id: t.String() }),
    headers: SessionHeaders,
    response: {
      200: Success(t.Null(), t.Null()),
      400: t.Object({
        success: t.Literal(false),
        message: t.Null(),
        data: t.Null()
      }),
      401: Failure
    }
  },
  async context => {
    const ip = getClientIp(context)
    const authorizationToken = context.headers.authorization
    const authResult = await checkAuthorization(authorizationToken, gamesDb, ip)
    if (!authResult.valid) {
      context.set.status = 401
      return { success: false as const, message: 'Unauthorized', data: null }
    }
    const userId = authResult.id

    const idQuery = context.query.id ? parseInt(context.query.id, 10) : 0

    const result = await berryDashDb
      .update(berryDashUserPosts)
      .set({ deletedAt: Math.floor(Date.now() / 1000) })
      .where(
        and(
          eq(berryDashUserPosts.id, idQuery),
          eq(berryDashUserPosts.userId, userId),
          eq(berryDashUserPosts.deletedAt, 0)
        )
      )
      .execute()

    if (result[0]) return { success: true as const, message: null, data: null }
    context.set.status = 400
    return { success: false as const, message: null, data: null }
  }
)
