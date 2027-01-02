import { RequestContext } from '../../../lib/context'
import { gamesDb } from '../../../lib/db'
import { jsonResponse } from '../../../lib/util'
import { users } from '../../../lib/tables'
import { eq } from 'drizzle-orm'
import bcrypt from 'bcryptjs'

type Body = {
  username: string
  password: string
}

export const handler = async (context: RequestContext) => {
  const body = context.body as Body

  const user = await gamesDb
    .select({
      id: users.id,
      username: users.username,
      password: users.password,
      token: users.token,
      admin: users.admin
    })
    .from(users)
    .where(eq(users.username, body.username))
    .limit(1)
    .execute()

  if (!user[0])
    return jsonResponse(
      {
        success: false,
        message: 'Invalid username or password',
        data: null
      },
      401
    )
  if (!(await bcrypt.compare(body.password, user[0].password)))
    return jsonResponse(
      {
        success: false,
        message: 'Invalid username or password',
        data: null
      },
      401
    )

  return jsonResponse({
    success: true,
    message: null,
    data: {
      session: user[0].token,
      username: user[0].username,
      id: user[0].id,
      admin: user[0].admin
    }
  })
}
