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
import { eq } from 'drizzle-orm'
import { t } from 'elysia'

const Done = Success(t.Null(), Nullable(t.String()))

export const route = defineRoute(
  'get',
  '/unlink-account',
  {
    detail: {
      description:
        'The endpoint for unlinking your geometry rays account from your lncvrt games account.',
      tags: ['Geometry Rays', 'Accounts']
    },
    headers: SessionHeaders,
    response: {
      200: Done,
      400: Failure,
      401: Failure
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

    const [result] = await geometryRaysDb
      .delete(geometryRaysUsers)
      .where(eq(geometryRaysUsers.id, userId))

    if (result.affectedRows != 1) {
      context.set.status = 400
      return {
        success: false as const,
        message: 'Your account is not linked to a Geometry Rays account',
        data: null
      }
    }

    return { success: true as const, message: null, data: null }
  }
)
