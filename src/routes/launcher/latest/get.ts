import { gamesDb } from '../../../lib/db'
import { launcherUpdates } from '../../../lib/tables'
import { desc } from 'drizzle-orm'
import { generateSignature } from '../../../lib/util'

export const handler = async () => {
  const version = await gamesDb
    .select({
      version: launcherUpdates.version
    })
    .from(launcherUpdates)
    .orderBy(desc(launcherUpdates.id))
    .limit(1)

  return new Response(version[0].version, {
    headers: {
      'Content-Type': 'text/plain',
      'X-Signature': generateSignature(version[0].version)
    }
  })
}
