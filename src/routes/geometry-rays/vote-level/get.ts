import { RequestContext } from '../../../lib/context'
import { gamesDb, geometryRaysDb } from '../../../lib/db'
import axios from 'axios'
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

  const linkedAccount = await geometryRaysDb
    .select({
      username: geometryRaysUsers.username,
      password: geometryRaysUsers.password
    })
    .from(geometryRaysUsers)
    .where(eq(geometryRaysUsers.id, userId))
    .execute()

  if (linkedAccount.length != 1) {
    return failure('This account is not linked to a Geometry Rays account')
  }

  const params = new URLSearchParams()
  params.append('user', linkedAccount[0].username)
  params.append('pass', linkedAccount[0].password)
  params.append('id', context.query.id)
  params.append('ratemode', context.query.kind == 'like' ? '1' : '-1')

  const request = await axios.post(
    'https://georays.puppet57.xyz/php-code/like-dislike.php',
    params,
    {
      headers: {
        Requester: 'LncvrtGamesAPI'
      }
    }
  )
  const voted = ['Level Liked!', 'Level Disliked!'].includes(
    request.data.trim()
  )

  return voted ? success() : failure(request.data.trim())
}
