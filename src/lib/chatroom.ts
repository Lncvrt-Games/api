import { eq } from 'drizzle-orm'
import { gamesDb, berryDashDb } from './db'
import { berryDashUserData, users } from './tables'

export interface ChatRow {
  id: number
  content: string
  userId: number
  timestamp: number
  editedAt: number
}

export interface ChatAuthor {
  username: string
  savedata: any
}

const chatContentPattern =
  /^[ a-zA-Z0-9!@#\$%\^&\*\(\)_\+\-=\[\]\{\};\':",\.<>\/\?\\\\|`~]+$/

export const isValidChatContent = (content: string) =>
  content.length <= 256 && chatContentPattern.test(content)

export const loadChatAuthor = async (
  userId: number
): Promise<ChatAuthor | null> => {
  const userData = await berryDashDb
    .select({ saveData: berryDashUserData.saveData })
    .from(berryDashUserData)
    .where(eq(berryDashUserData.id, userId))
    .limit(1)
    .execute()
  if (!userData[0]) return null

  const userInfo = await gamesDb
    .select({ username: users.username })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1)
    .execute()
  if (!userInfo[0]) return null

  return {
    username: userInfo[0].username,
    savedata: JSON.parse(userData[0].saveData)
  }
}

export const formatChatMessage = (chat: ChatRow, author: ChatAuthor) => {
  const savedata = author.savedata
  return {
    username: author.username,
    userId: chat.userId,
    content: atob(chat.content),
    id: chat.id,
    icon: savedata?.bird?.icon ?? 1,
    overlay: savedata?.bird?.overlay ?? 0,
    birdColor: savedata?.settings?.colors?.icon ?? [255, 255, 255],
    overlayColor: savedata?.settings?.colors?.overlay ?? [255, 255, 255],
    customIcon: savedata?.bird?.customIcon?.selected ?? null,
    timestamp: chat.timestamp,
    editedAt: chat.editedAt
  }
}
