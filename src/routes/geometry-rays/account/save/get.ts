import { RequestContext } from '../../../../lib/context'
import { gamesDb, geometryRaysDb } from '../../../../lib/db'
import { failure, getClientIp, success } from '../../../../lib/util'
import { checkAuthorization } from '../../../../lib/auth'
import { geometryRaysUserData, users } from '../../../../lib/tables'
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
    return failure('Unauthorized', 401)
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

  if (!result[0]) return failure('No save data found', 404)

  let savedata = JSON.parse(result[0].saveData)
  if (!savedata.account) savedata.account = {}
  savedata.account.id = userId
  savedata.account.name = result2[0].username
  savedata.account.session = authorizationToken
  if (result2[0].admin) savedata.account.admin = true
  return success(savedata, 'Successfully loaded account data')
}
