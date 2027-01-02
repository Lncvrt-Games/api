import { gamesDb, berryDashDb } from '../../../lib/db'
import { getClientIp } from '../../../lib/util'
import { checkAuthorization } from '../../../lib/auth'
import { defineRoute } from '../../../lib/route'
import { Failure, SessionHeaders, Success } from '../../../lib/schemas'
import { berryDashChats } from '../../../lib/tables'
import { broadcastToChatroom } from '../../../websocket'
import { formatChatMessage, loadChatAuthor } from '../../../lib/chatroom'
import { and, desc, eq } from 'drizzle-orm'
import { t } from 'elysia'

export const route = defineRoute(
  'delete',
  '/chatroom/:id',
  {
    detail: {
      description:
        'The endpoint for deleting your own chatroom message.\n\n**The type for parameter `id` is actually a `number`, but it shows as a `string` here.**',
      tags: ['Chatroom']
    },
    params: t.Object({ id: t.Numeric({ minimum: 1 }) }),
    headers: SessionHeaders,
    response: {
      200: Success(t.Null(), t.Null()),
      401: Failure,
      404: Failure
    }
  },
  async context => {
    const { headers, params, set } = context
    const ip = getClientIp(context)
    const authResult = await checkAuthorization(
      headers.authorization,
      gamesDb,
      ip
    )
    if (!authResult.valid) {
      set.status = 401
      return { success: false as const, message: 'Unauthorized', data: null }
    }
    const userId = authResult.id

    const id = params.id
    const time = Math.floor(Date.now() / 1000)

    const result = await berryDashDb
      .update(berryDashChats)
      .set({ deletedAt: time })
      .where(
        and(
          eq(berryDashChats.id, id),
          eq(berryDashChats.userId, userId),
          eq(berryDashChats.deletedAt, 0)
        )
      )
      .execute()
    if (result[0].affectedRows != 1) {
      set.status = 404
      return {
        success: false as const,
        message: 'Message not found',
        data: null
      }
    }

    const chatRows = await berryDashDb
      .select({
        id: berryDashChats.id,
        content: berryDashChats.content,
        userId: berryDashChats.userId,
        timestamp: berryDashChats.timestamp,
        editedAt: berryDashChats.editedAt
      })
      .from(berryDashChats)
      .limit(50)
      .where(eq(berryDashChats.deletedAt, 0))
      .orderBy(desc(berryDashChats.id))
      .execute()

    let fillerMessage = null
    const filler = chatRows[chatRows.length - 1]
    if (filler) {
      const author = await loadChatAuthor(filler.userId)
      if (author) fillerMessage = formatChatMessage(filler, author)
    }

    broadcastToChatroom({
      for: 'delete:chatroom_message',
      data: { id, fillerMessage }
    })

    return { success: true as const, message: null, data: null }
  }
)
