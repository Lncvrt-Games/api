import { RequestContext } from '../../../../lib/context'
import { gamesDb, berryDashDb } from '../../../../lib/db'
import { getClientIp, jsonResponse } from '../../../../lib/util'
import { checkAuthorization } from '../../../../lib/auth'
import { berryDashUserData } from '../../../../lib/tables'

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
    return jsonResponse({ success: false, message: 'Unauthorized' }, 401)
  }
  const userId = authResult.id

  const body = context.body as Body

  let userSaveData: any = {}
  try {
    userSaveData = JSON.parse(atob(body.saveData))
    if (userSaveData.account) delete userSaveData.account
  } catch {
    return jsonResponse(
      { success: false, message: "Couldn't parse save data" },
      400
    )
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

  return jsonResponse({
    success: true,
    message: 'Successfully saved account data'
  })
}
