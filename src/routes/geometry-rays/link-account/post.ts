import { RequestContext } from '../../../lib/context'
import { gamesDb, geometryRaysDb } from '../../../lib/db'
import axios from 'axios'
import { failure, getClientIp, success } from '../../../lib/util'
import { checkAuthorization } from '../../../lib/auth'
import { geometryRaysUsers } from '../../../lib/tables'
import { eq } from 'drizzle-orm'
import { encryptPasswordEnvelope } from '../../../lib/georaysAuth'

interface Body {
  username: string
  password: string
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

  const isAlreadyLinked = await geometryRaysDb
    .select()
    .from(geometryRaysUsers)
    .where(eq(geometryRaysUsers.id, userId))
    .execute()

  if (isAlreadyLinked.length != 0) {
    return failure('This account is already linked to a Geometry Rays account')
  }

  const body = context.body as Body

  const params = new URLSearchParams()
  params.append('user', body.username)
  params.append('pass', body.password)

  const request = await axios.post(
    'https://georays.puppet57.xyz/php-code/login.php',
    params
  )
  const loggedIn = request.data == 'Logged in!'

  if (!loggedIn) {
    return failure('Invalid Geometry Rays account credentials', 401)
  }

  await geometryRaysDb.insert(geometryRaysUsers).values({
    id: userId,
    linked_at: Math.floor(Date.now() / 1000),
    username: body.username,
    password: encryptPasswordEnvelope(body.password, body.username)
  })

  return success()
}
