import { gamesDb, berryDashDb } from '../../../../lib/db'
import { defineRoute } from '../../../../lib/route'
import { Failure, SessionHeaders, Success } from '../../../../lib/schemas'
import { getClientIp } from '../../../../lib/util'
import { berryDashUserPosts } from '../../../../lib/tables'
import { and, eq } from 'drizzle-orm'
import { checkAuthorization } from '../../../../lib/auth'
import { t } from 'elysia'

export const route = defineRoute(
  'put',
  '/profile/posts',
  {
    detail: {
      description:
        'This endpoint is for liking/disliking a post.\n\n**The type for parameter `id` is actually a `number`, but it shows as a `string` here.**\n\n**The type for parameter `liked` is actually a `boolean`, but it shows as a `string` here.**',
      tags: ['Berry Dash', 'Profiles']
    },
    query: t.Object({ id: t.String(), liked: t.String() }),
    headers: SessionHeaders,
    response: {
      200: Success(t.Object({ likes: t.Number() }), t.Null()),
      400: t.Object({
        success: t.Boolean(),
        message: t.String(),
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
    const likedQuery = context.query.liked
    if (!idQuery || idQuery < 1) {
      context.set.status = 400
      return {
        success: false as const,
        message: 'No valid post ID provided',
        data: null
      }
    }
    if (
      !likedQuery ||
      (likedQuery.toLowerCase() != 'true' &&
        likedQuery.toLowerCase() != 'false')
    ) {
      context.set.status = 400
      return {
        success: false as const,
        message: 'Missing or invalid liked value',
        data: null
      }
    }

    const votesResult = await berryDashDb
      .select({ votes: berryDashUserPosts.votes })
      .from(berryDashUserPosts)
      .where(
        and(
          eq(berryDashUserPosts.id, idQuery),
          eq(berryDashUserPosts.deletedAt, 0)
        )
      )
      .limit(1)
      .execute()
    if (!votesResult[0]) {
      context.set.status = 400
      return {
        success: true as const,
        message: 'Unable to get information on post',
        data: null
      }
    }
    const votes = JSON.parse(votesResult[0].votes)
    if (votes[userId.toString()]) {
      let likes = 0
      for (const vote of Object.values(votes) as boolean[])
        likes += vote ? 1 : -1
      return { success: true as const, message: null, data: { likes } }
    }
    votes[userId.toString()] = likedQuery.toLowerCase() == 'true'

    await berryDashDb
      .update(berryDashUserPosts)
      .set({ votes: JSON.stringify(votes) })
      .where(
        and(
          eq(berryDashUserPosts.id, idQuery),
          eq(berryDashUserPosts.deletedAt, 0)
        )
      )
      .execute()

    let likes = 0
    for (const vote of Object.values(votes) as boolean[]) likes += vote ? 1 : -1
    return { success: true as const, message: null, data: { likes } }
  }
)
