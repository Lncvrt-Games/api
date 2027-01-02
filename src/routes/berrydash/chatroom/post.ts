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

  const body = context.body as Body
  if (!isValidChatContent(body.content)) {
    return failure('Invalid message content', 400)
  }

  const author = await loadChatAuthor(userId)
  if (!author) {
    return failure('Unable to load save data', 400)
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

  return success(message)
}
