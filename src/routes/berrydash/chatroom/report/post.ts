import { RequestContext } from '../../../../lib/context'
import { gamesDb, berryDashDb } from '../../../../lib/db'
import { getClientIp, jsonResponse } from '../../../../lib/util'
import { berryDashChatroomReports } from '../../../../lib/tables'
import { checkAuthorization } from '../../../../lib/auth'
import { and, eq } from 'drizzle-orm'

type Body = {
  id: string
  reason: string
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
    return jsonResponse({ success: false, message: 'Unauthorized' }, 401)
  }
  const userId = authResult.id

  const body = context.body as Body
  const id = parseInt(body.id, 10)
  if (isNaN(id)) {
    return jsonResponse(
      { success: false, message: 'No valid ID provided' },
      400
    )
  }

  const result = await berryDashDb
    .select()
    .from(berryDashChatroomReports)
    .where(
      and(
        eq(berryDashChatroomReports.chatId, id),
        eq(berryDashChatroomReports.userId, userId)
      )
    )
    .execute()
  if (result[0]) {
    return jsonResponse(
      { success: false, message: 'You already reported this message' },
      400
    )
  }

  await berryDashDb
    .insert(berryDashChatroomReports)
    .values({
      chatId: id,
      userId,
      reason: btoa(body.reason),
      timestamp: Math.floor(Date.now() / 1000)
    })
    .execute()

  return jsonResponse({ success: true, message: null }, 200)
}
