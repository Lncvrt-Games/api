import { gamesDb, geometryRaysDb } from '../../../../lib/db'
import { getClientIp } from '../../../../lib/util'
import { checkAuthorization } from '../../../../lib/auth'
import { geometryRaysUserData } from '../../../../lib/tables'
import { defineRoute } from '../../../../lib/route'
import { Failure, SessionHeaders, Success } from '../../../../lib/schemas'
import { t } from 'elysia'

export const route = defineRoute(
  'post',
  '/account/save',
  {
    detail: {
      description:
        "The endpoint for overwriting the account's save file on the server.",
      tags: ['Geometry Rays', 'Accounts']
    },
    headers: SessionHeaders,
    body: t.Object({ saveData: t.String() }),
    response: {
      200: Success(t.Null(), t.String()),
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

    let userSaveData: any = {}
    try {
      userSaveData = JSON.parse(atob(context.body.saveData))
      if (userSaveData.account) delete userSaveData.account
    } catch {
      context.set.status = 400
      return {
        success: false as const,
        message: "Couldn't parse save data",
        data: null
      }
    }

    const serializedSaveData = JSON.stringify(userSaveData)

    await geometryRaysDb
      .insert(geometryRaysUserData)
      .values({
        id: userId,
        saveData: serializedSaveData
      })
      .onDuplicateKeyUpdate({
        set: {
          saveData: serializedSaveData
        }
      })
      .execute()

    return {
      success: true as const,
      message: 'Successfully saved account data',
      data: null
    }
  }
)
