import { gamesDb, geometryRaysDb } from '../../../../lib/db'
import { getClientIp } from '../../../../lib/util'
import { checkAuthorization } from '../../../../lib/auth'
import { geometryRaysUserData, users } from '../../../../lib/tables'
import { defineRoute } from '../../../../lib/route'
import {
  Failure,
  SaveData,
  SessionHeaders,
  Success
} from '../../../../lib/schemas'
import { eq } from 'drizzle-orm'
import { t } from 'elysia'

export const route = defineRoute(
  'get',
  '/account/save',
  {
    detail: {
      description:
        "The endpoint for getting the account's save file. The contents will fully replace the current save file entirely on the client.",
      tags: ['Geometry Rays', 'Accounts']
    },
    headers: SessionHeaders,
    response: {
      200: Success(SaveData, t.String()),
      401: Failure,
      404: Failure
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

    const result = await geometryRaysDb
      .select({
        saveData: geometryRaysUserData.saveData
      })
      .from(geometryRaysUserData)
      .where(eq(geometryRaysUserData.id, userId))
      .execute()
    const result2 = await gamesDb
      .select({ username: users.username, admin: users.admin })
      .from(users)
      .where(eq(users.id, userId))
      .execute()

    if (!result[0]) {
      context.set.status = 404
      return {
        success: false as const,
        message: 'No save data found',
        data: null
      }
    }

    const savedata = JSON.parse(result[0].saveData)
    if (!savedata.account) savedata.account = {}
    savedata.account.id = userId
    savedata.account.name = result2[0].username
    savedata.account.session = context.headers.authorization
    if (result2[0].admin) savedata.account.admin = true

    return {
      success: true as const,
      message: 'Successfully loaded account data',
      data: savedata
    }
  }
)
