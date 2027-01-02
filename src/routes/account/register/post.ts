import { defineRoute } from '../../../lib/route'
import { Done, Failure } from '../../../lib/schemas'
import { gamesDb, berryDashDb } from '../../../lib/db'
import { getClientIp, verifyTurstileOrVerifyCode } from '../../../lib/util'
import isEmail from 'validator/lib/isEmail'
import { berryDashUserData, users } from '../../../lib/tables'
import { t } from 'elysia'
import bcrypt from 'bcryptjs'
import { randomBytes } from 'node:crypto'

export const route = defineRoute(
  'post',
  '/register',
  {
    detail: { description: 'The endpoint for registering an account.' },
    body: t.Object({
      token: t.Optional(t.String()),
      verifyCode: t.Optional(t.String()),
      username: t.String(),
      password: t.String(),
      email: t.String()
    }),
    response: { 200: Done, 400: Failure }
  },
  async context => {
    const body = context.body
    const ip = getClientIp(context)
    if (!ip) {
      context.set.status = 400
      return {
        success: false as const,
        message: 'Failed to get required info',
        data: null
      }
    }
    const time = Math.floor(Date.now() / 1000)
    if (
      !(await verifyTurstileOrVerifyCode(
        body.token ?? null,
        body.verifyCode ?? null,
        ip,
        gamesDb
      ))
    ) {
      context.set.status = 400
      return {
        success: false as const,
        message:
          body.token != null
            ? 'Invalid captcha token'
            : 'Invalid verify code (codes can only be used once)',
        data: null
      }
    }

    if (!/^[a-zA-Z0-9]{3,16}$/.test(body.username)) {
      context.set.status = 400
      return {
        success: false as const,
        message: 'Username must be 3-16 characters, letters and numbers only',
        data: null
      }
    }

    if (!isEmail(body.email)) {
      context.set.status = 400
      return {
        success: false as const,
        message: 'Email is invalid',
        data: null
      }
    }

    if (
      !/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d!@#$%^&*()_\-+=]{8,}$/.test(
        body.password
      )
    ) {
      context.set.status = 400
      return {
        success: false as const,
        message:
          'Password must be at least 8 characters with at least one letter and one number',
        data: null
      }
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
      .values({ id: result[0].insertId })
      .execute()

    return { success: true as const, message: null }
  }
)
