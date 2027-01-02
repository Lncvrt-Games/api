import { RequestContext } from '../../../../lib/context'
import { gamesDb, berryDashDb } from '../../../../lib/db'
import {
  getClientIp,
  hash,
  jsonResponse,
  verifyTurstileOrVerifyCode
} from '../../../../lib/util'
import { checkAuthorization } from '../../../../lib/auth'
import { berryDashMarketplaceIcons } from '../../../../lib/tables'
import { Buffer } from 'buffer'
import sizeOf from 'image-size'

type Body = {
  token: string | null
  verifyCode: string | null
  price: string
  name: string
  fileContent: string
}

const exitBecauseInvalid = (message: string) =>
  jsonResponse({ success: false, message }, 400)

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
  const price = parseInt(body.price, 10)
  if (isNaN(price)) {
    return jsonResponse(
      {
        success: false,
        message: 'Failed to parse price'
      },
      400
    )
  }

  if (price < 10) {
    return exitBecauseInvalid('Price cannot be be under 10 coins')
  }
  if (!/^[a-zA-Z0-9 ]+$/.test(body.name) || body.name.length > 16) {
    return exitBecauseInvalid('Name is invalid')
  }
  const decoded = Buffer.from(body.fileContent, 'base64')
  if (!decoded) {
    return exitBecauseInvalid('Invalid image uploaded')
  }
  if (decoded.length > 1024 * 1024) {
    return exitBecauseInvalid('File size exceeds 1 MB limit')
  }
  let info
  let binary = ''
  try {
    info = sizeOf(decoded)
    binary = atob(body.fileContent)
  } catch {
    return exitBecauseInvalid('Invalid image uploaded')
  }
  if (!info) {
    return exitBecauseInvalid('Invalid image uploaded')
  }
  if (info.type !== 'png') {
    return exitBecauseInvalid('Image must be a PNG')
  }
  if (info.width !== 128 || info.height !== 128) {
    return exitBecauseInvalid('Image has to be 128x128')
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

  return jsonResponse({
    success: true,
    message: 'Icon uploaded successfully! It will be reviewed soon.'
  })
}
