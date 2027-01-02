import { gamesDb, berryDashDb } from '../../../../lib/db'
import { defineRoute } from '../../../../lib/route'
import { Failure, SessionHeaders, Success } from '../../../../lib/schemas'
import { getClientIp } from '../../../../lib/util'
import { berryDashUserPosts } from '../../../../lib/tables'
import { checkAuthorization } from '../../../../lib/auth'
import { t } from 'elysia'

export const route = defineRoute(
  'post',
  '/profile/posts',
  {
    detail: {
      description: 'This endpoint is for uploading a new post.',
      tags: ['Berry Dash', 'Profiles']
    },
    body: t.Object({ content: t.String() }),
    headers: SessionHeaders,
    response: {
      200: Success(t.Null(), t.Null()),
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

    await berryDashDb
      .insert(berryDashUserPosts)
      .values({
        userId: userId,
        content: btoa(context.body.content),
        timestamp: Math.floor(Date.now() / 1000)
      })
      .execute()

    return { success: true as const, message: null, data: null }
  }
)
