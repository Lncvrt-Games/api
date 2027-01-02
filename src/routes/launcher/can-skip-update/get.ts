import { t } from 'elysia'
import { eq } from 'drizzle-orm'
import { gamesDb } from '../../../lib/db'
import { launcherUpdates } from '../../../lib/tables'
import { defineRoute } from '../../../lib/route'
import { PlainText } from '../../../lib/schemas'

export const route = defineRoute(
  'get',
  '/can-skip-update',
  {
    detail: { hide: true },
    headers: t.Object({
      requester: t.Optional(t.String()),
      clientversion: t.Optional(t.String())
    }),
    response: { 200: PlainText('`yes` or `no`') }
  },
  async ({ headers }) => {
    const [versionInfo] = await gamesDb
      .select({ canSkipUpdate: launcherUpdates.canSkipUpdate })
      .from(launcherUpdates)
      .where(eq(launcherUpdates.version, headers.clientversion ?? ''))

    return versionInfo?.canSkipUpdate ? 'yes' : 'no'
  }
)
