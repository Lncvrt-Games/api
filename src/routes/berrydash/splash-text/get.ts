import { berryDashDb } from '../../../lib/db'
import { defineRoute } from '../../../lib/route'
import { SplashText } from '../../../lib/schemas'
import { berryDashSplashTexts } from '../../../lib/tables'
import { eq } from 'drizzle-orm'
import { t } from 'elysia'

export const route = defineRoute(
  'get',
  '/splash-text',
  {
    detail: {
      description: 'The endpoint for getting splash texts.',
      tags: ['Berry Dash', 'Splash Texts']
    },
    headers: t.Object({
      requester: t.Optional(t.String()),
      clientversion: t.Optional(t.String())
    }),
    response: {
      200: t.Union([t.Array(SplashText), t.String()], {
        description:
          'A list, or newline-separated plain text for clients without `requester` and `clientversion` and for 26.1'
      })
    }
  },
  async ({ headers }) => {
    const requester = headers.requester
    const clientVersion = headers.clientversion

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
      return result
        .filter(v => {
          if (clientVersion && clientVersion == '26.1' && v.attributes)
            return false
          return true
        })
        .map(i => atob(i.content))
        .join('\n')
    }

    return result.map(v => ({
      content: atob(v.content),
      attributes: v.attributes ? JSON.parse(v.attributes) : {}
    }))
  }
)
