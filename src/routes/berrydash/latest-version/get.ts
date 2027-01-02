import { gamesDb } from '../../../lib/db'
import { launcherVersionManifest } from '../../../lib/tables'
import { and, desc, eq } from 'drizzle-orm'

export const handler = async () => {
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
