import { RequestContext } from '../../../../lib/context'
import { gamesDb, berryDashDb } from '../../../../lib/db'
import { getClientIp, jsonResponse } from '../../../../lib/util'
import { checkAuthorization } from '../../../../lib/auth'
import { berryDashUserData, users } from '../../../../lib/tables'
import { eq } from 'drizzle-orm'

export const handler = async (context: RequestContext) => {
  const ip = getClientIp(context)
  const authorizationToken = context.headers.authorization
  const authResult = await checkAuthorization(
    authorizationToken as string,
    gamesDb,
    ip
  )
  if (!authResult.valid) {
    return jsonResponse(
      { success: false, message: 'Unauthorized', data: null },
      401
    )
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
  return jsonResponse(
    {
      success: true,
      message: 'Successfully loaded account data',
      data: savedata
    },
    200
  )
}
