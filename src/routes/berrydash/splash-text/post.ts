import { gamesDb, berryDashDb } from '../../../lib/db'
import { defineRoute } from '../../../lib/route'
import { MessageFailure, SessionHeaders } from '../../../lib/schemas'
import { getClientIp, verifyTurstileOrVerifyCode } from '../../../lib/util'
import { checkAuthorization } from '../../../lib/auth'
import { berryDashSplashTexts } from '../../../lib/tables'
import { eq } from 'drizzle-orm'
import { t } from 'elysia'

const captcha = {
  token: t.Optional(t.String()),
  verifyCode: t.Optional(t.String())
}

export const route = defineRoute(
  'post',
  '/splash-text',
  {
    detail: { hide: true },
    body: t.Object({ ...captcha, content: t.String() }),
    headers: SessionHeaders,
    response: {
      200: t.Object({ success: t.Literal(true), message: t.Null() }),
      400: MessageFailure,
      401: MessageFailure,
      409: MessageFailure
    }
  },
  async context => {
    const ip = getClientIp(context)
    if (!ip) {
      context.set.status = 400
      return { success: false as const, message: 'Failed to get required info' }
    }
    const authorizationToken = context.headers.authorization
    const authResult = await checkAuthorization(authorizationToken, gamesDb, ip)
    if (!authResult.valid) {
      context.set.status = 401
      return { success: false as const, message: 'Unauthorized' }
    }
    const userId = authResult.id

    const body = context.body
    if (body.content.length > 72) {
      context.set.status = 400
      return {
        success: false as const,
        message: 'Splash texts cannot be over 72 characters'
      }
    }
    if (
      !/^[ a-zA-Z0-9!@#\$%\^&\*\(\)_\+\-=\[\]\{\};\':",\.<>\/\?\\\\|`~]+$/.test(
        body.content
      )
    ) {
      context.set.status = 400
      return {
        success: false as const,
        message: 'Invalid characters in splash'
      }
    }

    const exists = await berryDashDb
      .select()
      .from(berryDashSplashTexts)
      .where(eq(berryDashSplashTexts.content, btoa(body.content)))
      .limit(1)
      .execute()

    if (exists[0]) {
      context.set.status = 409
      return {
        success: false as const,
        message: 'That splash text already exists, accepted or denied.'
      }
    }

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
            : 'Invalid verify code (codes can only be used once)'
      }
    }

    const time = Math.floor(Date.now() / 1000)
    await berryDashDb
      .insert(berryDashSplashTexts)
      .values({ userId, content: btoa(body.content), timestamp: time })

    return { success: true as const, message: null }
  }
)
