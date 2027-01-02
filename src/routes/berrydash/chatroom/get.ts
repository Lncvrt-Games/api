import { berryDashDb } from '../../../lib/db'
import { berryDashChats } from '../../../lib/tables'
import { desc, eq } from 'drizzle-orm'
import { success } from '../../../lib/util'
import { formatChatMessage, loadChatAuthor } from '../../../lib/chatroom'

export const handler = async () => {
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

  return success(messages)
}
