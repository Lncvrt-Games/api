import { RequestContext } from '../../../lib/context'
import { gamesDb, berryDashDb } from '../../../lib/db'
import { failure, getClientIp, success } from '../../../lib/util'
import { checkAuthorization } from '../../../lib/auth'
import { berryDashChats } from '../../../lib/tables'
import { broadcastToChatroom } from '../../../websocket'
import {
  formatChatMessage,
  isValidChatContent,
  loadChatAuthor
} from '../../../lib/chatroom'
import { and, eq } from 'drizzle-orm'

type Body = {
  content: string
}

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
  const body = context.body as Body
  if (!isValidChatContent(body.content)) {
    return failure('Invalid message content', 400)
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
    return failure('Message not found', 404)
  }

  const author = await loadChatAuthor(userId)
  if (!author) {
    return failure('Unable to load save data', 400)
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

  return success(message)
}
