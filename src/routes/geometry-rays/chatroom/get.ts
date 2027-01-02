import axios from 'axios'
import { defineRoute } from '../../../lib/route'
import { Failure, Success } from '../../../lib/schemas'
import { t } from 'elysia'

const ChatMessage = t.Object({ username: t.String(), content: t.String() })

export const route = defineRoute(
  'get',
  '/chatroom',
  {
    detail: {
      description: 'The endpoint to get Geometry Rays chatroom messages',
      tags: ['Geometry Rays', 'Chatroom']
    },
    response: { 200: Success(t.Array(ChatMessage), t.Null()), 502: Failure }
  },
  async () => {
    const request = await axios.get(
      'https://georays.puppet57.xyz/php-code/get-chats.php'
    )
    const messages = request.data
      .trim()
      .split('\n')
      .filter((item: string) => {
        const [username, content] = item.split(': ')
        return (
          username &&
          content &&
          username.trim().length != 0 &&
          content.trim().length != 0
        )
      })
      .map((item: string) => {
        const [username, content] = item.split(': ')
        return {
          username,
          content
        }
      })

    return { success: true as const, message: null, data: messages }
  }
)
