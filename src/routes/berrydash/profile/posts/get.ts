import { RequestContext } from '../../../../lib/context'
import { gamesDb, berryDashDb } from '../../../../lib/db'
import { genTimestamp, jsonResponse } from '../../../../lib/util'
import { berryDashUserPosts, users } from '../../../../lib/tables'
import { and, desc, eq } from 'drizzle-orm'

export const handler = async (context: RequestContext): Promise<any> => {
  let userIdQuery = context.query.userId
    ? parseInt(context.query.userId, 10)
    : 0

  const user = await gamesDb
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, userIdQuery))
    .execute()

  if (!user[0]) {
    return jsonResponse(
      { success: false, message: 'User does not exist', data: null },
      404
    )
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

  const result = userPosts.map(post => {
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

  return result
}
