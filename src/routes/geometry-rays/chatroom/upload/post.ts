import { getClientIp } from '../../../../lib/util'
import { checkAuthorization } from '../../../../lib/auth'
import { gamesDb, geometryRaysDb } from '../../../../lib/db'
import { geometryRaysUsers } from '../../../../lib/tables'
import { defineRoute } from '../../../../lib/route'
import {
  Failure,
  Nullable,
  SessionHeaders,
  Success
} from '../../../../lib/schemas'
import axios from 'axios'
import { eq } from 'drizzle-orm'
import { t } from 'elysia'

const Done = Success(t.Null(), Nullable(t.String()))

export const route = defineRoute(
  'post',
  '/chatroom/upload',
  {
    detail: {
      description: 'The endpoint for uploading chatroom messages.',
      tags: ['Geometry Rays', 'Chatroom']
    },
    headers: SessionHeaders,
    body: t.Object({ content: t.String() }),
    response: {
      200: Done,
      400: Failure,
      401: Failure,
      502: Failure
    }
  },
  async context => {
    const authResult = await checkAuthorization(
      context.headers.authorization,
      gamesDb,
      getClientIp(context)
    )
    if (!authResult.valid) {
      context.set.status = 401
      return { success: false as const, message: 'Unauthorized', data: null }
    }
    const userId = authResult.id

    const linkedAccount = await geometryRaysDb
      .select({
        username: geometryRaysUsers.username,
        password: geometryRaysUsers.password
      })
      .from(geometryRaysUsers)
      .where(eq(geometryRaysUsers.id, userId))
      .execute()

    if (linkedAccount.length != 1) {
      context.set.status = 400
      return {
        success: false as const,
        message: 'This account is not linked to a Geometry Rays account',
        data: null
      }
    }

    const params = new URLSearchParams()
    params.append('user', linkedAccount[0].username)
    params.append('pass', linkedAccount[0].password)
    params.append('msg', context.body.content)

    const request = await axios.post(
      'https://georays.puppet57.xyz/php-code/send-chat.php',
      params,
      {
        headers: {
          Requester: 'LncvrtGamesAPI'
        }
      }
    )
    const sent = request.data.trim() == 'message sent'

    if (!sent) {
      context.set.status = 400
      return {
        success: false as const,
        message: request.data.trim(),
        data: null
      }
    }

    return { success: true as const, message: null, data: null }
  }
)
