import { gamesDb, berryDashDb } from '../../../../lib/db'
import { defineRoute } from '../../../../lib/route'
import { MessageFailure, SessionHeaders } from '../../../../lib/schemas'
import {
  getClientIp,
  hash,
  verifyTurstileOrVerifyCode
} from '../../../../lib/util'
import { checkAuthorization } from '../../../../lib/auth'
import { berryDashMarketplaceIcons } from '../../../../lib/tables'
import { Buffer } from 'buffer'
import sizeOf from 'image-size'
import { t } from 'elysia'

export const route = defineRoute(
  'post',
  '/icon-marketplace/upload',
  {
    detail: {
      description:
        'The endpoint for uploading an icon to the icon marketplace.\n\n`verifyCode` or `token` must be provided.',
      tags: ['Berry Dash', 'Icon Marketplace']
    },
    body: t.Object({
      token: t.Optional(t.String()),
      verifyCode: t.Optional(t.String()),
      price: t.String(),
      name: t.String(),
      fileContent: t.String()
    }),
    headers: SessionHeaders,
    response: {
      200: t.Object({ success: t.Literal(true), message: t.String() }),
      400: MessageFailure,
      401: MessageFailure
    }
  },
  async context => {
    const ip = getClientIp(context)
    if (!ip) {
      context.set.status = 400
      return {
        success: false as const,
        message: 'Failed to get required info'
      }
    }
    const authorizationToken = context.headers.authorization
    const authResult = await checkAuthorization(authorizationToken, gamesDb, ip)
    if (!authResult.valid) {
      context.set.status = 401
      return { success: false as const, message: 'Unauthorized' }
    }
    const userId = authResult.id

    const body = context.body
    const fail = (message: string) => {
      context.set.status = 400
      return { success: false as const, message }
    }

    const price = parseInt(body.price, 10)
    if (isNaN(price)) return fail('Failed to parse price')

    if (price < 10) return fail('Price cannot be be under 10 coins')
    if (!/^[a-zA-Z0-9 ]+$/.test(body.name) || body.name.length > 16)
      return fail('Name is invalid')
    const decoded = Buffer.from(body.fileContent, 'base64')
    if (!decoded) return fail('Invalid image uploaded')
    if (decoded.length > 1024 * 1024)
      return fail('File size exceeds 1 MB limit')
    let info
    let binary = ''
    try {
      info = sizeOf(decoded)
      binary = atob(body.fileContent)
    } catch {
      return fail('Invalid image uploaded')
    }
    if (!info) return fail('Invalid image uploaded')
    if (info.type !== 'png') return fail('Image must be a PNG')
    if (info.width !== 128 || info.height !== 128)
      return fail('Image has to be 128x128')

    const time = Math.floor(Date.now() / 1000)
    if (
      !(await verifyTurstileOrVerifyCode(
        body.token ?? null,
        body.verifyCode ?? null,
        ip,
        gamesDb
      ))
    )
      return fail(
        body.token != null
          ? 'Invalid captcha token'
          : 'Invalid verify code (codes can only be used once)'
      )

    const hashResult = hash(binary, 'sha512')
    const id = crypto.randomUUID()

    await berryDashDb.insert(berryDashMarketplaceIcons).values({
      id,
      userId,
      data: body.fileContent,
      hash: hashResult,
      price,
      name: btoa(body.name),
      timestamp: time
    })

    return {
      success: true as const,
      message: 'Icon uploaded successfully! It will be reviewed soon.'
    }
  }
)
