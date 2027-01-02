import { gamesDb, berryDashDb } from '../../../lib/db'
import { getClientIp } from '../../../lib/util'
import { checkAuthorization } from '../../../lib/auth'
import { defineRoute } from '../../../lib/route'
import {
  ChatMessage,
  Failure,
  SessionHeaders,
  Success
} from '../../../lib/schemas'
import { berryDashChats } from '../../../lib/tables'
import { broadcastToChatroom } from '../../../websocket'
import {
  formatChatMessage,
  isValidChatContent,
  loadChatAuthor
} from '../../../lib/chatroom'
import { and, eq } from 'drizzle-orm'
import { t } from 'elysia'

export const route = defineRoute(
  'put',
  '/chatroom/:id',
  {
    detail: {
      description:
        'The endpoint for editing your own chatroom message.\n\n**The type for parameter `id` is actually a `number`, but it shows as a `string` here.**',
      tags: ['Chatroom']
    },
    params: t.Object({ id: t.Numeric({ minimum: 1 }) }),
    body: t.Object({ content: t.String() }),
    headers: SessionHeaders,
    response: {
      200: Success(ChatMessage, t.Null()),
      400: Failure,
      401: Failure,
      404: Failure
    }
  },
  async context => {
    const { body, headers, params, set } = context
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
    if (!isValidChatContent(body.content)) {
      set.status = 400
      return {
        success: false as const,
        message: 'Invalid message content',
        data: null
      }
    }

    const existing = await berryDashDb
      .select({
        id: berryDashChats.id,
        content: berryDashChats.content,
        userId: berryDashChats.userId,
        timestamp: berryDashChats.timestamp,
        editedAt: berryDashChats.editedAt
      })
      .from(berryDashChats)
      .where(
        and(
          eq(berryDashChats.id, id),
          eq(berryDashChats.userId, userId),
          eq(berryDashChats.deletedAt, 0)
        )
      )
      .limit(1)
      .execute()
    if (!existing[0]) {
      set.status = 404
      return {
        success: false as const,
        message: 'Message not found',
        data: null
      }
    }

    const author = await loadChatAuthor(userId)
    if (!author) {
      set.status = 400
      return {
        success: false as const,
        message: 'Unable to load save data',
        data: null
      }
    }

    const time = Math.floor(Date.now() / 1000)
    const encoded = btoa(body.content)
    await berryDashDb
      .update(berryDashChats)
      .set({ content: encoded, editedAt: time })
      .where(
        and(
          eq(berryDashChats.id, id),
          eq(berryDashChats.userId, userId),
          eq(berryDashChats.deletedAt, 0)
        )
      )
      .execute()

    const message = formatChatMessage(
      { ...existing[0], content: encoded, editedAt: time },
      author
    )

    broadcastToChatroom({
      for: 'edit:chatroom_message',
      data: { id, newContent: body.content, editedAt: time }
    })

    return { success: true as const, message: null, data: message }
  }
)
