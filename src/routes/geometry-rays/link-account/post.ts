import { gamesDb, geometryRaysDb } from '../../../lib/db'
import { getClientIp } from '../../../lib/util'
import { checkAuthorization } from '../../../lib/auth'
import { geometryRaysUsers } from '../../../lib/tables'
import { defineRoute } from '../../../lib/route'
import {
  Failure,
  Nullable,
  SessionHeaders,
  Success
} from '../../../lib/schemas'
import { encryptPasswordEnvelope } from '../../../lib/georaysAuth'
import axios from 'axios'
import { eq } from 'drizzle-orm'
import { t } from 'elysia'

const Done = Success(t.Null(), Nullable(t.String()))

export const route = defineRoute(
  'post',
  '/link-account',
  {
    detail: {
      description:
        'The endpoint for linking your geometry rays account to your lncvrt games account.',
      tags: ['Geometry Rays', 'Accounts']
    },
    headers: SessionHeaders,
    body: t.Object({ username: t.String(), password: t.String() }),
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

    const isAlreadyLinked = await geometryRaysDb
      .select()
      .from(geometryRaysUsers)
      .where(eq(geometryRaysUsers.id, userId))
      .execute()

    if (isAlreadyLinked.length != 0) {
      context.set.status = 400
      return {
        success: false as const,
        message: 'This account is already linked to a Geometry Rays account',
        data: null
      }
    }

    const { username, password } = context.body

    const params = new URLSearchParams()
    params.append('user', username)
    params.append('pass', password)

    const request = await axios.post(
      'https://georays.puppet57.xyz/php-code/login.php',
      params
    )
    const loggedIn = request.data == 'Logged in!'

    if (!loggedIn) {
      context.set.status = 401
      return {
        success: false as const,
        message: 'Invalid Geometry Rays account credentials',
        data: null
      }
    }

    await geometryRaysDb.insert(geometryRaysUsers).values({
      id: userId,
      linked_at: Math.floor(Date.now() / 1000),
      username,
      password: encryptPasswordEnvelope(password, username)
    })

    return { success: true as const, message: null, data: null }
  }
)
