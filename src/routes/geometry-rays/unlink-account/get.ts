import { RequestContext } from '../../../lib/context'
import { gamesDb, geometryRaysDb } from '../../../lib/db'
import { failure, getClientIp, success } from '../../../lib/util'
import { checkAuthorization } from '../../../lib/auth'
import { geometryRaysUsers } from '../../../lib/tables'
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

  const [result] = await geometryRaysDb
    .delete(geometryRaysUsers)
    .where(eq(geometryRaysUsers.id, userId))

  return result.affectedRows == 1
    ? success()
    : failure('Your account is not linked to a Geometry Rays account')
}
