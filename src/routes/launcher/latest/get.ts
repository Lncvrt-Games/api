import { gamesDb } from '../../../lib/db'
import { launcherUpdates } from '../../../lib/tables'
import { desc } from 'drizzle-orm'
import { defineRoute } from '../../../lib/route'
import { PlainText } from '../../../lib/schemas'

export const route = defineRoute(
  'get',
  '/latest',
  {
    detail: {
      description: 'The endpoint for getting the latest launcher version.'
    },
    response: { 200: PlainText('The version') }
  },
  async () => {
    const [latest] = await gamesDb
      .select({ version: launcherUpdates.version })
      .from(launcherUpdates)
      .orderBy(desc(launcherUpdates.id))
      .limit(1)

    return latest.version
  }
)
