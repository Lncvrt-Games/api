import { gamesDb, berryDashDb } from '../../../../lib/db'
import { defineRoute } from '../../../../lib/route'
import { MessageFailure, SessionHeaders } from '../../../../lib/schemas'
import { getClientIp } from '../../../../lib/util'
import { checkAuthorization } from '../../../../lib/auth'
import { berryDashUserData } from '../../../../lib/tables'
import { t } from 'elysia'

export const route = defineRoute(
  'post',
  '/account/save',
  {
    detail: {
      description:
        "The endpoint for overwriting the account's save file on the server.",
      tags: ['Berry Dash', 'Accounts']
    },
    body: t.Object({ saveData: t.String() }),
    headers: SessionHeaders,
    response: {
      200: t.Object({ success: t.Literal(true), message: t.String() }),
      400: MessageFailure,
      401: MessageFailure
    }
  },
  async context => {
    const ip = getClientIp(context)
    const authorizationToken = context.headers.authorization
    const authResult = await checkAuthorization(authorizationToken, gamesDb, ip)
    if (!authResult.valid) {
      context.set.status = 401
      return { success: false as const, message: 'Unauthorized' }
    }
    const userId = authResult.id

    let userSaveData: any = {}
    try {
      userSaveData = JSON.parse(atob(context.body.saveData))
      if (userSaveData.account) delete userSaveData.account
    } catch {
      context.set.status = 400
      return { success: false as const, message: "Couldn't parse save data" }
    }

    const serializedSaveData = JSON.stringify(userSaveData)

    await berryDashDb
      .insert(berryDashUserData)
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
      message: 'Successfully saved account data'
    }
  }
)
