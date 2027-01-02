import { RequestContext } from '../../../lib/context'
import { gamesDb } from '../../../lib/db'
import axios from 'axios'
import { launcherVersionManifest } from '../../../lib/tables'
import { and, desc, eq } from 'drizzle-orm'

export const handler = async (context: RequestContext) => {
  if (context.query.game == 'lncvrt-edition') {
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
      context.query.game == 'fyre'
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
