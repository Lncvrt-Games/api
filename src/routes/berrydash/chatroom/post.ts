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
import { t } from 'elysia'

export const route = defineRoute(
  'post',
  '/chatroom',
  {
    detail: {
      description: 'The endpoint for sending a chatroom message.',
      tags: ['Chatroom']
    },
    body: t.Object({ content: t.String() }),
    headers: SessionHeaders,
    response: {
      200: Success(ChatMessage, t.Null()),
      400: Failure,
      401: Failure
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
      return { success: false as const, message: 'Unauthorized', data: null }
    }
    const userId = authResult.id

    if (!isValidChatContent(body.content)) {
      set.status = 400
      return {
        success: false as const,
        message: 'Invalid message content',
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
    const insert = await berryDashDb
      .insert(berryDashChats)
      .values({ userId, content: encoded, timestamp: time })
      .execute()

    const message = formatChatMessage(
      {
        id: insert[0].insertId,
        content: encoded,
        userId,
        timestamp: time,
        editedAt: 0
      },
      author
    )

    broadcastToChatroom({ for: 'upload:chatroom_message', data: message })

    return { success: true as const, message: null, data: message }
  }
)
