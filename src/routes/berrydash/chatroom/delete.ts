import { RequestContext } from '../../../lib/context'
import { gamesDb, berryDashDb } from '../../../lib/db'
import { failure, getClientIp, success } from '../../../lib/util'
import { checkAuthorization } from '../../../lib/auth'
import { berryDashChats } from '../../../lib/tables'
import { broadcastToChatroom } from '../../../websocket'
import { formatChatMessage, loadChatAuthor } from '../../../lib/chatroom'
import { and, desc, eq } from 'drizzle-orm'

export const handler = async (context: RequestContext) => {
  const ip = getClientIp(context)
  const authResult = await checkAuthorization(
    context.headers.authorization as string,
    gamesDb,
    ip
  )
  if (!authResult.valid) {
    return failure('Unauthorized', 401)
  }
  const userId = authResult.id

  const id = context.params.id as number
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
    return failure('Message not found', 404)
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

  return success()
}
