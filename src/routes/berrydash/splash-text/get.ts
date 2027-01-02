import { RequestContext } from '../../../lib/context'
import { berryDashDb } from '../../../lib/db'
import { generateSignature, jsonResponse } from '../../../lib/util'
import { berryDashSplashTexts } from '../../../lib/tables'
import { eq } from 'drizzle-orm'

export const handler = async (context: RequestContext) => {
  const requester = context.headers.requester
  const clientVersion = context.headers.clientversion

  const result = await berryDashDb
    .select({
      content: berryDashSplashTexts.content,
      attributes: berryDashSplashTexts.attributes
    })
    .from(berryDashSplashTexts)
    .where(eq(berryDashSplashTexts.state, 1))
    .execute()

  if (
    !requester ||
    !clientVersion ||
    (requester == 'BerryDashClient' && clientVersion == '26.1')
  ) {
    const data = result
      .filter(v => {
        if (clientVersion && clientVersion == '26.1' && v.attributes)
          return false
        return true
      })
      .map(i => atob(i.content))

    const body = data.join('\n')
    return new Response(body, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain',
        'X-Signature': generateSignature(body)
      }
    })
  } else {
    return jsonResponse(
      result.map(v => {
        const data = v
        v.content = atob(v.content)
        v.attributes = v.attributes ? JSON.parse(v.attributes) : {}
        return data
      })
    )
  }
}
