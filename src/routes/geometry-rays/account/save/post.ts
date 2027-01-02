import { RequestContext } from '../../../../lib/context'
import { gamesDb, geometryRaysDb } from '../../../../lib/db'
import { failure, getClientIp, success } from '../../../../lib/util'
import { checkAuthorization } from '../../../../lib/auth'
import { geometryRaysUserData } from '../../../../lib/tables'

type Body = {
  saveData: string
}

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

  const body = context.body as Body

  let userSaveData: any = {}
  try {
    userSaveData = JSON.parse(atob(body.saveData))
    if (userSaveData.account) delete userSaveData.account
  } catch {
    return failure("Couldn't parse save data")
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

  return success(null, 'Successfully saved account data')
}
