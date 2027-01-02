import { gamesDb, berryDashDb } from '../../../../lib/db'
import { defineRoute } from '../../../../lib/route'
import {
  Failure,
  SaveData,
  SessionHeaders,
  Success
} from '../../../../lib/schemas'
import { getClientIp } from '../../../../lib/util'
import { checkAuthorization } from '../../../../lib/auth'
import { berryDashUserData, users } from '../../../../lib/tables'
import { eq } from 'drizzle-orm'
import { t } from 'elysia'

export const route = defineRoute(
  'get',
  '/account/save',
  {
    detail: {
      description:
        "The endpoint for getting the account's save file. The contents will fully replace the current save file entirely on the client.",
      tags: ['Berry Dash', 'Accounts']
    },
    headers: SessionHeaders,
    response: { 200: Success(SaveData, t.String()), 401: Failure }
  },
  async context => {
    const ip = getClientIp(context)
    const authorizationToken = context.headers.authorization
    const authResult = await checkAuthorization(authorizationToken, gamesDb, ip)
    if (!authResult.valid) {
      context.set.status = 401
      return { success: false as const, message: 'Unauthorized', data: null }
    }
    const userId = authResult.id

    const result = await berryDashDb
      .select({
        saveData: berryDashUserData.saveData
      })
      .from(berryDashUserData)
      .where(eq(berryDashUserData.id, userId))
      .execute()
    const result2 = await gamesDb
      .select({ username: users.username, admin: users.admin })
      .from(users)
      .where(eq(users.id, userId))
      .execute()

    let savedata = JSON.parse(result[0].saveData)
    if (!savedata.account) savedata.account = {}
    savedata.account.id = userId
    savedata.account.name = result2[0].username
    savedata.account.session = authorizationToken
    if (result2[0].admin) savedata.account.admin = true
    if (savedata.version != '1') {
      savedata.version = '1'
      if (savedata.bird.customIcon.data) {
        const data = savedata.bird.customIcon.data
        const purchased: string[] = []
        delete savedata.bird.customIcon.data
        for (const icon of data)
          if (icon.uuid) purchased.push(icon.uuid as string)
        savedata.bird.customIcon.purchased = purchased
      }
    }
    return {
      success: true as const,
      message: 'Successfully loaded account data',
      data: savedata
    }
  }
)
