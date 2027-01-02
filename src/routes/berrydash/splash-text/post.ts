import { RequestContext } from '../../../lib/context'
import { gamesDb, berryDashDb } from '../../../lib/db'
import {
  getClientIp,
  jsonResponse,
  verifyTurstileOrVerifyCode
} from '../../../lib/util'
import { checkAuthorization } from '../../../lib/auth'
import { berryDashSplashTexts } from '../../../lib/tables'
import { eq } from 'drizzle-orm'

type Body = {
  token: string | null
  verifyCode: string | null
  content: string
}

export const handler = async (context: RequestContext) => {
  const ip = getClientIp(context)
  if (!ip) {
    return jsonResponse(
      {
        success: false,
        message: 'Failed to get required info'
      },
      400
    )
  }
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
  if (body.content.length > 72) {
    return jsonResponse(
      {
        success: false,
        message: 'Splash texts cannot be over 72 characters'
      },
      400
    )
  }
  if (
    !/^[ a-zA-Z0-9!@#\$%\^&\*\(\)_\+\-=\[\]\{\};\':",\.<>\/\?\\\\|`~]+$/.test(
      body.content
    )
  ) {
    return jsonResponse(
      {
        success: false,
        message: 'Invalid characters in splash'
      },
      400
    )
  }

  const exists = await berryDashDb
    .select()
    .from(berryDashSplashTexts)
    .where(eq(berryDashSplashTexts.content, btoa(body.content)))
    .limit(1)
    .execute()

  if (exists[0]) {
    return jsonResponse(
      {
        success: false,
        message: 'That splash text already exists, accepted or denied.'
      },
      409
    )
  }

  if (
    !(await verifyTurstileOrVerifyCode(
      body.token,
      body.verifyCode,
      ip,
      gamesDb
    ))
  ) {
    return jsonResponse(
      {
        success: false,
        message:
          body.token != null
            ? 'Invalid captcha token'
            : 'Invalid verify code (codes can only be used once)'
      },
      400
    )
  }

  const time = Math.floor(Date.now() / 1000)
  await berryDashDb
    .insert(berryDashSplashTexts)
    .values({ userId, content: btoa(body.content), timestamp: time })

  return jsonResponse(
    {
      success: true,
      message: null
    },
    200
  )
}
