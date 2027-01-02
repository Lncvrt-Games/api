import { RequestContext } from '../../../lib/context'
import { gamesDb } from '../../../lib/db'
import { launcherUpdates } from '../../../lib/tables'
import { eq } from 'drizzle-orm'
import { generateSignature } from '../../../lib/util'

export const handler = async (context: RequestContext) => {
  const version = context.headers.clientversion ?? ''

  const versionInfo = await gamesDb
    .select({
      canSkipUpdate: launcherUpdates.canSkipUpdate
    })
    .from(launcherUpdates)
    .where(eq(launcherUpdates.version, version))

  const response = (versionInfo[0] ? versionInfo[0].canSkipUpdate : false)
    ? 'yes'
    : 'no'
  return new Response(response, {
    headers: {
      'Content-Type': 'text/plain',
      'X-Signature': generateSignature(response)
    }
  })
}
