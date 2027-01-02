import { defineRoute } from '../../../lib/route'
import { PlainText } from '../../../lib/schemas'
import { gamesDb } from '../../../lib/db'
import axios from 'axios'
import { launcherVersionManifest } from '../../../lib/tables'
import { and, desc, eq } from 'drizzle-orm'
import { t } from 'elysia'

export const route = defineRoute(
  'get',
  '/latest-version',
  {
    detail: {
      description: 'The endpoint for getting the latest geometry rays version.',
      tags: ['Geometry Rays']
    },
    query: t.Object({
      game: t.UnionEnum(['fyre', 'legacy', 'lncvrt-edition'])
    }),
    response: { 200: PlainText('The version, or `-1`') }
  },
  async ({ query }) => {
    if (query.game == 'lncvrt-edition') {
      const version = await gamesDb
        .select({
          versionName: launcherVersionManifest.versionName
        })
        .from(launcherVersionManifest)
        .where(
          and(
            eq(launcherVersionManifest.hidden, false),
            eq(launcherVersionManifest.game, 13)
          )
        )
        .orderBy(desc(launcherVersionManifest.place))
        .limit(1)
        .execute()

      return version[0] ? version[0].versionName : '-1'
    } else {
      const request = await axios.get(
        'https://georays.puppet57.xyz/php-code/get-latest-version.php',
        query.game == 'fyre'
          ? {
              params: {
                fyre: 'fyre'
              }
            }
          : undefined
      )
      return String(request.data).trim()
    }
  }
)
