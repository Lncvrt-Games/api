import { gamesDb } from '../../../lib/db'
import { defineRoute } from '../../../lib/route'
import { PlainText } from '../../../lib/schemas'
import { launcherVersionManifest } from '../../../lib/tables'
import { and, desc, eq } from 'drizzle-orm'

export const route = defineRoute(
  'get',
  '/latest-version',
  {
    detail: {
      description: 'The endpoint for getting the latest berry dash version.',
      tags: ['Berry Dash']
    },
    response: { 200: PlainText('The version, or `-1`') }
  },
  async () => {
    const version = await gamesDb
      .select({
        versionName: launcherVersionManifest.versionName
      })
      .from(launcherVersionManifest)
      .where(
        and(
          eq(launcherVersionManifest.hidden, false),
          eq(launcherVersionManifest.game, 1)
        )
      )
      .orderBy(desc(launcherVersionManifest.place))
      .limit(1)
      .execute()

    return version[0] ? version[0].versionName : '-1'
  }
)
