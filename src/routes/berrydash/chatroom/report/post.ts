import { gamesDb, berryDashDb } from '../../../../lib/db'
import { getClientIp } from '../../../../lib/util'
import { defineRoute } from '../../../../lib/route'
import { MessageFailure, SessionHeaders } from '../../../../lib/schemas'
import { berryDashChatroomReports } from '../../../../lib/tables'
import { checkAuthorization } from '../../../../lib/auth'
import { and, eq } from 'drizzle-orm'
import { t } from 'elysia'

export const route = defineRoute(
  'post',
  '/chatroom/report',
  {
    detail: {
      description: 'The endpoint for reporting a chatroom message.',
      tags: ['Chatroom']
    },
    body: t.Object({ id: t.String(), reason: t.String() }),
    headers: SessionHeaders,
    response: {
      200: t.Object({ success: t.Literal(true), message: t.Null() }),
      400: MessageFailure,
      401: MessageFailure
    }
  },
  async context => {
    const { body, headers, set } = context
    const ip = getClientIp(context)
    const authResult = await checkAuthorization(
      headers.authorization,
      gamesDb,
      ip
    )
    if (!authResult.valid) {
      set.status = 401
      return { success: false as const, message: 'Unauthorized' }
    }
    const userId = authResult.id

    const id = parseInt(body.id, 10)
    if (isNaN(id)) {
      set.status = 400
      return { success: false as const, message: 'No valid ID provided' }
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
      set.status = 400
      return {
        success: false as const,
        message: 'You already reported this message'
      }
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

    return { success: true as const, message: null }
  }
)
