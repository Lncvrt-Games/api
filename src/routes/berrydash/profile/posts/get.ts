import { gamesDb, berryDashDb } from '../../../../lib/db'
import { defineRoute } from '../../../../lib/route'
import { Failure, Post } from '../../../../lib/schemas'
import { genTimestamp } from '../../../../lib/util'
import { berryDashUserPosts, users } from '../../../../lib/tables'
import { and, desc, eq } from 'drizzle-orm'
import { t } from 'elysia'

export const route = defineRoute(
  'get',
  '/profile/posts',
  {
    detail: {
      description:
        'This endpoint is for getting posts from a user.\n\n**The type for parameter `userId` is actually a `number`, but it shows as a `string` here.**',
      tags: ['Berry Dash', 'Profiles']
    },
    query: t.Object({ userId: t.String() }),
    response: { 200: t.Array(Post), 404: Failure }
  },
  async ({ query, set }) => {
    const userIdQuery = query.userId ? parseInt(query.userId, 10) : 0

    const user = await gamesDb
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, userIdQuery))
      .execute()

    if (!user[0]) {
      set.status = 404
      return {
        success: false as const,
        message: 'User does not exist',
        data: null
      }
    }

    const userPosts = await berryDashDb
      .select({
        id: berryDashUserPosts.id,
        content: berryDashUserPosts.content,
        timestamp: berryDashUserPosts.timestamp,
        votes: berryDashUserPosts.votes
      })
      .from(berryDashUserPosts)
      .where(
        and(
          eq(berryDashUserPosts.userId, user[0].id),
          eq(berryDashUserPosts.deletedAt, 0)
        )
      )
      .orderBy(desc(berryDashUserPosts.id))
      .execute()

    return userPosts.map(post => {
      let likes = 0
      for (const vote of Object.values(JSON.parse(post.votes)) as boolean[])
        likes += vote ? 1 : -1

      return {
        id: post.id,
        content: atob(post.content),
        timestamp: genTimestamp(post.timestamp) + ' ago',
        likes
      }
    })
  }
)
