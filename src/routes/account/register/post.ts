import { RequestContext } from '../../../lib/context'
import { gamesDb, berryDashDb } from '../../../lib/db'
import {
  getClientIp,
  failure,
  jsonResponse,
  verifyTurstileOrVerifyCode
} from '../../../lib/util'
import isEmail from 'validator/lib/isEmail'
import { berryDashUserData, users } from '../../../lib/tables'
import bcrypt from 'bcryptjs'
import { randomBytes } from 'node:crypto'

type Body = {
  token: string | null
  verifyCode: string | null
  username: string
  password: string
  email: string
}

export const handler = async (context: RequestContext) => {
  const body = context.body as Body
  const ip = getClientIp(context)
  if (!ip) {
    return failure('Failed to get required info')
  }
  const time = Math.floor(Date.now() / 1000)
  if (
    !(await verifyTurstileOrVerifyCode(
      body.token,
      body.verifyCode,
      ip,
      gamesDb
    ))
  ) {
    return failure(
      body.token != null
        ? 'Invalid captcha token'
        : 'Invalid verify code (codes can only be used once)'
    )
  }

  if (!/^[a-zA-Z0-9]{3,16}$/.test(body.username)) {
    return failure('Username must be 3-16 characters, letters and numbers only')
  }

  if (!isEmail(body.email)) {
    return failure('Email is invalid')
  }

  if (
    !/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d!@#$%^&*()_\-+=]{8,}$/.test(body.password)
  ) {
    return failure(
      'Password must be at least 8 characters with at least one letter and one number'
    )
  }

  const hashedPassword = await bcrypt.hash(body.password, 10)
  const token = randomBytes(256).toString('hex')

  const result = await gamesDb
    .insert(users)
    .values({
      username: body.username,
      password: hashedPassword,
      email: body.email,
      token,
      registerTime: time,
      latestIp: ip
    })
    .execute()

  await berryDashDb
    .insert(berryDashUserData)
    .values({
      id: result[0].insertId
    })
    .execute()

  return jsonResponse(
    {
      success: true,
      message: null
    },
    200
  )
}
