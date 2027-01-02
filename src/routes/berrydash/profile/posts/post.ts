import { RequestContext } from '../../../../lib/context'
import { gamesDb, berryDashDb } from '../../../../lib/db'
import { getClientIp, jsonResponse } from '../../../../lib/util'
import { berryDashUserPosts } from '../../../../lib/tables'
import { checkAuthorization } from '../../../../lib/auth'

type Body = {
  content: string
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

  await berryDashDb
    .insert(berryDashUserPosts)
    .values({
      userId: userId,
      content: btoa(body.content),
      timestamp: Math.floor(Date.now() / 1000)
    })
    .execute()

  return jsonResponse({ success: true, message: null, data: null }, 200)
}
