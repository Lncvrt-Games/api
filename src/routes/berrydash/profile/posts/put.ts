import { RequestContext } from '../../../../lib/context'
import { gamesDb, berryDashDb } from '../../../../lib/db'
import { getClientIp, jsonResponse } from '../../../../lib/util'
import { berryDashUserPosts } from '../../../../lib/tables'
import { and, eq } from 'drizzle-orm'
import { checkAuthorization } from '../../../../lib/auth'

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

  let idQuery = context.query.id ? parseInt(context.query.id, 10) : 0
  let likedQuery = context.query.liked as string
  if (!idQuery || idQuery < 1) {
    return jsonResponse(
      { success: false, message: 'No valid post ID provided', data: null },
      400
    )
  }
  if (
    !likedQuery ||
    (likedQuery.toLowerCase() != 'true' && likedQuery.toLowerCase() != 'false')
  ) {
    return jsonResponse(
      {
        success: false,
        message: 'Missing or invalid liked value',
        data: null
      },
      400
    )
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
    return jsonResponse(
      {
        success: true,
        message: 'Unable to get information on post',
        data: null
      },
      400
    )
  }
  const votes = JSON.parse(votesResult[0].votes)
  if (votes[userId.toString()]) {
    let likes = 0
    for (const vote of Object.values(votes) as boolean[]) likes += vote ? 1 : -1
    return jsonResponse({ success: true, message: null, data: { likes } }, 200)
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
  return jsonResponse({ success: true, message: null, data: { likes } }, 200)
}
