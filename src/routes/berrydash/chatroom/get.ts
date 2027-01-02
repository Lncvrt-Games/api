import { berryDashDb } from '../../../lib/db'
import { berryDashChats } from '../../../lib/tables'
import { defineRoute } from '../../../lib/route'
import { ChatMessage, Success } from '../../../lib/schemas'
import { desc, eq } from 'drizzle-orm'
import { formatChatMessage, loadChatAuthor } from '../../../lib/chatroom'
import { t } from 'elysia'

export const route = defineRoute(
  'get',
  '/chatroom',
  {
    detail: {
      description: 'The endpoint for getting the latest chatroom messages.',
      tags: ['Chatroom']
    },
    response: { 200: Success(t.Array(ChatMessage), t.Null()) }
  },
  async () => {
    const chats = await berryDashDb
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

    const messages = []
    for (const chat of chats.reverse()) {
      const author = await loadChatAuthor(chat.userId)
      if (author) messages.push(formatChatMessage(chat, author))
    }

    return { success: true as const, message: null, data: messages }
  }
)
